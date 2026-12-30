import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEntered, useOverlay, usePresence } from '../../lib/overlay.ts';
import { useComponentLocale, useThemeVars } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { velocityOf } from '@klaveriuzent/essential-ui-core/SwipeAction/swipeUtils.js';
import { focusElement, focusFirstField } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { dragHeight, holdPageScroll, keyboardInset, settleSnap, snapHeights, stepSnap } from '@klaveriuzent/essential-ui-core/BottomSheet/sheetUtils.js';
import type { SnapPoint } from '@klaveriuzent/essential-ui-core/BottomSheet/sheetUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react';

export type { SnapPoint };

/** What closed the sheet: a click (×, the mask), the Esc key, or nothing (dragged down). */
export type BottomSheetCloseEvent = MouseEvent<HTMLElement> | KeyboardEvent;

/** Why the sheet wants to close: the × button, a mask click, the Esc key, or a downward drag. */
export type BottomSheetCloseReason = 'close' | 'mask' | 'esc' | 'drag';

/** Parts of a BottomSheet (classNames / styles keys; data-slot="bottom-sheet-<part>"). */
export type BottomSheetPart = 'root' | 'mask' | 'handle' | 'header' | 'title' | 'close' | 'body' | 'footer';

export interface BottomSheetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<BottomSheetPart> {
  /** Open. @default false */
  open?: boolean;
  /** Downward drag, mask click, the × button, and Esc; the second argument says which */
  onClose?: (e: BottomSheetCloseEvent | undefined, reason: BottomSheetCloseReason) => void;
  /** Runs before closing; return false (or a Promise of false) to keep it open, e.g. to protect unsaved input */
  onBeforeClose?: (reason: BottomSheetCloseReason) => boolean | void | Promise<boolean | void>;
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
  /**
   * Where focus goes when it opens: 'panel' the sheet itself (on a phone a focused field would bring up the
   * keyboard at once), 'auto' the first field of the content, or a function that returns the element. @default 'panel'
   */
  initialFocus?: 'auto' | 'panel' | (() => HTMLElement | null | undefined);
  /** Where it renders: default document.body; false = in place, filling the positioned parent (e.g. a phone frame) */
  getContainer?: false | (() => HTMLElement | null | undefined);
  /** Layer z-index. @default 1000 */
  zIndex?: number;
  /** Texts: close, resize, resizeHint, dialog */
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
const ICONS = { X, ChevronUp, ChevronDown };

const DEFAULT_LOCALE = {
  close: 'Close',
  resize: 'Resize sheet',
  resizeHint: 'Up and down arrows change the height.',
  dialog: 'Sheet',
};

const REDUCE = '(prefers-reduced-motion: reduce)';

interface SheetArea {
  /** Height the sheet can use (px). */
  h: number;
  /** Space an on-screen keyboard covers at the bottom (px); the panel sits above it. */
  kb: number;
}

/**
 * Area the sheet lives in: the parent element when rendered in place, else the visible part of the window.
 * The visual viewport shrinks when an on-screen keyboard opens, so the snap points are measured from it.
 */
function useArea(rootRef: RefObject<HTMLElement | null>, inline: boolean, active: boolean): SheetArea {
  const [area, setArea] = useState<SheetArea>(() => ({ h: typeof window !== 'undefined' ? window.innerHeight : 800, kb: 0 }));
  useLayoutEffect(() => {
    if (!active) return undefined;
    const vv = inline ? null : window.visualViewport;
    const measure = () => {
      let next: SheetArea;
      if (inline) next = { h: rootRef.current?.clientHeight ?? 0, kb: 0 };
      else {
        const full = window.innerHeight;
        const kb = vv ? keyboardInset(full, vv.height, vv.offsetTop, vv.scale) : 0;
        next = { h: kb ? Math.round(vv?.height ?? full) : full, kb };
      }
      setArea((a) => (a.h === next.h && a.kb === next.kb ? a : next));
    };
    measure();
    if (inline && typeof ResizeObserver !== 'undefined' && rootRef.current) {
      const ro = new ResizeObserver(measure);
      ro.observe(rootRef.current);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    vv?.addEventListener('resize', measure);
    vv?.addEventListener('scroll', measure);
    return () => {
      window.removeEventListener('resize', measure);
      vv?.removeEventListener('resize', measure);
      vv?.removeEventListener('scroll', measure);
    };
  }, [inline, active, rootRef]);
  return area;
}

/**
 * Panel that rises from the bottom of the screen and rests at snap points, e.g. 40% / 90%.
 * Drag the handle or header to resize, fling down to close; the content scrolls once the sheet is
 * at its highest point. Esc closes, focus stays inside while open.
 *
 * @param {boolean} open
 * @param {(e, reason) => void} onClose   reason: 'close' (×), 'mask', 'esc' or 'drag'
 * @param {(reason) => boolean | Promise<boolean>} onBeforeClose   return false to stay open
 * @param {(number|string)[]} snapPoints   share of the height (0.4), '60%' or pixels (320); default [0.5, 0.92]
 * @param {number} defaultSnap             index the sheet opens at (0)
 * @param {number} activeSnap / onSnapChange   controlled snap index
 * @param {React.ReactNode} title / footer
 * @param {boolean} dismissible   drag down, the mask and Esc close it (default true)
 * @param {boolean} mask / maskClosable / keyboard / closable / handle
 * @param {'panel'|'auto'|Function} initialFocus   focus on open: the sheet (default), the first field, or the element
 *                                 a function returns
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
  onBeforeClose,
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
  initialFocus = 'panel',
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
  const { X, ChevronUp: Up, ChevronDown: Down } = useIcons(ICONS);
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
  const hintId = useId();
  const { h: area, kb } = useArea(rootRef, contained, mounted);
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
  // onBeforeClose may answer later: ignore repeat requests meanwhile, and answers after unmount
  const alive = useRef(true);
  const asking = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const close = (reason: BottomSheetCloseReason, e?: BottomSheetCloseEvent) => {
    if (!dismissible || asking.current) return;
    if (!onBeforeClose) return onClose?.(e, reason);
    let answer: ReturnType<typeof onBeforeClose>;
    try {
      answer = onBeforeClose(reason);
    } catch {
      return; // a failing guard keeps the sheet open
    }
    if (answer && typeof (answer as Promise<boolean | void>).then === 'function') {
      asking.current = true;
      (answer as Promise<boolean | void>).then(
        (ok) => {
          asking.current = false;
          if (alive.current && ok !== false) onClose?.(e, reason);
        },
        () => {
          asking.current = false;
        }
      );
      return;
    }
    if (answer !== false) onClose?.(e, reason);
  };
  useOverlay(open, { onEscape: (e) => close('esc', e), keyboard: keyboard && dismissible, panelRef, trapFocus: mask, lockScroll: mask && !contained });

  // focus on open, after useOverlay has put it on the panel
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;
  useEffect(() => {
    const target = initialFocusRef.current;
    if (!open || target === 'panel') return;
    if (typeof target === 'function') focusElement(target());
    else focusFirstField(contentRef.current);
  }, [open]);

  // iOS scrolls the page behind under a finger although it is locked
  const holdPage = open && mask && !contained;
  useEffect(() => (holdPage && rootRef.current ? holdPageScroll(rootRef.current) : undefined), [holdPage]);

  // an on-screen keyboard opened or closed: bring the focused field back into view
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || el === panelRef.current || !panelRef.current?.contains(el)) return undefined;
    const raf = requestAnimationFrame(() => el.scrollIntoView?.({ block: 'nearest' }));
    return () => cancelAnimationFrame(raf);
  }, [open, kb, area]);

  const goTo = (i: number) => {
    if (i < 0) return close('drag');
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
    // the arrow keys only change the height, they never close the sheet
    goTo(stepSnap(index, dir, snaps.length, { dismissible: false }));
  };

  const pct = area ? Math.round(((snaps[index] ?? 0) / area) * 100) : 0;
  const position = contained ? 'absolute' : 'fixed';
  const resizable = snaps.length > 1;
  // without the handle, a header button still changes the height without dragging
  const headerResize = !handle && resizable;
  const cycle = () => goTo(index < snaps.length - 1 ? index + 1 : 0);
  const resizeLabel = `${locale.resize} (${pct}%)`;

  const sheet = (
    <div ref={rootRef} className={cx(position, 'inset-0 overflow-hidden')} style={{ zIndex, pointerEvents: mask ? undefined : 'none', ...themeVars }}>
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && close('mask', e)}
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
          // centered and at most 640 px wide on a wide screen; clear of a phone's notch when it lies on its side
          'absolute inset-x-0 bottom-0 mx-auto max-w-160 rounded-t-2xl pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] bg-surface text-ink shadow-[0_-8px_30px_rgba(0,0,0,0.18)] outline-none dark:bg-surface-dark dark:text-ink-dark',
          {
            // taller than the top snap only while pulled past it (rubber band), so the bottom never lifts off
            height: panelH,
            bottom: kb || undefined, // above an on-screen keyboard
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
              aria-label={resizeLabel}
              aria-describedby={resizable ? hintId : undefined}
              onClick={cycle}
              onKeyDown={onHandleKey}
              {...slot('handle', 'flex h-6 w-full cursor-grab pointer-coarse:h-11 items-center justify-center outline-none active:cursor-grabbing focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-primary')}
            >
              <span className="block h-1.5 w-10 rounded-full bg-line-field dark:bg-line-field-dark" />
            </button>
          )}
          {resizable && (handle || headerResize) && (
            <span id={hintId} className="sr-only">
              {locale.resizeHint}
            </span>
          )}
          {(title || closable || headerResize) && (
            <div {...slot('header', cx('flex items-center gap-3 border-b border-line px-4 pb-3 dark:border-line-dark', !handle && 'pt-3'))}>
              <div id={titleId} {...slot('title', 'min-w-0 flex-1 text-base font-semibold break-words')}>
                {title}
              </div>
              {headerResize && (
                <button
                  type="button"
                  aria-label={resizeLabel}
                  aria-describedby={hintId}
                  onClick={cycle}
                  onKeyDown={onHandleKey}
                  className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/65 transition-colors pointer-coarse:-my-2 pointer-coarse:size-11 hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark"
                >
                  {atTop ? <Down className="size-4" /> : <Up className="size-4" />}
                </button>
              )}
              {closable && dismissible && (
                <button
                  type="button"
                  aria-label={locale.close}
                  onClick={(e) => close('close', e)}
                  {...slot(
                    'close',
                    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/65 transition-colors pointer-coarse:-my-2 pointer-coarse:size-11 hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark'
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
          // below the top point a touch drag resizes the sheet, but the wheel, keyboard and focus still scroll the content
          {...slot('body', cx('min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 text-sm', atTop ? 'touch-pan-y' : 'touch-none'))}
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
