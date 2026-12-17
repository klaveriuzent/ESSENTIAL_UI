import { useEffect, useRef, useState } from 'react';
import { Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { createHold, holdFillStyle, holdSettings, holdState, holdText } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import type { Hold, HoldDirection, HoldOptions, HoldRelease, HoldState } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import { safeUrl } from '@klaveriuzent/essential-ui-core/url.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, FocusEvent, KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react';
import type { ButtonShape, ButtonSize, ButtonThemeColor, ButtonType, ButtonVariant } from '@klaveriuzent/essential-ui-core/recipes/button.js';

export type { ButtonShape, ButtonSize, ButtonThemeColor, ButtonType, ButtonVariant, HoldDirection, HoldRelease, HoldState };

/** Settings of a press-and-hold button (the `hold` prop as an object). */
export interface ButtonHold extends HoldOptions {
  /**
   * Label while held: text with {percent} / {seconds} filled in ('Hold… {seconds}s'), any node, or a
   * function of { percent, remaining }. Shown only on buttons with a label.
   */
  holdingText?: ReactNode | ((state: HoldState) => ReactNode);
  /** Holding started */
  onStart?: () => void;
  /** Let go before the end, at this percent */
  onCancel?: (percent: number) => void;
  /** The percent (0 to 100) changed while holding or running back */
  onProgress?: (percent: number) => void;
}

/** Parts of a Button (classNames / styles keys; data-slot="button-<part>"). */
export type ButtonPart = 'root' | 'icon' | 'label' | 'spinner' | 'hold';

/** Attributes that reach the <button> (or the <a> with href). */
type ButtonElementAttributes = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'color' | 'onClick' | 'className' | 'style' | 'children'> &
  Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel' | 'download' | 'hrefLang' | 'referrerPolicy'>;

export interface ButtonProps extends ButtonElementAttributes, PartProps<ButtonPart> {
  /** Button kind. @default 'default' */
  type?: ButtonType;
  /** Red version of the type. @default false */
  danger?: boolean;
  /** Look; filled = soft tinted background without a border. Wins over type when given */
  variant?: ButtonVariant;
  /** Color for variant, or any CSS color, e.g. '#7c3aed' */
  color?: ButtonThemeColor | (string & {});
  /** Button size. @default 'middle' */
  size?: ButtonSize;
  /** Icon before the text, e.g. icon={<Plus />} */
  icon?: ReactNode;
  /** Button shape. @default 'default' */
  shape?: ButtonShape;
  /** Show a spinner and block clicks. @default false */
  loading?: boolean;
  /** Makes the button unclickable. @default false */
  disabled?: boolean;
  /** Full width. @default false */
  block?: boolean;
  /** The type attribute of <button>. @default 'button' */
  htmlType?: 'button' | 'submit' | 'reset';
  /** Render as an <a> link */
  href?: string;
  /**
   * Press and hold before onClick runs, for an action that is hard to undo: a number (ms, e.g. 1000),
   * true (1000 ms), or ButtonHold settings (duration, direction, color, release, holdingText, vibrate,
   * onStart / onCancel / onProgress). A fill grows across the button while held; letting go early does
   * not run onClick. Works with the pointer and by holding Enter / Space.
   */
  hold?: number | boolean | ButtonHold;
  /** Called when the button is clicked (with hold: once the hold is complete) */
  onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Loader2 };

/**
 * Button.
 *
 * @param {'primary'|'default'|'dashed'|'text'|'link'} type
 * @param {boolean} danger           red variant of the type
 * @param {'solid'|'outlined'|'dashed'|'filled'|'text'|'link'} variant   look; filled = soft tinted
 *                                   background without a border. Wins over `type` when given
 * @param {'default'|'primary'|'danger'|'success'|'warning'|string} color  color for `variant`, or any CSS
 *                                   color such as '#7c3aed' (also works with `type`)
 * @param {'large'|'middle'|'small'} size
 * @param {React.ReactNode} icon     e.g. icon={<Plus />}
 * @param {'default'|'circle'|'round'} shape
 * @param {boolean} loading          shows a spinner and blocks clicks
 * @param {boolean} block            full width
 * @param {'button'|'submit'|'reset'} htmlType
 * @param {string} href              renders a link instead of a button
 * @param {number|boolean|object} hold   press and hold before onClick runs: ms, true, or { duration, direction,
 *                                   color, release, holdingText, vibrate, onStart, onCancel, onProgress }
 * @param {object} classNames / styles   class / style per part: root, icon, label, spinner, hold
 *                                       (parts carry data-slot="button-<part>")
 * Defaults for every Button can come from <ConfigProvider components={{ Button: {...} }}>.
 */
export default function Button(props: ButtonProps) {
  const {
  type = 'default',
  danger = false,
  variant: variantProp,
  color: colorProp,
  size = 'middle',
  icon,
  shape = 'default',
  loading = false,
  disabled = false,
  block = false,
  htmlType = 'button',
  href,
  target,
  hold: holdProp,
  onClick,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // aria-label, title, data-*, ... reach the element
  } = useComponentProps('Button', props);
  const slot = slots('button', { className, style, classNames, styles });
  const { Loader2 } = useIcons(ICONS);
  const iconOnly = !!(icon || loading) && (children === undefined || children === null || children === '');
  const holdConfig = holdProp && typeof holdProp === 'object' ? holdProp : undefined;
  const settings = holdSettings(holdProp);
  const hold = !!settings;
  const look = buttonLook({ type, danger, variant: variantProp, color: colorProp, size, shape, iconOnly, block, loading, hold });
  // read by the hold on every frame, so changed props apply at once
  const live = useRef({ settings, holdConfig });
  live.current = { settings, holdConfig };
  // the element being held (taken from the event, so a ref the app passes stays its own)
  const elRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  // set while the completed hold clicks the element, so that one click gets through
  const holdDone = useRef(false);
  const engine = useRef<Hold | null>(null);
  if (hold && !engine.current) {
    engine.current = createHold(() => live.current.settings ?? holdSettings(true)!, {
      onChange: (p, h) => {
        setProgress(p);
        setHolding(h);
      },
      onStart: () => live.current.holdConfig?.onStart?.(),
      onCancel: (pct) => live.current.holdConfig?.onCancel?.(pct),
      onProgress: (pct) => live.current.holdConfig?.onProgress?.(pct),
      onComplete: () => {
        holdDone.current = true;
        elRef.current?.click();
        holdDone.current = false;
      },
    });
  }
  useEffect(() => () => engine.current?.destroy(), []);
  // a hold that is cut short (disabled / loading on the way, hold turned off) lets go
  useEffect(() => {
    if (disabled || loading || !hold) engine.current?.reset();
  }, [disabled, loading, hold]);
  const press = (el: HTMLElement) => {
    if (disabled || loading) return;
    elRef.current = el;
    engine.current?.press();
  };
  const letGo = () => engine.current?.release();
  const holdProps = hold
    ? {
        onPointerDown: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerDown?.(e);
          if (e.button === 0) press(e.currentTarget);
        },
        onPointerUp: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerUp?.(e);
          letGo();
        },
        onPointerLeave: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerLeave?.(e);
          letGo();
        },
        onPointerCancel: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerCancel?.(e);
          letGo();
        },
        onKeyDown: (e: KeyboardEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onKeyDown?.(e);
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault(); // no click from the key itself
          if (!e.repeat) press(e.currentTarget);
        },
        onKeyUp: (e: KeyboardEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onKeyUp?.(e);
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          letGo();
        },
        onBlur: (e: FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onBlur?.(e);
          letGo();
        },
        // a long press on touch opens no menu
        onContextMenu: (e: MouseEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onContextMenu?.(e);
          e.preventDefault();
        },
      }
    : undefined;
  // the label while held
  const holdingText = holdConfig?.holdingText;
  let label: ReactNode = children;
  if (settings && holding && holdingText !== undefined && holdingText !== null) {
    const state = holdState(progress, settings.duration);
    label = typeof holdingText === 'function' ? holdingText(state) : typeof holdingText === 'string' ? holdText(holdingText, state) : holdingText;
  }
  const rootProps = slot('root', look.className, look.style);
  const hasLabel = children !== undefined && children !== null && children !== '' && children !== false;
  const content = (
    <>
      {settings && <span aria-hidden="true" {...slot('hold', BUTTON_PARTS.hold, holdFillStyle(progress, settings.direction, settings.color))} />}
      {loading ? (
        <span {...slot('spinner', BUTTON_PARTS.spinner)}>
          <Loader2 />
        </span>
      ) : (
        icon && <span {...slot('icon', BUTTON_PARTS.icon)}>{icon}</span>
      )}
      {hasLabel && <span {...slot('label', BUTTON_PARTS.label)}>{label}</span>}
    </>
  );

  // While loading, a click does nothing: preventDefault also stops a submit button from submitting
  // its form (mouse or Enter key) and a link from navigating. The button stays focusable.
  const handleClick = (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    // with hold only the completed hold clicks: a plain click (or Enter / Space) does nothing
    if (loading || (hold && !holdDone.current)) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  if (href) {
    return (
      <a
        // the same attributes, on the link (its handlers get the <a> element)
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={disabled ? undefined : safeUrl(href)}
        target={target}
        // a new tab gets no handle back to this page, unless the app passes its own rel
        rel={rest.rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        {...holdProps}
        onClick={handleClick}
        {...rootProps}
      >
        {content}
      </a>
    );
  }
  return (
    <button {...rest} {...holdProps} type={htmlType} disabled={disabled} aria-busy={loading || undefined} onClick={handleClick} {...rootProps}>
      {content}
    </button>
  );
}
