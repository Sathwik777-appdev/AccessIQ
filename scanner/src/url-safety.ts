import { lookup } from 'dns/promises';
import net from 'net';
import type { BrowserContext, Page, Response } from 'playwright';

/**
 * SSRF protection helpers shared by every scanner entry point.
 *
 * The scanner drives a real browser against user-supplied URLs, so without
 * these checks anyone could point it at cloud metadata endpoints
 * (169.254.169.254), localhost admin panels or other internal services.
 *
 * Set ALLOW_PRIVATE_URLS=true to disable host checks for local development
 * (e.g. scanning http://localhost:3001/demo/before.html).
 */

function privateUrlsAllowed(): boolean {
  return process.env.ALLOW_PRIVATE_URLS === 'true';
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts;
  return (
    a === 0 || // "this" network
    a === 10 || // private
    a === 127 || // loopback
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local / cloud metadata
    (a === 172 && b >= 16 && b <= 31) || // private
    (a === 192 && b === 0 && parts[2] === 0) || // IETF protocol assignments
    (a === 192 && b === 168) || // private
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    a >= 224 // multicast + reserved + broadcast
  );
}

/** Returns true if the IP literal is loopback, private, link-local, or otherwise non-public. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === '::' || v === '::1') return true;
    // IPv4-mapped (::ffff:1.2.3.4 or ::ffff:7f00:1)
    const mapped = v.match(/^::ffff:(.+)$/);
    if (mapped) {
      const rest = mapped[1];
      if (net.isIPv4(rest)) return isPrivateIPv4(rest);
      const hex = rest.split(':');
      if (hex.length === 2) {
        const hi = parseInt(hex[0], 16);
        const lo = parseInt(hex[1], 16);
        return isPrivateIPv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
      }
      return true;
    }
    return (
      v.startsWith('fc') || v.startsWith('fd') || // unique local
      v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb') || // link-local
      v.startsWith('ff') // multicast
    );
  }
  return true;
}

function stripBrackets(hostname: string): string {
  return hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname;
}

/** Synchronous check for obviously-internal hostnames (no DNS). */
export function isObviouslyPrivateHost(hostname: string): boolean {
  const host = stripBrackets(hostname.toLowerCase()).replace(/\.$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) {
    return true;
  }
  if (net.isIP(host)) return isPrivateIp(host);
  return false;
}

const dnsCache = new Map<string, { ok: boolean; expires: number }>();

/** Resolves the hostname and returns true only if every address is public. */
export async function isPublicHost(hostname: string): Promise<boolean> {
  if (privateUrlsAllowed()) return true;
  const host = stripBrackets(hostname.toLowerCase()).replace(/\.$/, '');
  if (isObviouslyPrivateHost(host)) return false;
  if (net.isIP(host)) return true;

  const cached = dnsCache.get(host);
  if (cached && cached.expires > Date.now()) return cached.ok;

  let ok = false;
  try {
    const addrs = await lookup(host, { all: true, verbatim: true });
    ok = addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
  } catch {
    // Unresolvable: let the browser surface a "not found" error naturally.
    ok = true;
  }
  dnsCache.set(host, { ok, expires: Date.now() + 60_000 });
  if (dnsCache.size > 1000) dnsCache.clear();
  return ok;
}

export interface UrlSafetyOptions {
  /** Permit file:// and data: URLs (only for trusted, operator-controlled targets). */
  allowFileUrls?: boolean;
}

/**
 * Throws if the URL is not safe to load in the scanner browser.
 * Use before any navigation to a user-supplied URL.
 */
export async function assertPublicUrl(url: string, options: UrlSafetyOptions = {}): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Invalid URL');
  }

  if (parsed.protocol === 'file:' || parsed.protocol === 'data:') {
    if (options.allowFileUrls || process.env.ALLOW_FILE_URLS === 'true') return;
    throw new Error(`${parsed.protocol}// URLs are not allowed`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https protocols are allowed');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed');
  }
  if (!(await isPublicHost(parsed.hostname))) {
    throw new Error('Private, loopback and link-local addresses are not allowed');
  }
}

/**
 * Installs a request interceptor on the browser context that aborts any
 * sub-request (XHR, iframe, image, etc.) targeting a private address.
 */
export async function installNetworkGuard(context: BrowserContext, options: UrlSafetyOptions = {}): Promise<void> {
  if (privateUrlsAllowed()) return;
  await context.route('**/*', async (route) => {
    const reqUrl = route.request().url();
    let parsed: URL;
    try {
      parsed = new URL(reqUrl);
    } catch {
      return route.abort('blockedbyclient');
    }
    if (parsed.protocol === 'data:' || parsed.protocol === 'blob:' || parsed.protocol === 'about:') {
      return route.continue();
    }
    if (parsed.protocol === 'file:') {
      return options.allowFileUrls ? route.continue() : route.abort('blockedbyclient');
    }
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return (await isPublicHost(parsed.hostname)) ? route.continue() : route.abort('blockedbyclient');
    }
    return route.abort('blockedbyclient');
  });
}

/**
 * Playwright route handlers are not invoked for redirect hops, so after
 * navigating verify that neither the redirect chain nor the final URL
 * landed on a private host.
 */
export async function assertSafeNavigation(page: Page, response: Response | null, options: UrlSafetyOptions = {}): Promise<void> {
  const urls = new Set<string>([page.url()]);
  let req = response?.request() ?? null;
  while (req) {
    urls.add(req.url());
    req = req.redirectedFrom();
  }
  for (const u of urls) {
    if (u === 'about:blank') continue;
    await assertPublicUrl(u, options);
  }
}
