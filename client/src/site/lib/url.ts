/** Normalises what people paste ("example.com", "www.x.in/page") into a scannable https URL. */
export function normaliseScanUrl(input: string): { url: string } | { error: string } {
  const raw = input.trim();
  if (!raw) return { error: 'Paste a website link to scan.' };
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { error: 'That doesn’t look like a web address. Try something like example.com.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Only http and https websites can be scanned.' };
  }
  const host = parsed.hostname;
  if (!host.includes('.') || host.endsWith('.')) {
    return { error: 'Enter a full domain, such as example.com.' };
  }
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
    return { error: 'Private and local addresses can’t be scanned. Use a public website.' };
  }
  return { url: parsed.toString() };
}
