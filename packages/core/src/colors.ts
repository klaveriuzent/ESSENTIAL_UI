/** Solid background + readable text for each theme color (badges, stat tiles, ...). */
export const SOLID_COLORS = {
  primary: 'bg-primary text-white',
  secondary: 'bg-secondary text-white',
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-ink',
  info: 'bg-info text-ink',
};

/**
 * Preset color names as solid fills (Badge, solid Tag). Tag uses its own lighter tints otherwise.
 * The same shades as Ribbon, so the small text keeps at least 4.5:1 contrast (tests/core/badge.test.js checks it).
 */
export const NAMED_SOLID_COLORS = {
  blue: 'bg-blue-600 text-white',
  geekblue: 'bg-indigo-600 text-white',
  cyan: 'bg-cyan-700 text-white',
  green: 'bg-green-700 text-white',
  lime: 'bg-lime-400 text-ink',
  yellow: 'bg-yellow-400 text-ink',
  gold: 'bg-amber-400 text-ink',
  orange: 'bg-orange-700 text-white',
  volcano: 'bg-red-700 text-white',
  red: 'bg-red-600 text-white',
  magenta: 'bg-pink-700 text-white',
  purple: 'bg-purple-600 text-white',
  gray: 'bg-gray-600 text-white',
};

/**
 * Text color that stays readable on a custom background. Only hex colors can be measured here;
 * anything else (rgb(), names) keeps white text.
 */
export function textOn(background: unknown): '#fff' | '#212529' {
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(String(background).trim());
  if (!m) return '#fff';
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // perceived brightness (ITU-R BT.601); light backgrounds get dark text
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#212529' : '#fff';
}
