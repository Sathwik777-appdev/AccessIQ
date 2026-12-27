/** WCAG 2.x relative luminance and contrast ratio helpers. */

export function parseHex(input: string): [number, number, number] | null {
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number | null {
  const fg = parseHex(foreground);
  const bg = parseHex(background);
  if (!fg || !bg) return null;
  const [darker, lighter] = [luminance(fg), luminance(bg)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Truncates (never rounds up) so a 4.499 ratio is not reported as passing 4.5. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}

export const WCAG_THRESHOLDS = [
  { id: 'aa-normal', label: 'AA · body text', min: 4.5 },
  { id: 'aa-large', label: 'AA · large text', min: 3 },
  { id: 'aaa-normal', label: 'AAA · body text', min: 7 },
  { id: 'aa-ui', label: 'AA · UI components', min: 3 },
] as const;
