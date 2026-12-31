import { useContext, useEffect, useRef, useState } from 'react';
import { Loader2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { createHold, holdFillStyle, holdSettings, holdState, holdText } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import type { Hold, HoldDirection, HoldOptions, HoldRelease, HoldState } from '@klaveriuzent/essential-ui-core/Button/hold.js';
import { safeUrl } from '@klaveriuzent/essential-ui-core/url.js';
import { HOLD_CONFIRM_MS, POINTER_CLICK_MS, announce, describe, showReason, undescribe } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import { FormStatusContext } from '../Form/context.ts';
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
  /**
   * Show a spinner and block clicks. A submit button inside a Form shows it by itself while the Form
   * waits for onFinish's Promise; `loading={false}` turns that off. @default false
   */
  loading?: boolean;
  /** Makes the button unclickable. @default false */
  disabled?: boolean;
  /**
   * Why the button is disabled. With disabled, the button stays focusable (aria-disabled instead of the
   * disabled attribute), screen readers read the reason (aria-describedby) and it shows in a small bubble
   * on hover and keyboard focus (unless you set your own title). Clicks still do nothing.
   */
  disabledReason?: string;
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
   * not run onClick. Works with the pointer and by holding Enter / Space. Screen readers read a hint
   * (locale holdHint); a click without a press (a screen reader or voice control) asks for a second
   * one, and the second click within 5 s runs onClick.
   */
  hold?: number | boolean | ButtonHold;
  /** Texts read by screen readers: loading, holdHint, holdConfirm, holdCancel, holdDone */
  locale?: ComponentLocaleProp<'Button'>;
  /** Called when the button is clicked (with hold: once the hold is complete) */
  onClick?: (event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Loader2 };

const DEFAULT_LOCALE = {
  loading: 'Loading',
  holdHint: 'Press and hold to confirm. With a screen reader, activate it twice.',
  holdConfirm: 'Activate again to confirm',
  holdCancel: 'Let go too early, nothing was done',
  holdDone: 'Confirmed',
};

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
 * @param {boolean} loading          shows a spinner and blocks clicks (a submit button in a Form: by itself
 *                                   while the Form waits for onFinish's Promise)
 * @param {boolean} block            full width
 * @param {'button'|'submit'|'reset'} htmlType
 * @param {string} href              renders a link instead of a button
 * @param {number|boolean|object} hold   press and hold before onClick runs: ms, true, or { duration, direction,
 *                                   color, release, holdingText, vibrate, onStart, onCancel, onProgress }
 * @param {string} disabledReason   with disabled: why; the button stays focusable and screen readers read it
 * @param {object} locale            screen reader texts: loading, holdHint, holdConfirm, holdCancel, holdDone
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
  loading: loadingProp,
  disabled = false,
  disabledReason,
  block = false,
  htmlType = 'button',
  href,
  target,
  hold: holdProp,
  locale: localeProp,
  onClick,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // aria-label, title, data-*, ... reach the element
  } = useComponentProps('Button', props);
  const { submitting } = useContext(FormStatusContext);
  // the submit button of a Form that is sending (not one that submits another form through `form`)
  const loading = loadingProp ?? (submitting && htmlType === 'submit' && !href && rest.form === undefined);
  const slot = slots('button', { className, style, classNames, styles });
  const { Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('Button', DEFAULT_LOCALE, localeProp);
  // disabled with a reason: still focusable (aria-disabled), the reason is its description
  const reason = disabled && typeof disabledReason === 'string' && disabledReason.trim() ? disabledReason : undefined;
  const softDisabled = !!reason;
  const iconOnly = !!(icon || loading) && (children === undefined || children === null || children === '');
  const holdConfig = holdProp && typeof holdProp === 'object' ? holdProp : undefined;
  const settings = holdSettings(holdProp);
  const hold = !!settings;
  const look = buttonLook({ type, danger, variant: variantProp, color: colorProp, size, shape, iconOnly, block, loading, hold, softDisabled });
  // read by the hold on every frame, so changed props apply at once
  const live = useRef({ settings, holdConfig, locale });
  live.current = { settings, holdConfig, locale };
  // the element being held (taken from the event, so a ref the app passes stays its own)
  const elRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  // set while the completed hold clicks the element, so that one click gets through
  const holdDone = useRef(false);
  // time of the last pointer press / release on the button (its click belongs to that press), and of a
  // first click without a press (a screen reader or voice control): a second one in time confirms
  const pointerAt = useRef(0);
  const armedAt = useRef(0);
  const engine = useRef<Hold | null>(null);
  if (hold && !engine.current) {
    engine.current = createHold(() => live.current.settings ?? holdSettings(true)!, {
      onChange: (p, h) => {
        setProgress(p);
        setHolding(h);
      },
      onStart: () => live.current.holdConfig?.onStart?.(),
      onCancel: (pct) => {
        announce(live.current.locale.holdCancel, elRef.current);
        live.current.holdConfig?.onCancel?.(pct);
      },
      onProgress: (pct) => live.current.holdConfig?.onProgress?.(pct),
      onComplete: () => {
        armedAt.current = 0;
        announce(live.current.locale.holdDone, elRef.current);
        holdDone.current = true;
        elRef.current?.click();
        holdDone.current = false;
      },
    });
  }
  useEffect(() => () => engine.current?.destroy(), []);
  // a hold that is cut short (disabled / loading on the way, hold turned off) lets go
  useEffect(() => {
    if (disabled || loading || !hold) {
      engine.current?.reset();
      armedAt.current = 0;
    }
  }, [disabled, loading, hold]);
  // the focused element (from its focus events): loading that starts while it has focus is announced
  const focused = useRef<HTMLElement | null>(null);
  const wasLoading = useRef(loading);
  useEffect(() => {
    if (loading && !wasLoading.current && focused.current?.isConnected) announce(locale.loading, focused.current);
    wasLoading.current = loading;
  }, [loading, locale.loading]);
  // hidden descriptions (made in the browser only, so server and first client render match)
  const holdHint = hold && !disabled ? locale.holdHint : undefined;
  const [describedBy, setDescribedBy] = useState<string | undefined>(undefined);
  useEffect(() => {
    const ids = [describe(reason), describe(holdHint)].filter(Boolean).join(' ');
    setDescribedBy(ids || undefined);
    return () => {
      undescribe(reason);
      undescribe(holdHint);
    };
  }, [reason, holdHint]);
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
          pointerAt.current = Date.now();
          if (e.button === 0) press(e.currentTarget);
        },
        onPointerUp: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerUp?.(e);
          pointerAt.current = Date.now();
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
          focused.current = null;
          letGo();
        },
        // a long press on touch opens no menu
        onContextMenu: (e: MouseEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onContextMenu?.(e);
          e.preventDefault();
        },
      }
    : undefined;
  // the reason in a bubble, on hover and on keyboard focus (a title of the app's own stays the hint)
  const hideHint = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => hideHint.current?.(), [reason, !href]); // eslint-disable-line react-hooks/exhaustive-deps
  const hint = (el: HTMLElement) => {
    if (reason && rest.title === undefined) hideHint.current = showReason(el, reason);
  };
  const hoverProps = reason
    ? {
        onPointerEnter: (e: PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
          rest.onPointerEnter?.(e);
          hint(e.currentTarget);
        },
      }
    : undefined;
  // remembers the focused element for the loading announcement
  const focusProps = {
    onFocus: (e: FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      rest.onFocus?.(e);
      focused.current = e.currentTarget;
      if (e.currentTarget.matches(':focus-visible')) hint(e.currentTarget);
    },
    onBlur: (e: FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      rest.onBlur?.(e);
      focused.current = null;
    },
  };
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
  // Disabled with a reason (aria-disabled, still focusable): the same, nothing happens.
  const handleClick = (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {
    if (loading || softDisabled) {
      e.preventDefault();
      return;
    }
    // with hold only the completed hold clicks: a plain click (or Enter / Space) does nothing
    if (hold && !holdDone.current) {
      const now = Date.now();
      // a click without a pointer press (a screen reader or voice control cannot hold): the first one
      // asks to confirm, a second one within a few seconds runs the action
      if (now - pointerAt.current >= POINTER_CLICK_MS) {
        if (armedAt.current && now - armedAt.current < HOLD_CONFIRM_MS) {
          armedAt.current = 0;
          announce(locale.holdDone, e.currentTarget);
          onClick?.(e);
          return;
        }
        armedAt.current = now;
        announce(locale.holdConfirm, e.currentTarget);
      }
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };
  const ariaDescribedBy = [rest['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined;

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
        aria-describedby={ariaDescribedBy}
        {...focusProps}
        {...hoverProps}
        {...holdProps}
        onClick={handleClick}
        {...rootProps}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      {...rest}
      {...focusProps}
      {...hoverProps}
      {...holdProps}
      type={htmlType}
      disabled={disabled && !softDisabled}
      aria-disabled={softDisabled || undefined}
      aria-busy={loading || undefined}
      aria-describedby={ariaDescribedBy}
      onClick={handleClick}
      {...rootProps}
    >
      {content}
    </button>
  );
}
