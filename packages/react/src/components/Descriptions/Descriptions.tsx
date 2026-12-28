import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { pickResponsive, useBreakpoint } from '../../lib/breakpoints.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { MIN_CELL_SIDE, MIN_CELL_STACKED, STACK_BELOW, fitColumns, isEmptyValue, toRows } from '@klaveriuzent/essential-ui-core/Descriptions/descriptions.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { PartClassNames, PartProps, PartStyles } from '../ConfigProvider/componentProps.ts';
import type { Responsive } from '../../lib/breakpoints.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';

/** Parts of Descriptions (classNames / styles keys; data-slot="descriptions-<part>"). */
export type DescriptionsPart = 'root' | 'header' | 'title' | 'extra' | 'view' | 'row' | 'item' | 'label' | 'content';

/** Parts an item may style on its own. */
export type DescriptionsItemPart = 'label' | 'content';

/** One label / value pair of Descriptions. */
export interface DescriptionsItem {
  /** React key; the index when left out */
  key?: Key;
  /** Label */
  label?: ReactNode;
  /** Value */
  children?: ReactNode;
  /** Columns this item takes; 'filled' = rest of the row. @default 1 */
  span?: number | 'filled';
  /** Class for this item: on the item cell (plain) or on the value cell (bordered) */
  className?: string;
  /** Style for this item: on the item cell (plain) or on the value cell (bordered) */
  style?: CSSProperties;
  /** Class of this item's label and value only; layered over the Descriptions ones */
  classNames?: PartClassNames<DescriptionsItemPart>;
  /** Style of this item's label and value only; layered over the Descriptions ones */
  styles?: PartStyles<DescriptionsItemPart>;
}

export interface DescriptionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<DescriptionsPart> {
  /** Labels and values. @default [] */
  items?: DescriptionsItem[];
  /** Title */
  title?: ReactNode;
  /** Content on the right of the title (e.g. an Edit button) */
  extra?: ReactNode;
  /** Rows in a box with lines between them. @default false */
  bordered?: boolean;
  /** Items per row, fixed or per screen size. @default { xs: 1, sm: 2, md: 3, lg: 3, xl: 3, xxl: 4 } */
  column?: Responsive<number>;
  /** Label above (vertical) or beside (horizontal) the value. @default 'vertical'; 'horizontal' when bordered */
  layout?: 'vertical' | 'horizontal';
  /** Density. @default 'default' */
  size?: 'default' | 'middle' | 'small';
  /** ":" after labels (horizontal layout, not bordered). @default false */
  colon?: boolean;
  /** Label style */
  labelStyle?: CSSProperties;
  /** Value style */
  contentStyle?: CSSProperties;
  /** Fixed label width in the horizontal layout, e.g. 160 or "30%" */
  labelWidth?: number | string;
  /** Heading level of the title (h1-h6). @default 3 */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Data is still loading: placeholder bars in the shape of the list, "Loading" for screen readers. @default false */
  loading?: boolean;
  /** Name of the list / table (when there is no title, or to replace it) */
  'aria-label'?: string;
  /** Id of the element that names the list / table. @default the title's id */
  'aria-labelledby'?: string;
  /** Texts (empty, emptyList, loading); defaults from ConfigProvider locale */
  locale?: ComponentLocaleProp<'Descriptions'>;
}

/** An item placed in a row: its span is a number of columns. */
type PlacedItem = Omit<DescriptionsItem, 'span'> & { span: number };

const DEFAULT_COLUMN = { xxl: 4, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 };

const DEFAULT_LOCALE = {
  empty: 'No data',
  emptyList: 'No details',
  loading: 'Loading',
};

// layout effect in the browser (no flash of the wrong column count), plain effect on the server
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Width of the element in px, kept up to date; null on the server and where ResizeObserver is missing. */
function useBoxWidth(ref: { current: HTMLElement | null }): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const set = (w: number) => setWidth(w > 0 ? Math.round(w) : null);
    set(el.getBoundingClientRect().width);
    const ro = new ResizeObserver((entries) => set(entries[0]?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

/** A value, or "–" with a screen reader text when it shows nothing. */
function shown(value: ReactNode, t: ComponentLocale<'Descriptions'>): ReactNode {
  if (!isEmptyValue(value)) return value;
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{t.empty}</span>
    </>
  );
}

const BAR = 'inline-block max-w-full rounded bg-ink/10 align-middle motion-safe:animate-pulse dark:bg-ink-dark/15';

/** Bordered cell padding per size, split per side so cells can drop one side without class conflicts. */
const CELL_PAD: Record<'default' | 'middle' | 'small', { x: string; t: string; b: string }> = {
  default: { x: 'px-6', t: 'pt-4', b: 'pb-4' },
  middle: { x: 'px-6', t: 'pt-3', b: 'pb-3' },
  small: { x: 'px-4', t: 'pt-2', b: 'pb-2' },
};

/** One item's label / value props: the shared part class + style, then that item's own classNames / styles. */
function itemPart(
  name: DescriptionsItemPart,
  base: string,
  baseStyle: CSSProperties | undefined,
  item: PlacedItem,
  extraClass?: string,
  extraStyle?: CSSProperties,
): { 'data-slot': string; className: string | undefined; style: CSSProperties | undefined } {
  const own = item.classNames?.[name];
  const ownStyle = item.styles?.[name];
  const className = own || extraClass ? tw(base, own, extraClass) : base;
  const style = ownStyle || extraStyle ? { ...baseStyle, ...ownStyle, ...extraStyle } : baseStyle;
  return { 'data-slot': `descriptions-${name}`, className: className || undefined, style };
}

/**
 * Read-only key/value details.
 *
 * @param {{key?, label, children, span?, className?, style?, classNames?, styles?}[]} items   span: columns this
 *        item takes, or 'filled' for the rest of the row; className / style go on the item cell (plain) or the
 *        value cell (bordered); classNames / styles { label, content } style that item's label and value
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra          content on the right of the title (e.g. an Edit button)
 * @param {boolean} bordered               rows in a box with lines between them
 * @param {number|{xs,sm,md,lg,xl,xxl}} column   items per row (responsive by default)
 * @param {'vertical'|'horizontal'} layout  vertical: small caps label above the value (default without
 *                                         bordered); horizontal: label beside the value (default with bordered)
 * @param {'default'|'middle'|'small'} size
 * @param {boolean} colon                  ":" after labels (horizontal, not bordered)
 * @param {number|string} labelWidth       fixed label width in the horizontal layout, e.g. 160 or '30%'
 * @param {1|2|3|4|5|6} titleLevel        heading level of the title (default 3); the title names the list / table
 * @param {boolean} loading                placeholder bars in the shape of the list while data loads
 * @param {string} aria-label / aria-labelledby   name of the list / table (instead of the title)
 * @param {object} locale                  texts: empty (read for a value that shows "–"), emptyList, loading
 * Plain: a <dl> (dt / dd per item); bordered: a <table> whose value cells point at their own label (headers).
 * Columns are cut to what fits the box; a bordered box narrower than 480 px puts labels above values.
 * @param {object} labelStyle / contentStyle
 * @param {object} classNames / styles     class / style per part: root, header, title, extra, view, row, item,
 *                                         label, content (data-slot="descriptions-<part>"); row is a bordered
 *                                         table row, item a cell of the plain grid
 * Defaults for every Descriptions can come from <ConfigProvider components={{ Descriptions: {...} }}>.
 */
export default function Descriptions(props: DescriptionsProps) {
  const {
    items = [],
    title,
    extra,
    bordered = false,
    column = DEFAULT_COLUMN,
    layout: layoutProp,
    size = 'default',
    colon = false,
    labelWidth,
    labelStyle: labelStyleProp,
    contentStyle,
    titleLevel = 3,
    loading = false,
    locale: localeProp,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    className,
    style,
    classNames,
    styles,
    ...rest // id, other aria-*, data-* reach the root element
  } = useComponentProps('Descriptions', props);
  const t = useComponentLocale('Descriptions', DEFAULT_LOCALE, localeProp);
  const slot = slots('descriptions', { className, style, classNames, styles });
  const uid = useId();
  const titleId = `${uid}-title`;
  const rootRef = useRef<HTMLDivElement>(null);
  const boxWidth = useBoxWidth(rootRef);
  const screens = useBreakpoint();
  // a narrow box (phone, side panel, 200 % zoom) puts bordered labels above their values
  const stacked = bordered && boxWidth !== null && boxWidth < STACK_BELOW;
  const vertical = stacked || (layoutProp ?? (bordered ? 'horizontal' : 'vertical')) === 'vertical';
  // columns per window size, then cut to what fits the box itself
  const columns = fitColumns(pickResponsive(column, screens, 1) ?? 1, boxWidth, bordered && !vertical ? MIN_CELL_SIDE : MIN_CELL_STACKED);
  const level = Math.min(6, Math.max(1, Math.round(Number(titleLevel)) || 3));
  const Heading = `h${level}` as 'h3';
  // the list / table is named by aria-labelledby, else aria-label, else the title
  const name = {
    'aria-label': ariaLabelledBy ? undefined : ariaLabel,
    'aria-labelledby': ariaLabelledBy ?? (ariaLabel || !title ? undefined : titleId),
  };
  // loading: the labels that are known (or placeholders) with bars for values, hidden from screen readers
  const shownItems: DescriptionsItem[] = loading
    ? (items.length ? items : Array.from({ length: Math.max(2, columns * 2) }, () => ({}) as DescriptionsItem)).map((item) => ({
        ...item,
        label: item.label ?? <span className={cx(BAR, 'h-3 w-16')} />,
        children: <span className={cx(BAR, 'h-4 w-24')} />,
      }))
    : items;
  const value = (item: DescriptionsItem) => (loading ? item.children : shown(item.children, t));
  const rows = toRows(shownItems, columns);
  const width = !vertical && labelWidth !== undefined && labelWidth !== null ? labelWidth : undefined;
  const labelStyle = width !== undefined ? { width, minWidth: width, maxWidth: width, ...labelStyleProp } : labelStyleProp;
  const labelText = 'text-ink/65 dark:text-ink-dark/65';
  // small caps label: the library's look for field names (also used by the clean Table header)
  const capsLabel = 'text-xs font-medium tracking-wide uppercase text-ink/65 dark:text-ink-dark/65';

  const header = (title || extra) && (
    <div {...slot('header', 'mb-4 flex items-center justify-between gap-3')}>
      {title ? (
        <Heading id={titleId} {...slot('title', 'min-w-0 text-base font-semibold break-words')}>
          {title}
        </Heading>
      ) : (
        <div {...slot('title', 'min-w-0 text-base font-semibold break-words')} />
      )}
      {extra && <div {...slot('extra', 'shrink-0')}>{extra}</div>}
    </div>
  );
  const root = (view: ReactNode) => (
    <div ref={rootRef} {...rest} {...slot('root', 'text-sm text-ink dark:text-ink-dark')}>
      {header}
      {loading && (
        <span role="status" className="sr-only">
          {t.loading}
        </span>
      )}
      {view}
    </div>
  );

  if (!loading && !items.length) {
    return root(
      <p data-slot="descriptions-empty" className="text-ink/65 dark:text-ink-dark/65">
        {t.emptyList}
      </p>
    );
  }

  if (!bordered) {
    // plain: label above (or beside) the value in a grid cell; part classes are computed once, not per item
    const itemCls = slot.cls('item', cx(vertical ? 'flex flex-col gap-1' : 'flex gap-2', size === 'small' ? 'pb-3' : size === 'middle' ? 'pb-4' : 'pb-5'));
    const itemSty = slot.sty('item');
    const labelCls = slot.cls('label', cx('shrink-0 break-words', vertical ? capsLabel : cx(width === undefined && 'max-w-[45%]', labelText)));
    const contentCls = slot.cls('content', cx('min-w-0 break-words', vertical && 'font-medium'));
    const labelSty = slot.sty('label', labelStyle);
    const contentSty = slot.sty('content', contentStyle);
    return root(
      <dl
        {...name}
        aria-hidden={loading || undefined}
        aria-busy={loading || undefined}
        {...slot('view', 'grid gap-x-6', { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` })}
      >
        {rows.flat().map((item, i) => (
            <div
              key={item.key ?? i}
              data-slot="descriptions-item"
              style={{ gridColumn: `span ${item.span}`, ...itemSty, ...item.style }}
              className={item.className ? tw(itemCls, item.className) : itemCls}
            >
              <dt {...itemPart('label', labelCls, labelSty, item)}>
                {item.label}
                {colon && !vertical && ':'}
              </dt>
              <dd {...itemPart('content', contentCls, contentSty, item)}>{value(item)}</dd>
            </div>
          ))}
      </dl>
    );
  }

  // bordered: a box with a line between rows (no cell grid, no grey label column);
  // horizontal = label cell + value cell, vertical = small label above its value
  const p = CELL_PAD[size] ?? CELL_PAD.default;
  const rowCls = slot.cls('row', 'border-t border-line first:border-t-0 dark:border-line-dark');
  const valueRowCls = slot.cls('row') || undefined;
  const rowSty = slot.sty('row');
  // leading-5 gives the small label the same line box as the value, so both start on one line
  const labelCls = slot.cls(
    'label',
    cx(p.x, 'text-left align-top leading-5', capsLabel, vertical ? cx(p.t, 'pb-1') : cx(p.t, p.b, width === undefined && 'w-px whitespace-nowrap'))
  );
  const contentCls = slot.cls('content', cx(p.x, 'align-top font-medium [overflow-wrap:anywhere]', vertical ? p.b : cx(p.t, p.b)));
  const labelSty = slot.sty('label', labelStyle);
  const contentSty = slot.sty('content', contentStyle);

  // each value cell points at its own label (headers), so a row with several pairs never reads another label
  const labelId = (r: number, i: number) => `${uid}-l${r}-${i}`;
  return root(
      <div
        aria-hidden={loading || undefined}
        aria-busy={loading || undefined}
        {...slot('view', 'overflow-x-auto rounded-lg border border-line dark:border-line-dark')}
      >
        <table {...name} className="w-full border-collapse">
          <tbody>
            {rows.map((row, r) =>
              vertical ? (
                <Fragment key={r}>
                  <tr data-slot="descriptions-row" className={rowCls} style={rowSty}>
                    {row.map((item, i) => (
                      <th key={item.key ?? i} id={labelId(r, i)} scope="col" colSpan={item.span} {...itemPart('label', labelCls, labelSty, item)}>
                        {item.label}
                      </th>
                    ))}
                  </tr>
                  <tr data-slot="descriptions-row" className={valueRowCls} style={rowSty}>
                    {row.map((item, i) => (
                      <td key={item.key ?? i} headers={labelId(r, i)} colSpan={item.span} {...itemPart('content', contentCls, contentSty, item, item.className, item.style)}>
                        {value(item)}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ) : (
                <tr key={r} data-slot="descriptions-row" className={rowCls} style={rowSty}>
                  {row.map((item, i) => (
                    <Fragment key={item.key ?? i}>
                      <th id={labelId(r, i)} scope={row.length === 1 ? 'row' : undefined} {...itemPart('label', labelCls, labelSty, item)}>
                        {item.label}
                      </th>
                      <td headers={labelId(r, i)} colSpan={item.span * 2 - 1} {...itemPart('content', contentCls, contentSty, item, item.className, item.style)}>
                        {value(item)}
                      </td>
                    </Fragment>
                  ))}
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
  );
}
