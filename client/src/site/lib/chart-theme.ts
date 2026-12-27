/** Chart constants for the light (white) surface. Severity hexes are validated for separation on white;
 *  orange sits under 3:1, so severity is always shown with text labels and a table view. */
export const CHART = {
  grid: '#E6EBF4',
  axis: '#C9D2E3',
  tick: { fill: '#586684', fontSize: 12 },
  surface: '#FFFFFF',
  primary: '#2563FF',
  primarySoft: '#9DB8FF',
  empty: '#EEF2F9',
  cursor: 'rgba(37, 99, 255, 0.06)',
} as const;
