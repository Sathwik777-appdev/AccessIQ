import crypto from 'crypto';
import type { Request, Response } from 'express';

export const SESSION_COOKIE_NAME = 'accessiq_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

// Authorized account (AUTH_EMAIL defaults to contact@yugnext-ai.com). The password hash and the
// cookie-signing secret have no built-in fallback: both must come from the environment.
const DEFAULT_AUTHORIZED_EMAIL = 'contact@yugnext-ai.com';
const MIN_SECRET_LENGTH = 32;
const SCRYPT_HASH_PATTERN = /^[0-9a-f]{16,}:[0-9a-f]{64,}$/i;

export function getAuthorizedEmail(): string {
  return (process.env.AUTH_EMAIL || DEFAULT_AUTHORIZED_EMAIL).trim().toLowerCase();
}

/**
 * Throws if AUTH_PASSWORD_HASH or AUTH_SECRET is missing or malformed.
 * Called at startup so a misconfigured server fails fast instead of running without working sign-in.
 */
export function assertAuthConfig(): void {
  const problems: string[] = [];
  const hash = process.env.AUTH_PASSWORD_HASH?.trim();
  if (!hash) problems.push('AUTH_PASSWORD_HASH is not set (generate one with `npm run hash-password -w server`).');
  else if (!SCRYPT_HASH_PATTERN.test(hash)) problems.push('AUTH_PASSWORD_HASH must be an scrypt hash in salt:hex form.');
  const secret = process.env.AUTH_SECRET;
  if (!secret) problems.push('AUTH_SECRET is not set (generate one with `openssl rand -hex 32`).');
  else if (secret.length < MIN_SECRET_LENGTH) problems.push(`AUTH_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  if (problems.length) throw new Error(`Auth is not configured:\n  - ${problems.join('\n  - ')}`);
}

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) throw new Error('AUTH_SECRET is not configured');
  return secret;
}

function getPasswordHash(): string {
  const hash = process.env.AUTH_PASSWORD_HASH?.trim();
  if (!hash) throw new Error('AUTH_PASSWORD_HASH is not configured');
  return hash;
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScryptHash(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, expected.length);
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

/**
 * Verifies credentials strictly against the single authorized account.
 * Runs password verification even when email doesn't match to avoid timing leaks.
 */
export function verifyAuthorizedCredentials(email: string, password: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  const emailMatches = timingSafeEqualStrings(normalizedEmail, getAuthorizedEmail());

  const passwordMatches = verifyScryptHash(password, getPasswordHash());

  return emailMatches && passwordMatches;
}

export interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
}

export function createSessionToken(email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: email.trim().toLowerCase(),
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || typeof payload.exp !== 'number' || payload.exp <= now) {
      return null;
    }

    // Only the currently authorized account is permitted
    if (!timingSafeEqualStrings(payload.sub, getAuthorizedEmail())) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function extractSessionToken(req: Request): string | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function isSecureRequest(req: Request): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https'
  );
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'lax',
    path: '/',
  });
}
