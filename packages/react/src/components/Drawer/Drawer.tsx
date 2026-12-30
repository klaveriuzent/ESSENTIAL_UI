import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';
import { lockScroll, unlockScroll, useEntered, useEscapeLayer, useOverlay, usePresence } from '../../lib/overlay.ts';
import { rememberFocus } from '@klaveriuzent/essential-ui-core/overlay.js';
import { dirtyCloseAction, focusElement, focusFirstField } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { CONFIRM_WIDTH } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import Modal from '../Modal/Modal.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DrawerPlacement } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';
import type { HTMLAttributes, MouseEvent, ReactElement, ReactNode, RefObject } from 'react';

export type { DrawerPlacement };

/** Preset size of a Drawer: default 378px, large 736px. */
export type DrawerSize = 'default' | 'large';

/** Parts of a Drawer (classNames / styles keys; data-slot="drawer-<part>", the panel "drawer"). */
export type DrawerPart = 'root' | 'mask' | 'header' | 'close' | 'title' | 'extra' | 'body' | 'footer';

/** What closed the drawer: a click (×, the mask) or the Esc key. */
export type DrawerCloseEvent = MouseEvent<HTMLElement> | KeyboardEvent;

/** What asked the drawer to close: the × button, a click on the mask, Esc, or a footer button (see footer). */
export type DrawerCloseTrigger = 'close' | 'mask' | 'escape' | 'cancel';

export interface DrawerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<DrawerPart> {
  /** Show the drawer. @default false */
  open?: boolean;
  /** Title */
  title?: ReactNode;
  /** ×, outside click, Esc, or a footer button that uses requestClose; `trigger` says which one ('close' | 'mask' | 'escape' | 'cancel') */
  onClose?: (e: DrawerCloseEvent, trigger: DrawerCloseTrigger) => void;
  /** Edge it slides in from. @default 'right' */
  placement?: DrawerPlacement;
  /** default 378px, large 736px. @default 'default' */
  size?: DrawerSize;
  /** Custom width (left/right placements) */
  width?: number | string;
  /** Custom height (top/bottom placements) */
  height?: number | string;
  /** Buttons on the right of the title */
  extra?: ReactNode;
  /**
   * Bottom section. As a function it gets requestClose, for a Cancel button: it closes like × does, so with
   * `dirty` it asks first: footer={(requestClose) => <Button onClick={requestClose}>Cancel</Button>}
   */
  footer?: ReactNode | ((requestClose: (e: MouseEvent<HTMLElement>) => void) => ReactNode);
  /** Show the × button. @default true */
  closable?: boolean;
  /** Replaces the × icon; false or null hides the button */
  closeIcon?: ReactNode;
  /** Dark mask behind the drawer. @default true */
  mask?: boolean;
  /** Clicking the mask closes it. @default true */
  maskClosable?: boolean;
  /** Esc closes it. @default true */
  keyboard?: boolean;
  /**
   * The content holds unsaved changes (e.g. an edited form): a click on the mask does not close it, and
   * × and Esc first ask "Discard changes?"; onClose runs only when the person discards. @default false
   */
  dirty?: boolean;
  /**
   * Where focus goes when it opens with a mask: 'auto' the first field of the content (an autofocus field
   * keeps it; a select or date picker as the first field leaves focus on the panel), 'panel' the panel
   * itself, or a function that returns the element. Without a mask focus is never moved. @default 'auto'
   */
  initialFocus?: 'auto' | 'panel' | (() => HTMLElement | null | undefined);
  /** Unmount content when closed (destroyOnClose works too). @default false */
  destroyOnHidden?: boolean;
  /** Old name of destroyOnHidden */
  destroyOnClose?: boolean;
  /** After the open/close animation */
  afterOpenChange?: (open: boolean) => void;
  /** Wraps the drawer panel */
  drawerRender?: (node: ReactElement) => ReactNode;
  /** Stacking order. @default 1000 */
  zIndex?: number;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Drawer'>;
  /** Drawer content */
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

const DEFAULT_LOCALE = { close: 'Close', label: 'Panel' };

// the "Discard changes?" question uses the Modal texts, so both ask the same way
const DISCARD_LOCALE = { discardTitle: 'Discard changes?', discardContent: 'The changes you made will be lost.', discardOk: 'Discard changes', discardCancel: 'Keep editing' };

/**
 * A drawer without a mask leaves the page usable: Esc still closes it (top layer first), but focus is not
 * moved into it, and when it closes focus goes back to the opener only when it was inside the drawer
 * (or got lost with it). Focus the person put somewhere else in the page stays there.
 */
function useNonModalPanel(active: boolean, onEscape: (e: KeyboardEvent) => void, keyboard: boolean, panelRef: RefObject<HTMLElement | null>, lock: boolean) {
  const live = useRef({ onEscape, keyboard });
  live.current = { onEscape, keyboard };
  useEscapeLayer(active, (e) => {
    if (!live.current.keyboard) return;
    e.stopPropagation();
    live.current.onEscape(e);
  });
  useEffect(() => {
    if (!active) return undefined;
    const restore = rememberFocus();
    const panel = panelRef.current; // rendered before this effect runs, and kept until the close animation ends
    return () => {
      const focused = document.activeElement;
      if (!focused || focused === document.body || panel?.contains(focused)) restore(panel);
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!active || !lock) return undefined;
    lockScroll();
    return unlockScroll;
  }, [active, lock]);
}

/**
 * Panel that slides in from an edge of the screen.
 *
 * @param {boolean} open
 * @param {React.ReactNode} title
 * @param {(e, trigger) => void} onClose    × button, the mask, and Esc (trigger: 'close' | 'mask' | 'escape' | 'cancel')
 * @param {'right'|'left'|'top'|'bottom'} placement
 * @param {'default'|'large'} size          default 378px, large 736px
 * @param {number|string} width             overrides size (left/right)
 * @param {number|string} height            overrides size (top/bottom)
 * @param {React.ReactNode} extra           actions on the right of the header
 * @param {React.ReactNode|Function} footer (requestClose) => node: a Cancel button that asks when dirty
 * @param {boolean} closable
 * @param {React.ReactNode|false} closeIcon replaces the × icon; false / null hides the button
 * @param {boolean} mask
 * @param {boolean} maskClosable
 * @param {boolean} keyboard                Esc closes
 * @param {boolean} dirty                   unsaved changes: a mask click does nothing, × / Esc ask
 *                                          "Discard changes?" before onClose runs
 * @param {'auto'|'panel'|Function} initialFocus   focus on open (with a mask): the first field (auto),
 *                                          the panel, or the element a function returns
 * @param {boolean} destroyOnHidden         unmount the content when closed (destroyOnClose also works)
 * @param {(open: boolean) => void} afterOpenChange
 * @param {(node) => React.ReactNode} drawerRender   wraps the drawer panel
 * @param {string} className / style        on the drawer panel (role="dialog"; without a mask role="complementary",
 *                                          and focus stays where it is); id, aria-*, data-* too. Without a
 *                                          title give it aria-label (else it is named by the locale's label)
 * @param {object} classNames / styles      class / style per part: root (the drawer panel), mask, header,
 *                                          close, title, extra, body, footer
 *                                          (parts carry data-slot="drawer-<part>", the panel "drawer")
 * Defaults for every Drawer can come from <ConfigProvider components={{ Drawer: {...} }}>.
 */
export default function Drawer(props: DrawerProps) {
  const {
  locale: localeProp,
  open = false,
  title,
  onClose,
  placement = 'right',
  size = 'default',
  width,
  height,
  extra,
  footer,
  closable = true,
  closeIcon,
  mask = true,
  maskClosable = true,
  keyboard = true,
  dirty = false,
  initialFocus = 'auto',
  destroyOnHidden,
  destroyOnClose,
  afterOpenChange,
  drawerRender,
  zIndex = DRAWER_Z_INDEX,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the drawer panel
  } = useComponentProps('Drawer', props);
  const slot = slots('drawer', { className, style, classNames, styles });
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Drawer', DEFAULT_LOCALE, localeProp);
  const { mounted, visible } = usePresence(open, DRAWER_DURATION);
  // opening: hidden look on the first frame, then slide in, so the transition plays
  const entered = useEntered(open);
  const discardLocale = useComponentLocale('Modal', DISCARD_LOCALE);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const discardId = useId();
  const everOpened = useRef(false);
  const reported = useRef<boolean | null>(open);
  // "Discard changes?" shown, and the close request it waits for
  const [asking, setAsking] = useState(false);
  const pendingClose = useRef<{ e: DrawerCloseEvent; trigger: DrawerCloseTrigger } | null>(null);
  const discarded = useRef<{ e: DrawerCloseEvent; trigger: DrawerCloseTrigger } | null>(null);

  // every close request: with unsaved changes a mask click does nothing and the rest ask first
  const requestClose = (e: DrawerCloseEvent, trigger: DrawerCloseTrigger) => {
    const action = dirtyCloseAction(dirty, trigger);
    if (action === 'ignore') return;
    if (action === 'ask') {
      if (asking) return;
      pendingClose.current = { e, trigger };
      setAsking(true);
      return;
    }
    onClose?.(e, trigger);
  };

  // Modal or not is decided when it opens: changing mask while open must not move the focus around.
  // With a mask: focus trap, scroll lock, focus into the panel. Without one the page stays usable, so
  // Tab may leave the drawer and focus is not taken from the page.
  const session = useRef({ open: false, modal: !!mask });
  if (session.current.open !== open) session.current = { open, modal: open ? !!mask : session.current.modal };
  const modalSession = session.current.modal;
  const onEscape = (e: KeyboardEvent) => requestClose(e, 'escape');
  useOverlay(open && modalSession, { onEscape, keyboard, panelRef, trapFocus: !!mask, lockScroll: !!mask });
  useNonModalPanel(open && !modalSession, onEscape, keyboard, panelRef, !!mask);

  // focus on open (with a mask), after useOverlay has put it on the panel
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;
  useEffect(() => {
    if (!open || !modalSession) return;
    const target = initialFocusRef.current;
    if (target === 'panel') return;
    if (typeof target === 'function') focusElement(target());
    else focusFirstField(bodyRef.current);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // the question closed with "Discard changes": onClose runs now, once the question has let go of the focus
  useEffect(() => {
    if (asking || !discarded.current) return;
    const { e, trigger } = discarded.current;
    discarded.current = null;
    onClose?.(e, trigger);
  }, [asking]); // eslint-disable-line react-hooks/exhaustive-deps
  // closed from outside while asking: the question goes too
  useEffect(() => {
    if (!open && asking) setAsking(false);
  }, [open, asking]);

  // afterOpenChange fires when the open / close animation has finished.
  useEffect(() => {
    const settled = open ? visible : !mounted;
    if (!settled || reported.current === open) return undefined;
    // closed again before the opening was reported: the close is still reported
    if (open) reported.current = null;
    // marked as reported only when it fires: on close, `mounted` is false for one render before the animation starts
    const t = setTimeout(
      () => {
        reported.current = open;
        afterOpenChange?.(open);
      },
      open ? DRAWER_DURATION : 0,
    );
    return () => clearTimeout(t);
  }, [open, visible, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted) everOpened.current = true;
  const keepAlive = !(destroyOnHidden ?? destroyOnClose) && everOpened.current;
  if ((!mounted && !keepAlive) || typeof document === 'undefined') return null; // server render: portal needs document.body

  const look = drawerLook({ visible: entered, placement, size, width, height });
  const showClose = closable && closeIcon !== false && closeIcon !== null;
  const footerNode = typeof footer === 'function' ? footer((e) => requestClose(e, 'cancel')) : footer;

  // a name for screen readers: the title, else the app's aria-label / aria-labelledby, else the locale's label
  const named = !!title || !!rest['aria-label'] || !!rest['aria-labelledby'];
  const panel = (
    <div
      ref={panelRef}
      role={mask ? 'dialog' : 'complementary'}
      aria-modal={mask || undefined}
      aria-labelledby={title ? titleId : undefined}
      aria-label={named ? undefined : locale.label}
      tabIndex={-1}
      {...rest}
      {...slot('root', look.root, look.rootStyle)}
    >
      {(title || showClose || extra) && (
        <div {...slot('header', look.header)}>
          {showClose && (
            <button
              type="button"
              aria-label={locale.close}
              onClick={(e) => requestClose(e, 'close')}
              {...slot('close', look.close)}
            >
              {closeIcon === undefined || closeIcon === true ? <X className="size-4" /> : closeIcon}
            </button>
          )}
          <div id={titleId} {...slot('title', look.title)}>
            {title}
          </div>
          {extra && <div {...slot('extra', look.extra)}>{extra}</div>}
        </div>
      )}
      <div ref={bodyRef} {...slot('body', look.body)}>
        {children}
      </div>
      {footerNode && <div {...slot('footer', look.footer)}>{footerNode}</div>}
    </div>
  );

  return createPortal(
    // closing (animating out) or closed: out of the accessibility tree and not focusable, even when
    // no CSS is loaded (the hidden attribute, not only the class)
    <div
      className={cx(!mounted && 'hidden')}
      hidden={!mounted || undefined}
      inert={!open || undefined}
      aria-hidden={!open || undefined}
      style={{ position: 'fixed', inset: 0, zIndex, pointerEvents: mask ? undefined : 'none' }}
    >
      {mask && (
        <div
          aria-hidden="true"
          onClick={(e) => maskClosable && requestClose(e, 'mask')}
          {...slot('mask', look.mask)}
        />
      )}
      {drawerRender ? drawerRender(panel) : panel}
      {(dirty || asking) && (
        <Modal
          open={open && asking}
          role="alertdialog"
          title={discardLocale.discardTitle}
          width={CONFIRM_WIDTH}
          closable={false}
          maskClosable={false}
          fullScreenOnMobile={false}
          zIndex={zIndex + 1}
          id={discardId}
          // the safe choice first: "Keep editing" (the first footer button)
          initialFocus={() => document.getElementById(discardId)?.querySelector<HTMLElement>('[data-slot="modal-footer"] button')}
          okText={discardLocale.discardOk}
          cancelText={discardLocale.discardCancel}
          okButtonProps={{ danger: true }}
          onOk={() => {
            discarded.current = pendingClose.current;
            pendingClose.current = null;
            setAsking(false);
          }}
          onCancel={() => {
            pendingClose.current = null;
            setAsking(false);
          }}
        >
          {discardLocale.discardContent}
        </Modal>
      )}
    </div>,
    document.body
  );
}
