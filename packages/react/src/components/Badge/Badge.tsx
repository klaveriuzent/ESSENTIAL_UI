import { BADGE_PARTS, badgeCountText, badgeHidden, badgeIndicatorLook } from '@klaveriuzent/essential-ui-core/recipes/badge.js';
import { cloneElement, isValidElement, useId } from 'react';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import Ribbon from './Ribbon.tsx';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import type { NAMED_SOLID_COLORS, SOLID_COLORS } from '@klaveriuzent/essential-ui-core/colors.js';

/** Parts of a Badge (classNames / styles keys; data-slot="badge-<part>"). */
export type BadgePart = 'root' | 'indicator' | 'count' | 'dot';

/** Theme color, preset color name, or any CSS color. */
export type BadgeColor = keyof typeof SOLID_COLORS | keyof typeof NAMED_SOLID_COLORS | (string & {});

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'title' | 'color'>, PartProps<BadgePart> {
  /** Number or short text */
  count?: ReactNode;
  /** Show only a dot. @default false */
  dot?: boolean;
  /** Theme color, preset color name, or any CSS color. @default 'danger' */
  color?: BadgeColor;
  /** Numbers above this show as "99+". @default 99 */
  overflowCount?: number;
  /** Show when count is 0. @default false */
  showZero?: boolean;
  /** Tooltip text. @default count */
  title?: string;
  /**
   * What screen readers hear instead of the bare number or dot, e.g. "5 unread messages". It is joined to the
   * wrapped element's name (aria-describedby). @default locale count(n) ("5 new") / dot ("New items")
   */
  label?: string;
  /** Texts: count(n), dot */
  locale?: ComponentLocaleProp<'Badge'>;
  /** Element that gets the badge; without it the badge stands alone */
  children?: ReactNode;
}

/**
 * Small count or dot. Wraps `children` (shown on its top-right corner)
 * or stands alone when there are no children.
 *
 * @param {React.ReactNode} count   number or short text
 * @param {boolean} dot             show a dot instead of the count
 * @param {string} color           theme color ('primary' | 'success' | 'danger' | ...), or a preset color name
 *                                  ('blue' | 'green' | 'gold' | ...) or any CSS color
 * @param {number} overflowCount    numbers above this show as "99+"
 * @param {boolean} showZero        show when count is 0
 * @param {string} title            tooltip text
 * @param {string} label            what screen readers hear instead of the number or dot ("5 unread messages");
 *                                  the visible number is hidden from them, and the text describes the wrapped element
 * @param {object} locale           texts: count(n) ("5 new"), dot ("New items")
 * @param {object} classNames / styles   class / style per part: root, indicator (the corner holder when wrapping),
 *                                  count, dot (data-slot="badge-<part>")
 * Defaults for every Badge can come from <ConfigProvider components={{ Badge: {...} }}>.
 */
// n is the number as shown: "99+" reads as words
const DEFAULT_LOCALE = { count: (n: string) => (/\+$/.test(n) ? `more than ${n.slice(0, -1)} new` : `${n} new`), dot: 'New items' };

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(message);
  console.warn(`essential-ui Badge: ${message}`);
}

export default function Badge(props: BadgeProps) {
  const {
    count,
    dot = false,
    color = 'danger',
    overflowCount = 99,
    showZero = false,
    title,
    label,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Badge', props);
  const slot = slots('badge', { className, style, classNames, styles });
  const hidden = badgeHidden({ count, dot, showZero });
  const wraps = children !== undefined && children !== null && children !== false;
  const look = badgeIndicatorLook({ color, dot, wraps });
  const locale = useComponentLocale('Badge', DEFAULT_LOCALE, localeProp);
  const srId = useId();
  // screen readers hear words ("5 new") instead of a bare number, and something at all for a dot
  const sr = hidden ? undefined : (label ?? (dot ? locale.dot : typeof count === 'number' ? locale.count(String(badgeCountText(count, overflowCount))) : typeof count === 'string' ? count : undefined));
  if (dot && !hidden && !sr) warnOnce('a dot badge needs words for screen readers: give label (or the locale dot text), so it is not shown by color alone.');
  const srHide = sr ? true : undefined;

  const indicator = hidden ? null : dot ? (
    <span title={title} aria-hidden={srHide} {...slot('dot', look.className, look.style)} />
  ) : (
    <span title={title ?? (typeof count === 'object' ? undefined : String(count))} aria-hidden={srHide} {...slot('count', look.className, look.style)}>
      <span className={BADGE_PARTS.value}>{badgeCountText(count, overflowCount)}</span>
    </span>
  );
  // one wrapped element (a button, a link): the words also describe it, so focusing it reads "Notifications, 5 new"
  const target = sr && wraps && isValidElement<{ 'aria-describedby'?: string }>(children) ? (children as ReactElement<{ 'aria-describedby'?: string }>) : null;
  const srText = sr && (
    <span id={srId} className="sr-only">
      {sr}
    </span>
  );

  if (!wraps)
    return (
      indicator && (
        <span {...rest} {...slot('root', BADGE_PARTS.root)}>
          {indicator}
          {srText}
        </span>
      )
    );
  const content = target ? cloneElement(target, { 'aria-describedby': [target.props['aria-describedby'], srId].filter(Boolean).join(' ') }) : children;
  return (
    <span {...rest} {...slot('root', BADGE_PARTS.rootWrapping)}>
      {content}
      {srText}
      {indicator && <span {...slot('indicator', BADGE_PARTS.indicator)}>{indicator}</span>}
    </span>
  );
}

/** A label on the top corner of a card (see Ribbon). */
Badge.Ribbon = Ribbon;
