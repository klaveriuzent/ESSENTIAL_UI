/*
 * Tag look, shared by every framework layer: tagLook(props) gives the root classes and inline style
 * (only for a custom CSS color), tagDotLook(color) the dot of variant="dot", checkableTagLook(props)
 * the root of a checkable tag, TAG_PARTS the classes of the inner parts. The React and Web Components
 * tags both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';
import { NAMED_SOLID_COLORS, SOLID_COLORS, textOn } from '../colors.ts';

const NEUTRAL = ['border-line dark:border-line-dark', 'bg-page text-ink/85 dark:bg-page-dark dark:text-ink-dark/85'];

/** The look of a tag. */
export type TagVariant = 'filled' | 'outlined' | 'solid' | 'dot';

/** Preset colors as [border color, background + text]: status names, theme colors and a few named colors . */
export const TAG_COLORS = {
  default: NEUTRAL,
  // status
  success: ['border-success/30', 'bg-success/10 text-success-strong dark:text-success-light'],
  processing: ['border-primary/30', 'bg-primary/10 text-primary-strong dark:text-primary-light'],
  error: ['border-danger/30', 'bg-danger/10 text-danger-strong dark:text-danger-light'],
  warning: ['border-warning/50', 'bg-warning/15 text-amber-700 dark:text-warning'],
  // theme
  primary: ['border-primary/30', 'bg-primary/10 text-primary-strong dark:text-primary-light'],
  secondary: ['border-secondary/30', 'bg-secondary/10 text-secondary-strong dark:text-secondary-light dark:text-ink-dark/75'],
  danger: ['border-danger/30', 'bg-danger/10 text-danger-strong dark:text-danger-light'],
  info: ['border-info/40', 'bg-info/10 text-cyan-700 dark:text-info'],
  // named
  blue: ['border-blue-200 dark:border-blue-500/30', 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'],
  cyan: ['border-cyan-200 dark:border-cyan-500/30', 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'],
  green: ['border-green-200 dark:border-green-500/30', 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300'],
  geekblue: ['border-indigo-200 dark:border-indigo-500/30', 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'],
  lime: ['border-lime-300 dark:border-lime-500/30', 'bg-lime-50 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300'],
  yellow: ['border-yellow-300 dark:border-yellow-500/30', 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300'],
  gold: ['border-amber-200 dark:border-amber-500/30', 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'],
  orange: ['border-orange-200 dark:border-orange-500/30', 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'],
  volcano: ['border-orange-300 dark:border-orange-600/30', 'bg-orange-50 text-orange-800 dark:bg-orange-600/15 dark:text-orange-300'],
  red: ['border-red-200 dark:border-red-500/30', 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'],
  magenta: ['border-pink-200 dark:border-pink-500/30', 'bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300'],
  purple: ['border-purple-200 dark:border-purple-500/30', 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'],
  gray: NEUTRAL,
};

// solid look: status names map onto the theme colors
const SOLID_ALIAS: Partial<Record<string, string>> = { processing: 'primary', error: 'danger', default: 'secondary', gray: 'secondary' };
// the color tables looked up by any name (an unknown one gives undefined)
const PRESET_BY_NAME: Partial<Record<string, string[]>> = TAG_COLORS;
const SOLID_BY_NAME: Partial<Record<string, string>> = SOLID_COLORS;
const NAMED_BY_NAME: Partial<Record<string, string>> = NAMED_SOLID_COLORS;
const solidOf = (color: string): string | undefined => {
  const k = SOLID_ALIAS[color] ?? color;
  return SOLID_BY_NAME[k] ?? NAMED_BY_NAME[k];
};

// corner rounding is added per `shape`, so a className rounded-* replaces it cleanly
const base = 'inline-flex h-[22px] max-w-full items-center text-xs leading-5 whitespace-nowrap align-middle [&_svg]:size-3 [&_svg]:shrink-0';

/** Classes of the inner parts (icon, label, close button). */
export const TAG_PARTS = {
  icon: 'inline-flex shrink-0 items-center',
  label: 'min-w-0 truncate',
  // the × stays 12 px, but an invisible box around it makes the click area 24 x 24 px
  close:
    'relative -me-0.5 flex cursor-pointer items-center rounded-sm outline-none transition-colors after:absolute after:-inset-1.5 after:content-[""] hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-white/15',
};

export interface TagLookOptions {
  /** preset name or any CSS color */
  color?: string;
  variant?: TagVariant;
  /** older prop (true = outlined); variant wins */
  bordered?: boolean;
  shape?: 'default' | 'round';
}

/**
 * Root classes and inline style of a tag.
 */
export function tagLook({ color = 'default', variant: variantProp, bordered, shape = 'default' }: TagLookOptions = {}): {
  className: string;
  style: Record<string, string> | undefined;
  variant: TagVariant;
} {
  const variant = variantProp ?? (bordered ? 'outlined' : 'filled');
  const preset = PRESET_BY_NAME[color];
  const solid = solidOf(color);
  const className = cx(
    base,
    shape === 'round' ? 'rounded-full' : 'rounded-sm',
    'border',
    // padding per look (a dot tag has no box); kept out of `base` so classes never conflict
    variant === 'dot' ? 'gap-1.5' : 'gap-1 px-[7px]',
    variant === 'dot'
      ? 'border-transparent text-ink/85 dark:text-ink-dark/85'
      : variant === 'solid'
        ? cx('border-transparent', solid)
        : preset && cx(variant === 'outlined' ? preset[0] : 'border-transparent', preset[1])
  );
  // any CSS color: full color background with readable text
  const style = variant === 'dot' || (preset && (variant !== 'solid' || solid)) ? undefined : { background: color, borderColor: color, color: textOn(color) };
  return { className, style, variant };
}

/**
 * The dot of variant="dot".
 */
export function tagDotLook(color = 'default'): { className: string; style: Record<string, string> | undefined } {
  const solid = solidOf(color);
  return { className: cx('size-1.5 shrink-0 rounded-full', solid?.split(' ')[0]), style: solid ? undefined : { background: color } };
}

/**
 * Root classes of a checkable tag.
 */
export function checkableTagLook({ checked = false, shape = 'default' }: { checked?: boolean; shape?: 'default' | 'round' } = {}): string {
  return cx(
    base,
    shape === 'round' ? 'rounded-full' : 'rounded-sm',
    'gap-1 px-[7px]',
    'cursor-pointer border border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-surface-dark',
    checked ? 'bg-primary text-white' : 'text-ink/85 hover:text-primary dark:hover:text-primary-light dark:text-ink-dark/85'
  );
}
