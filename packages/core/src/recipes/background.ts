/*
 * Background: the look shared by the React component and <eui-background>.
 * Everything is plain CSS (gradients, masks, one inline SVG noise tile): no canvas, no images to load.
 * Layers: root (isolates the stacking; does not clip, so focus rings and popups of the children stay whole)
 * > layer (clips with the root's corners, holds the fade mask) > paint (the pattern or the colors; the
 * moving part), then an optional grain layer and an optional scrim (a dark veil for light text). The
 * children sit above. In forced colors and in print the decorative layers are hidden.
 */
import { cx } from '../cx.ts';

/** The kinds of background. */
export type BackgroundVariant = 'dots' | 'grid' | 'lines' | 'plus' | 'waves' | 'stars' | 'gradient' | 'spotlight' | 'mesh' | 'aurora';
/** Where the background fades out. */
export type BackgroundFade = 'none' | 'top' | 'bottom' | 'edges' | 'center';
/** Parts (classNames / styles keys; data-slot="background-<part>"). */
export type BackgroundPart = 'root' | 'layer' | 'paint' | 'grain' | 'scrim';

export const BACKGROUND_VARIANTS: readonly BackgroundVariant[] = ['dots', 'grid', 'lines', 'plus', 'waves', 'stars', 'gradient', 'spotlight', 'mesh', 'aurora'];
export const BACKGROUND_FADES: readonly BackgroundFade[] = ['none', 'top', 'bottom', 'edges', 'center'];

export interface BackgroundOptions {
  /** @default 'dots' */
  variant?: BackgroundVariant;
  /** Theme names (primary, info, ...), preset names (blue, purple, ...) or CSS colors. */
  colors?: readonly string[];
  /** Pattern spacing in px (dots, grid, lines, plus, waves, stars). @default 20 (lines 12, plus 24, stars 240) */
  size?: number;
  /** Strength of the whole background, 0 to 1. */
  opacity?: number;
  /** @default 'none' */
  fade?: BackgroundFade;
  /** Fine noise over the colors: true or a strength 0 to 1. */
  grain?: boolean | number;
  /** Slow movement (stars, gradient, spotlight, mesh, aurora). Stops when the OS asks for reduced motion. */
  animated?: boolean;
  /** Holds the movement where it is (animation-play-state), so a page can offer a pause button; resuming goes on from there. */
  paused?: boolean;
  /** A dark veil above the colors so light text stays readable: true (0.4) or a strength 0 to 1. Not faded. */
  scrim?: boolean | number;
  /** Speed of the movement; 2 = twice as fast. @default 1 */
  speed?: number;
  /** Direction in degrees (gradient, lines). @default 135 (lines 45) */
  angle?: number;
}

export interface BackgroundPartLook {
  className: string;
  style: Record<string, string>;
}

export interface BackgroundLook {
  root: string;
  layer: BackgroundPartLook;
  paint: BackgroundPartLook;
  /** Null when there is no grain. */
  grain: BackgroundPartLook | null;
  /** Null when there is no scrim. */
  scrim: BackgroundPartLook | null;
}

const THEME = new Set(['primary', 'secondary', 'success', 'info', 'warning', 'danger']);

/** Preset names as fixed colors (the same hues Badge and Tag use). */
const PRESETS: Record<string, string> = {
  blue: '#3b82f6',
  geekblue: '#6366f1',
  cyan: '#06b6d4',
  green: '#22c55e',
  lime: '#84cc16',
  yellow: '#facc15',
  gold: '#f59e0b',
  orange: '#f97316',
  volcano: '#ea580c',
  red: '#ef4444',
  magenta: '#ec4899',
  purple: '#a855f7',
  gray: '#6b7280',
};

/**
 * A color for use inside a CSS value, or null when it is not one. Theme names become their CSS
 * variable, preset names their hex. Anything else must look like a color: letters, digits, #, spaces,
 * and the characters of rgb() / hsl() / oklch() / color-mix() / var(); `url(`, `image(`, quotes,
 * semicolons and braces are refused, so a color from outside cannot load a file or add CSS.
 */
export function backgroundColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (!v || v.length > 80) return null;
  if (THEME.has(v)) return `var(--color-${v})`;
  if (PRESETS[v]) return PRESETS[v];
  if (!/^[#\w\s(),.%/+-]+$/.test(v) || /url|image|expression|attr\s*\(/i.test(v)) return null;
  // parentheses must pair up, so a value cannot close the function it is put in
  let depth = 0;
  for (const ch of v) {
    if (ch === '(') depth++;
    else if (ch === ')' && --depth < 0) return null;
  }
  return depth === 0 ? v : null;
}

const DEFAULT_COLORS: Record<'gradient' | 'spotlight' | 'mesh' | 'aurora', string[]> = {
  gradient: ['primary', 'info'],
  spotlight: ['primary'],
  mesh: ['primary', 'info', 'purple', 'success'],
  aurora: ['primary', 'info', 'purple'],
};

/** Spots of mesh and aurora: [x %, y %, reach %]. */
const SPOTS: [number, number, number][] = [
  [12, 18, 55],
  [88, 12, 50],
  [78, 88, 55],
  [18, 85, 50],
  [50, 50, 45],
  [55, 5, 40],
];

const FADE_MASKS: Record<Exclude<BackgroundFade, 'none'>, string> = {
  top: 'linear-gradient(to bottom, transparent, #000 70%)',
  bottom: 'linear-gradient(to top, transparent, #000 70%)',
  edges: 'radial-gradient(ellipse at center, #000 30%, transparent 75%)',
  center: 'radial-gradient(ellipse at center, transparent 15%, #000 70%)',
};

/** An inline SVG as a CSS url() (a fixed shape, used as a mask so the color can be any CSS color). */
const svgUrl = (svg: string): string => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const PLUS = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M12 8.5v7M8.5 12h7' stroke='#000' stroke-width='1.25' stroke-linecap='round' fill='none'/></svg>");
const WAVES = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 12'><path d='M0 6C5 2 15 2 20 6S35 10 40 6' stroke='#000' stroke-width='1' fill='none'/></svg>");

/** Stars in one tile: [x %, y %, radius px]; fixed, so the server and the browser draw the same sky. Two sets twinkle in turn. */
const STARS_A: [number, number, number][] = [
  [8, 12, 1],
  [37, 29, 1.3],
  [64, 15, 1.1],
  [91, 33, 1.4],
  [45, 48, 0.8],
  [86, 88, 1],
  [19, 58, 1.2],
];
const STARS_B: [number, number, number][] = [
  [23, 67, 0.9],
  [52, 84, 1.2],
  [78, 52, 0.8],
  [15, 91, 1],
  [70, 76, 1.3],
  [31, 5, 0.9],
  [96, 6, 1.1],
];
const starField = (stars: [number, number, number][], color: string): string =>
  stars.map(([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, ${color} 0 ${r}px, transparent ${r + 0.6}px)`).join(', ');

/** Fine noise as an inline SVG: no request leaves the page. */
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Strength of a boolean / number option: true = the default, a number is clamped to 0..1, anything else 0. */
const strengthOf = (v: unknown, whenTrue: number): number => (v === true ? whenTrue : typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 1) : 0);

// The layers clip themselves with the root's corners; the root does not clip, so the children's focus
// rings, popups and zoomed text are not cut off. Hidden in forced colors (the system colors take over)
// and in print (decoration only).
const DECOR = 'pointer-events-none absolute inset-0 -z-10 rounded-[inherit] forced-colors:hidden print:hidden';
export const BACKGROUND_PARTS = {
  root: 'relative isolate',
  layer: `${DECOR} overflow-hidden`,
  grain: `${DECOR} mix-blend-soft-light dark:mix-blend-overlay`,
  scrim: `${DECOR} bg-black`,
  /** Added to the paint when paused: the movement holds (paint, ::before, ::after). */
  paused: 'background-paused',
};

/** The classes and styles of every part for the given options. */
export function backgroundLook(options: BackgroundOptions = {}): BackgroundLook {
  const variant: BackgroundVariant = BACKGROUND_VARIANTS.includes(options.variant as BackgroundVariant) ? (options.variant as BackgroundVariant) : 'dots';
  const fade: BackgroundFade = BACKGROUND_FADES.includes(options.fade as BackgroundFade) ? (options.fade as BackgroundFade) : 'none';
  const pattern = variant === 'dots' || variant === 'grid' || variant === 'lines' || variant === 'plus' || variant === 'waves';
  const given = (options.colors ?? []).map(backgroundColor).filter((c): c is string => c !== null);
  const speed = clamp(num(options.speed, 1), 0.1, 10);
  const animated = !!options.animated && !pattern;
  const paused = animated && !!options.paused;
  const duration = (seconds: number): string => `${(seconds / speed).toFixed(2)}s`;

  const layerStyle: Record<string, string> = {};
  if (fade !== 'none') {
    layerStyle.maskImage = FADE_MASKS[fade];
    layerStyle.WebkitMaskImage = FADE_MASKS[fade];
  }

  const paint: BackgroundPartLook = { className: 'absolute inset-0', style: {} };
  let opacity: number;

  if (pattern) {
    // no color given: a faint ink line that follows dark mode
    const color = given[0] ?? 'currentColor';
    if (!given.length) paint.className = cx(paint.className, variant === 'dots' || variant === 'plus' ? 'text-ink/30 dark:text-ink-dark/30' : 'text-ink/15 dark:text-ink-dark/20');
    const size = clamp(num(options.size, variant === 'lines' ? 12 : variant === 'plus' ? 24 : 20), 4, 400);
    if (variant === 'dots') {
      const r = Math.max(1, Math.round(size / 16));
      paint.style.backgroundImage = `radial-gradient(circle, ${color} ${r}px, transparent ${r + 0.5}px)`;
      paint.style.backgroundSize = `${size}px ${size}px`;
      paint.style.backgroundPosition = `${size / 2}px ${size / 2}px`;
    } else if (variant === 'grid') {
      paint.style.backgroundImage = `linear-gradient(to right, ${color} 1px, transparent 1px), linear-gradient(to bottom, ${color} 1px, transparent 1px)`;
      paint.style.backgroundSize = `${size}px ${size}px`;
    } else if (variant === 'lines') {
      const angle = num(options.angle, 45);
      paint.style.backgroundImage = `repeating-linear-gradient(${angle}deg, ${color} 0 1px, transparent 1px ${size}px)`;
    } else {
      // plus / waves: the color fills the box and a fixed SVG shape cuts the pattern out of it
      const tile = variant === 'plus' ? `${size}px ${size}px` : `${size * 2}px ${Math.round(size * 0.6)}px`;
      const shape = variant === 'plus' ? PLUS : WAVES;
      Object.assign(paint.style, { backgroundColor: color, maskImage: shape, WebkitMaskImage: shape, maskSize: tile, WebkitMaskSize: tile, maskRepeat: 'repeat', WebkitMaskRepeat: 'repeat' });
    }
    opacity = num(options.opacity, given.length ? 0.5 : 1);
  } else if (variant === 'stars') {
    const color = given[0] ?? 'currentColor';
    const size = clamp(num(options.size, 240), 40, 800);
    paint.className = cx(paint.className, 'background-stars', animated && 'background-twinkle', !given.length && 'text-ink/50 dark:text-white/80');
    paint.style['--background-stars-a'] = starField(STARS_A, color);
    paint.style['--background-stars-b'] = starField(STARS_B, color);
    paint.style['--background-stars-size'] = `${size}px ${size}px`;
    if (animated) paint.style['--background-twinkle'] = duration(4);
    opacity = num(options.opacity, 1);
  } else {
    const colors = given.length ? given : DEFAULT_COLORS[variant].map((c) => backgroundColor(c) as string);
    if (variant === 'gradient') {
      const angle = num(options.angle, 135);
      paint.style.backgroundImage = `linear-gradient(${angle}deg, ${(colors.length > 1 ? colors : [colors[0], colors[0]]).join(', ')})`;
      if (animated) {
        paint.className = cx(paint.className, 'background-pan');
        paint.style.animationDuration = duration(16);
      }
      opacity = num(options.opacity, 1);
    } else if (variant === 'spotlight') {
      // a wide glow from the top center; a second color makes a brighter core
      const glows = [`radial-gradient(ellipse 70% 60% at 50% 0%, ${colors[0]}, transparent 70%)`];
      if (colors[1]) glows.unshift(`radial-gradient(ellipse 35% 30% at 50% 0%, ${colors[1]}, transparent 70%)`);
      paint.style.backgroundImage = glows.join(', ');
      if (animated) {
        paint.className = cx(paint.className, 'background-breathe');
        paint.style.animationDuration = duration(8);
      }
      opacity = num(options.opacity, 0.45);
    } else {
      const spots = colors.map((c, i) => {
        const [x, y, reach] = SPOTS[i % SPOTS.length];
        return `radial-gradient(circle at ${x}% ${y}%, ${c} 0, transparent ${reach}%)`;
      });
      paint.style.backgroundImage = spots.join(', ');
      if (variant === 'aurora') {
        // larger than the box so the moving, blurred spots never show an edge; the movement only
        // shifts the layer (no rotate / scale), so the blurred picture is drawn once and moved
        paint.className = cx('absolute -inset-1/4 blur-2xl', animated && 'background-aurora');
      } else if (animated) paint.className = cx(paint.className, 'background-pan');
      if (animated) paint.style.animationDuration = duration(variant === 'aurora' ? 20 : 18);
      opacity = num(options.opacity, variant === 'aurora' ? 0.5 : 0.6);
    }
  }
  layerStyle.opacity = String(clamp(opacity, 0, 1));
  if (paused) paint.className = cx(paint.className, BACKGROUND_PARTS.paused);

  const strength = strengthOf(options.grain, 0.35);
  const grain: BackgroundPartLook | null = strength > 0 ? { className: BACKGROUND_PARTS.grain, style: { backgroundImage: NOISE, backgroundSize: '160px 160px', opacity: String(strength) } } : null;
  if (grain && fade !== 'none') {
    grain.style.maskImage = FADE_MASKS[fade];
    grain.style.WebkitMaskImage = FADE_MASKS[fade];
  }

  // the scrim is not faded: the text above it needs the same contrast everywhere
  const veil = strengthOf(options.scrim, 0.4);
  const scrim: BackgroundPartLook | null = veil > 0 ? { className: BACKGROUND_PARTS.scrim, style: { opacity: String(veil) } } : null;

  return { root: BACKGROUND_PARTS.root, layer: { className: BACKGROUND_PARTS.layer, style: layerStyle }, paint, grain, scrim };
}
