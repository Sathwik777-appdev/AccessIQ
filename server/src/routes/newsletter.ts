import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validation';
import prisma from '../lib/prisma';

const router = Router();

const subscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many subscription attempts. Please try again in a few minutes.' },
});

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(254),
  source: z.enum(['footer', 'login', 'dashboard']).default('footer'),
  // Honeypot field: real users never fill it in
  company: z.string().max(0).optional().or(z.literal('')),
});

// POST /api/newsletter/subscribe — idempotent opt-in
router.post(
  '/subscribe',
  subscribeLimiter,
  validate(subscribeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, source } = req.body as z.infer<typeof subscribeSchema>;

      const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
      if (existing && !existing.unsubscribedAt) {
        res.json({ subscribed: true, alreadySubscribed: true });
        return;
      }

      await prisma.newsletterSubscriber.upsert({
        where: { email },
        create: { email, source },
        update: { unsubscribedAt: null, source },
      });

      res.status(201).json({ subscribed: true, alreadySubscribed: false });
    } catch (error) {
      next(error);
    }
  },
);

const unsubscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

// POST /api/newsletter/unsubscribe — opt-out (always returns ok to avoid email enumeration)
router.post(
  '/unsubscribe',
  subscribeLimiter,
  validate(unsubscribeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body as z.infer<typeof unsubscribeSchema>;
      await prisma.newsletterSubscriber.updateMany({
        where: { email, unsubscribedAt: null },
        data: { unsubscribedAt: new Date() },
      });
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
