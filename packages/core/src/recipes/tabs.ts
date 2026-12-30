/*
 * Tabs look and behaviour, shared by every framework layer: the classes of each part (tab bar, tab
 * list, tab box, tab button, ink bar / sliding background, add / remove buttons, panels), the ink bar's position with an
 * `indicator`, the tab that the arrow / Home / End keys move to, and the tab that becomes active when
 * the active one is closed. The React and Web Components tabs both draw from this, so they look and
 * behave the same.
 */
import { cx } from '../cx.ts';

export type TabsType = 'pills' | 'line' | 'card' | 'editable-card' | 'segmented';
export type TabPosition = 'top' | 'left' | 'right' | 'bottom';
export type TabsSize = 'large' | 'middle' | 'small';
export interface TabKeyItem {
  key: string;
  disabled?: boolean;
}
/** A mark on a tab for its panel's content: errors in it, or changes not saved yet. */
export type TabStatus = 'error' | 'dirty';
/** Which ends of a scrolling tab strip have tabs out of view. */
export interface TabsOverflow {
  start: boolean;
  end: boolean;
}
/** The active tab's measured box (the ink bar's position and size). */
export interface TabsInkBox {
  left?: number;
  width?: number;
  top?: number;
  height?: number;
}
/** Shortens the ink bar: a fixed length or one worked out from the tab's, and where it sits. */
export interface TabsIndicator {
  size?: number | ((full: number) => number);
  align?: 'start' | 'center' | 'end';
}

const SIZES: Record<TabsSize, string> = {
  small: 'px-3 py-1.5 text-sm',
  middle: 'px-4 py-2.5 text-sm',
  large: 'px-4 py-3 text-base',
};
// pills / segmented: tighter, since the background (not a line) marks the active tab
const BOX_SIZES: Record<TabsSize, string> = {
  small: 'px-2.5 py-1 text-sm',
  middle: 'px-3 py-1.5 text-sm',
  large: 'px-4 py-2 text-base',
};

// the active segmented tab: a raised white box (drawn by the tab itself, or by the thumb)
const SEGMENTED_ACTIVE = 'bg-surface shadow-sm ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10';

/** Classes of the fixed inner parts. */
export const TABS_PARTS = {
  // 24 px: the smallest target size for a pointer
  remove: 'mr-1.5 flex size-6 cursor-pointer items-center justify-center rounded text-ink/65 dark:text-ink-dark/65 hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:hover:bg-white/10',
  removeIcon: 'size-3',
  addIcon: 'size-4',
  panel: 'outline-none',
  /** the dot of a tab with a status (errors / unsaved changes) */
  status: 'size-1.5 shrink-0 rounded-full',
  statusError: 'bg-danger',
  statusDirty: 'bg-warning',
  scrollIcon: 'size-4',
};

/** The status dot of a tab. */
export const tabsStatusClass = (status: TabStatus): string => cx(TABS_PARTS.status, status === 'error' ? TABS_PARTS.statusError : TABS_PARTS.statusDirty);

/**
 * What the type means for the look.
 */
export function tabsMode(
  type: TabsType,
  tabPosition: TabPosition
): { vertical: boolean; card: boolean; pills: boolean; segmented: boolean; noInk: boolean; thumb: boolean } {
  const card = type === 'card' || type === 'editable-card';
  const pills = type === 'pills';
  const segmented = type === 'segmented';
  // only the line type has an ink bar; pills / segmented have a background (thumb) that slides to the
  // active tab instead; card tabs mark the active tab themselves
  return { vertical: tabPosition === 'left' || tabPosition === 'right', card, pills, segmented, noInk: card || pills || segmented, thumb: pills || segmented };
}

export const tabsRootClass = (vertical: boolean): string => cx('flex', vertical ? 'flex-row' : 'flex-col');

// The bar's line is an inset shadow: it is painted under the tabs, so the active card tab simply covers it.
const BAR_LINE: Record<TabPosition, string> = {
  top: 'shadow-[inset_0_-1px_0_var(--color-line)] dark:shadow-[inset_0_-1px_0_var(--color-line-dark)]',
  bottom: 'shadow-[inset_0_1px_0_var(--color-line)] dark:shadow-[inset_0_1px_0_var(--color-line-dark)]',
  left: 'shadow-[inset_-1px_0_0_var(--color-line)] dark:shadow-[inset_-1px_0_0_var(--color-line-dark)]',
  right: 'shadow-[inset_1px_0_0_var(--color-line)] dark:shadow-[inset_1px_0_0_var(--color-line-dark)]',
};
// Card tabs draw every side except the one facing the panel.
const CARD_SIDES: Record<TabPosition, string> = { top: 'border-t border-x', bottom: 'border-b border-x', left: 'border-l border-y', right: 'border-r border-y' };

/**
 * The tab bar (nav part).
 */
export function tabsNavClass({ type, tabPosition }: { type: TabsType; tabPosition: TabPosition }): string {
  const { vertical, pills, segmented } = tabsMode(type, tabPosition);
  return cx('flex shrink-0', vertical ? 'flex-col' : 'items-center', !pills && !segmented && BAR_LINE[tabPosition]);
}

/**
 * Extra content on one side of the tab bar.
 */
export const tabsExtraClass = (side: 'left' | 'right', vertical: boolean): string => (side === 'left' ? cx('shrink-0', vertical ? 'pb-2' : 'pr-3') : cx('shrink-0', vertical ? 'pt-2' : 'ml-auto pl-3'));

/**
 * The tab list (role="tablist").
 */
export function tabsListClass({ type, tabPosition, centered = false }: { type: TabsType; tabPosition: TabPosition; centered?: boolean }): string {
  const { vertical, card, pills, segmented } = tabsMode(type, tabPosition);
  return cx(
    'relative isolate flex min-w-0',
    vertical ? 'flex-col overflow-y-auto' : cx(segmented ? 'max-w-full' : 'flex-1 self-stretch', 'overflow-x-auto [scrollbar-width:none]'),
    pills && 'gap-1',
    segmented && 'gap-0.5 rounded-lg bg-page p-1 dark:bg-white/5',
    // "safe" centering: when the tabs overflow they start at the left edge and stay scrollable
    centered && !vertical && 'justify-center-safe',
    card && !vertical && 'gap-0.5',
    card && vertical && 'gap-0.5'
  );
}

/**
 * The box around one tab and its close button (item part).
 */
export function tabsItemClass({ type, tabPosition, active }: { type: TabsType; tabPosition: TabPosition; active: boolean }): string {
  const { card } = tabsMode(type, tabPosition);
  return cx(
    'relative flex shrink-0 items-center',
    card &&
      cx(
        'rounded-t-md border-line dark:border-line-dark',
        // inactive tabs draw all four sides; the active one leaves its panel side open
        active ? CARD_SIDES[tabPosition] : 'border',
        tabPosition === 'bottom' && 'rounded-t-none rounded-b-md',
        tabPosition === 'left' && 'rounded-t-none rounded-l-md',
        tabPosition === 'right' && 'rounded-t-none rounded-r-md',
        active ? 'z-10 bg-surface dark:bg-surface-dark' : 'bg-page dark:bg-page-dark'
      )
  );
}

/**
 * The tab button (tab part). thumbReady: pills / segmented draw the active background with the sliding
 * thumb (tabsThumbClass), so the active tab leaves out its own; before the thumb is measured (first
 * paint, or indicator false) the tab keeps it.
 */
export function tabsTabClass({
  type,
  size = 'middle',
  active,
  closable = false,
  thumbReady = false,
}: {
  type: TabsType;
  size?: TabsSize;
  active: boolean;
  closable?: boolean;
  thumbReady?: boolean;
}): string {
  const pills = type === 'pills';
  const segmented = type === 'segmented';
  return cx(
    'flex cursor-pointer items-center gap-2 whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 [&_svg]:size-4',
    pills || segmented ? cx(BOX_SIZES[size] ?? BOX_SIZES.middle, 'rounded-md') : (SIZES[size] ?? SIZES.middle),
    closable && 'pr-1',
    pills
      ? active
        ? cx('font-medium text-primary-strong dark:text-primary-light', !thumbReady && 'bg-primary/10 dark:bg-primary/20')
        : 'text-ink/70 hover:bg-black/5 hover:text-ink dark:text-ink-dark/70 dark:hover:bg-white/10 dark:hover:text-ink-dark'
      : segmented
        ? active
          ? cx('font-medium text-ink dark:text-ink-dark', !thumbReady && SEGMENTED_ACTIVE)
          : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
        : active
          ? 'text-primary dark:text-primary-light'
          : 'text-ink/80 hover:text-primary dark:hover:text-primary-light dark:text-ink-dark/80'
  );
}

/**
 * The ink bar of the line type (indicator part).
 */
export function tabsIndicatorClass(tabPosition: TabPosition): string {
  const vertical = tabPosition === 'left' || tabPosition === 'right';
  return cx(
    'pointer-events-none absolute bg-primary transition-all duration-300 motion-reduce:transition-none',
    vertical ? cx('w-0.5', tabPosition === 'left' ? 'right-0' : 'left-0') : cx('h-0.5', tabPosition === 'bottom' ? 'top-0' : 'bottom-0')
  );
}

/**
 * The sliding background of the pills / segmented types (indicator part): it sits behind the tabs and
 * moves to the active tab's measured box.
 */
export function tabsThumbClass(type: TabsType): string {
  return cx(
    'pointer-events-none absolute -z-10 rounded-md transition-[left,top,width,height] duration-300 ease-out motion-reduce:transition-none',
    type === 'segmented' ? SEGMENTED_ACTIVE : 'bg-primary/10 dark:bg-primary/20'
  );
}

/**
 * The + button of the editable-card type (add part).
 */
export const tabsAddClass = (vertical: boolean): string =>
  cx(
    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-page text-ink/65 dark:text-ink-dark/65 hover:text-primary dark:hover:text-primary-light dark:border-line-dark dark:bg-page-dark',
    vertical ? 'mt-1' : 'ml-1'
  );

/**
 * The holder of the panels (panels part).
 */
export function tabsPanelsClass(tabPosition: TabPosition): string {
  const vertical = tabPosition === 'left' || tabPosition === 'right';
  return cx('min-w-0 flex-1', vertical ? (tabPosition === 'left' ? 'pl-6' : 'pr-6') : tabPosition === 'bottom' ? 'pb-4' : 'pt-4');
}

/**
 * The ink bar's box: the active tab's measured box, shortened by `indicator` { size, align }.
 */
export function tabsInkStyle(ink: TabsInkBox | null, indicator: false | TabsIndicator | undefined, vertical: boolean): TabsInkBox | null {
  if (!ink || !indicator || indicator.size == null) return ink;
  const dim = vertical ? 'height' : 'width';
  const pos = vertical ? 'top' : 'left';
  const full = ink[dim] as number;
  const len = Math.min(full, typeof indicator.size === 'function' ? indicator.size(full) : indicator.size);
  const off = indicator.align === 'start' ? 0 : indicator.align === 'end' ? full - len : (full - len) / 2;
  return { [pos]: (ink[pos] as number) + off, [dim]: len };
}

/**
 * The tab a key moves to (arrows wrap around, Home / End jump), skipping disabled tabs; undefined
 * for other keys.
 * @param key  KeyboardEvent.key
 */
export function tabsKeyTarget<T extends TabKeyItem>(items: T[], activeKey: string | undefined, key: string): T | undefined {
  const enabled = items.filter((i) => !i.disabled);
  const idx = enabled.findIndex((i) => i.key === activeKey);
  const next = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[key];
  if (next) return enabled[(idx + next + enabled.length) % enabled.length];
  if (key === 'Home') return enabled[0];
  if (key === 'End') return enabled.at(-1);
  return undefined;
}

/**
 * Whether tab `item` of a Tabs of `type` can be closed (it has a × and the Delete key closes it).
 */
export const tabsClosable = (type: TabsType, item: { closable?: boolean } | undefined): boolean => type === 'editable-card' && !!item && item.closable !== false;

/**
 * Which ends of the tab strip have tabs out of view (works for right-to-left strips too, where
 * scrollLeft is negative).
 */
export function tabsOverflow(list: HTMLElement | null | undefined, vertical: boolean): TabsOverflow {
  if (!list) return { start: false, end: false };
  const pos = Math.abs(vertical ? list.scrollTop : list.scrollLeft);
  const view = vertical ? list.clientHeight : list.clientWidth;
  const full = vertical ? list.scrollHeight : list.scrollWidth;
  // a strip squeezed to no width at all still has tabs out of view: calling that "fits" would hide the arrows, give
  // the strip its width back and show them again, without end (a strip with display: none has no content size either)
  if (full - view < 2) return { start: false, end: false };
  return { start: pos > 1, end: pos + view < full - 1 };
}

/** Whether two overflow states are the same. */
export const tabsOverflowSame = (a: TabsOverflow, b: TabsOverflow): boolean => a.start === b.start && a.end === b.end;

/**
 * Scrolls the tab strip one step (80 % of its visible length) toward its start (-1) or end (1).
 */
export function tabsScrollBy(list: HTMLElement | null | undefined, dir: -1 | 1, vertical: boolean): void {
  if (!list) return;
  const step = Math.max(40, Math.round((vertical ? list.clientHeight : list.clientWidth) * 0.8)) * dir;
  if (vertical) list.scrollTop += step;
  else list.scrollLeft += step;
}

/**
 * Brings tab `el` into view inside the tab strip only (scrollIntoView would also scroll the page).
 */
export function tabsScrollIntoList(list: HTMLElement | null | undefined, el: HTMLElement | null | undefined, vertical: boolean): void {
  if (!list || !el) return;
  const a = el.getBoundingClientRect();
  const b = list.getBoundingClientRect();
  if (vertical) {
    if (a.top < b.top) list.scrollTop -= b.top - a.top;
    else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
  } else if (a.left < b.left) list.scrollLeft -= b.left - a.left;
  else if (a.right > b.right) list.scrollLeft += a.right - b.right;
}

// fades the edge of the tab strip that has tabs out of view
const FADE = {
  x: {
    start: '[mask-image:linear-gradient(to_right,transparent,black_24px)]',
    end: '[mask-image:linear-gradient(to_left,transparent,black_24px)]',
    both: '[mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]',
  },
  y: {
    start: '[mask-image:linear-gradient(to_bottom,transparent,black_24px)]',
    end: '[mask-image:linear-gradient(to_top,transparent,black_24px)]',
    both: '[mask-image:linear-gradient(to_bottom,transparent,black_24px,black_calc(100%-24px),transparent)]',
  },
};

/**
 * Class that fades the ends of the tab strip that have tabs out of view; '' when all tabs fit.
 */
export function tabsFadeClass(overflow: TabsOverflow, vertical: boolean): string {
  const f = FADE[vertical ? 'y' : 'x'];
  return overflow.start && overflow.end ? f.both : overflow.start ? f.start : overflow.end ? f.end : '';
}

/**
 * The scroll buttons at the ends of a tab strip whose tabs do not fit (scroll part). They are for the
 * pointer only: the arrow keys already reach every tab.
 */
export const tabsScrollClass = (vertical: boolean): string =>
  cx(
    'flex shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 hover:bg-black/5 hover:text-ink disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
    vertical ? 'h-6 w-full' : 'size-8'
  );

/**
 * The tab that becomes active when tab `key` is closed: its enabled neighbour (next, else previous).
 */
export function tabsNeighbour<T extends TabKeyItem>(items: T[], key: string): T | undefined {
  const enabled = items.filter((i) => !i.disabled || i.key === key);
  const idx = enabled.findIndex((i) => i.key === key);
  return enabled[idx + 1] ?? enabled[idx - 1];
}
