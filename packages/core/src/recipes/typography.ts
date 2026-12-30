/*
 * Typography: the look shared by every framework layer. Title (h1-h5), Text (inline), Paragraph
 * (block), Link; a type color, text decorations drawn with their own elements (strong, i, u, del, mark,
 * code, kbd), a copy button, and text cut after one or more lines that can open.
 */
import { cx } from '../cx.ts';

/** Text color by meaning. */
export type TypographyType = 'secondary' | 'success' | 'warning' | 'danger';
/** Heading level of a Title. */
export type TitleLevel = 1 | 2 | 3 | 4 | 5;
/** Parts (classNames / styles keys; data-slot="typography-<part>"). */
export type TypographyPart = 'root' | 'content' | 'copy' | 'expand';

export const TYPOGRAPHY_TYPES: readonly TypographyType[] = ['secondary', 'success', 'warning', 'danger'];

/** Text color per type (each with its dark-mode twin). */
export const TYPOGRAPHY_COLORS: Record<TypographyType, string> = {
  secondary: 'text-ink/65 dark:text-ink-dark/65',
  success: 'text-success-strong dark:text-success-light',
  warning: 'text-amber-700 dark:text-warning',
  danger: 'text-danger-strong dark:text-danger-light',
};

const TITLE_SIZE: Record<TitleLevel, string> = {
  1: 'text-3xl leading-tight',
  2: 'text-2xl leading-tight',
  3: 'text-xl leading-snug',
  4: 'text-lg leading-snug',
  5: 'text-base leading-normal',
};

/** A level from 1 to 5 (other values give 1). */
export const titleLevel = (level: unknown): TitleLevel => {
  const n = Math.trunc(Number(level));
  return (n >= 1 && n <= 5 ? n : 1) as TitleLevel;
};

/** The color part: disabled wins over type. */
export function typographyColor(type?: TypographyType | null, disabled?: boolean): string {
  if (disabled) return 'cursor-not-allowed text-ink/40 select-none dark:text-ink-dark/40';
  return (type && TYPOGRAPHY_COLORS[type]) || '';
}

/** Root classes of a Title. */
export const titleClass = (level: TitleLevel, type?: TypographyType | null, disabled?: boolean): string =>
  cx('mt-0 mb-2 font-semibold break-words text-ink dark:text-ink-dark', TITLE_SIZE[level], typographyColor(type, disabled));

/** Root classes of a Text (inline). */
export const textClass = (type?: TypographyType | null, disabled?: boolean): string => cx('break-words', typographyColor(type, disabled));

/** Root classes of a Paragraph (block). */
export const paragraphClass = (type?: TypographyType | null, disabled?: boolean): string =>
  cx('mt-0 mb-4 leading-relaxed break-words', typographyColor(type, disabled));

/** Root classes of a Link. */
export const linkClass = (disabled?: boolean): string =>
  disabled
    ? 'cursor-not-allowed text-ink/40 dark:text-ink-dark/40'
    : // primary-strong: the plain primary is just under 4.5:1 on white and on the page grey
      'cursor-pointer text-primary-strong underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light';

/** The wrapper (Typography): body text that reads well, with room between blocks. */
export const TYPOGRAPHY_ROOT = 'text-ink dark:text-ink-dark';

/** Classes of the decoration elements, by element. */
export const TYPOGRAPHY_DECORATION = {
  strong: 'font-semibold',
  i: 'italic',
  u: 'underline underline-offset-2',
  del: 'line-through',
  mark: 'rounded-sm bg-yellow-200 px-0.5 text-ink dark:bg-yellow-400/30 dark:text-ink-dark',
  code: 'mx-0.5 rounded border border-line bg-page px-1 py-px font-mono text-[0.9em] dark:border-line-dark dark:bg-page-dark',
  kbd: 'mx-0.5 rounded border border-b-2 border-line bg-page px-1 font-mono text-[0.9em] dark:border-line-dark dark:bg-page-dark',
} as const;

/** The elements to wrap the content in, outermost first. */
export function decorationTags(d: {
  code?: boolean;
  keyboard?: boolean;
  mark?: boolean;
  underline?: boolean;
  delete?: boolean;
  strong?: boolean;
  italic?: boolean;
}): (keyof typeof TYPOGRAPHY_DECORATION)[] {
  const tags: (keyof typeof TYPOGRAPHY_DECORATION)[] = [];
  if (d.strong) tags.push('strong');
  if (d.underline) tags.push('u');
  if (d.delete) tags.push('del');
  if (d.code) tags.push('code');
  if (d.keyboard) tags.push('kbd');
  if (d.mark) tags.push('mark');
  if (d.italic) tags.push('i');
  return tags;
}

/** The copy button next to the text: a 24 px target. */
export const TYPOGRAPHY_COPY =
  'ms-0.5 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-primary-strong hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light [:where(&)_svg]:size-3.5';

/** The copy button in a line of text: it does not make the line taller. */
export const TYPOGRAPHY_COPY_INLINE = '-my-1 align-middle';

/** The copy button beside a cut block: exactly as high as the last line, so its icon is centered on that line. */
export const TYPOGRAPHY_COPY_BESIDE_CUT = 'my-[calc((1lh-1.5rem)/2)]';

/** Extra classes of the copy button after copying failed. */
export const TYPOGRAPHY_COPY_FAILED = 'text-danger-strong dark:text-danger-light';

/** The "more" / "less" button of an expandable ellipsis. */
export const TYPOGRAPHY_EXPAND =
  'ms-1 cursor-pointer text-primary-strong hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light';

/** Cut text that shows its full text in a tooltip: reachable with Tab, with a focus ring. */
export const TYPOGRAPHY_CONTENT_FOCUSABLE = 'focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary';

/** Text only screen readers hear (meaning of a type, del, mark); left out when copying. */
export const TYPOGRAPHY_SR_HINT = 'sr-only select-none';

/** How long "Copied" / "Could not copy" stays (ms); it also stays while the button has the pointer or focus. */
export const TYPOGRAPHY_COPY_FEEDBACK_MS = 5000;

/** The longest copied text named in the copy button's label. */
export const COPY_LABEL_MAX = 40;

/** The text named in a copy button's label: spaces folded, cut with "…" when long. */
export function copyLabelText(text: unknown, max: number = COPY_LABEL_MAX): string {
  const s = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, Math.max(1, max - 1)).trimEnd()}…` : s;
}

/** The label of a copy button: "Copy" plus the text it copies. */
export const copyButtonLabel = (copy: string, text: unknown): string => {
  const named = copyLabelText(text);
  return named ? `${copy} ${named}` : copy;
};

/** The types that carry a meaning a screen reader should hear (secondary is only a softer color). */
export const TYPOGRAPHY_LABELED_TYPES: readonly TypographyType[] = ['success', 'warning', 'danger'];

export interface EllipsisOptions {
  /** Lines shown before the cut. */
  rows?: number;
  expandable?: boolean | 'collapsible';
}

/** The number of lines to cut at (at least 1). */
export const ellipsisRows = (rows: unknown): number => {
  const n = Math.trunc(Number(rows));
  return n >= 1 ? n : 1;
};

/**
 * Class and style of the element holding cut text: one line ends with "…" on the same line, more lines
 * are clamped. Undefined when the text is not cut (no ellipsis or opened).
 */
export function ellipsisLook(rows: number, inline: boolean): { className: string; style?: Record<string, string | number> } {
  if (rows <= 1) return { className: cx('truncate', inline ? 'inline-block max-w-full align-bottom' : 'block') };
  return { className: 'overflow-hidden', style: { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: rows } };
}

/** The settings of the ellipsis prop (true = one line, not expandable). */
export function normalizeEllipsis<T extends object>(value: boolean | T | undefined | null): (T & EllipsisOptions) | null {
  if (!value) return null;
  if (value === true) return {} as T & EllipsisOptions;
  return value as T & EllipsisOptions;
}

/** The copy settings (true = copy the text itself). */
export function normalizeCopyable<T extends object>(value: boolean | T | undefined | null): T | null {
  if (!value) return null;
  if (value === true) return {} as T;
  return value;
}
