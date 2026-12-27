import { Request, Response, NextFunction } from 'express';
import { extractBearerToken, verifyAccessToken, type AuthUser } from '../lib/supabase-auth';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/** Requires a valid Supabase access token; sets req.user. */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = await verifyAccessToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.user = user;
  next();
}
