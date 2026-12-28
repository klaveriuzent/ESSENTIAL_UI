/*
 * CodeBlock: the look shared by the React component and <eui-code-block>.
 * Two variants: dark (a dark panel in both page themes, the usual look for code) and light (the page
 * surface; it turns dark with dark mode). Token colors are checked for at least 4.5:1 on their panel.
 */
import { cx } from '../cx.ts';
import type { CodeTokenType } from '../CodeBlock/highlight.ts';

export type CodeBlockVariant = 'dark' | 'light';
/** Parts (classNames / styles keys; data-slot="code-block-<part>"). */
export type CodeBlockPart = 'root' | 'header' | 'title' | 'tabs' | 'tab' | 'indicator' | 'copy' | 'body' | 'line' | 'lineNumber' | 'status';

const DARK_TOKENS: Record<CodeTokenType, string> = {
  plain: '',
  comment: 'text-slate-400 italic',
  string: 'text-green-300',
  keyword: 'text-violet-300',
  number: 'text-orange-300',
  tag: 'text-sky-300',
  attr: 'text-amber-200',
  function: 'text-blue-300',
};

// strings and numbers use the 800 shades: the 700 ones drop under 4.5:1 on a highlighted line
const LIGHT_TOKENS: Record<CodeTokenType, string> = {
  plain: '',
  comment: 'text-gray-600 italic dark:text-slate-400',
  string: 'text-green-800 dark:text-green-300',
  keyword: 'text-violet-700 dark:text-violet-300',
  number: 'text-orange-800 dark:text-orange-300',
  tag: 'text-sky-700 dark:text-sky-300',
  attr: 'text-yellow-800 dark:text-amber-200',
  function: 'text-blue-700 dark:text-blue-300',
};

/** Class of a token. */
export const codeTokenClass = (type: CodeTokenType, variant: CodeBlockVariant = 'dark'): string => (variant === 'light' ? LIGHT_TOKENS : DARK_TOKENS)[type] ?? '';

export const codeBlockRootClass = (variant: CodeBlockVariant = 'dark'): string =>
  cx(
    'relative overflow-hidden rounded-lg border text-left',
    variant === 'light' ? 'border-line bg-page text-ink dark:border-line-dark dark:bg-[#111827] dark:text-gray-100' : 'border-white/10 bg-[#111827] text-gray-100'
  );

export const codeBlockHeaderClass = (variant: CodeBlockVariant = 'dark'): string =>
  cx('flex min-h-10 items-center gap-2 border-b pr-1 pl-2', variant === 'light' ? 'border-line dark:border-white/10' : 'border-white/10');

export const codeBlockTitleClass = (variant: CodeBlockVariant = 'dark'): string =>
  cx('min-w-0 px-2 py-1 font-mono text-xs [overflow-wrap:anywhere]', variant === 'light' ? 'text-ink/75 dark:text-gray-300' : 'text-gray-300');

export const CODE_BLOCK_TABS = 'relative flex min-w-0 flex-1 self-stretch overflow-x-auto';

/**
 * A language tab; the active one has a line under it. inkReady: the line is drawn by the sliding
 * indicator (codeBlockIndicatorClass), so the tab leaves out its own; before the indicator is measured
 * the tab keeps it.
 */
export const codeBlockTabClass = ({ active, variant = 'dark', inkReady = false }: { active: boolean; variant?: CodeBlockVariant; inkReady?: boolean }): string =>
  cx(
    'relative flex shrink-0 cursor-pointer items-center px-3 text-xs font-medium whitespace-nowrap transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
    !inkReady && 'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full',
    active
      ? cx(
          !inkReady && (variant === 'light' ? 'after:bg-primary dark:after:bg-primary-light' : 'after:bg-primary-light'),
          variant === 'light' ? 'text-primary-strong dark:text-primary-light' : 'text-white'
        )
      : variant === 'light'
        ? 'text-ink/70 hover:text-ink dark:text-gray-400 dark:hover:text-gray-100'
        : 'text-gray-400 hover:text-gray-100'
  );

/** Inset of the active line from each side of its tab (px), as the tab's own line (after:inset-x-2). */
export const CODE_BLOCK_INK_INSET = 8;

/**
 * The line under the active tab as one element that slides to the picked tab (indicator part); left /
 * width come from the tab's offsetLeft / offsetWidth, less CODE_BLOCK_INK_INSET on each side.
 */
export const codeBlockIndicatorClass = (variant: CodeBlockVariant = 'dark'): string =>
  cx(
    'pointer-events-none absolute bottom-0 h-0.5 rounded-full transition-[left,width] duration-300 ease-out motion-reduce:transition-none',
    variant === 'light' ? 'bg-primary dark:bg-primary-light' : 'bg-primary-light'
  );

/** The copy button: in the header, or in the top-right corner when there is no header. 44 px on touch screens. */
export const codeBlockCopyClass = ({ floating, variant = 'dark' }: { floating: boolean; variant?: CodeBlockVariant }): string =>
  cx(
    'inline-flex size-8 shrink-0 cursor-pointer pointer-coarse:size-11 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-4',
    floating ? 'absolute top-1.5 right-1.5 z-[1]' : 'ml-auto',
    variant === 'light'
      ? cx('text-ink/70 hover:bg-black/5 hover:text-ink dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white', floating && 'bg-page/80 dark:bg-[#111827]/80')
      : cx('text-gray-400 hover:bg-white/10 hover:text-white', floating && 'bg-[#111827]/80')
  );

/**
 * The scrolling code area. `floating`: room on the right for the corner copy button. `wrap`: true always
 * wraps long lines, false never does, undefined wraps them on narrow screens (under 640 px) only.
 * The focus ring is drawn inside, so the rounded box around it does not cut it off.
 */
export const codeBlockBodyClass = ({ wrap, floating, variant = 'dark' }: { wrap?: boolean; floating: boolean; variant?: CodeBlockVariant }): string =>
  cx(
    'm-0 overflow-auto rounded-[7px] py-3 font-mono text-[13px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-inset',
    variant === 'light' ? 'focus-visible:ring-primary dark:focus-visible:ring-primary-light' : 'focus-visible:ring-primary-light',
    wrap === true ? 'whitespace-pre-wrap break-words' : wrap === false ? 'whitespace-pre' : 'whitespace-pre max-sm:whitespace-pre-wrap max-sm:break-words',
    floating && 'pr-10 pointer-coarse:pr-13'
  );

/** The block holding the lines: as wide as the longest line, so highlighted lines fill the width when scrolled. */
export const codeBlockCodeClass = (wrap?: boolean): string => cx('grid min-w-full', wrap === false ? 'w-max' : wrap === undefined && 'w-max max-sm:w-auto');

/** The text of a highlighted line sits in a <mark> (screen readers can tell it apart); it keeps the line's look. */
export const CODE_BLOCK_MARK = 'min-w-0 bg-transparent text-inherit';

/** The live message after a copy: hidden for "copied", shown under the code when the copy failed (it stays until the next copy or tab). */
export const codeBlockStatusClass = ({ failed, variant = 'dark' }: { failed: boolean; variant?: CodeBlockVariant }): string =>
  failed
    ? cx(
        'flex items-start gap-2 border-t px-3 py-2 text-xs [&_svg]:mt-px [&_svg]:size-4 [&_svg]:shrink-0',
        variant === 'light' ? 'border-line text-red-700 dark:border-white/10 dark:text-red-300' : 'border-white/10 text-red-300'
      )
    : 'sr-only';

/** Whether the code area overflows (so it needs a tab stop to scroll by keyboard). Not laid out yet: true. */
export const codeBlockScrollable = (el: { clientWidth: number; clientHeight: number; scrollWidth: number; scrollHeight: number } | null | undefined): boolean =>
  !el || el.clientWidth === 0 || el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;

/** One line; highlighted lines get a tinted background and a bar on the left. */
export const codeBlockLineClass = ({ highlighted, variant = 'dark' }: { highlighted: boolean; variant?: CodeBlockVariant }): string =>
  cx(
    'flex min-h-[1lh] border-l-2 pr-4 pl-[14px]',
    highlighted ? (variant === 'light' ? 'border-primary bg-primary/10 dark:border-primary-light dark:bg-white/10' : 'border-primary-light bg-white/10') : 'border-transparent'
  );

/** The line number: not selected with the code. */
export const codeBlockLineNumberClass = (variant: CodeBlockVariant = 'dark'): string =>
  cx('mr-4 shrink-0 text-right select-none', variant === 'light' ? 'text-gray-600 dark:text-gray-400' : 'text-gray-400');

/** Width of the line-number column for the last number. */
export const codeBlockNumberWidth = (last: number): string => `${Math.max(2, String(last).length)}ch`;

/**
 * Copies text to the clipboard. Uses the Clipboard API, or a hidden textarea where that is missing or
 * refused (plain http, some embedded browsers). Resolves to whether it worked.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the textarea
  }
  if (typeof document === 'undefined') return false;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-1000px';
  area.style.opacity = '0';
  document.body.appendChild(area);
  const focused = document.activeElement as HTMLElement | null;
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  focused?.focus?.();
  return ok;
}
