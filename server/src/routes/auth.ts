/**
 * Sign-in, sign-up and sign-out happen in the browser with Supabase Auth.
 * This route only lets the client confirm the API accepts its session.
 */
import { Router, Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// GET /api/auth/me — the user the bearer token belongs to
router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ authenticated: true, user: { id: req.user!.id, email: req.user!.email } });
});

export default router;
