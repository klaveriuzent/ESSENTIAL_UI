import { useId, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { fillOf, formatRateValue, samePoint, snapValue, stepValue, valueAt } from '@klaveriuzent/essential-ui-core/Rate/rateUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize, FieldStatus } from '../Form/context.ts';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Parts of a Rate (classNames / styles keys; data-slot="rate-<part>"). */
export type RatePart = 'root' | 'item';

/** What a function `character` receives: the star's index (0-based) and the value shown. */
export interface RateCharacterInfo {
  index: number;
  value: number;
  /** true for the filled drawing of the symbol, false for the empty one under it: return an outline there */
  filled: boolean;
}

export interface RateProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'color'>,
    PartProps<RatePart> {
  /** Number of stars. @default 5 */
  count?: number;
  /** Value (controlled) */
  value?: number;
  /** Value at the start (uncontrolled). @default 0 */
  defaultValue?: number;
  /** Receives the number of stars */
  onChange?: (value: number) => void;
  /** Value under the pointer */
  onHoverChange?: (value: number | undefined) => void;
  /** Half stars (click the left half). @default false */
  allowHalf?: boolean;
  /** Click the same value again to clear it. @default true */
  allowClear?: boolean;
  /** Symbol instead of the star */
  character?: ReactNode | ((info: RateCharacterInfo) => ReactNode);
  /** Hint per star */
  tooltips?: string[];
  /** Only shows the value (an image with a name, not focusable). @default false */
  readOnly?: boolean;
  /** Disabled; can be set once on Form. @default false */
  disabled?: boolean;
  /** Size; can be set once on Form. @default 'middle' */
  size?: ComponentSize;
  /** Validation status; Form.Item sets it. 'error' outlines the empty stars in red and sets aria-invalid */
  status?: FieldStatus;
  /** Filled color (a CSS color); default amber */
  color?: string;
  /** Name for screen readers; default the Form.Item label, else "Rating" */
  'aria-label'?: string;
  /** Texts: label, valueText, empty, clearHint */
  locale?: ComponentLocaleProp<'Rate'>;
}

const DEFAULT_LOCALE = {
  // name when there is no aria-label / aria-labelledby / Form.Item label
  label: 'Rating',
  // screen reader value: the number already uses the locale's decimal separator
  valueText: (value: string, count: number) => `${value} of ${count} stars`,
  empty: 'Not rated',
  // tooltip on the chosen star when clicking it again clears the value
  clearHint: 'Click again to clear',
};

const STAR_PATH =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';

/** Star (24x24) in currentColor: an outline when empty, solid when filled (shape, not only color). */
function Star({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="block size-[1em]" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
      <path d={STAR_PATH} />
    </svg>
  );
}

// star size; every star (and with allowHalf every half) gets a hit area of at least 24 x 24 px
const SIZES: Record<ComponentSize, string> = { small: 'text-base', middle: 'text-xl', large: 'text-3xl gap-1' };

/**
 * Star rating, e.g. evaluating a vendor's quality, delivery and price.
 *
 * @param {number} count           number of stars (default 5)
 * @param {number} value / defaultValue
 * @param {(value: number) => void} onChange
 * @param {(value: number|undefined) => void} onHoverChange
 * @param {boolean} allowHalf      half stars (click the left half of a star)
 * @param {boolean} allowClear     clicking the current value again clears it (default true); a double click does not clear
 * @param {ReactNode|((info: { index, value, filled }) => ReactNode)} character   your own symbol instead of the star
 * @param {string[]} tooltips      hint per star, e.g. ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];
 *                                 also shown above the stars while they have keyboard focus
 * @param {boolean} disabled
 * @param {boolean} readOnly       shows the value as an image with a name ("Rating: 4.5 of 5 stars"), not focusable
 * @param {'small'|'middle'|'large'} size   can come from Form
 * @param {'error'|'warning'} status        from Form.Item; 'error' sets aria-invalid and red outlines
 * @param {string} color           filled color (any CSS color); default amber
 * @param {object} locale          texts: label, valueText, empty, clearHint
 * @param {object} classNames / styles   class / style per part: root, item (one star)
 * Other props (data-*, title, ...) reach the root. Defaults for every Rate can come from
 * <ConfigProvider components={{ Rate: {...} }}>.
 */
export default function Rate(props: RateProps) {
  const {
    count = 5,
    value: valueProp,
    defaultValue = 0,
    onChange,
    onHoverChange,
    allowHalf = false,
    allowClear = true,
    character,
    tooltips,
    disabled: _disabled,
    readOnly = false,
    size: _size,
    status: _status,
    color,
    locale: localeProp,
    id: idProp,
    className,
    style,
    autoFocus,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Rate', props);
  const preset = useFieldPreset('Rate');
  // own props only: a ConfigProvider preset sits under the Form's size / disabled
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: props.status, id: idProp, preset });
  const locale = useComponentLocale('Rate', DEFAULT_LOCALE, localeProp);
  const { decimalSeparator } = useFormatLocale();
  const slot = slots('rate', { className, style, classNames, styles });
  const valueId = useId();
  const disabled = field.disabled;
  const size = field.size;
  const [raw, setRaw] = useControlled(valueProp, defaultValue);
  const value = snapValue(raw, allowHalf);
  const [hover, setHover] = useState<number | null>(null);
  // where the last click happened: no preview until the pointer moves away from it
  const clickedAt = useRef<{ x: number; y: number } | null>(null);
  const still = disabled || readOnly;
  const shown = hover ?? value;
  const invalid = field.status === 'error';

  const setHoverValue = (v: number | null) => {
    if (v === hover) return;
    setHover(v);
    onHoverChange?.(v ?? undefined);
  };

  const commit = (v: number, e: MouseEvent<HTMLSpanElement>) => {
    const clearing = allowClear && v === value;
    // the second click of a double click must not wipe the value it just set
    if (clearing && e.detail > 1) return;
    const next = clearing ? 0 : v;
    if (next === value) return;
    setRaw(next);
    onChange?.(next);
    // show the saved value at once (also an emptied one) until the pointer moves again
    clickedAt.current = { x: e.clientX, y: e.clientY };
    setHoverValue(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (still) return;
    const dir = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Partial<Record<string, 1 | -1>>)[e.key];
    let next: number | null = null;
    if (dir) next = stepValue(value, dir, { count, allowHalf });
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count;
    else if (/^[0-9]$/.test(e.key) && Number(e.key) <= count) next = Number(e.key);
    if (next === null) return;
    e.preventDefault();
    if (next !== value) {
      setRaw(next);
      onChange?.(next);
    }
  };

  const filledStyle = color ? { color } : undefined;
  const label = (v: number) => (v > 0 ? tooltips?.[Math.ceil(v) - 1] : undefined);
  const numberText = value > 0 ? locale.valueText(formatRateValue(value, decimalSeparator), count) : locale.empty;
  const valueText = label(value) ? `${numberText}, ${label(value)}` : numberText;
  // name: own aria-label, else aria-labelledby / the Form.Item label, else the locale's "Rating"
  const labelledby = ariaLabel ? undefined : (ariaLabelledby ?? field.labelId);
  const name = ariaLabel ?? (labelledby ? undefined : locale.label);
  const custom = character !== undefined && character !== null;
  const hitSize = allowHalf ? 'min-w-12 min-h-6' : 'min-w-6 min-h-6';

  // read-only: an image with a name that says the value; not a slider, not in the tab order
  const a11y = readOnly
    ? {
        role: 'img',
        'aria-label': name ? `${name}: ${valueText}` : undefined,
        'aria-labelledby': name ? undefined : `${labelledby} ${valueId}`,
      }
    : {
        role: 'slider',
        tabIndex: disabled ? -1 : 0,
        autoFocus,
        'aria-label': name,
        'aria-labelledby': labelledby,
        'aria-valuemin': 0,
        'aria-valuemax': count,
        'aria-valuenow': value,
        'aria-valuetext': valueText,
        'aria-invalid': invalid || undefined,
        'aria-disabled': disabled || undefined,
      };
  const focusHint = !still && label(value);

  return (
    <div
      {...rest}
      id={field.id}
      {...a11y}
      onKeyDown={onKeyDown}
      onPointerLeave={() => {
        clickedAt.current = null;
        if (!still) setHoverValue(null);
      }}
      {...slot(
        'root',
        cx(
          'group/rate relative inline-flex items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-surface-dark',
          SIZES[size] ?? SIZES.middle,
          disabled && 'opacity-50'
        )
      )}
    >
      {readOnly && !name && (
        <span id={valueId} hidden>
          {valueText}
        </span>
      )}
      {Array.from({ length: count }, (_, i) => {
        const fill = fillOf(i, shown);
        const symbol = (filled: boolean) => (typeof character === 'function' ? character({ index: i, value: shown, filled }) : character);
        const pick = (e: MouseEvent<HTMLSpanElement>) => {
          const r = e.currentTarget.getBoundingClientRect();
          return valueAt(i, r.width ? (e.clientX - r.left) / r.width : 1, allowHalf);
        };
        // the chosen star while the pointer is on it: clicking again clears
        const clearHint = allowClear && value > 0 && hover === value && Math.ceil(value) - 1 === i ? locale.clearHint : '';
        const tip = [tooltips?.[i], clearHint].filter(Boolean).join(' · ');
        const star = (
          <span
            key={i}
            onPointerMove={
              still
                ? undefined
                : (e) => {
                    if (samePoint(clickedAt.current, e.clientX, e.clientY)) return;
                    clickedAt.current = null;
                    setHoverValue(pick(e));
                  }
            }
            onClick={still ? undefined : (e) => commit(pick(e), e)}
            {...slot(
              'item',
              cx(
                'inline-flex items-center justify-center leading-none',
                hitSize,
                still ? (disabled ? 'cursor-not-allowed' : 'cursor-default') : 'cursor-pointer'
              )
            )}
          >
            <span
              className={cx(
                'relative inline-flex transition-transform motion-reduce:transition-none motion-reduce:transform-none',
                !still && hover !== null && Math.ceil(hover) === i + 1 && 'scale-110'
              )}
            >
              {/* empty symbol underneath (an outline of at least 3:1; your own symbol is drawn smaller, so it does not differ by color only), the filled part on top clipped to 0 / 50 / 100% */}
              <span aria-hidden="true" className={cx('inline-flex', invalid ? 'text-danger dark:text-danger-light' : 'text-line-field dark:text-line-field-dark')}>
                {custom ? <span className="inline-flex scale-75">{symbol(false)}</span> : <Star />}
              </span>
              <span
                className={cx('absolute inset-y-0 left-0 overflow-hidden', !color && 'text-amber-600 dark:text-amber-400')}
                style={{ width: `${fill * 100}%`, ...filledStyle }}
                aria-hidden="true"
              >
                {custom ? symbol(true) : <Star filled />}
              </span>
            </span>
          </span>
        );
        return !still && (tooltips?.[i] || allowClear) ? (
          <Tooltip key={i} title={tip}>
            {star}
          </Tooltip>
        ) : (
          star
        );
      })}
      {focusHint && (
        // keyboard users see the meaning of the value too (the hover tooltips are pointer only)
        <span
          aria-hidden="true"
          className="pointer-events-none invisible absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-md bg-neutral-800 px-2 py-1 text-xs leading-normal font-medium whitespace-nowrap text-white shadow-md group-focus-visible/rate:visible dark:bg-neutral-600"
        >
          {focusHint}
        </span>
      )}
    </div>
  );
}
