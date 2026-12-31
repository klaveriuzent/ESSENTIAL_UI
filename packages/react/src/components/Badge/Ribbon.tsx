import { RIBBON_ROOT, RIBBON_TEXT, ribbonLook } from '@klaveriuzent/essential-ui-core/recipes/ribbon.js';
import type { RibbonPart, RibbonPlacement } from '@klaveriuzent/essential-ui-core/recipes/ribbon.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { BadgeColor } from './Badge.tsx';

export type { RibbonPart, RibbonPlacement };

export interface RibbonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'color'>, PartProps<RibbonPart> {
  /** Text on the ribbon, e.g. "New", a version, a status. */
  text?: ReactNode;
  /** Theme color, preset color name, or a plain CSS color. @default 'primary' */
  color?: BadgeColor;
  /** Corner it sits on: end (right in left-to-right pages) or start. @default 'end' */
  placement?: RibbonPlacement;
  /** What the ribbon sits on, usually a Card. */
  children?: ReactNode;
}

/**
 * A label on the top corner of a card that sticks out past its edge, with a folded corner under it:
 * "New", "Promo", a version, a status. Wraps its children. Also available as Badge.Ribbon.
 * Defaults for every Ribbon can come from <ConfigProvider components={{ Ribbon: {...} }}>.
 */
export default function Ribbon(props: RibbonProps) {
  const {
    text,
    color = 'primary',
    placement = 'end',
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Ribbon', props);
  const slot = slots('ribbon', { className, style, classNames, styles });
  const look = ribbonLook({ color, placement });
  return (
    <div {...rest} {...slot('root', RIBBON_ROOT)}>
      {children}
      <div {...slot('ribbon', look.ribbon, look.style)}>
        <span title={typeof text === 'string' ? text : undefined} {...slot('text', RIBBON_TEXT)}>{text}</span>
        <span aria-hidden="true" {...slot('corner', look.corner, look.cornerStyle)} />
      </div>
    </div>
  );
}
