import { Request, Response, NextFunction } from 'express';
import { extractSessionToken, verifySessionToken } from '../lib/auth';

export interface AuthenticatedRequest extends Request {
  user?: { email: string };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  req.user = { email: payload.sub };
  next();
}
