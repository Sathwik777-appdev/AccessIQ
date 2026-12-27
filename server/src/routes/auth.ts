import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validation';
import {
  verifyAuthorizedCredentials,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  extractSessionToken,
  verifySessionToken,
} from '../lib/auth';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254),
  password: z.string().min(1, 'Password is required').max(256),
});

// POST /api/auth/login — authenticate authorized user and set HttpOnly session cookie
router.post('/login', loginLimiter, validate(loginSchema), (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  if (!verifyAuthorizedCredentials(email, password)) {
    res.status(401).json({ error: 'Invalid email or password. Access is restricted to authorized accounts.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const token = createSessionToken(normalizedEmail);
  setSessionCookie(req, res, token);

  res.json({
    authenticated: true,
    user: { email: normalizedEmail },
  });
});

// POST /api/auth/logout — clear session cookie
router.post('/logout', (req: Request, res: Response) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// GET /api/auth/me — check current session status
router.get('/me', (req: Request, res: Response) => {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ authenticated: false, error: 'Not authenticated' });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    clearSessionCookie(req, res);
    res.status(401).json({ authenticated: false, error: 'Session expired' });
    return;
  }

  res.json({
    authenticated: true,
    user: { email: payload.sub },
  });
});

export default router;
