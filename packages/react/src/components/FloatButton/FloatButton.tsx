import { Children, createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { FileText, Plus, X, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import Badge from '../Badge/Badge.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { GROUP_DIRECTION, GROUP_HIDDEN_SHIFT, floatButtonColors, floatButtonName, scrollAt, warnFloatButtonName } from '@klaveriuzent/essential-ui-core/FloatButton/floatButtonUtils.js';
import { safeUrl } from '@klaveriuzent/essential-ui-core/url.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { BadgeProps } from '../Badge/Badge.tsx';
import type { Placement } from '@klaveriuzent/essential-ui-core/floating.js';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, CSSProperties, HTMLAttributes, MouseEvent, ReactNode } from 'react';

/** Look of a FloatButton. */
export type FloatButtonType = 'default' | 'primary';

/** Shape of a FloatButton. */
export type FloatButtonShape = 'circle' | 'square';

/** fixed: pinned to the window; absolute: inside a positioned parent. */
export type FloatButtonPosition = 'fixed' | 'absolute';

/** Theme color names a FloatButton takes besides any CSS color. */
export type FloatButtonThemeColor = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger';

/** Parts of a FloatButton (classNames / styles keys; data-slot="float-button-<part>"). */
export type FloatButtonPart = 'root' | 'icon' | 'description' | 'badge';

/** Parts of a FloatButton.Group (data-slot="float-button-group-<part>"). */
export type FloatButtonGroupPart = 'root' | 'trigger' | 'menu';

/** Attributes that reach the <button> (or the <a> with href). */
type FloatButtonElementAttributes = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'color' | 'onClick' | 'className' | 'style' | 'children'>;

export interface FloatButtonProps extends FloatButtonElementAttributes, PartProps<FloatButtonPart> {
  /** Icon. @default a document icon */
  icon?: ReactNode;
  /** Small text under the icon (best with shape="square") */
  description?: ReactNode;
  /**
   * Hint on hover. Text here (or in description, or aria-label) is also the button's name for screen
   * readers; without any of them a warning shows in development.
   */
  tooltip?: ReactNode;
  /** Look. @default 'default' */
  type?: FloatButtonType;
  /** Shape. @default 'circle' */
  shape?: FloatButtonShape;
  /** Number or dot on the corner (Badge props) */
  badge?: Omit<BadgeProps, 'children'>;
  /** Render as a link */
  href?: string;
  /** Link target, e.g. '_blank' */
  target?: string;
  /** On click */
  onClick?: (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  /** fixed: pinned to the window; absolute: inside a relative parent. Place it with style (right / bottom / left / top). @default 'fixed' (right 24, bottom 48) */
  position?: FloatButtonPosition;
  /** Background: a theme color name or any CSS color; the icon turns dark on light colors (info, warning, light hex) */
  color?: FloatButtonThemeColor | (string & {});
  /** Texts: newTab (added to the name of a link with target="_blank") */
  locale?: ComponentLocaleProp<'FloatButton'>;
}

export interface FloatButtonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<FloatButtonGroupPart> {
  /** Open the list on click or hover; without it the buttons are always shown */
  trigger?: 'click' | 'hover';
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the list opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Direction the list opens. @default 'top' */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  /** Main button icon when closed. @default + */
  icon?: ReactNode;
  /** Main button icon when open. @default × */
  closeIcon?: ReactNode;
  /** Button shape; square without a trigger joins them in one panel. @default 'circle' */
  shape?: FloatButtonShape;
  /** Look of the main button. @default 'default' */
  type?: FloatButtonType;
  /** Hint of the main button */
  tooltip?: ReactNode;
  /** Text under the main button icon */
  description?: ReactNode;
  /** Badge of the main button */
  badge?: Omit<BadgeProps, 'children'>;
  /** Same as FloatButton; style places the group. @default 'fixed' */
  position?: FloatButtonPosition;
  /** Texts: open, close, newTab */
  locale?: ComponentLocaleProp<'FloatButton'>;
  /** The FloatButtons of the group */
  children?: ReactNode;
}

export interface FloatButtonBackTopProps extends Omit<FloatButtonProps, 'target'> {
  /** Scroll distance (px) before it shows. @default 400 */
  visibilityHeight?: number;
  /** The scrolling element; without it the window */
  target?: () => HTMLElement;
  /** Smooth scroll time (ms); instant when the user prefers reduced motion. @default 450 */
  duration?: number;
  /** Texts: backTop, newTab */
  locale?: ComponentLocaleProp<'FloatButton'>;
}

/** What FloatButton.Group tells its buttons. */
interface GroupValue {
  shape?: FloatButtonShape;
  type?: FloatButtonType;
  joined: boolean;
  tooltipPlacement: Placement;
}

const ArrowUpToLine = createIcon('ArrowUpToLine', [['path', { d: 'M5 3h14' }], ['path', { d: 'm18 13-6-6-6 6' }], ['path', { d: 'M12 7v14' }]]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowUpToLine, FileText, Plus, X };

const DEFAULT_LOCALE = {
  backTop: 'Back to top',
  open: 'Open actions',
  close: 'Close actions',
  newTab: '(opens in a new tab)',
};

/** Set by FloatButton.Group: its buttons are not positioned on their own and share shape / type. */
const GroupContext = createContext<GroupValue | null>(null);

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Where a standalone button or group sits: fixed to the window (default) or absolute in a positioned parent. */
const positionClass = (position: FloatButtonPosition) => cx(position === 'absolute' ? 'absolute' : 'fixed', 'z-[99]');

/** Default corner (right 24px, bottom 48px) for each axis the caller's style does not place itself. */
const positionStyle = (style: CSSProperties = {}): CSSProperties => ({
  ...(style.left === undefined && style.right === undefined && { right: 24 }),
  ...(style.top === undefined && style.bottom === undefined && { bottom: 48 }),
  ...style,
});

/**
 * Circular (or square) button that floats over the page, e.g. "new request" or "help".
 *
 * @param {React.ReactNode} icon            default: a document icon
 * @param {React.ReactNode} description     short text under the icon (best with shape="square")
 * @param {React.ReactNode} tooltip         hint shown on hover
 * @param {'default'|'primary'} type
 * @param {'circle'|'square'} shape
 * @param {{ count?, dot?, color?, overflowCount?, showZero? }} badge   number or dot on the corner
 * @param {string} href / target            renders a link
 * @param {'fixed'|'absolute'} position     fixed to the window (default) or absolute in a positioned
 *                                          parent; move it with style (right / bottom)
 * @param {string} color                    background: a theme color name or any CSS color (white icon, dark on
 *                                          info / warning / light hex colors)
 * @param {object} classNames / styles      class / style per part: root (the button), icon, description, badge
 *                                          (parts carry data-slot="float-button-<part>"; the badge keeps its own)
 *                                          style places the standalone button (right / bottom); in a group it styles the button
 * Defaults for every FloatButton can come from <ConfigProvider components={{ FloatButton: {...} }}>.
 */
export default function FloatButton(props: FloatButtonProps) {
  const {
  icon,
  description,
  tooltip,
  type: typeProp,
  shape: shapeProp,
  badge,
  href,
  target,
  onClick,
  position = 'fixed',
  color,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  locale: localeProp,
  ...rest
  } = useComponentProps('FloatButton', props);
  const { FileText } = useIcons(ICONS);
  const locale = useComponentLocale('FloatButton', DEFAULT_LOCALE, localeProp);
  const group = useContext(GroupContext);
  // standalone: style places the fixed wrapper; in a group it goes on the button itself
  const slot = slots('float-button', { className, style: group ? style : undefined, classNames, styles });
  const shape = shapeProp ?? group?.shape ?? 'circle';
  const type = typeProp ?? group?.type ?? 'default';
  const square = shape === 'square';
  const joined = group?.joined;
  const newTab = !!href && target === '_blank';
  const label = floatButtonName({ ariaLabel, tooltip, description, newTab, newTabText: locale.newTab });
  const named = !!label || !!rest['aria-labelledby'];
  // no name: screen readers would say only "button" (told once, in development)
  useEffect(() => {
    if (!named) warnFloatButtonName();
  }, [named]);
  const colors = color ? floatButtonColors(color) : undefined;
  const iconNode = icon ?? (description && square ? null : <FileText />);

  const root = slot(
    'root',
    cx(
    'relative flex cursor-pointer flex-col items-center justify-center gap-0.5 transition-[background-color,box-shadow,color] outline-none select-none',
    'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-primary-light dark:focus-visible:ring-offset-surface-dark',
    '[&_svg]:size-[18px] [&_svg]:shrink-0',
    square ? 'min-h-10 w-10 rounded-lg px-1 py-1.5' : 'size-10 rounded-full',
    color
      ? 'hover:brightness-110'
      : type === 'primary'
      ? 'bg-primary text-white hover:bg-primary/90'
      : 'bg-surface text-ink/80 hover:bg-page hover:text-ink dark:bg-surface-dark dark:text-ink-dark/85 dark:hover:bg-white/10 dark:hover:text-ink-dark',
    joined
      ? 'shadow-none'
      : type === 'primary'
        ? 'shadow-lg shadow-primary/30'
        : 'shadow-lg ring-1 ring-black/5 dark:ring-white/10'
    ),
    colors
  );

  const content = (
    <>
      {iconNode && <span {...slot('icon', 'flex shrink-0')}>{iconNode}</span>}
      {/* 12px at least and never cut off: a longer text wraps (the square button grows taller) */}
      {description && <span {...slot('description', 'max-w-full text-center text-xs leading-tight break-words [overflow-wrap:anywhere]')}>{description}</span>}
    </>
  );

  let node = href ? (
    <a href={safeUrl(href)} target={target} rel={target === '_blank' ? 'noopener noreferrer' : undefined} aria-label={label} onClick={onClick} {...root} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
      {content}
    </a>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} {...root} {...rest}>
      {content}
    </button>
  );

  // z-[1]: the count overhangs the corner, so the badge sits above the next button of a group (the badge
  // is its own stacking layer, and a later button would otherwise paint over the overhang); it cannot
  // rise above anything outside, since every FloatButton / Group is a layer of its own (z-[99])
  if (badge) node = <Badge {...badge} className={cx('z-[1]', badge.className, slot.cls('badge'))} style={slot.sty('badge', badge.style)}>{node}</Badge>;
  // an empty tooltip ('') keeps the wrapper without a hint, so the button is not remounted (and keeps focus)
  // when its hint comes and goes
  if (tooltip !== undefined && tooltip !== null && tooltip !== false) {
    node = (
      <Tooltip title={tooltip} placement={group?.tooltipPlacement ?? 'left'}>
        {node}
      </Tooltip>
    );
  }
  if (group) return node;
  return (
    <div className={positionClass(position)} style={positionStyle(style)}>
      {node}
    </div>
  );
}

/**
 * Several FloatButtons stacked together. Without `trigger` they are always shown (square ones join
 * into one strip); with a trigger they open from a main button.
 *
 * @param {'click'|'hover'} trigger
 * @param {boolean} open / onOpenChange       controlled
 * @param {'top'|'bottom'|'left'|'right'} placement   which way the buttons open (default top)
 * @param {React.ReactNode} icon / closeIcon  main button icon, closed / open
 * @param {'circle'|'square'} shape
 * @param {'default'|'primary'} type          main button look (items: default unless set)
 * @param {'fixed'|'absolute'} position
 * @param {object} classNames / styles        class / style per part: root, trigger (the main button), menu (the
 *                                            buttons it opens); parts carry data-slot="float-button-group-<part>"
 * Defaults can come from <ConfigProvider components={{ 'FloatButton.Group': {...} }}>.
 */
function Group(props: FloatButtonGroupProps) {
  const {
  trigger,
  open: openProp,
  onOpenChange,
  placement = 'top',
  icon,
  closeIcon,
  shape = 'circle',
  type = 'default',
  description,
  tooltip,
  badge,
  position = 'fixed',
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the group element
  } = useComponentProps('FloatButton.Group', props);
  // style places the group (right / bottom), so it stays out of slots and goes on the root as before
  const slot = slots('float-button-group', { className, classNames, styles });
  const { Plus, X } = useIcons(ICONS);
  const locale = useComponentLocale('FloatButton', DEFAULT_LOCALE, localeProp);
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // when hover (or focus) last opened the list: a click that follows at once keeps it open
  const hoverOpenAt = useRef(0);
  const set = (v: boolean) => {
    if (openProp === undefined) setInner(v);
    if (v !== open) onOpenChange?.(v);
  };
  const openByHover = () => {
    if (!open) hoverOpenAt.current = Date.now();
    set(true);
  };

  useEscapeLayer(!!trigger && open, () => set(false));

  // a click (or tap) outside closes an open group; a hover group opened by a tap needs it too
  useEffect(() => {
    if (!trigger || !open) return undefined;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node | null)) set(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  });

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const vertical = placement === 'top' || placement === 'bottom';
  const tooltipPlacement: Placement = placement === 'left' || placement === 'right' ? 'top' : 'left';
  const items = Children.toArray(children);

  // always shown: a plain stack, or one joined strip for square buttons
  if (!trigger) {
    const joined = shape === 'square';
    return (
      <GroupContext.Provider value={{ shape, type: undefined, joined, tooltipPlacement }}>
        <div
          role="group"
          aria-label={ariaLabel}
          {...rest}
          {...slot(
            'root',
            cx(
              positionClass(position),
              'flex',
              vertical ? 'flex-col' : 'flex-row',
              // joined: one panel holding the buttons (no overflow clipping, so badges stay visible)
              joined ? 'gap-0.5 rounded-xl bg-surface p-1 shadow-lg ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10' : 'gap-3'
            ),
            positionStyle(style)
          )}
        >
          {items}
        </div>
      </GroupContext.Provider>
    );
  }

  const hover = trigger === 'hover';
  return (
    <div
      {...rest}
      ref={rootRef}
      {...slot('root', cx(positionClass(position), 'flex items-center gap-3', GROUP_DIRECTION[placement] ?? GROUP_DIRECTION.top), positionStyle(style))}
      // hover follows the mouse (and pen) only: on a touch screen the pointer "leaves" right after a tap,
      // which would close the group at once, so there a tap on the main button opens and closes it
      onPointerEnter={
        hover
          ? (e) => {
              if (e.pointerType === 'touch') return;
              clearTimeout(leaveTimer.current);
              openByHover();
            }
          : undefined
      }
      onPointerLeave={
        hover
          ? (e) => {
              if (e.pointerType === 'touch') return;
              clearTimeout(leaveTimer.current);
              leaveTimer.current = setTimeout(() => set(false), 150);
            }
          : undefined
      }
      onFocus={hover ? openByHover : undefined}
      onBlur={hover ? (e) => !e.currentTarget.contains(e.relatedTarget) && set(false) : undefined}
    >
      <GroupContext.Provider value={{ shape, type: 'default', joined: false, tooltipPlacement }}>
        <FloatButton
          icon={open ? (closeIcon ?? <X />) : (icon ?? <Plus />)}
          description={description}
          // open: no hint and no badge, but the same wrappers, so the main button keeps focus
          tooltip={open && tooltip !== undefined ? '' : tooltip}
          badge={open && badge ? { ...badge, count: 0, dot: false, showZero: false } : badge}
          type={type}
          className={slot.cls('trigger')}
          style={slot.sty('trigger')}
          data-slot="float-button-group-trigger"
          // its name stays the same (aria-expanded tells open / closed); the tooltip text when there is one
          aria-label={ariaLabel ?? (typeof tooltip === 'string' ? tooltip : open ? locale.close : locale.open)}
          aria-expanded={open}
          aria-controls={menuId}
          // a click opens and closes the list, with either trigger
          onClick={() => {
            clearTimeout(leaveTimer.current);
            // the click right after hover / focus opened it (moving onto it, or a tap) is not a second toggle
            if (hover && open && Date.now() - hoverOpenAt.current < 600) return;
            set(!open);
          }}
        />
      </GroupContext.Provider>
      <div
        id={menuId}
        role="group"
        inert={!open || undefined}
        {...slot(
          'menu',
          cx(
            'flex items-center gap-3 transition-[opacity,translate] duration-200 motion-reduce:transition-none',
            GROUP_DIRECTION[placement] ?? GROUP_DIRECTION.top,
            open ? 'translate-x-0 translate-y-0 opacity-100' : cx('pointer-events-none opacity-0', GROUP_HIDDEN_SHIFT[placement] ?? GROUP_HIDDEN_SHIFT.top)
          )
        )}
      >
        <GroupContext.Provider value={{ shape, type: undefined, joined: false, tooltipPlacement }}>{items}</GroupContext.Provider>
      </div>
    </div>
  );
}

/**
 * Appears once the page (or `target`) is scrolled down and scrolls back to the top.
 *
 * @param {number} visibilityHeight    scroll distance before it shows (default 400)
 * @param {() => HTMLElement} target   the scrolling element (default: the window)
 * @param {number} duration            ms of the smooth scroll (default 450; instant with reduced motion)
 * className / style go on the fading wrapper (data-slot="float-button-back-top"); classNames / styles reach its FloatButton.
 * Defaults can come from <ConfigProvider components={{ 'FloatButton.BackTop': {...} }}>.
 */
function BackTop(props: FloatButtonBackTopProps) {
  const { visibilityHeight = 400, target, duration = 450, onClick, icon, tooltip, locale: localeProp, position = 'fixed', className, style, ...rest } = useComponentProps('FloatButton.BackTop', props);
  const { ArrowUpToLine } = useIcons(ICONS);
  const locale = useComponentLocale('FloatButton', DEFAULT_LOCALE, localeProp);
  const group = useContext(GroupContext);
  const [visible, setVisible] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    const el: HTMLElement | Window = target?.() ?? window;
    const read = () => (el === window ? window.scrollY : (el as HTMLElement).scrollTop);
    const check = () => setVisible(read() >= visibilityHeight);
    check();
    el.addEventListener('scroll', check, { passive: true });
    return () => {
      el.removeEventListener('scroll', check);
      cancelAnimationFrame(frame.current);
    };
  }, [target, visibilityHeight]);

  const toTop = (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    const el: HTMLElement | Window = target?.() ?? window;
    // the button hides (inert) once at the top, so focus would drop to <body>: when it had focus, it
    // moves to the start of the content instead (the scrolled element, or <main>)
    const active = document.activeElement;
    if (active && e.currentTarget.contains(active)) {
      const to = el === window ? document.querySelector<HTMLElement>('main, [role="main"]') : (el as HTMLElement);
      if (to) {
        if (to.tabIndex < 0 && !to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
        to.focus({ preventScroll: true });
      }
    }
    const from = el === window ? window.scrollY : (el as HTMLElement).scrollTop;
    const scrollTo = (y: number) => (el === window ? window.scrollTo(0, y) : ((el as HTMLElement).scrollTop = y));
    cancelAnimationFrame(frame.current);
    if (prefersReducedMotion() || duration <= 0) scrollTo(0);
    else {
      const start = performance.now();
      const step = (now: number) => {
        const y = scrollAt(from, now - start, duration);
        scrollTo(y);
        if (y > 0) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }
    onClick?.(e);
  };

  const button = (
    <FloatButton
      icon={icon ?? <ArrowUpToLine />}
      tooltip={tooltip}
      aria-label={rest['aria-label'] ?? locale.backTop}
      onClick={toTop}
      tabIndex={visible ? undefined : -1}
      {...rest}
    />
  );

  // stays mounted so it can fade in and out
  const wrap = (node: ReactNode, extra?: string) => (
    <div
      inert={!visible || undefined}
      aria-hidden={!visible || undefined}
      data-slot="float-button-back-top"
      className={cx('transition-[opacity,scale] duration-200 motion-reduce:transition-none', visible ? 'scale-100 opacity-100' : 'pointer-events-none scale-75 opacity-0', extra)}
      style={group ? undefined : positionStyle(style)}
    >
      {node}
    </div>
  );

  if (group) return wrap(button);
  return wrap(<GroupContext.Provider value={{ type: undefined, joined: false, tooltipPlacement: 'left' }}>{button}</GroupContext.Provider>, cx(positionClass(position), className));
}

FloatButton.Group = Group;
FloatButton.BackTop = BackTop;
