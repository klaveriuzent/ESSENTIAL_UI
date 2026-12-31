import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { arrowStyle } from '@klaveriuzent/essential-ui-core/floating.js';
import { useOverlay, usePresence } from '../../lib/overlay.ts';
import { centered, clampStep, placePanel, resolveTarget, spotlightRect } from '@klaveriuzent/essential-ui-core/Tour/tourUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { Placement, PopupPosition } from '@klaveriuzent/essential-ui-core/floating.js';
import type { SpotlightRect, TourCloseReason, TourTarget } from '@klaveriuzent/essential-ui-core/Tour/tourUtils.js';
import type { CSSProperties, HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react';

export type { TourCloseReason, TourTarget };

/** Look of the Tour panel: primary = a panel in the theme color. */
export type TourType = 'default' | 'primary';

/** Text and click handler of a step's Next / Previous button. */
export interface TourButtonProps {
  /** Button text instead of the built-in one */
  children?: ReactNode;
  /** Called on click, before the tour moves */
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
}

/** One step of a Tour. */
export interface TourStep {
  /** Element, ref or () => element to point at; without one the step shows centered */
  target?: TourTarget;
  /** Step title; it names the panel. Without one the panel is named by locale.label */
  title?: ReactNode;
  /** Step text */
  description?: ReactNode;
  /** A picture on top of the panel */
  cover?: ReactNode;
  /** Panel side for this step */
  placement?: Placement;
  /** Dim the page for this step */
  mask?: boolean;
  /** Panel look for this step */
  type?: TourType;
  /** Arrow for this step */
  arrow?: boolean;
  /** Class added to the panel while this step shows */
  className?: string;
  /** Style added to the panel while this step shows */
  style?: CSSProperties;
  /** Next / Finish button text and click handler */
  nextButtonProps?: TourButtonProps;
  /** Previous button text and click handler */
  prevButtonProps?: TourButtonProps;
}

/** Space around the target and corner radius of the highlight. */
export interface TourGap {
  /** Space around the target (px). @default 6 */
  offset?: number;
  /** Corner radius of the highlight (px). @default 8 */
  radius?: number;
}

/** Parts of a Tour (classNames / styles keys; data-slot="tour-<part>"). */
export type TourPart = 'root' | 'mask' | 'arrow' | 'cover' | 'close' | 'header' | 'title' | 'description' | 'footer' | 'indicators' | 'indicator' | 'skip' | 'prev' | 'next';

export interface TourProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style' | 'children'>, PartProps<TourPart> {
  /** Show the tour. @default false */
  open?: boolean;
  /** The × button, Skip, Esc, and after Finish; reason tells them apart (e.g. remember "do not show again" only on finish or skip) */
  onClose?: (current: number, reason: TourCloseReason) => void;
  /** The steps. target: element, ref or function; without one the step shows centered. cover: a picture on top. placement, mask, type, arrow can be set per step, plus className / style added to the panel while that step shows. @default [] */
  steps?: TourStep[];
  /** Active step (controlled) */
  current?: number;
  /** Starting step. @default 0 */
  defaultCurrent?: number;
  /** When the step changes */
  onChange?: (current: number) => void;
  /** The last step's button */
  onFinish?: () => void;
  /** Dim the page around the highlight and keep keyboard focus in the panel. false: the page stays usable, Tab can leave the panel. @default true */
  mask?: boolean;
  /** Arrow pointing at the target. @default true */
  arrow?: boolean;
  /** Panel side; switches when it does not fit. @default 'bottom' */
  placement?: Placement;
  /** Space around the target and the highlight corner radius. @default { offset: 6, radius: 8 } */
  gap?: TourGap;
  /** primary: a panel in the theme color. @default 'default' */
  type?: TourType;
  /** Replace the step indicator */
  indicatorsRender?: (current: number, total: number) => ReactNode;
  /** Scroll the target into view when it is not visible. @default true */
  scrollIntoViewOptions?: boolean | ScrollIntoViewOptions;
  /** Layer. @default 1001 */
  zIndex?: number;
  /** Show a Skip button next to Previous / Next on every step but the last. @default true */
  skip?: boolean;
  /** Texts: next, previous, finish, close, skip, label (panel name when a step has no title), counter(i, n) */
  locale?: ComponentLocaleProp<'Tour'>;
}

const warned = new Set<number>();
/** Development: a step whose target is not on the page shows centered, which is easy to miss. */
function warnMissing(step: number) {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production' || warned.has(step)) return;
  warned.add(step);
  console.warn(`essential-ui Tour: the target of step ${step + 1} is not on the page, so the step shows centered.`);
}

/** Where the panel sits: next to the target, or centered (no side). */
type PanelPosition = PopupPosition | { left: number; top: number; side: null };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const DEFAULT_LOCALE = {
  next: 'Next',
  previous: 'Previous',
  finish: 'Finish',
  close: 'Close',
  skip: 'Skip',
  label: 'Tour',
  counter: (i: number, n: number) => `Step ${i} of ${n}`,
};

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** True when the element is fully inside the viewport. */
const inView = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
};

/**
 * Step-by-step guide that points at parts of the page, e.g. for new users of a form.
 *
 * @param {boolean} open
 * @param {(current: number, reason: 'close'|'skip'|'finish'|'escape') => void} onClose   × button, Skip, Esc, and after Finish
 * @param {{ target?, title, description?, cover?, placement?, mask?, type?, arrow?, className?, style?,
 *           nextButtonProps?: { children?, onClick? }, prevButtonProps?: { children?, onClick? } }[]} steps
 *        target: element, ref or () => element; no target = a centered step
 * @param {number} current / defaultCurrent        controlled / starting step
 * @param {(current: number) => void} onChange
 * @param {() => void} onFinish                    the last step's button
 * @param {boolean} mask                           dim the page around the highlighted part and keep focus in the panel (default true)
 * @param {boolean} skip                           Skip button on every step but the last (default true)
 * @param {boolean} arrow
 * @param {string} placement                       default side of the panel: top, bottom (default), left, right
 *                                                 (+ Left/Right/Top/Bottom alignment); flips when there is no room
 * @param {{ offset?: number, radius?: number }} gap   space around the target and corner radius of the highlight
 * @param {'default'|'primary'} type               primary: a panel in the theme color
 * @param {(current, total) => ReactNode} indicatorsRender
 * @param {boolean|ScrollIntoViewOptions} scrollIntoViewOptions   bring the target into view (default true)
 * @param {object} classNames / styles   class / style per part: root (the panel), mask, arrow, cover, close,
 *                                       header, title, description, footer, indicators, indicator, prev, next
 *                                       (parts carry data-slot="tour-<part>"); a step's className / style add to the root
 * Defaults for every Tour can come from <ConfigProvider components={{ Tour: {...} }}>.
 */
export default function Tour(props: TourProps) {
  const {
  open = false,
  onClose,
  steps = [],
  current: currentProp,
  defaultCurrent = 0,
  onChange,
  onFinish,
  mask = true,
  arrow = true,
  placement = 'bottom',
  gap,
  type = 'default',
  indicatorsRender,
  scrollIntoViewOptions = true,
  zIndex = 1001,
  skip = true,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the panel
  } = useComponentProps('Tour', props);
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Tour', DEFAULT_LOCALE, localeProp);
  const count = steps.length;
  const [inner, setInner] = useState(defaultCurrent);
  const current = clampStep(currentProp ?? inner, count);
  const step: TourStep = steps[current] ?? {};
  const last = current === count - 1;
  const padding = gap?.offset ?? 6;
  const radius = gap?.radius ?? 8;
  const stepType = step.type ?? type;
  const primary = stepType === 'primary';
  const showArrow = step.arrow ?? arrow;
  const showMask = step.mask ?? mask;

  const { mounted, visible } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const counterId = useId();
  const [spot, setSpot] = useState<SpotlightRect | null>(null);
  const [pos, setPos] = useState<PanelPosition | null>(null);

  const close = (reason: TourCloseReason) => onClose?.(current, reason);
  // without a mask the page stays usable, so Tab may leave the panel; Esc still closes
  useOverlay(open, { onEscape: () => close('escape'), panelRef, lockScroll: false, trapFocus: showMask });

  // an uncontrolled tour starts over each time it opens
  useEffect(() => {
    if (open && currentProp === undefined) setInner(defaultCurrent);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (i: number) => {
    const next = clampStep(i, count);
    if (currentProp === undefined) setInner(next);
    onChange?.(next);
  };

  // plain function: the effect below re-runs when any of its inputs change
  const measure = () => {
    const el = resolveTarget(step.target);
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const rect = el ? spotlightRect(el.getBoundingClientRect(), padding, viewport) : null;
    setSpot(rect);
    const panel = panelRef.current;
    if (!panel) return;
    const size = { width: panel.offsetWidth, height: panel.offsetHeight };
    setPos(rect ? placePanel(rect, size.width, size.height, step.placement ?? placement, showArrow ? 12 : 8) : { ...centered(size, viewport), side: null });
  };

  // on each step: bring the target into view, then follow scrolling, resizing and content changes
  useLayoutEffect(() => {
    if (!open) return undefined;
    const el = resolveTarget(step.target);
    if (el && scrollIntoViewOptions && !inView(el)) {
      el.scrollIntoView(typeof scrollIntoViewOptions === 'object' ? scrollIntoViewOptions : { block: 'center', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
    if (!el && step.target) warnMissing(current);
    measure();
    const onMove = () => measure();
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    const ro = new ResizeObserver(onMove);
    if (panelRef.current) ro.observe(panelRef.current);
    if (el) ro.observe(el);
    return () => {
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      ro.disconnect();
    };
  }, [open, current, step.target, step.placement, placement, padding, showArrow]); // eslint-disable-line react-hooks/exhaustive-deps

  // focus the panel on every step, so screen readers read the new step
  useEffect(() => {
    if (open) panelRef.current?.focus({ preventScroll: true });
  }, [open, current]);

  if (!mounted || !count || typeof document === 'undefined') return null; // server render: needs window and document.body

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.('input, textarea, select')) return;
    if (e.key === 'ArrowRight' && !last) go(current + 1);
    else if (e.key === 'ArrowLeft' && current > 0) go(current - 1);
    else return;
    e.preventDefault();
  };

  const next = (e: MouseEvent<HTMLButtonElement>) => {
    step.nextButtonProps?.onClick?.(e);
    if (last) {
      onFinish?.();
      close('finish');
    } else go(current + 1);
  };
  const prev = (e: MouseEvent<HTMLButtonElement>) => {
    step.prevButtonProps?.onClick?.(e);
    go(current - 1);
  };

  const slot = slots('tour', {
    className: step.className ? tw(className, step.className) : className,
    style: step.style ? { ...style, ...step.style } : style,
    classNames,
    styles,
  });

  const arrowProps = showArrow && pos?.side ? arrowStyle(pos, 10) : null;
  const move = 'transition-[top,left,width,height] duration-300 ease-out motion-reduce:transition-none';
  const center = { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
  const hole = spot ?? center;

  // 44 px touch targets; the main button is 48 px tall on narrow screens
  const button = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none';
  const showCounter = count > 1 && !indicatorsRender;
  const describedBy = [step.description ? descId : '', showCounter ? counterId : ''].filter(Boolean).join(' ') || undefined;

  return createPortal(
    <div style={{ zIndex, position: 'fixed', inset: 0, pointerEvents: 'none' }} className={cx('transition-opacity duration-200 motion-reduce:transition-none', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0')}>
      {/* blocks the page while the tour is open */}
      {showMask && <div aria-hidden="true" className="pointer-events-auto absolute inset-0" />}
      {/* the highlight: a hole in a huge shadow, so it moves smoothly from step to step */}
      <div
        aria-hidden="true"
        {...slot('mask', cx('pointer-events-none fixed', move, spot && 'outline-2 outline-offset-2 outline-primary dark:outline-primary-light', !showMask && !spot && 'hidden'), {
          left: hole.left,
          top: hole.top,
          width: hole.width,
          height: hole.height,
          borderRadius: spot ? radius : 0,
          // a white line inside the theme-colored outline: the highlight stays visible on light and dark pages
          boxShadow: spot ? (showMask ? '0 0 0 2px #fff, 0 0 0 9999px rgba(0, 0, 0, 0.5)' : '0 0 0 2px #fff') : showMask ? '0 0 0 9999px rgba(0, 0, 0, 0.5)' : undefined,
        })}
      />

      <div
        {...rest}
        ref={panelRef}
        role="dialog"
        aria-modal={showMask || undefined}
        aria-labelledby={step.title ? titleId : undefined}
        aria-label={step.title ? undefined : locale.label}
        aria-describedby={describedBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        {...slot(
          'root',
          cx(
            'pointer-events-auto fixed w-[min(360px,calc(100vw-16px))] rounded-lg shadow-xl outline-none',
            pos && 'transition-[top,left] duration-300 ease-out motion-reduce:transition-none',
            primary ? 'bg-primary text-white' : 'bg-surface text-ink ring-1 ring-black/5 dark:bg-surface-dark dark:text-ink-dark dark:ring-white/10'
          ),
          { left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }
        )}
      >
        {/* the arrow and the content box take the panel's background, also one set through classNames / styles */}
        {arrowProps && <span aria-hidden="true" {...slot('arrow', cx(arrowProps.className, 'bg-inherit'), arrowProps.style)} />}
        <div className="relative rounded-[inherit] bg-inherit">
          {step.cover && <div {...slot('cover', 'overflow-hidden rounded-t-lg [&_img]:block [&_img]:w-full')}>{step.cover}</div>}
          <button
            type="button"
            aria-label={locale.close}
            title={locale.close}
            onClick={() => close('close')}
            {...slot(
              'close',
              cx(
              'absolute top-1 right-1 flex size-11 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none [&_svg]:size-4',
              step.cover ? 'bg-black/30 text-white hover:bg-black/50 focus-visible:ring-white' : primary ? 'text-white/80 hover:bg-white/15 hover:text-white focus-visible:ring-white' : 'text-ink/65 hover:bg-black/5 hover:text-ink focus-visible:ring-primary/40 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark'
              )
            )}
          >
            <X />
          </button>
          <div {...slot('header', 'px-4 pt-3.5 pb-1')}>
            {step.title && (
              <h2 id={titleId} {...slot('title', 'pr-10 text-base leading-snug font-semibold')}>
                {step.title}
              </h2>
            )}
            {step.description && (
              <div id={descId} {...slot('description', cx('mt-1 text-sm leading-relaxed', primary ? 'text-white/85' : 'text-ink/70 dark:text-ink-dark/70'))}>
                {step.description}
              </div>
            )}
          </div>
          <div {...slot('footer', 'flex flex-wrap items-center gap-2 px-4 pt-2 pb-3.5')}>
            {count > 1 &&
              (indicatorsRender ? (
                indicatorsRender(current, count)
              ) : (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" {...slot('indicators', 'flex gap-1')}>
                    {steps.map((_, i) => (
                      <span
                        key={i}
                        data-active={i === current || undefined}
                        {...slot(
                          'indicator',
                          cx(
                            'h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none',
                            i === current ? 'w-4' : 'w-1.5',
                            primary ? (i === current ? 'bg-white' : 'bg-white/40') : i === current ? 'bg-primary' : 'bg-black/15 dark:bg-white/20'
                          )
                        )}
                      />
                    ))}
                  </span>
                  <span id={counterId} className={cx('text-xs tabular-nums', primary ? 'text-white/75' : 'text-ink/65 dark:text-ink-dark/65')}>{locale.counter(current + 1, count)}</span>
                </span>
              ))}
            <span className="ml-auto flex flex-wrap justify-end gap-2">
              {skip && count > 1 && !last && (
                <button
                  type="button"
                  onClick={() => close('skip')}
                  {...slot(
                    'skip',
                    cx(button, primary ? 'text-white/85 hover:bg-white/10 hover:text-white focus-visible:ring-white' : 'text-ink/70 hover:bg-black/5 hover:text-ink focus-visible:ring-primary/40 dark:text-ink-dark/70 dark:hover:bg-white/10 dark:hover:text-ink-dark')
                  )}
                >
                  {locale.skip}
                </button>
              )}
              {current > 0 && (
                <button
                  type="button"
                  onClick={prev}
                  {...slot(
                    'prev',
                    cx(
                    button,
                    primary
                      ? 'border border-white/40 text-white hover:bg-white/10 focus-visible:ring-white'
                      : 'border border-line text-ink hover:border-primary hover:text-primary focus-visible:ring-primary/40 dark:border-line-dark dark:text-ink-dark dark:hover:text-primary-light'
                    )
                  )}
                >
                  {step.prevButtonProps?.children ?? locale.previous}
                </button>
              )}
              <button
                type="button"
                onClick={next}
                {...slot('next', cx(button, 'max-sm:min-h-12', primary ? 'bg-white text-primary hover:bg-white/90 focus-visible:ring-white' : 'bg-primary text-white hover:bg-primary/90 focus-visible:ring-primary/40 focus-visible:ring-offset-1'))}
              >
                {step.nextButtonProps?.children ?? (last ? locale.finish : locale.next)}
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
