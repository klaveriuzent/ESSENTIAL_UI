import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEntered, useOverlay, usePresence } from '../../lib/overlay.ts';
import { useComponentLocale, useThemeVars } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { velocityOf } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import { dragHeight, settleSnap, snapHeights, stepSnap } from '@klaveriuzent/essential-ui-core/BottomSheet/sheetUtils.js';
import type { SnapPoint } from '@klaveriuzent/essential-ui-core/BottomSheet/sheetUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react';

export type { SnapPoint };

/** What closed the sheet: a click (×, the mask), the Esc key, or nothing (dragged down). */
export type BottomSheetCloseEvent = MouseEvent<HTMLElement> | KeyboardEvent;

/** Parts of a BottomSheet (classNames / styles keys; data-slot="bottom-sheet-<part>"). */
export type BottomSheetPart = 'root' | 'mask' | 'handle' | 'header' | 'title' | 'close' | 'body' | 'footer';

export interface BottomSheetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<BottomSheetPart> {
  /** Open. @default false */
  open?: boolean;
  /** Downward drag, mask click, the × button, and Esc */
  onClose?: (e?: BottomSheetCloseEvent) => void;
  /** Snap points: share of the height (0.4), a percentage ('60%') or pixels (320). @default [0.5, 0.92] */
  snapPoints?: SnapPoint[];
  /** Snap index it opens at. @default 0 */
  defaultSnap?: number;
  /** Controlled snap index */
  activeSnap?: number;
  /** Called with the new snap index */
  onSnapChange?: (index: number) => void;
  /** Title (draggable) */
  title?: ReactNode;
  /** A bottom part that always shows */
  footer?: ReactNode;
  /** Closes by dragging down, the mask, and Esc. @default true */
  dismissible?: boolean;
  /** Handle on top; also a button (click / up-down arrows) to change point. @default true */
  handle?: boolean;
  /** Dark backdrop. @default true */
  mask?: boolean;
  /** Close on backdrop click. @default true */
  maskClosable?: boolean;
  /** Esc closes it. @default true */
  keyboard?: boolean;
  /** Show the × button. @default true */
  closable?: boolean;
  /** Where it renders: default document.body; false = in place, filling the positioned parent (e.g. a phone frame) */
  getContainer?: false | (() => HTMLElement | null | undefined);
  /** Layer z-index. @default 1000 */
  zIndex?: number;
  /** Texts: close, resize, dialog */
  locale?: ComponentLocaleProp<'BottomSheet'>;
  /** Sheet content */
  children?: ReactNode;
}

/** A drag in progress. */
interface SheetDrag {
  id: number;
  y: number;
  x: number;
  start: number;
  axis: 'y' | null;
  samples: { h: number; t: number }[];
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const DEFAULT_LOCALE = {
  close: 'Close',
  resize: 'Resize sheet',
  dialog: 'Sheet',
};

const REDUCE = '(prefers-reduced-motion: reduce)';

/** Height of the area the sheet lives in: the window, or the parent element when rendered in place. */
function useAreaHeight(rootRef: RefObject<HTMLElement | null>, inline: boolean, active: boolean): number {
  const [h, setH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  useLayoutEffect(() => {
    if (!active) return undefined;
    const measure = () => setH(inline ? (rootRef.current?.clientHeight ?? 0) : window.innerHeight);
    measure();
    if (inline && typeof ResizeObserver !== 'undefined' && rootRef.current) {
      const ro = new ResizeObserver(measure);
      ro.observe(rootRef.current);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [inline, active, rootRef]);
  return h;
}

/**
 * Panel that rises from the bottom of the screen and rests at snap points, e.g. 40% / 90%.
 * Drag the handle or header to resize, fling down to close; the content scrolls once the sheet is
 * at its highest point. Esc closes, focus stays inside while open.
 *
 * @param {boolean} open
 * @param {(e?) => void} onClose
 * @param {(number|string)[]} snapPoints   share of the height (0.4), '60%' or pixels (320); default [0.5, 0.92]
 * @param {number} defaultSnap             index the sheet opens at (0)
 * @param {number} activeSnap / onSnapChange   controlled snap index
 * @param {React.ReactNode} title / footer
 * @param {boolean} dismissible   drag down, the mask and Esc close it (default true)
 * @param {boolean} mask / maskClosable / keyboard / closable / handle
 * @param {false | (() => HTMLElement | null)} getContainer   where to render: default document.body;
 *                                 false = in place, filling the nearest positioned parent (e.g. a phone frame)
 * @param {object} classNames / styles   class / style per part: root (the panel), mask, handle, header, title,
 *                                       close, body, footer (parts carry data-slot="bottom-sheet-<part>")
 * Defaults for every BottomSheet can come from <ConfigProvider components={{ BottomSheet: {...} }}>.
 */
export default function BottomSheet(props: BottomSheetProps) {
  const {
  open = false,
  onClose,
  snapPoints,
  defaultSnap = 0,
  activeSnap,
  onSnapChange,
  title,
  footer,
  dismissible = true,
  mask = true,
  maskClosable = true,
  keyboard = true,
  closable = true,
  handle = true,
  getContainer,
  zIndex = 1000,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the panel
  } = useComponentProps('BottomSheet', props);
  const slot = slots('bottom-sheet', { className, style, classNames, styles });
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('BottomSheet', DEFAULT_LOCALE, localeProp);
  const themeVars = useThemeVars();
  const inline = getContainer === false;
  const contained = getContainer !== undefined; // in place or in a given element: fill it, not the window
  const { mounted } = usePresence(open, 320);
  // opening: below the edge on the first frame, then rise to the snap, so the transition plays
  const entered = useEntered(open);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const area = useAreaHeight(rootRef, contained, mounted);
  const snaps = snapHeights(snapPoints ?? [0.5, 0.92], area);
  const top = snaps[snaps.length - 1] ?? 0;

  const [innerSnap, setInnerSnap] = useState(defaultSnap);
  const index = Math.min(activeSnap ?? innerSnap, Math.max(0, snaps.length - 1));
  const [dragH, setDragH] = useState<number | null>(null);
  const drag = useRef<SheetDrag | null>(null);
  const reduced = typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE).matches;

  // every opening starts at defaultSnap
  useEffect(() => {
    if (open) setInnerSnap(defaultSnap);
  }, [open, defaultSnap]);
  const close = (e?: BottomSheetCloseEvent) => dismissible && onClose?.(e);
  useOverlay(open, { onEscape: close, keyboard: keyboard && dismissible, panelRef, trapFocus: mask, lockScroll: mask && !contained });

  const goTo = (i: number) => {
    if (i < 0) return close();
    setInnerSnap(i);
    if (i !== index) onSnapChange?.(i);
  };

  if (!mounted) return null;

  const shown = !entered ? 0 : (dragH ?? snaps[index] ?? 0);
  const atTop = index === snaps.length - 1 && dragH == null;
  const panelH = Math.max(top, shown);
  // while closing, keep the last height so the content does not squash as it slides away
  const columnH = Math.min(panelH, dragH ?? snaps[index] ?? 0);
  const maskOpacity = snaps[0] ? Math.min(1, shown / snaps[0]) : 0;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const inContent = contentRef.current?.contains(e.target as Node | null);
    // at the top the content scrolls natively; resize from the handle / header then
    if (inContent && atTop) return;
    drag.current = { id: e.pointerId, y: e.clientY, x: e.clientX, start: snaps[index] ?? 0, axis: null, samples: [{ h: snaps[index] ?? 0, t: e.timeStamp }] };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = d.y - e.clientY; // up = positive
    if (!d.axis) {
      if (Math.abs(dy) < 6 && Math.abs(e.clientX - d.x) < 6) return;
      if (Math.abs(e.clientX - d.x) > Math.abs(dy)) {
        drag.current = null;
        return;
      }
      d.axis = 'y';
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    const h = dragHeight(d.start + dy, top);
    d.samples.push({ h, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    setDragH(h);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.axis) return;
    const h = dragH ?? d.start;
    setDragH(null);
    const v = e.type === 'pointerup' ? velocityOf(d.samples, 'h') : 0;
    goTo(settleSnap(h, v, snaps, { dismissible }));
  };

  const onHandleKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const dir = e.key === 'ArrowUp' || e.key === 'PageUp' ? 1 : e.key === 'ArrowDown' || e.key === 'PageDown' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    goTo(stepSnap(index, dir, snaps.length, { dismissible }));
  };

  const pct = area ? Math.round(((snaps[index] ?? 0) / area) * 100) : 0;
  const position = contained ? 'absolute' : 'fixed';

  const sheet = (
    <div ref={rootRef} className={cx(position, 'inset-0 overflow-hidden')} style={{ zIndex, pointerEvents: mask ? undefined : 'none', ...themeVars }}>
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && close(e)}
          {...slot('mask', cx('absolute inset-0 bg-black/45', dragH == null && !reduced && 'transition-opacity duration-300'), { opacity: maskOpacity })}
        />
      )}
      <div
        {...rest}
        ref={panelRef}
        role="dialog"
        aria-modal={mask || undefined}
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : locale.dialog}
        tabIndex={-1}
        {...slot(
          'root',
          'absolute inset-x-0 bottom-0 rounded-t-2xl bg-surface text-ink shadow-[0_-8px_30px_rgba(0,0,0,0.18)] outline-none dark:bg-surface-dark dark:text-ink-dark',
          {
            // taller than the top snap only while pulled past it (rubber band), so the bottom never lifts off
            height: panelH,
            transform: `translate3d(0, ${panelH - shown}px, 0)`,
            transition: dragH != null || reduced ? 'none' : 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)',
            pointerEvents: 'auto',
          }
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* the column is as tall as the part that shows, so the footer stays on screen at every snap */}
        <div className="flex flex-col overflow-hidden" style={{ height: columnH }}>
        {/* handle + header: always draggable */}
        <div className="shrink-0 touch-none select-none">
          {handle && (
            <button
              type="button"
              aria-label={`${locale.resize} (${pct}%)`}
              onClick={() => goTo(index < snaps.length - 1 ? index + 1 : 0)}
              onKeyDown={onHandleKey}
              {...slot('handle', 'flex h-6 w-full cursor-grab items-center justify-center outline-none active:cursor-grabbing focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-primary/50')}
            >
              <span className="block h-1.5 w-10 rounded-full bg-black/20 dark:bg-white/25" />
            </button>
          )}
          {(title || closable) && (
            <div {...slot('header', cx('flex items-center gap-3 border-b border-line px-4 pb-3 dark:border-line-dark', !handle && 'pt-3'))}>
              <div id={titleId} {...slot('title', 'min-w-0 flex-1 truncate text-base font-semibold')}>
                {title}
              </div>
              {closable && dismissible && (
                <button
                  type="button"
                  aria-label={locale.close}
                  onClick={close}
                  {...slot(
                    'close',
                    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark'
                  )}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}
        </div>
        <div
          ref={contentRef}
          {...slot('body', cx('min-h-0 flex-1 overscroll-contain px-4 py-3 text-sm', atTop ? 'touch-pan-y overflow-y-auto' : 'touch-none overflow-hidden'))}
        >
          {children}
        </div>
        {footer && <div {...slot('footer', 'shrink-0 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-line-dark')}>{footer}</div>}
        {!footer && <div className="h-[env(safe-area-inset-bottom)] shrink-0" />}
        </div>
      </div>
    </div>
  );

  if (inline) return sheet;
  if (typeof document === 'undefined') return null; // server render: portal needs document.body
  const target = typeof getContainer === 'function' ? getContainer() : document.body;
  return createPortal(sheet, target ?? document.body);
}
