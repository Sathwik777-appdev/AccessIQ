import { z } from 'zod';
import { isObviouslyPrivateHost } from '@accessiq/scanner';

/**
 * Fast synchronous URL check used in request validation. The scanner also
 * performs a DNS-resolving check (assertPublicUrl) right before navigation,
 * which catches hostnames that resolve to private addresses.
 */
export function validatePublicUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    if (url.username || url.password) {
      return false;
    }
    if (process.env.ALLOW_PRIVATE_URLS === 'true') {
      return true;
    }
    return !isObviouslyPrivateHost(url.hostname);
  } catch {
    return false;
  }
}

export const publicUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL is too long')
  .url()
  .refine(validatePublicUrl, {
    message: 'URL must be public and use http/https protocols',
  });
