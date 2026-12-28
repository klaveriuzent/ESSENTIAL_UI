/*
 * CommandPalette: the look shared by every framework layer. A search box in a dialog near the top of
 * the screen with a list of commands under it, grouped, with their shortcuts and a hint row at the bottom.
 */
import { cx } from '../cx.ts';

/** Parts (classNames / styles keys; data-slot="command-palette-<part>"). */
export type CommandPalettePart = 'root' | 'mask' | 'panel' | 'search' | 'input' | 'list' | 'group' | 'groupTitle' | 'item' | 'icon' | 'label' | 'description' | 'shortcut' | 'empty' | 'error' | 'footer';

export const COMMAND_PALETTE_MASK = 'fixed inset-0 bg-black/45 transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none';

export function commandPalettePanelClass(visible: boolean): string {
  return cx(
    'relative mx-auto mt-[12vh] flex max-h-[min(70vh,36rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-line bg-surface text-sm text-ink shadow-2xl dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
    'transition-[opacity,scale] duration-150 starting:scale-[.98] starting:opacity-0 motion-reduce:transition-none',
    !visible && 'scale-[.98] opacity-0'
  );
}

export const COMMAND_PALETTE_SEARCH = 'flex items-center gap-2 border-b border-line px-4 dark:border-line-dark [:where(&)>svg]:size-4 [:where(&)>svg]:shrink-0 [:where(&)>svg]:text-ink/50 dark:[:where(&)>svg]:text-ink-dark/50';
export const COMMAND_PALETTE_INPUT = 'h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink/65 dark:text-ink-dark dark:placeholder:text-ink-dark/65';
export const COMMAND_PALETTE_LIST = 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-2';
export const COMMAND_PALETTE_GROUP = 'not-first:mt-2';
export const COMMAND_PALETTE_GROUP_TITLE = 'px-2 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-ink/60 uppercase dark:text-ink-dark/60';

export function commandPaletteItemClass({ active = false, disabled = false }: { active?: boolean; disabled?: boolean } = {}): string {
  return cx(
    'flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 select-none',
    disabled ? 'cursor-not-allowed text-ink/40 dark:text-ink-dark/40' : active && 'bg-primary/10 text-ink dark:bg-primary/20 dark:text-ink-dark'
  );
}

/** The icon in a tinted square tile (the kit's signature look). */
export function commandPaletteIconClass(active = false): string {
  return cx(
    'flex size-7 shrink-0 items-center justify-center rounded-md [:where(&)_svg]:size-4',
    active ? 'bg-primary/15 text-primary-strong dark:bg-primary/25 dark:text-primary-light' : 'bg-black/[.05] text-ink/70 dark:bg-white/[.08] dark:text-ink-dark/70'
  );
}

export const COMMAND_PALETTE_TEXT = 'min-w-0 flex-1';
// one line with an ellipsis; on a narrow screen up to two lines, so long names stay readable
export const COMMAND_PALETTE_LABEL = 'block truncate max-sm:line-clamp-2 max-sm:break-words max-sm:whitespace-normal';
export const COMMAND_PALETTE_DESCRIPTION = 'block truncate text-xs text-ink/60 max-sm:line-clamp-2 max-sm:break-words max-sm:whitespace-normal dark:text-ink-dark/60';
export const COMMAND_PALETTE_SHORTCUT = 'ms-auto flex shrink-0 items-center gap-1';
export const COMMAND_PALETTE_KBD =
  'inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 border-line bg-page px-1 font-sans text-[11px] text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70';
export const COMMAND_PALETTE_MARK = 'rounded-sm bg-transparent font-semibold text-primary-strong dark:text-primary-light';
export const COMMAND_PALETTE_EMPTY = 'px-3 py-8 text-center text-ink/60 dark:text-ink-dark/60';
/** The hint line under the empty text ("Nothing matches ... Try other words."). */
export const COMMAND_PALETTE_EMPTY_HINT = 'mt-1 block text-xs break-words';
/** The search error under the list: the message and a "Try again" button. */
export const COMMAND_PALETTE_ERROR = 'flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-danger dark:border-line-dark dark:text-danger-light';
/** A small text button inside the palette ("Try again", "Clear search"). */
export const COMMAND_PALETTE_LINK_BUTTON =
  'inline-flex min-h-6 items-center rounded px-1.5 font-medium text-primary-strong underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-primary-light';
/** CommandPalette.Trigger: a search-like button that opens the palette, with the shortcut on the right. */
export const COMMAND_PALETTE_TRIGGER =
  'inline-flex h-8 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-sm text-ink/65 transition-colors outline-none hover:border-primary hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/60 dark:hover:text-ink-dark [:where(&)>svg]:size-4 [:where(&)>svg]:shrink-0';
export const COMMAND_PALETTE_TRIGGER_TEXT = 'min-w-0 flex-1 truncate text-start';
export const COMMAND_PALETTE_FOOTER =
  'flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-page/60 px-4 py-2 text-xs text-ink/60 dark:border-line-dark dark:bg-page-dark/60 dark:text-ink-dark/60';
