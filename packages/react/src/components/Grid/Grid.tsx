import { createContext, useContext } from 'react';
import { BREAKPOINTS, pickResponsive, useBreakpoint } from '../../lib/breakpoints.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { Breakpoint, Responsive, Screens } from '../../lib/breakpoints.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of a Row / Col (classNames / styles keys; data-slot="row" / "col"). */
export type RowPart = 'root';
export type ColPart = 'root';

/** Vertical alignment of the columns in a Row. */
export type RowAlign = 'top' | 'middle' | 'bottom' | 'stretch';

/** Horizontal alignment of the columns in a Row. */
export type RowJustify = 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';

/** Space between columns in px: one value, or one per breakpoint ({ xs: 8, md: 16 }). */
export type GutterValue = Responsive<number>;

export interface RowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<RowPart> {
  /**
   * Space between columns (px); [horizontal, vertical]; or a responsive object { xs: 8, md: 16 }. The row reaches out
   * by half the gutter on each side (negative margin), so put it in a container with at least that much padding,
   * or the page can scroll sideways on a narrow screen. @default 0
   */
  gutter?: GutterValue | [GutterValue, GutterValue];
  /** Vertical alignment of the columns (also a responsive object) */
  align?: Responsive<RowAlign>;
  /** Horizontal alignment of the columns (also a responsive object) */
  justify?: Responsive<RowJustify>;
  /** Columns wrap to the next line when full. @default true */
  wrap?: boolean;
  children?: ReactNode;
}

/** Column settings that a breakpoint prop (xs ... xxl) may override. */
export interface ColSize {
  /** Width in columns (out of 24); 0 hides it */
  span?: number;
  /** Empty columns on the left. @default 0 */
  offset?: number;
  /** Display order. Only the look changes: keyboard and screen readers still follow the source order */
  order?: number;
  /** Move toward the end (right; left on a right-to-left page) by a number of columns. Look only, like order. @default 0 */
  push?: number;
  /** Move toward the start (left; right on a right-to-left page) by a number of columns. Look only, like order. @default 0 */
  pull?: number;
  /** Number = ratio, '120px' = fixed width, 'auto' = fill the remaining space */
  flex?: number | string;
}

export interface ColProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, ColSize, PartProps<ColPart> {
  /** span, or { span, offset, ... }, for screens ≥ 0 px */
  xs?: number | ColSize;
  /** span, or { span, offset, ... }, for screens ≥ 576 px */
  sm?: number | ColSize;
  /** span, or { span, offset, ... }, for screens ≥ 768 px */
  md?: number | ColSize;
  /** span, or { span, offset, ... }, for screens ≥ 992 px */
  lg?: number | ColSize;
  /** span, or { span, offset, ... }, for screens ≥ 1200 px */
  xl?: number | ColSize;
  /** span, or { span, offset, ... }, for screens ≥ 1600 px */
  xxl?: number | ColSize;
  children?: ReactNode;
}

/*
 * 24-column grid: <Row gutter={16}><Col span={12} md={8}>...</Col></Row>
 * Widths are inline styles (span / 24), so no class per column count is needed.
 */

const RowContext = createContext<{ gutter: [number, number] }>({ gutter: [0, 0] });

const ALIGN: Record<RowAlign, string> = { top: 'items-start', middle: 'items-center', bottom: 'items-end', stretch: 'items-stretch' };
const JUSTIFY: Record<RowJustify, string> = {
  start: 'justify-start',
  end: 'justify-end',
  center: 'justify-center',
  'space-between': 'justify-between',
  'space-around': 'justify-around',
  'space-evenly': 'justify-evenly',
};

/** gutter: number | [h, v] | { xs: 8, md: 16 } | [{...}, {...}] -> [h, v] in px for the current screen. */
function resolveGutter(gutter: GutterValue | [GutterValue, GutterValue], screens: Screens): [number, number] {
  const [h, v]: [GutterValue, GutterValue] = Array.isArray(gutter) ? gutter : [gutter, 0];
  return [pickResponsive(h, screens, 0) ?? 0, pickResponsive(v, screens, 0) ?? 0];
}

/**
 * @param {number|object|Array} gutter   space between columns in px; [horizontal, vertical]; responsive object
 * @param {'top'|'middle'|'bottom'|'stretch'} align   vertical alignment (also a responsive object)
 * @param {'start'|'end'|'center'|'space-between'|'space-around'|'space-evenly'} justify   (also a responsive object)
 * @param {boolean} wrap   default true
 * @param {object} classNames / styles   { root } (data-slot="row"); defaults from <ConfigProvider components={{ Row: {...} }}>
 */
export function Row(props: RowProps) {
  const { gutter = 0, align, justify, wrap = true, className, style, classNames, styles, children, ...rest } = useComponentProps('Row', props);
  const slot = slots('row', { className, style, classNames, styles });
  const screens = useBreakpoint();
  const [h, v] = resolveGutter(gutter, screens);
  const a = pickResponsive(align, screens);
  const j = pickResponsive(justify, screens);
  return (
    <RowContext.Provider value={{ gutter: [h, v] }}>
      <div
        {...rest}
        {...slot('root', cx('flex', wrap ? 'flex-wrap' : 'flex-nowrap', a && ALIGN[a], j && JUSTIFY[j]), { marginInline: h ? -h / 2 : undefined, rowGap: v || undefined })}
      >
        {children}
      </div>
    </RowContext.Provider>
  );
}

/** flex prop -> CSS flex value (number = grow ratio, '100px' = fixed basis, 'auto' / 'none' as is). */
function flexValue(flex: number | string): string {
  if (typeof flex === 'number') return `${flex} ${flex} auto`;
  if (/^\d+(\.\d+)?(px|em|rem|%)$/.test(flex)) return `0 0 ${flex}`;
  return flex;
}

/**
 * @param {number} span     columns out of 24; 0 hides the column
 * @param {number} offset   empty columns on the left
 * @param {number} order
 * @param {number} push / pull   move right / left by columns
 * @param {string|number} flex
 * @param {number|object} xs, sm, md, lg, xl, xxl   span, or { span, offset, order, push, pull, flex }, per screen
 * @param {object} classNames / styles   { root } (data-slot="col"); defaults from <ConfigProvider components={{ Col: {...} }}>
 */
export function Col(colProps: ColProps) {
  const { span, offset, order, push, pull, flex, xs, sm, md, lg, xl, xxl, className, style, classNames, styles, children, ...rest } = useComponentProps('Col', colProps);
  const slot = slots('col', { className, style, classNames, styles });
  const screens = useBreakpoint();
  const { gutter } = useContext(RowContext);

  // Base props, overridden by the largest matching breakpoint prop 
  const props: ColSize = { span, offset, order, push, pull, flex };
  const sizes: Record<Breakpoint, number | ColSize | undefined> = { xs, sm, md, lg, xl, xxl };
  for (const [name] of [...BREAKPOINTS].reverse()) {
    const s = sizes[name];
    if (s === undefined || !screens[name]) continue;
    Object.assign(props, typeof s === 'object' ? s : { span: s });
  }

  if (props.span === 0) return null;
  const pct = (n: number) => `${(n / 24) * 100}%`;
  const sizeStyle =
    props.flex !== undefined
      ? { flex: flexValue(props.flex), minWidth: 0 }
      : props.span !== undefined
        ? { flex: `0 0 ${pct(props.span)}`, maxWidth: pct(props.span) }
        : { maxWidth: '100%' }; // no span: as wide as its content

  return (
    <div
      {...rest}
      {...slot('root', 'relative min-h-px', {
        ...sizeStyle,
        paddingInline: gutter[0] ? gutter[0] / 2 : undefined,
        marginInlineStart: props.offset ? pct(props.offset) : undefined,
        order: props.order,
        // logical sides, so push / pull follow a right-to-left page
        insetInlineStart: props.push ? pct(props.push) : undefined,
        insetInlineEnd: props.pull ? pct(props.pull) : undefined,
      })}
    >
      {children}
    </div>
  );
}

/** Grid.useBreakpoint(): { xs, sm, md, lg, xl, xxl } booleans for the current window width. */
const Grid = { useBreakpoint };

export default Grid;
