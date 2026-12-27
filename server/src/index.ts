import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import rateLimit from 'express-rate-limit';

import targetsRouter from './routes/targets';
import scansRouter from './routes/scans';
import dashboardRouter from './routes/dashboard';
import reportsRouter from './routes/reports';
import remediationsRouter from './routes/remediations';
import fieldAuditsRouter from './routes/field-audits';
import siteScansRouter from './routes/site-scans';
import authRouter from './routes/auth';
import newsletterRouter from './routes/newsletter';
import { requireAuth } from './middleware/auth';
import { assertAuthConfig } from './lib/supabase-auth';
import { errorHandler } from './middleware/error-handler';
import prisma from './lib/prisma';

// Load environment variables (try server/.env first, then root/.env)
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

try {
  assertAuthConfig();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Trust first reverse proxy (Render, Railway, Cloud Run, Nginx) so rate limits
// key on the real client IP instead of the load balancer IP
app.set('trust proxy', 1);

// Enterprise Security Headers Middleware (configured for WebGL Canvas & Photo Uploads)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'", 'http:', 'https:'],
        workerSrc: ["'self'", 'blob:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

// CORS — support comma-separated CLIENT_ORIGIN allowlist; avoid reflecting arbitrary origins with credentials
const rawOrigins = process.env.CLIENT_ORIGIN?.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors(
    rawOrigins && rawOrigins.length > 0
      ? { origin: rawOrigins, credentials: true }
      : { origin: '*', credentials: false },
  ),
);

app.use(express.json({ limit: '10mb' }));

// General API rate limit (scan-trigger rate limiting is applied per-POST route inside scansRouter
// so polling GET /api/scans/:id/status is never throttled)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', generalLimiter);

// Public Auth Routes
app.use('/api/auth', authRouter);
app.use('/api/newsletter', newsletterRouter);

// Protected API Routes (authorized session required)
app.use('/api/targets', requireAuth, targetsRouter);
app.use('/api/scans', requireAuth, scansRouter);
app.use('/api/dashboard', requireAuth, dashboardRouter);
app.use('/api/reports', requireAuth, reportsRouter);
app.use('/api/remediations', requireAuth, remediationsRouter);
app.use('/api/field-audits', requireAuth, fieldAuditsRouter);
app.use('/api/site-scans', requireAuth, siteScansRouter);

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    });
  }
});

// Serve demo pages as static files
app.use('/demo', express.static(path.resolve(__dirname, '../../demo-pages')));

// Serve Production React Frontend
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  // SPA Catch-all route to support React Router client navigation
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/demo')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// 404 handler for unmatched API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Error Handler MUST be after all routes
app.use(errorHandler);

// Self-healing database initialization
async function verifyDatabase() {
  try {
    const count = await prisma.scanTarget.count();
    console.log(`📊 Connected to SQLite database. Verified ${count} scan targets loaded.`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`⚠️ Database schema check failed (${msg}). Running automatic schema push...`);
    try {
      const { execFileSync } = await import('child_process');
      const schemaPath = path.resolve(__dirname, '../prisma/schema.prisma');
      const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      execFileSync(npxBin, ['prisma', 'db', 'push', '--schema', schemaPath, '--accept-data-loss'], {
        stdio: 'inherit',
        env: process.env,
      });
      console.log('✅ SQLite database schema created successfully.');
    } catch (e: unknown) {
      const eMsg = e instanceof Error ? e.message : String(e);
      console.error('❌ Schema self-healing error:', eMsg);
    }
  }
}
void verifyDatabase();

// Start server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 AccessIQ API server running on http://0.0.0.0:${PORT}`);
  console.log(`📋 Health check: http://0.0.0.0:${PORT}/api/health`);
});

// Graceful process termination
let shuttingDown = false;
const gracefulShutdown = (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  // Force exit if connections don't drain within 10s
  const forceTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  server.close(async () => {
    try {
      await prisma.$disconnect();
      console.log('AccessIQ API server and database disconnected cleanly.');
      process.exit(0);
    } catch (err) {
      console.error('Error during database disconnect:', err);
      process.exit(1);
    }
  });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

export default app;
