import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import { markValues, normalize, percentOf, snap, stepFrom } from '@klaveriuzent/essential-ui-core/Slider/sliderUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';

/** Parts of a Slider (classNames / styles keys; data-slot="slider-<part>"). */
export type SliderPart = 'root' | 'rail' | 'track' | 'dot' | 'handle' | 'tooltip' | 'mark';

/** A slider value: a number, or [start, end] with `range`. */
export type SliderValue = number | [number, number];

/** A mark with its own style. */
export interface SliderMark {
  /** Text under the rail */
  label: ReactNode;
  /** Style of the label */
  style?: CSSProperties;
}

/** Labels under the rail, keyed by value: { 0: '0', 50: { label: 'Half', style } }. */
export type SliderMarks = Record<number | string, ReactNode | SliderMark>;

/** The value bubble above a handle. */
export interface SliderTooltip {
  /** Text of the bubble; null = no bubble */
  formatter?: (value: number) => ReactNode;
  /** true = always shown, false = never */
  open?: boolean;
}

export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'aria-label'>,
    PartProps<SliderPart> {
  /** Value (controlled); [start, end] with range */
  value?: SliderValue;
  /** Value at the start (uncontrolled); [start, end] with range. @default min / [min, min] */
  defaultValue?: SliderValue;
  /** Called on every move */
  onChange?: (value: SliderValue) => void;
  /** Called once when the drag ends or after a key press; good for reloading data */
  onChangeComplete?: (value: SliderValue) => void;
  /** Two handles for a start–end range. @default false */
  range?: boolean;
  /** Lowest value. @default 0 */
  min?: number;
  /** Highest value. @default 100 */
  max?: number;
  /** Value increment; null = only the marks can be picked. @default 1 */
  step?: number | null;
  /** Labels under the rail at given values; the drag also snaps to them */
  marks?: SliderMarks;
  /** Fill the rail up to the value; false = the handle only. @default true */
  included?: boolean;
  /** Value bubble above the handle while hovered, focused or dragged. formatter sets its text (null = no bubble), open: true = always shown. false = no bubble */
  tooltip?: SliderTooltip | false;
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Disabled; can be set once on Form. @default false */
  disabled?: boolean;
  /** Name for screen readers; range: one text or [start, end] */
  'aria-label'?: string | [string, string];
  /** The value as screen readers say it, e.g. (v) => `Rp ${v}`; default: the tooltip text when it is plain text */
  ariaValueText?: (value: number, index: number) => string;
  /** A rail from bottom (min) to top (max); give the root a height (default 10rem). @default false */
  vertical?: boolean;
  /** This component's texts (names of the range handles); can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Slider'>;
}

const same = (a: SliderValue, b: SliderValue) => (Array.isArray(a) ? Array.isArray(b) && a[0] === b[0] && a[1] === b[1] : a === b);
const markLabel = (m: ReactNode | SliderMark): ReactNode => (m && typeof m === 'object' && 'label' in m ? m.label : m);

const DEFAULT_LOCALE = { start: 'Minimum', end: 'Maximum', startOf: (label: string) => `${label} (min)`, endOf: (label: string) => `${label} (max)` };

/** How far a finger moves along the rail before a touch counts as a drag (and not a page scroll). */
const TOUCH_SLOP = 6;

/**
 * Pick a number (or a start-end range) by dragging along a rail.
 * onChange receives the number, or [start, end] when `range`.
 *
 * @param {number|number[]} value
 * @param {number|number[]} defaultValue
 * @param {(value) => void} onChange            on every move
 * @param {(value) => void} onChangeComplete    once, when the drag ends or after a key press
 * @param {boolean} range        two handles, value is [start, end]
 * @param {number} min           default 0
 * @param {number} max           default 100
 * @param {number|null} step     default 1; null = only the marks can be picked
 * @param {object} marks         { [value]: ReactNode | { label, style } }: labels under the rail
 * @param {boolean} included     fill the rail up to the value (default true)
 * @param {false|{formatter?, open?}} tooltip   bubble above the handle while hovered, focused or
 *                               dragged; formatter(value) sets its text (null hides it), open forces it.
 *                               Escape hides it until the pointer or focus comes back
 * @param {'default'|'small'} size
 * @param {boolean} vertical     a rail from bottom (min) to top (max); give the root a height (default 10rem)
 * @param {(value, index) => string} ariaValueText   the value as screen readers say it ("Rp 50.000"); default
 *                               the tooltip text when it is plain text
 * @param {object} classNames / styles   class / style per part: root, rail (the grey line), track (the
 *                               filled part), dot (a mark's dot on the rail), handle, tooltip, mark (a
 *                               label under the rail)
 * On touch screens a finger moving across the rail scrolls the page; moving along it drags, a tap picks.
 * Other props (data-*, title, ...) reach the root. Defaults for every Slider can come from
 * <ConfigProvider components={{ Slider: {...} }}>.
 */
export default function Slider(props: SliderProps) {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onChangeComplete,
    range = false,
    min = 0,
    max = 100,
    step = 1,
    marks,
    included = true,
    tooltip,
    size = 'default',
    vertical = false,
    ariaValueText,
    locale: localeProp,
    disabled: _disabled,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Slider', props);
  const locale = useComponentLocale('Slider', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('Slider');
  const field = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const disabled = field.disabled;
  const slot = slots('slider', { className, style, classNames, styles });
  const [raw, setRaw] = useControlled(valueProp, defaultValue);
  const value = normalize(raw, { range, min });
  const values: number[] = Array.isArray(value) ? value : [value];

  const marksList = useMemo(() => markValues(marks, min, max), [marks, min, max]);
  const grid = { min, max, step, marks: marksList };

  const railRef = useRef<HTMLDivElement>(null);
  const handleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const latest = useRef<SliderValue>(value);
  latest.current = value;
  // a touch that may still turn out to be a page scroll: where it started
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<number | null>(null); // index of the handle being dragged
  const [hover, setHover] = useState<number | null>(null);
  const [focusRing, setFocusRing] = useState<number | null>(null); // keyboard-focused handle
  const [tipHidden, setTipHidden] = useState(false); // Escape hid the bubble

  const formatter: ((v: number) => ReactNode) | null = tooltip === false ? null : tooltip?.formatter === undefined ? (v) => v : tooltip.formatter;
  const forcedOpen = tooltip === false ? undefined : tooltip?.open;
  const small = size === 'small';

  // Escape also hides a bubble shown on hover while the focus is elsewhere (WCAG 1.4.13)
  useEffect(() => {
    if (hover === null || tipHidden || forcedOpen !== undefined || typeof document === 'undefined') return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setTipHidden(true);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hover, tipHidden, forcedOpen]);

  /** Moves handle i to v (kept on its side of the other handle) and reports the change. */
  const update = (i: number, v: number) => {
    let next: SliderValue = v;
    const cur = latest.current;
    // with `range` the value is always a [start, end] pair (normalize)
    if (range && Array.isArray(cur)) {
      const pair: [number, number] = [...cur];
      pair[i] = i === 0 ? Math.min(v, pair[1]) : Math.max(v, pair[0]);
      next = pair;
    }
    if (same(next, latest.current)) return;
    latest.current = next;
    setRaw(next);
    onChange?.(next);
  };

  const valueAt = (clientX: number, clientY: number) => {
    // the rail is mounted while pointer events run
    const r = railRef.current!.getBoundingClientRect();
    const length = vertical ? r.height : r.width;
    const offset = vertical ? r.bottom - clientY : clientX - r.left;
    const ratio = length ? Math.min(1, Math.max(0, offset / length)) : 0;
    return snap(min + ratio * (max - min), grid);
  };

  /** The handle a pointer at v moves: the nearest; when both sit on the same spot, the side of the click decides. */
  const handleFor = (v: number) => {
    if (!range || !Array.isArray(latest.current)) return 0;
    const [a, b] = latest.current;
    return Math.abs(v - a) < Math.abs(v - b) ? 0 : Math.abs(v - a) > Math.abs(v - b) ? 1 : v > b ? 1 : 0;
  };

  /** Starts moving a handle from a pointer position; true when it did. */
  const grab = (clientX: number, clientY: number) => {
    if (!railRef.current) return false;
    const v = valueAt(clientX, clientY);
    const i = handleFor(v);
    update(i, v);
    setTipHidden(false);
    handleRefs.current[i]?.focus({ preventScroll: true });
    return i;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch') {
      // wait: a finger moving across the rail scrolls the page (touch-action), moving along it drags
      touch.current = { x: e.clientX, y: e.clientY };
      return;
    }
    e.preventDefault(); // no text selection; focus is moved to the handle
    const i = grab(e.clientX, e.clientY);
    if (i !== false) setDrag(i);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag !== null) return update(drag, valueAt(e.clientX, e.clientY));
    const start = touch.current;
    if (!start) return;
    const along = vertical ? Math.abs(e.clientY - start.y) : Math.abs(e.clientX - start.x);
    if (along < TOUCH_SLOP) return;
    touch.current = null;
    const i = grab(e.clientX, e.clientY);
    if (i !== false) setDrag(i);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (touch.current) {
      // a tap: picks the value under the finger
      touch.current = null;
      const before = latest.current;
      if (grab(e.clientX, e.clientY) !== false && !same(before, latest.current)) onChangeComplete?.(latest.current);
      return;
    }
    endDrag();
  };

  const endDrag = () => {
    touch.current = null;
    if (drag === null) return;
    setDrag(null);
    onChangeComplete?.(latest.current);
  };

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      // hides the bubble; a dialog around closes on the next Escape
      if (!tipHidden && forcedOpen === undefined && formatter && (hover === i || focusRing === i || drag === i)) {
        e.stopPropagation();
        setTipHidden(true);
      }
      return;
    }
    const v = values[i];
    const moves: Partial<Record<string, () => number>> = {
      ArrowRight: () => stepFrom(v, 1, grid),
      ArrowUp: () => stepFrom(v, 1, grid),
      ArrowLeft: () => stepFrom(v, -1, grid),
      ArrowDown: () => stepFrom(v, -1, grid),
      PageUp: () => stepFrom(v, 10, grid),
      PageDown: () => stepFrom(v, -10, grid),
      Home: () => min,
      End: () => max,
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const before = latest.current;
    update(i, move());
    if (!same(before, latest.current)) onChangeComplete?.(latest.current);
  };

  const [startPct, endPct] = range ? [percentOf(values[0], min, max), percentOf(values[1], min, max)] : [0, percentOf(values[0], min, max)];
  const inTrack = (v: number) => included && v >= (range ? values[0] : min) && v <= values[values.length - 1];
  const labels = Array.isArray(ariaLabel)
    ? ariaLabel
    : range
      ? [ariaLabel ? locale.startOf(ariaLabel) : locale.start, ariaLabel ? locale.endOf(ariaLabel) : locale.end]
      : [ariaLabel];
  // a point on the rail: left (horizontal) or bottom (vertical), centered on it
  const at = (pct: number): CSSProperties => (vertical ? { bottom: `${pct}%` } : { left: `${pct}%` });
  const center = vertical ? 'left-1/2 -translate-x-1/2 translate-y-1/2' : 'top-1/2 -translate-x-1/2 -translate-y-1/2';
  // the first and last mark labels line up with the rail's ends, so they stay inside on narrow screens
  const markAlign = (pct: number) =>
    vertical ? (pct >= 100 ? 'translate-y-full' : pct <= 0 ? 'bottom-0' : 'translate-y-1/2') : pct <= 0 ? 'translate-x-0' : pct >= 100 ? '-translate-x-full' : '-translate-x-1/2';

  return (
    <div
      {...rest}
      {...slot(
        'root',
        cx(
          'group relative select-none',
          // a finger moving across the rail scrolls the page
          vertical ? 'inline-flex h-40 touch-pan-x' : 'block w-full touch-pan-y',
          vertical ? (small ? 'px-2.5 py-1.5' : 'px-2.5 py-2') : small ? 'px-1.5 py-2.5' : 'px-2 py-2.5',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
        )
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={endDrag}
    >
      <div ref={railRef} className={vertical ? 'relative w-1' : 'relative h-1'}>
        <div {...slot('rail', 'absolute inset-0 rounded-full bg-line-field dark:bg-line-field-dark')} />
        {included && (
          <div
            {...slot(
              'track',
              cx(
                'absolute rounded-full transition-colors',
                vertical ? 'inset-x-0' : 'inset-y-0',
                disabled ? 'bg-ink/25 dark:bg-ink-dark/30' : 'bg-primary group-hover:bg-primary-strong dark:bg-primary-light dark:group-hover:bg-primary-light'
              ),
              vertical ? { bottom: `${startPct}%`, height: `${endPct - startPct}%` } : { left: `${startPct}%`, width: `${endPct - startPct}%` }
            )}
          />
        )}

        {marksList.map((m) => (
          <span
            key={m}
            {...slot(
              'dot',
              cx(
                'absolute size-2 rounded-full border-2 bg-surface dark:bg-surface-dark',
                center,
                inTrack(m) ? (disabled ? 'border-ink/30' : 'border-primary dark:border-primary-light') : 'border-line-field dark:border-line-field-dark'
              ),
              at(percentOf(m, min, max))
            )}
          />
        ))}

        {values.map((v, i) => {
          const text = formatter ? formatter(v) : null;
          const open = forcedOpen ?? ((drag === i || hover === i || focusRing === i) && !tipHidden);
          const valueText = ariaValueText ? ariaValueText(v, i) : typeof text === 'string' || typeof text === 'number' ? String(text) : undefined;
          return (
            <div
              key={i}
              ref={(el) => {
                handleRefs.current[i] = el;
              }}
              role="slider"
              id={i === 0 ? field.id : undefined}
              tabIndex={disabled ? -1 : 0}
              aria-label={labels[i]}
              aria-labelledby={labels[i] ? undefined : (ariaLabelledby ?? field.labelId)}
              aria-valuemin={range && i === 1 ? values[0] : min}
              aria-valuemax={range && i === 0 ? values[1] : max}
              aria-valuenow={v}
              aria-valuetext={valueText}
              aria-orientation={vertical ? 'vertical' : 'horizontal'}
              aria-disabled={disabled || undefined}
              onKeyDown={disabled ? undefined : onKeyDown(i)}
              onPointerEnter={() => {
                setHover(i);
                setTipHidden(false);
              }}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
              onFocus={(e) => {
                if (!e.currentTarget.matches(':focus-visible')) return;
                setFocusRing(i);
                setTipHidden(false);
              }}
              onBlur={() => setFocusRing((f) => (f === i ? null : f))}
              {...slot(
                'handle',
                cx(
                  'absolute z-10 rounded-full border-2 bg-surface shadow-sm transition-[box-shadow] outline-none dark:bg-surface-dark',
                  center,
                  // the hit area reaches 24 × 24 px around the smaller visible dot
                  "before:absolute before:rounded-full before:content-['']",
                  small ? 'size-3 before:-inset-1.5' : 'size-3.5 before:-inset-[5px]',
                  disabled
                    ? 'border-ink/30 dark:border-ink-dark/40'
                    : 'border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-primary-light dark:focus-visible:outline-primary-light',
                  !disabled && (drag === i || hover === i) && 'ring-4 ring-primary/15'
                ),
                at(percentOf(v, min, max))
              )}
            >
              {open && text !== null && text !== undefined && text !== '' && (
                <span
                  {...slot(
                    'tooltip',
                    cx(
                      'pointer-events-none absolute rounded-md bg-neutral-800 px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-md dark:bg-neutral-600',
                      vertical ? 'top-1/2 left-full ml-2.5 -translate-y-1/2' : 'bottom-full left-1/2 mb-2.5 -translate-x-1/2'
                    )
                  )}
                >
                  {text}
                  {/* the arrow takes the bubble's color, also when classNames.tooltip changes it */}
                  <span
                    className={cx(
                      'absolute size-2 rotate-45 bg-inherit',
                      vertical ? 'top-1/2 right-full translate-x-1 -translate-y-1/2' : 'top-full left-1/2 -translate-x-1/2 -translate-y-1'
                    )}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {marksList.length > 0 && (
        <div className={cx('relative', vertical ? (small ? 'ml-2' : 'ml-2.5') : cx('h-5', small ? 'mt-2' : 'mt-2.5'))}>
          {marksList.map((m) => {
            const mark = marks?.[m] ?? marks?.[String(m)];
            const pct = percentOf(m, min, max);
            return (
              <span
                key={m}
                {...slot(
                  'mark',
                  cx(
                    'absolute text-xs whitespace-nowrap',
                    vertical ? 'left-0' : 'top-0',
                    markAlign(pct),
                    inTrack(m) || (!included && values.includes(m)) ? 'text-ink/85 dark:text-ink-dark/85' : 'text-ink/65 dark:text-ink-dark/65'
                  ),
                  { ...(vertical && pct <= 0 ? null : at(pct)), ...(mark && typeof mark === 'object' && 'label' in mark ? mark.style : null) }
                )}
              >
                {markLabel(mark)}
              </span>
            );
          })}
          {/* vertical: invisible copies give the label column its width */}
          {vertical &&
            marksList.map((m) => (
              <span key={m} aria-hidden="true" className="invisible block h-0 overflow-hidden text-xs whitespace-nowrap">
                {markLabel(marks?.[m] ?? marks?.[String(m)])}
              </span>
            ))}
        </div>
      )}
    </div>
  );
}
