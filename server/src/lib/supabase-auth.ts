/**
 * Verifies Supabase Auth access tokens sent as `Authorization: Bearer <token>`.
 *
 * Projects using Supabase's JWT signing keys (the default for new projects) are verified against the
 * project's public JWKS. Projects still on the legacy shared secret need SUPABASE_JWT_SECRET.
 */
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify, type JWTPayload } from 'jose';
import type { Request } from 'express';

export interface AuthUser {
  /** auth.users.id */
  id: string;
  email: string | null;
}

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function supabaseUrl(): string {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  if (!url) throw new Error('SUPABASE_URL is not configured');
  return url;
}

/** Throws at startup if Supabase auth isn't configured, so the server never runs without sign-in. */
export function assertAuthConfig(): void {
  const url = process.env.SUPABASE_URL?.trim();
  if (!url)
    throw new Error(
      'Auth is not configured: set SUPABASE_URL (Supabase dashboard → Project Settings → API).',
    );
  try {
    new URL(url);
  } catch {
    throw new Error('Auth is not configured: SUPABASE_URL is not a valid URL.');
  }
}

export async function verifyAccessToken(token: string): Promise<AuthUser | null> {
  try {
    const base = supabaseUrl();
    const { alg } = decodeProtectedHeader(token);
    const options = { issuer: `${base}/auth/v1`, audience: 'authenticated' };
    let payload: JWTPayload;
    if (alg === 'HS256') {
      const secret = process.env.SUPABASE_JWT_SECRET;
      if (!secret) return null; // legacy-secret tokens can't be checked without the secret
      ({ payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
        ...options,
        algorithms: ['HS256'],
      }));
    } else {
      jwks ??= createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`));
      ({ payload } = await jwtVerify(token, jwks, { ...options, algorithms: ['ES256', 'RS256'] }));
    }
    if (typeof payload.sub !== 'string' || !payload.sub || payload.role !== 'authenticated')
      return null;
    return { id: payload.sub, email: typeof payload.email === 'string' ? payload.email : null };
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7).trim() || null : null;
}
