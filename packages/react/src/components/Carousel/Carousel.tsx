import { Children, isValidElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CirclePause, Play } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { plan, restPos, swipeDirection, wrap } from '@klaveriuzent/essential-ui-core/Carousel/carouselUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, KeyboardEvent, PointerEvent, ReactNode, Ref } from 'react';

/** Parts of a Carousel (classNames / styles keys; data-slot="carousel-<part>"). */
export type CarouselPart = 'root' | 'viewport' | 'track' | 'slide' | 'arrow' | 'dots' | 'dot' | 'indicator' | 'pause';

/** What a Carousel ref gives: control from outside. */
export interface CarouselRef {
  /** Jumps to a slide; dontAnimate skips the animation */
  goTo(index: number, dontAnimate?: boolean): void;
  /** Next slide */
  next(): void;
  /** Previous slide */
  prev(): void;
}

export interface CarouselProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<CarouselPart> {
  /** Each child is one slide */
  children?: ReactNode;
  /** Move on by itself. dotDuration: the active dot fills as the time runs. Shows a Pause / Play button (first in Tab order). Pauses while hovered, focused, dragged, in a background tab, or when the user prefers reduced motion; stops after Pause or any move by the user (arrow, dot, swipe, key) until Play is pressed. @default false */
  autoplay?: boolean | { dotDuration?: boolean };
  /** Time per slide with autoplay (ms). @default 3000 */
  autoplaySpeed?: number;
  /** Slide / fade animation time (ms). @default 500 */
  speed?: number;
  /** Slide sideways or fade. @default 'scrollx' */
  effect?: 'scrollx' | 'fade';
  /** Dots to jump to a slide. @default true */
  dots?: boolean;
  /** Dot position. @default 'bottom' */
  dotPlacement?: 'bottom' | 'top';
  /** Previous / next buttons on both sides. @default false */
  arrows?: boolean;
  /** After the last slide comes the first. @default true */
  infinite?: boolean;
  /** Slide shown first. @default 0 */
  initialSlide?: number;
  /** Drag with the mouse too (touch swipe always works). @default false */
  draggable?: boolean;
  /** Before moving */
  beforeChange?: (from: number, to: number) => void;
  /** After the animation has finished */
  afterChange?: (current: number) => void;
  /** Control from outside: { goTo(index, dontAnimate?), next(), prev() } */
  ref?: Ref<CarouselRef>;
  /** Name for screen readers. @default 'Carousel' */
  'aria-label'?: string;
  /** Own content inside each dot button; active = the dot of the shown slide */
  dotRender?: (index: number, active: boolean) => ReactNode;
  /** Own icon for the previous button */
  prevArrow?: ReactNode;
  /** Own icon for the next button */
  nextArrow?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Carousel'>;
}

/** One slide of the track; the loop copies at both ends have copy set (and no real index). */
interface TrackItem {
  key: Key;
  node: ReactNode;
  index: number;
  copy?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, CirclePause, Play };

const REDUCE = '(prefers-reduced-motion: reduce)';

/** True while the user asks for less motion (no slide animation, no autoplay). */
function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(REDUCE);
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** True while the browser tab is in the background. */
function usePageHidden() {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return hidden;
}

const DEFAULT_LOCALE: ComponentLocale<'Carousel'> = {
  label: 'Carousel',
  prev: 'Previous slide',
  next: 'Next slide',
  slide: (n) => `Slide ${n}`,
  slideOf: (n, m) => `Slide ${n} of ${m}`,
  pause: 'Pause',
  play: 'Play',
};

/**
 * Slides shown one at a time: announcements, photos, featured items. Each child is one slide.
 *
 * @param {boolean|{dotDuration?: boolean}} autoplay  move on by itself; dotDuration fills the active
 *                               dot as the time runs. Shows a Pause / Play button; pauses while hovered,
 *                               focused, dragged, in a background tab, or when the user prefers reduced
 *                               motion; stops after Pause or any move by the user until Play is pressed
 * @param {number} autoplaySpeed ms per slide with autoplay (default 3000)
 * @param {number} speed         ms of the slide / fade animation (default 500)
 * @param {'scrollx'|'fade'} effect
 * @param {boolean} dots         dot buttons to jump to a slide (default true)
 * @param {'bottom'|'top'} dotPlacement
 * @param {boolean} arrows       previous / next buttons on the sides
 * @param {boolean} infinite     after the last slide comes the first (default true)
 * @param {number} initialSlide
 * @param {boolean} draggable    drag with the mouse too (touch swipe always works)
 * @param {(from, to) => void} beforeChange
 * @param {(current) => void} afterChange   once the animation has finished
 * @param ref                    { goTo(index, dontAnimate?), next(), prev() }
 * @param {(index, active) => React.ReactNode} dotRender   own look inside each dot button
 * @param {React.ReactNode} prevArrow / nextArrow   own icons for the arrow buttons
 * @param {object} classNames / styles   class / style per part: root, viewport, track, slide, arrow, dots, dot,
 *                               indicator (the bar inside a dot), pause (the Pause / Play button) (data-slot="carousel-<part>")
 * Defaults for every Carousel can come from <ConfigProvider components={{ Carousel: {...} }}>.
 */
export default function Carousel(props: CarouselProps) {
  const {
  locale: localeProp,
  children,
  autoplay = false,
  autoplaySpeed = 3000,
  speed = 500,
  effect = 'scrollx',
  dots = true,
  dotPlacement = 'bottom',
  arrows = false,
  infinite = true,
  initialSlide = 0,
  draggable = false,
  beforeChange,
  afterChange,
  ref,
  dotRender,
  prevArrow,
  nextArrow,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabelProp,
  ...rest // id, data-*, aria-describedby reach the root element
  } = useComponentProps('Carousel', props);
  const slot = slots('carousel', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight, CirclePause, Play } = useIcons(ICONS);
  const locale = useComponentLocale('Carousel', DEFAULT_LOCALE, localeProp);
  const ariaLabel = ariaLabelProp ?? locale.label;
  const slides = Children.toArray(children);
  const count = slides.length;
  const fade = effect === 'fade';
  // the scrolling track loops through copies of the end slides; fade simply wraps the index
  const loop = infinite && count > 1 && !fade;
  const reduced = useReducedMotion();
  const pageHidden = usePageHidden();
  const duration = reduced ? 0 : speed;

  const [current, setCurrent] = useState(() => wrap(initialSlide, count));
  const [pos, setPos] = useState(() => restPos(wrap(initialSlide, count), loop));
  const [animated, setAnimated] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Pause pressed, or the user moved the slides: autoplay stays off until Play is pressed
  const [stopped, setStopped] = useState(false);

  const active = Math.min(current, Math.max(0, count - 1)); // slides may have been removed
  const currentRef = useRef(active);
  currentRef.current = active;
  const moving = useRef(false);
  const queued = useRef<{ target: number; dontAnimate: boolean } | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const viewportRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; started: boolean } | null>(null);
  const swallowClick = useRef(false);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // right-to-left page: the slides run from right to left, so the track, a swipe and the left / right keys turn around
  const [rtl, setRtl] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the page direction can change at any time; the same value does not render again
  useEffect(() => {
    if (viewportRef.current) setRtl(getComputedStyle(viewportRef.current).direction === 'rtl');
  });
  const forward = rtl ? -1 : 1;

  const settleAfter = (fn: () => void) => {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(fn, duration);
  };

  /** Moves to slide `target` (-1 / count allowed: they wrap when infinite). */
  const go = (target: number, dontAnimate = false) => {
    if (moving.current) {
      // runs once this move has ended (the last request wins)
      queued.current = { target, dontAnimate };
      return;
    }
    const from = currentRef.current;
    const t = !loop && infinite ? wrap(target, count) : target;
    const p = plan(t, { current: from, count, loop });
    if (!p) return;
    beforeChange?.(from, p.index);
    currentRef.current = p.index;
    setCurrent(p.index);
    if (dontAnimate || duration === 0) {
      setAnimated(false);
      setPos(restPos(p.index, loop));
      afterChange?.(p.index);
      return;
    }
    moving.current = true;
    setAnimated(true);
    setPos(p.pos);
    settleAfter(() => {
      moving.current = false;
      // off a loop copy onto the real slide, without animation
      setAnimated(false);
      setPos(restPos(p.index, loop));
      afterChange?.(p.index);
      const next = queued.current;
      queued.current = null;
      // two frames: the track is drawn at rest first, so the next move does not start from a loop copy
      if (next) requestAnimationFrame(() => requestAnimationFrame(() => goRef.current(next.target, next.dontAnimate)));
    });
  };
  /** The slide `by` steps from the one shown, or from the one already asked for while a move runs. */
  const beside = (by: number): number => {
    const waiting = queued.current;
    if (!waiting) return currentRef.current + by;
    const from = infinite ? wrap(waiting.target, count) : waiting.target;
    return infinite ? from + by : Math.min(count - 1, Math.max(0, from + by));
  };
  /** A move started by the user (arrow, dot, swipe, key): stops autoplay so they read at their own pace. */
  const userGo = (target: number) => {
    setStopped(true);
    go(target);
  };
  const goRef = useRef(go);
  goRef.current = go;

  useImperativeHandle(ref, () => ({
    goTo: (index, dontAnimate) => goRef.current(index, dontAnimate),
    next: () => goRef.current(beside(1)),
    prev: () => goRef.current(beside(-1)),
  }));

  // ---- autoplay: a Web Animation is the timer, so pausing keeps the time already spent
  const auto = !!autoplay && count > 1;
  const dotDuration = auto && dots && typeof autoplay === 'object' && !!autoplay.dotDuration;
  const paused = stopped || hovered || focused || dragging || pageHidden || reduced;
  const showToggle = auto && !reduced;
  const timerRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const anims = useRef<Animation[]>([]);

  useEffect(() => {
    if (!auto || !timerRef.current?.animate) return undefined;
    const timer = timerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: autoplaySpeed });
    timer.onfinish = () => {
      const next = currentRef.current + 1;
      goRef.current(!infinite && next >= count ? 0 : next);
    };
    const fill = dotDuration && fillRef.current?.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: autoplaySpeed, fill: 'forwards' });
    anims.current = [timer, fill].filter((a): a is Animation => !!a);
    return () => {
      anims.current.forEach((a) => a.cancel());
    };
  }, [auto, dotDuration, active, autoplaySpeed, infinite, count]);

  useEffect(() => {
    anims.current.forEach((a) => (paused ? a.pause() : a.play()));
  }, [paused, active, auto]);

  // ---- swipe / drag
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (count < 2 || moving.current) return;
    if (e.pointerType === 'mouse' && (!draggable || e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, started: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.started) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - d.y) > Math.abs(dx)) {
        drag.current = null; // a vertical scroll, not a swipe
        return;
      }
      d.started = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDragging(true);
    }
    d.dx = dx;
    // resist past the ends when not looping
    const atEdge = !infinite && ((active === 0 && dx * forward > 0) || (active === count - 1 && dx * forward < 0));
    if (!fade) setDragX(atEdge ? dx / 3 : dx);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.started) return;
    setDragging(false);
    setDragX(0);
    swallowClick.current = true; // the click that ends a drag must not open a link in the slide
    setTimeout(() => (swallowClick.current = false), 0);
    const dir = e.type === 'pointerup' ? swipeDirection(d.dx * forward, viewportRef.current?.offsetWidth ?? 0) : 0;
    const before = currentRef.current;
    if (dir) userGo(active + dir);
    if (currentRef.current === before && duration > 0) {
      // snap back with an animation
      setAnimated(true);
      settleAfter(() => setAnimated(false));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // only from the carousel itself or its own buttons, so arrow keys inside slide content still work
    if (e.target !== e.currentTarget && !(e.target as HTMLElement | SVGElement).dataset?.carouselNav) return;
    if (e.key === 'ArrowLeft') userGo(beside(-forward));
    else if (e.key === 'ArrowRight') userGo(beside(forward));
    else if (e.key === 'Home') userGo(0);
    else if (e.key === 'End') userGo(count - 1);
    else return;
    e.preventDefault();
  };

  const transition = animated && !dragging && duration > 0;
  // at rest the track sits on the active slide: removed slides (or a loop that ended) cannot leave it on an empty spot
  const trackPos = animated ? pos : restPos(active, loop);
  const keyOf = (node: ReactNode, i: number): Key => (isValidElement(node) ? node.key : null) ?? i;
  const items: TrackItem[] = loop
    ? [
        { key: 'copy-start', node: slides[count - 1], index: -1, copy: true },
        ...slides.map((node, i) => ({ key: keyOf(node, i), node, index: i })),
        { key: 'copy-end', node: slides[0], index: -1, copy: true },
      ]
    : slides.map((node, i) => ({ key: keyOf(node, i), node, index: i }));

  const canPrev = infinite || active > 0;
  const canNext = infinite || active < count - 1;
  // dark fill with a light edge: at least 3:1 against light and dark slides
  const controlLook =
    'flex items-center justify-center rounded-full bg-black/60 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.6)] backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none';
  const navButton = cx(controlLook, 'size-8 disabled:pointer-events-none disabled:opacity-0');

  // part classes computed once per render, not per slide / dot
  const fadeOn = slot.cls('slide', 'min-w-0 [grid-area:1/1] z-[1] opacity-100');
  const fadeOff = slot.cls('slide', 'min-w-0 [grid-area:1/1] pointer-events-none opacity-0');
  const scrollSlide = slot.cls('slide', 'w-full min-w-0 shrink-0 grow-0 basis-full');
  const slideSty = slot.sty('slide');
  // 24x24 px hit area around a small bar (WCAG 2.5.8)
  const dotPart = slot('dot', 'group/dot flex min-h-6 min-w-6 cursor-pointer items-center justify-center px-0.5 focus-visible:outline-none');
  const indicatorBase =
    'relative block h-[3px] overflow-hidden rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.6)] transition-all duration-300 group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-white';
  const indicatorOn = slot.cls('indicator', cx(indicatorBase, 'w-6', dotDuration ? 'bg-white/70 group-hover/dot:bg-white/90' : 'bg-white'));
  const indicatorOff = slot.cls('indicator', cx(indicatorBase, 'w-4 bg-white/70 group-hover/dot:bg-white/90'));
  const indicatorSty = slot.sty('indicator');

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={count > 1 ? 0 : undefined}
      {...rest}
      {...slot('root', 'group/carousel relative overflow-hidden focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none')}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
    >
      {showToggle && (
        // first in Tab order, so keyboard and screen reader users can stop the slides before reaching them
        <button
          type="button"
          data-carousel-nav="pause"
          onClick={() => {
            if (stopped) {
              // Play: resume now, even though the pointer / focus is still on this button
              setStopped(false);
              setHovered(false);
              setFocused(false);
            } else setStopped(true);
          }}
          {...slot('pause', cx(controlLook, 'absolute left-2 z-20 h-8 rtl:right-2 rtl:left-auto gap-1 px-2.5 text-xs font-medium', dotPlacement === 'top' ? 'bottom-2' : 'top-2'))}
        >
          {stopped ? <Play className="size-3.5" /> : <CirclePause className="size-4" />}
          <span>{stopped ? locale.play : locale.pause}</span>
        </button>
      )}
      {/* read out when the slide changes, but not while the slides move on their own */}
      <span role="status" className="sr-only">
        {count > 1 && !(auto && !stopped) ? locale.slideOf(active + 1, count) : ''}
      </span>
      <div
        ref={viewportRef}
        {...slot('viewport', cx('relative touch-pan-y overflow-hidden', draggable && count > 1 && (dragging ? 'cursor-grabbing' : 'cursor-grab'), dragging && 'select-none'))}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (!swallowClick.current) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragStart={(e) => dragging && e.preventDefault()}
      >
        {fade ? (
          <div {...slot('track', 'grid')}>
            {items.map(({ key, node, index }) => {
              const on = index === active;
              return (
                <div
                  key={key}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={locale.slideOf(index + 1, count)}
                  aria-hidden={!on || undefined}
                  inert={!on || undefined}
                  data-slot="carousel-slide"
                  className={on ? fadeOn : fadeOff}
                  style={{ transition: duration > 0 ? `opacity ${duration}ms ease` : undefined, ...slideSty }}
                >
                  {node}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            {...slot('track', 'flex', {
              transform: `translateX(calc(${-trackPos * forward * 100}% + ${dragX}px))`,
              transition: transition ? `transform ${duration}ms ease` : 'none',
            })}
          >
            {items.map(({ key, node, index, copy }) => {
              const on = !copy && index === active;
              return (
                <div
                  key={key}
                  role={copy ? undefined : 'group'}
                  aria-roledescription={copy ? undefined : 'slide'}
                  aria-label={copy ? undefined : locale.slideOf(index + 1, count)}
                  aria-hidden={!on || undefined}
                  inert={!on || undefined}
                  data-slot="carousel-slide"
                  className={scrollSlide}
                  style={slideSty}
                >
                  {node}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {arrows && count > 1 && (
        <>
          <button
            type="button"
            data-carousel-nav="prev"
            aria-label={locale.prev}
            disabled={!canPrev}
            onClick={() => userGo(beside(-1))}
            {...slot('arrow', cx(navButton, 'absolute top-1/2 left-2 z-10 -translate-y-1/2 rtl:right-2 rtl:left-auto'))}
          >
            {prevArrow ?? <ChevronLeft className="size-5 rtl:rotate-180" />}
          </button>
          <button
            type="button"
            data-carousel-nav="next"
            aria-label={locale.next}
            disabled={!canNext}
            onClick={() => userGo(beside(1))}
            {...slot('arrow', cx(navButton, 'absolute top-1/2 right-2 z-10 -translate-y-1/2 rtl:right-auto rtl:left-2'))}
          >
            {nextArrow ?? <ChevronRight className="size-5 rtl:rotate-180" />}
          </button>
        </>
      )}

      {dots && count > 1 && (
        <div {...slot('dots', cx('absolute inset-x-0 z-10 flex justify-center', dotPlacement === 'top' ? 'top-0.5' : 'bottom-0.5'))}>
          {slides.map((_, i) => {
            const on = i === active;
            return (
              <button
                key={i}
                type="button"
                data-carousel-nav="dot"
                aria-label={locale.slide(i + 1)}
                aria-current={on || undefined}
                onClick={() => userGo(i)}
                {...dotPart}
              >
                {dotRender ? (
                  dotRender(i, on)
                ) : (
                  <span data-slot="carousel-indicator" className={on ? indicatorOn : indicatorOff} style={indicatorSty}>
                    {on && dotDuration && <span ref={fillRef} className="absolute inset-0 origin-left scale-x-0 rtl:origin-right bg-white" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {auto && <span ref={timerRef} aria-hidden="true" className="pointer-events-none absolute size-0 opacity-0" />}
    </div>
  );
}
