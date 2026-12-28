import { useMemo } from 'react';
import { bars, invalidChar } from '@klaveriuzent/essential-ui-core/Barcode/barcodeUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes } from 'react';

/** Parts of a Barcode (classNames / styles keys; data-slot="barcode-<part>"). */
export type BarcodePart = 'root' | 'bars' | 'text' | 'error' | 'empty';

// the root is an <svg> (a <div> when the value is empty or cannot be encoded), so handlers get a plain Element
export interface BarcodeProps extends Omit<HTMLAttributes<Element>, 'className' | 'style' | 'children' | 'color'>, PartProps<BarcodePart> {
  /** ASCII text: letters, digits, spaces, common punctuation */
  value?: string;
  /** Bar height (px). @default 60 */
  height?: number;
  /** Width of the narrowest bar (px). @default 2 */
  barWidth?: number;
  /** Blank space left / right, in narrowest-bar widths. @default 10 */
  margin?: number;
  /** Bar and text color. @default '#000000' */
  color?: string;
  /** Background color. @default '#ffffff' */
  bgColor?: string;
  /** The value as text under the bars. @default true */
  showText?: boolean;
  /** Size of the text under the bars (px). @default 14 */
  fontSize?: number;
  /** Texts: label, invalid, invalidChar, empty */
  locale?: ComponentLocaleProp<'Barcode'>;
  /** Name for screen readers (default "Barcode: <value>") */
  'aria-label'?: string;
}

const DEFAULT_LOCALE = {
  label: 'Barcode',
  invalid: 'This text cannot be made into a barcode. Use letters, digits, spaces or common punctuation.',
  invalidChar: (char: string) => `The character "${char}" cannot be used. Use letters, digits, spaces or common punctuation.`,
  empty: 'No value for the barcode yet',
};

/**
 * Code 128 barcode drawn as SVG, e.g. on a goods receipt or material label. Digit runs are packed
 * two per symbol automatically, so numbers stay short. An empty value shows a short text instead of
 * bars, and a value with a character that cannot be encoded names that character.
 * The SVG shrinks with its container but never below 1 px per narrowest bar (thinner bars do not scan):
 * on narrow screens put it in a box with `overflow-x-auto`.
 *
 * @param {string} value       printable ASCII text (letters, digits, - / . and spaces)
 * @param {number} height      bar height in px (default 60)
 * @param {number} barWidth    width of the narrowest bar in px (default 2)
 * @param {number} margin      quiet zone on each side, in narrow-bar widths (default 10)
 * @param {string} color       bars and text (default #000)
 * @param {string} bgColor     background (default #fff; scanners need light behind the bars)
 * @param {boolean} showText   the value as text under the bars (default true)
 * @param {number} fontSize    px, default 14
 * @param {object} classNames / styles   class / style per part: root, bars (the group of bars), text, error
 *                             (data-slot="barcode-<part>")
 * Defaults for every Barcode can come from <ConfigProvider components={{ Barcode: {...} }}>.
 */
export default function Barcode(props: BarcodeProps) {
  const {
  value = '',
  height = 60,
  barWidth = 2,
  margin = 10,
  color = '#000000',
  bgColor = '#ffffff',
  showText = true,
  fontSize = 14,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Barcode', props);
  const slot = slots('barcode', { className, style, classNames, styles });
  const locale = useComponentLocale('Barcode', DEFAULT_LOCALE, localeProp);
  const drawn = useMemo(() => {
    if (!value) return null;
    try {
      return bars(value, margin);
    } catch {
      return null;
    }
  }, [value, margin]);

  if (!value) {
    return (
      <div role="img" aria-label={locale.empty} {...rest} {...slot('root', 'inline-flex items-center rounded border border-dashed border-line px-3 py-2 text-xs text-ink/70 dark:border-line-dark dark:text-ink-dark/70')}>
        <span {...slot('empty')}>{locale.empty}</span>
      </div>
    );
  }

  if (!drawn) {
    const bad = invalidChar(value);
    const message = bad ? locale.invalidChar(bad) : locale.invalid;
    return (
      <div role="img" aria-label={message} {...rest} {...slot('root', 'inline-flex items-center rounded border border-danger/40 px-3 py-2 text-xs text-danger dark:text-danger-light')}>
        <span {...slot('error')}>{message}</span>
      </div>
    );
  }

  const textH = showText ? Math.round(fontSize * 1.5) : 0;
  const pad = 6;
  const w = drawn.width * barWidth;
  const h = height + textH + pad * 2;

  return (
    <svg
      role="img"
      aria-label={ariaLabel ?? `${locale.label}: ${value}`}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      {...rest}
      {...slot('root', 'block max-w-full', { height: 'auto', minWidth: drawn.width * Math.min(barWidth, 1) })}
    >
      <rect width={w} height={h} fill={bgColor} />
      <g fill={color} shapeRendering="crispEdges" {...slot('bars')}>
        {drawn.bars.map(([x, bw]) => (
          <rect key={x} x={x * barWidth} y={pad} width={bw * barWidth} height={height} />
        ))}
      </g>
      {showText && (
        <text x={w / 2} y={pad + height + fontSize * 1.15} textAnchor="middle" fontSize={fontSize} fill={color} fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" letterSpacing="0.08em" {...slot('text')}>
          {value}
        </text>
      )}
    </svg>
  );
}
