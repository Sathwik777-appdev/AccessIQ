/**
 * Deterministic SAMPLE data. Nothing here is the result of scanning a real website:
 * pages, findings and markup are generated from a seed so the workspace can be explored
 * before the crawler service is connected. Every screen that shows it labels it as sample data.
 */
import { RULES, ruleInScope } from './rules';
import type { Finding, PageResult, Rule, ScanConfig, SiteScan } from './types';

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

/** Site map the sample crawler "discovers", in breadth-first order. */
const SITE_MAP: { path: string; title: string; depth: number; weight: number }[] = [
  { path: '/', title: 'Home', depth: 0, weight: 1.2 },
  { path: '/shop', title: 'Shop all', depth: 1, weight: 1.3 },
  { path: '/about', title: 'About us', depth: 1, weight: 0.7 },
  { path: '/journal', title: 'Journal', depth: 1, weight: 0.9 },
  { path: '/help', title: 'Help centre', depth: 1, weight: 0.8 },
  { path: '/contact', title: 'Contact', depth: 1, weight: 1.1 },
  { path: '/account/sign-in', title: 'Sign in', depth: 1, weight: 1.2 },
  { path: '/shop/jackets', title: 'Jackets', depth: 2, weight: 1.2 },
  { path: '/shop/tents', title: 'Tents', depth: 2, weight: 1.1 },
  { path: '/shop/jackets/storm-shell', title: 'Storm Shell jacket', depth: 3, weight: 1.4 },
  { path: '/shop/tents/ridge-2', title: 'Ridge 2 tent', depth: 3, weight: 1.3 },
  { path: '/journal/packing-light', title: 'Packing light: a field guide', depth: 2, weight: 0.8 },
  { path: '/journal/winter-layering', title: 'Winter layering explained', depth: 2, weight: 0.8 },
  { path: '/help/returns', title: 'Returns & exchanges', depth: 2, weight: 0.7 },
  { path: '/help/shipping', title: 'Shipping', depth: 2, weight: 0.7 },
  { path: '/help/size-guide', title: 'Size guide', depth: 2, weight: 1 },
  { path: '/careers', title: 'Careers', depth: 1, weight: 0.6 },
  { path: '/stores', title: 'Store locator', depth: 1, weight: 1.1 },
  { path: '/checkout/basket', title: 'Basket', depth: 2, weight: 1.3 },
  { path: '/checkout/delivery', title: 'Checkout — delivery', depth: 3, weight: 1.4 },
  { path: '/privacy', title: 'Privacy policy', depth: 1, weight: 0.5 },
  { path: '/terms', title: 'Terms of sale', depth: 1, weight: 0.5 },
  { path: '/journal/trail-repairs', title: 'Trail repairs you can do', depth: 2, weight: 0.8 },
  { path: '/shop/footwear', title: 'Footwear', depth: 2, weight: 1.1 },
  { path: '/shop/footwear/scree-mid', title: 'Scree Mid boot', depth: 3, weight: 1.3 },
];

/** How likely each rule is to appear on a page, and how many elements it typically hits. */
const PREVALENCE: Record<string, { p: number; max: number }> = {
  'image-alt': { p: 0.55, max: 9 },
  'color-contrast': { p: 0.8, max: 14 },
  'color-contrast-enhanced': { p: 0.9, max: 22 },
  'link-in-text-block': { p: 0.3, max: 4 },
  label: { p: 0.35, max: 3 },
  'select-name': { p: 0.18, max: 2 },
  'button-name': { p: 0.4, max: 4 },
  'autocomplete-valid': { p: 0.2, max: 3 },
  'link-name': { p: 0.6, max: 6 },
  'target-size': { p: 0.5, max: 8 },
  'scrollable-region-focusable': { p: 0.15, max: 2 },
  'html-has-lang': { p: 0.08, max: 1 },
  'document-title': { p: 0.06, max: 1 },
  'meta-viewport': { p: 0.12, max: 1 },
  list: { p: 0.25, max: 3 },
  'frame-title': { p: 0.15, max: 2 },
  'aria-hidden-focus': { p: 0.3, max: 3 },
  'aria-allowed-attr': { p: 0.15, max: 2 },
  'heading-order': { p: 0.45, max: 2 },
  region: { p: 0.5, max: 5 },
  'landmark-one-main': { p: 0.1, max: 1 },
  'empty-heading': { p: 0.2, max: 2 },
  'image-redundant-alt': { p: 0.25, max: 3 },
};

const slug = (path: string) => (path === '/' ? 'home' : path.split('/').filter(Boolean).pop()!);

const OCCURRENCE: Record<string, (r: Rand, path: string, i: number) => { selector: string; html: string }> = {
  'image-alt': (r, p, i) => {
    const img = pick(r, ['hero', 'lifestyle', 'product', 'banner', 'thumb', 'team']);
    return { selector: `.${img}-media > img:nth-child(${i + 1})`, html: `<img src="/media/${slug(p)}-${img}-${i + 1}.webp" width="640" height="480">` };
  },
  'color-contrast': (r, _p, i) => {
    const el = pick(r, [
      ['.price-note', '<p class="price-note">Prices include VAT</p>', '2.6:1'],
      ['.card-meta', '<span class="card-meta">4 colours</span>', '3.1:1'],
      ['.footer-legal', '<small class="footer-legal">© Northwind Outfitters</small>', '2.9:1'],
      ['.badge-sale', '<span class="badge-sale">Sale</span>', '3.4:1'],
      ['.input-hint', '<p class="input-hint">We’ll never share your email</p>', '2.8:1'],
    ] as const);
    return { selector: `${el[0]}:nth-of-type(${i + 1})`, html: `${el[1]} <!-- contrast ${el[2]} -->` };
  },
  'color-contrast-enhanced': (r, _p, i) => ({ selector: `.body-copy p:nth-child(${i + 1})`, html: `<p class="body-copy">${pick(r, ['Built for wet weather.', 'Lifetime repairs included.', 'Designed in the Lake District.'])}</p> <!-- contrast 5.4:1 -->` }),
  'link-in-text-block': (_r, p, i) => ({ selector: `article p:nth-of-type(${i + 2}) > a`, html: `<a href="/help/${slug(p)}" class="inline-link">read the guide</a>` }),
  label: (r, _p, i) => {
    const f = pick(r, [['email', 'Email address'], ['search', 'Search products'], ['postcode', 'Postcode'], ['qty', '1']] as const);
    return { selector: `input[name="${f[0]}"]${i ? `:nth-of-type(${i + 1})` : ''}`, html: `<input type="text" name="${f[0]}" placeholder="${f[1]}">` };
  },
  'select-name': (r) => {
    const n = pick(r, ['size', 'colour', 'sort', 'country']);
    return { selector: `select[name="${n}"]`, html: `<select name="${n}" class="select">…</select>` };
  },
  'button-name': (r, _p, i) => {
    const b = pick(r, ['wishlist', 'close', 'next', 'prev', 'cart']);
    return { selector: `button.icon-${b}${i ? `:nth-of-type(${i + 1})` : ''}`, html: `<button class="icon-${b}" type="button"><svg viewBox="0 0 24 24">…</svg></button>` };
  },
  'autocomplete-valid': (r) => {
    const f = pick(r, [['zip', 'zipcode'], ['phone', 'phone-number'], ['fname', 'firstname']] as const);
    return { selector: `input[name="${f[0]}"]`, html: `<input type="text" name="${f[0]}" autocomplete="${f[1]}">` };
  },
  'link-name': (r, _p, i) => {
    const n = pick(r, ['instagram', 'youtube', 'facebook', 'logo', 'basket']);
    return { selector: `a.social-${n}${i ? `:nth-of-type(${i + 1})` : ''}`, html: `<a href="#" class="social-${n}"><i class="icon-${n}"></i></a>` };
  },
  'target-size': (r, _p, i) => {
    const t = pick(r, [['.pagination a', '<a href="?page=2">2</a>'], ['.swatch', '<button class="swatch" style="width:16px;height:16px"></button>'], ['.breadcrumb a', '<a href="/shop">Shop</a>']] as const);
    return { selector: `${t[0]}:nth-child(${i + 1})`, html: t[1] };
  },
  'scrollable-region-focusable': () => ({ selector: '.table-scroll', html: '<div class="table-scroll" style="overflow-x:auto">…</div>' }),
  'html-has-lang': () => ({ selector: 'html', html: '<html class="no-js">' }),
  'document-title': () => ({ selector: 'head > title', html: '<title></title>' }),
  'meta-viewport': () => ({ selector: 'meta[name="viewport"]', html: '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">' }),
  list: (_r, _p, i) => ({ selector: `ul.features:nth-of-type(${i + 1})`, html: '<ul class="features"><div class="feature">Free returns</div>…</ul>' }),
  'frame-title': (r) => ({ selector: 'iframe', html: pick(r, ['<iframe src="https://www.youtube-nocookie.com/embed/…" width="560"></iframe>', '<iframe src="https://maps.example/embed?…"></iframe>']) }),
  'aria-hidden-focus': (_r, _p, i) => ({ selector: `.mega-menu[aria-hidden="true"] a:nth-child(${i + 1})`, html: '<div class="mega-menu" aria-hidden="true"><a href="/shop/new">New in</a>…</div>' }),
  'aria-allowed-attr': () => ({ selector: 'a.toggle-remember', html: '<a href="#" class="toggle-remember" aria-checked="true">Remember me</a>' }),
  'heading-order': (_r, p) => ({ selector: `main h4:first-of-type`, html: `<h4 class="section-kicker">${p === '/' ? 'Made to last' : 'You might also like'}</h4>` }),
  region: (r, _p, i) => ({ selector: `body > div:nth-child(${i + 2})`, html: pick(r, ['<div class="promo-bar">Free shipping over $50</div>', '<div class="cookie-banner">…</div>', '<div class="chat-widget">…</div>']) }),
  'landmark-one-main': () => ({ selector: 'html', html: '<div id="content" class="page">…</div>' }),
  'empty-heading': (_r, _p, i) => ({ selector: `.card:nth-child(${i + 1}) h3`, html: '<h3 class="card-title"></h3>' }),
  'image-redundant-alt': (r, _p, i) => {
    const w = pick(r, ['Tents', 'Jackets', 'Footwear']);
    return { selector: `.category-tile:nth-child(${i + 1}) img`, html: `<a href="/shop/${w.toLowerCase()}"><img src="${w.toLowerCase()}.jpg" alt="${w}"> ${w}</a>` };
  },
};

/**
 * Generate a sample site scan.
 * @param quality 0 (many issues) … 1 (few issues): lets sample history show improvement over time.
 */
export function generateSampleScan(config: ScanConfig, opts: { id: string; startedAt: string; quality: number; seed?: number }): SiteScan {
  const host = new URL(config.url).hostname;
  const origin = new URL(config.url).origin;
  const r = rng(opts.seed ?? hashString(`${host}|${opts.id}`));
  const rules = RULES.filter((rule) => ruleInScope(rule, config.standard, config.includeBestPractices));

  const count = config.scope === 'page' ? 1 : Math.min(config.maxPages, SITE_MAP.length);
  const map = config.scope === 'page' ? [{ ...SITE_MAP[0], path: new URL(config.url).pathname || '/', title: 'Scanned page' }] : SITE_MAP.filter((p) => p.depth <= config.maxDepth).slice(0, count);

  const pages: PageResult[] = map.map((m, i) => ({
    id: `p${i + 1}`,
    url: `${origin}${m.path === '/' ? '/' : m.path}`,
    path: m.path,
    title: m.title,
    depth: m.depth,
    loadMs: Math.round(700 + r() * 2600),
    elementsTested: Math.round(180 + r() * 900 * m.weight),
  }));

  // Some issues come from shared templates (header/footer) and recur on every page
  const sitewide = new Set(rules.filter(() => r() < 0.22 * (1 - opts.quality)).map((x) => x.id));

  const findings: Finding[] = [];
  let n = 0;
  pages.forEach((page, pi) => {
    const weight = map[pi].weight;
    rules.forEach((rule: Rule) => {
      const prev = PREVALENCE[rule.id] ?? { p: 0.2, max: 2 };
      const chance = sitewide.has(rule.id) ? 0.95 : prev.p * weight * (1.05 - opts.quality * 0.85);
      if (r() > chance) return;
      const occurrences = Math.max(1, Math.round(r() * prev.max * (1.1 - opts.quality * 0.7)));
      for (let k = 0; k < occurrences; k++) {
        const o = OCCURRENCE[rule.id](r, page.path, k);
        findings.push({ id: `f${++n}`, ruleId: rule.id, pageId: page.id, selector: o.selector, html: o.html });
      }
    });
  });

  return {
    id: opts.id,
    host,
    rootUrl: config.url,
    startedAt: opts.startedAt,
    durationMs: pages.reduce((s, p) => s + p.loadMs, 0) + pages.length * 900,
    config,
    pages,
    findings,
    source: 'sample',
  };
}

export const SAMPLE_HOST = 'northwind-outfitters.example';
const SAMPLE_CONFIG: ScanConfig = {
  url: `https://${SAMPLE_HOST}/`,
  scope: 'site',
  maxPages: 16,
  maxDepth: 3,
  standard: 'wcag22aa',
  viewport: 'desktop',
  includeBestPractices: true,
};

/** Fixed sample history: five monthly scans of a fictional store, improving over time. */
export const SAMPLE_HISTORY: SiteScan[] = [
  { at: '2026-08-04T09:12:00Z', q: 0.05 },
  { at: '2026-09-01T09:05:00Z', q: 0.22 },
  { at: '2026-10-06T08:58:00Z', q: 0.38 },
  { at: '2026-11-03T09:20:00Z', q: 0.5 },
  { at: '2026-12-08T09:02:00Z', q: 0.66 },
].map((s, i) => generateSampleScan(SAMPLE_CONFIG, { id: `sample-${i + 1}`, startedAt: s.at, quality: s.q, seed: 9001 + i }));
