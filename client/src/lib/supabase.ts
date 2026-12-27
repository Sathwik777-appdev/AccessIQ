/**
 * Supabase Auth for sign-in. Only the auth client is used (all data goes through the AccessIQ API),
 * and it's loaded in its own chunk so it doesn't weigh on the first paint of the marketing site.
 * The project URL and publishable (anon) key are public by design: tables have Row Level Security
 * enabled, and the API checks every request's access token.
 */
import type { GoTrueClient } from '@supabase/auth-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** False when the build has no Supabase settings (e.g. a static preview): sign-in is then unavailable. */
export const authConfigured = Boolean(url && key);

export const AUTH_NOT_CONFIGURED =
  'Sign-in isn’t configured for this deployment (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing).';

/*
 * Supabase sends people back from email links with the result in the URL hash: a session on
 * success, or error_description when the link is invalid or expired. The auth client clears the
 * hash while it starts up, so read it now, when this module first loads with the app.
 */
const initialHash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '');

/** The error Supabase put in the URL of the email link that opened this page, if any. */
export function authLinkError(): string | null {
  const params = new URLSearchParams(initialHash);
  const description = params.get('error_description') ?? params.get('error');
  return description ? description.replace(/\+/g, ' ') : null;
}

let client: Promise<GoTrueClient> | null = null;

/** The shared auth client, created on first use. Rejects when auth isn't configured. */
export function getAuth(): Promise<GoTrueClient> {
  if (!url || !key) return Promise.reject(new Error(AUTH_NOT_CONFIGURED));
  client ??= import('@supabase/auth-js').then(({ GoTrueClient }) => {
    // same storage key supabase-js uses, so sessions carry over if the full SDK is adopted later
    const ref = new URL(url).hostname.split('.')[0];
    // New publishable keys (sb_publishable_…) aren't JWTs and are rejected as a Bearer token, so they
    // go only in the apikey header. Legacy anon keys are JWTs and are also sent as Authorization.
    const isJwt = key.split('.').length === 3;
    return new GoTrueClient({
      url: `${url}/auth/v1`,
      headers: isJwt ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key },
      storageKey: `sb-${ref}-auth-token`,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    });
  });
  return client;
}

/** Current access token, refreshed by the auth client when it's close to expiry. */
export async function getAccessToken(): Promise<string | null> {
  if (!authConfigured) return null;
  const { data } = await (await getAuth()).getSession();
  return data.session?.access_token ?? null;
}
