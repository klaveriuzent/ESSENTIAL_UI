import { Children, Fragment, isValidElement } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of a Space (classNames / styles keys; data-slot="space-<part>"). */
export type SpacePart = 'root' | 'item' | 'split';

/** A named gap or a number of pixels. */
export type SpaceSize = 'small' | 'middle' | 'large' | number;

export interface SpaceProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<SpacePart> {
  /** Gap; [horizontal, vertical] when wrapping. @default 'small' (8px) */
  size?: SpaceSize | [SpaceSize, SpaceSize];
  /** Layout direction (orientation also works). @default 'horizontal' */
  direction?: 'horizontal' | 'vertical';
  /** Same as direction */
  orientation?: 'horizontal' | 'vertical';
  /** Shorthand for direction="vertical" */
  vertical?: boolean;
  /** Item alignment. @default 'center' (horizontal) */
  align?: 'start' | 'end' | 'center' | 'baseline';
  /** Wrap when full (horizontal), so a row of buttons does not run past a narrow screen. false = one line. @default true */
  wrap?: boolean;
  /** Separator between items (separator also works) */
  split?: ReactNode;
  /** Same as split */
  separator?: ReactNode;
  children?: ReactNode;
}

const SIZES: Record<string, number> = { small: 8, middle: 16, large: 24 };
const ALIGN = { start: 'items-start', end: 'items-end', center: 'items-center', baseline: 'items-baseline' };

const toPx = (s: SpaceSize): number => (typeof s === 'number' ? s : (SIZES[s] ?? SIZES.small));

/**
 * Even spacing between inline elements: <Space><Button/><Button/></Space>
 *
 * @param {'small'|'middle'|'large'|number|Array} size   gap; [horizontal, vertical] when wrapping. Default 'small' (8px)
 * @param {'horizontal'|'vertical'} direction           `orientation` and `vertical` work too
 * @param {'start'|'end'|'center'|'baseline'} align     default 'center' when horizontal
 * @param {boolean} wrap                                wrap to the next line (horizontal only; default true)
 * @param {React.ReactNode} split                       element between items, e.g. a divider (v6: `separator`)
 * @param {object} classNames / styles                  class / style per part: root, item, split
 *                                                      (parts carry data-slot="space-<part>")
 * Defaults for every Space can come from <ConfigProvider components={{ Space: {...} }}>.
 */
export default function Space(props: SpaceProps) {
  const {
    size = 'small',
    direction,
    orientation,
    vertical,
    align,
    wrap = true,
    split,
    separator,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Space', props);
  const isVertical = (vertical ? 'vertical' : (orientation ?? direction)) === 'vertical';
  const [h, v] = Array.isArray(size) ? size.map(toPx) : [toPx(size), toPx(size)];
  const items = Children.toArray(children).filter((c: ReactNode) => c !== null && c !== undefined && c !== false);
  const between = split ?? separator;
  const alignment = align ?? (isVertical ? undefined : 'center');
  const slot = slots('space', { className, style, classNames, styles });
  // computed once, shared by every item
  const itemProps = slot('item', 'min-w-0');
  const splitProps = slot('split', 'flex items-center');

  return (
    <div
      {...rest}
      {...slot('root', cx('inline-flex max-w-full', isVertical ? 'flex-col' : 'flex-row', wrap && !isVertical && 'flex-wrap', alignment && ALIGN[alignment]), { columnGap: h, rowGap: v })}
    >
      {items.map((child, i) => (
        <Fragment key={(isValidElement(child) ? child.key : null) ?? i}>
          {between && i > 0 && <span {...splitProps}>{between}</span>}
          <div {...itemProps}>{child}</div>
        </Fragment>
      ))}
    </div>
  );
}
