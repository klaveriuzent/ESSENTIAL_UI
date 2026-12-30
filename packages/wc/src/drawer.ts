/*
 * <eui-drawer>: the Drawer component as a custom element.
 *   <eui-drawer open title="Vendor details" placement="right" size="large">
 *     <eui-button slot="extra" type="primary">Edit</eui-button>
 *     CV Beta Mandiri, office chairs and printer toner.
 *     <div slot="footer">...</div>
 *   </eui-drawer>
 *
 * The overlay (mask and panel) renders into <body> (data-eui-overlay); the element's children move
 * into it (default slot = body, slot="title", slot="extra", slot="footer", slot="close-icon"), and
 * frameworks can keep rendering into the element as usual. Content inside an open drawer is no
 * longer inside a surrounding <form>: give fields a `form` attribute or put the <form> inside.
 *
 * Props (attribute / property): open, title (consumed attribute or slot="title"), placement
 * ('right' default, 'left', 'top', 'bottom'), size ('default' 378px, 'large' 736px), width, height,
 * extra (text, or slot="extra"), footer (text, or slot="footer"), closable, close-icon (a built-in
 * icon name, or "false" to hide the button; slot="close-icon" for any content), mask, mask-closable,
 * keyboard (Esc), z-index, destroy-on-hidden / destroy-on-close, locale (JSON), class-names / styles,
 * dirty (unsaved changes: a mask click does nothing, the close button and Esc ask "Discard changes?"
 * before the close event), initial-focus ('auto': the first field, 'panel').
 * Without a title give it aria-label (else it is named by the locale's label).
 * Without a mask the page stays usable: no scroll lock, no focus trap, no aria-modal, role="complementary",
 * and focus is not moved into it; when it closes, focus goes back to the opener only when it was inside.
 *
 * Parts: root (the panel, role="dialog"; "complementary" without a mask), mask, header, close, title, extra, body, footer
 * (data-slot="drawer", "drawer-mask", ...). The host's class / style go to the panel.
 *
 * Events (unlike React, where the app closes the drawer itself, the element closes on its own unless
 * a listener calls preventDefault()):
 *   close              the close button, a click on the mask, Esc. Cancelable.
 *                      detail: { trigger: 'close' | 'mask' | 'escape', originalEvent }
 *   open-change        the element opened or closed itself (show(), close(), the close event). detail: { open }
 *   after-open-change  the open / close animation has finished. detail: { open }
 * Methods: show(), close().
 */
import { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';
import { MODAL_CLOSE_ICON } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { escapeLayer, lockScroll, openOverlay, rememberFocus, unlockScroll } from '@klaveriuzent/essential-ui-core/overlay.js';
import { dirtyCloseAction, focusFirstField } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import modalTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Modal.js';
import { confirm } from './modal.ts';
import type { ModalFuncHandle } from './modal.ts';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, OpenChangeDetail, PropDefs } from './base.ts';
import type { EuiOwned } from './config.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';
import { place } from './portal.ts';
import drawerTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Drawer.js';

/** detail of the close event: what asked to close (the close button, the mask, Esc) and the DOM event */
export interface DrawerCloseDetail {
  trigger: 'close' | 'mask' | 'escape';
  originalEvent: Event;
}

let uid = 0;
const SLOTS: string[] = ['default', 'title', 'extra', 'footer', 'close-icon'];

export class EuiDrawer extends EuiElement {
  static override part = 'drawer';
  static override preset = 'Drawer';
  static override defaultTexts = { Drawer: drawerTexts, Modal: modalTexts };
  static override events = {
    close: "import('./drawer.js').DrawerCloseDetail",
    'open-change': "import('./base.js').OpenChangeDetail",
    'after-open-change': "import('./base.js').OpenChangeDetail",
  } satisfies EventDefs;
  static override props = {
    open: { type: 'boolean', default: false },
    title: { type: 'string', consume: true },
    placement: { type: 'string', default: 'right', tsType: "'right' | 'left' | 'top' | 'bottom'" },
    size: { type: 'string', default: 'default', tsType: "'default' | 'large'" },
    width: { type: 'json', tsType: 'number | string' },
    height: { type: 'json', tsType: 'number | string' },
    extra: { type: 'string' },
    footer: { type: 'string' },
    closable: { type: 'boolean', default: true },
    closeIcon: { type: 'json', attribute: 'close-icon', tsType: 'string | boolean | null' },
    mask: { type: 'boolean', default: true },
    maskClosable: { type: 'boolean', attribute: 'mask-closable', default: true },
    keyboard: { type: 'boolean', default: true },
    destroyOnHidden: { type: 'boolean', attribute: 'destroy-on-hidden' },
    destroyOnClose: { type: 'boolean', attribute: 'destroy-on-close' },
    zIndex: { type: 'number', attribute: 'z-index', default: DRAWER_Z_INDEX },
    locale: { type: 'json', tsType: '{ close?: string, label?: string }' },
    dirty: { type: 'boolean', default: false },
    initialFocus: { type: 'string', attribute: 'initial-focus', default: 'auto', tsType: "'auto' | 'panel'" },
  } satisfies PropDefs;

  // Props (see button.ts): declared only, define() creates the accessors. title is an HTMLElement member.
  declare open: boolean;
  declare placement: 'right' | 'left' | 'top' | 'bottom';
  declare size: 'default' | 'large';
  declare width: number | string | undefined;
  declare height: number | string | undefined;
  declare extra: string | undefined;
  declare footer: string | undefined;
  declare closable: boolean;
  declare closeIcon: string | boolean | null | undefined;
  declare mask: boolean;
  declare maskClosable: boolean;
  declare keyboard: boolean;
  declare destroyOnHidden: boolean | undefined;
  declare destroyOnClose: boolean | undefined;
  declare zIndex: number;
  declare locale: { close?: string; label?: string } | undefined;
  declare dirty: boolean;
  declare initialFocus: 'auto' | 'panel';

  // Internal state (set in the constructor and _build)
  declare _visible: boolean;
  /** shown look applied: one frame after opening, so the slide-in transition plays */
  declare _entered: boolean;
  declare _enterFrame: number;
  declare _mounted: boolean;
  declare _release: (() => void) | null;
  /** the page scroll is locked (follows `mask` while open) */
  declare _locked: boolean;
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  declare _titleId: string;
  /** the overlay root in <body>, and the parts inside it (made by _build) */
  declare _root: HTMLDivElement | undefined;
  declare _mask: HTMLDivElement | undefined;
  declare _panel: HTMLDivElement | undefined;
  declare _header: HTMLDivElement | undefined;
  declare _closeBtn: HTMLButtonElement | undefined;
  declare _title: HTMLDivElement | undefined;
  declare _extra: HTMLDivElement | undefined;
  declare _body: HTMLDivElement | undefined;
  declare _footer: HTMLDivElement | undefined;
  declare _titleText: Text | undefined;
  declare _extraText: Text | undefined;
  declare _footerText: Text | undefined;
  /** slot name -> the part its content goes into */
  declare _targets: Record<string, HTMLElement> | undefined;
  /** the close icon drawn, and what it was drawn for */
  declare _closeIcon: SVGSVGElement | null | undefined;
  declare _closeKey: string | undefined;
  /** the open "Discard changes?" question */
  declare _asking: ModalFuncHandle | null;

  constructor() {
    super();
    this._visible = false;
    this._entered = false;
    this._enterFrame = 0;
    this._mounted = false;
    this._release = null;
    this._locked = false;
    this._timer = undefined;
    this._titleId = `eui-drawer-title-${++uid}`;
    this._asking = null;
  }

  override render(p: DrawerProps): void {
    const open = !!p.open;
    const opening = open && !this._visible;
    if (opening) {
      clearTimeout(this._timer);
      this._build();
      this._visible = true;
      this._mounted = true;
      if (this._root && this._root.parentNode !== document.body) document.body.append(this._root);
      for (const name of SLOTS) this.slotTarget(name, this._targets?.[name] as HTMLElement);
      this._timer = setTimeout(() => this.emit('after-open-change', { open: true } satisfies OpenChangeDetail), DRAWER_DURATION);
      // first frame with the hidden look, then the shown one
      this._entered = false;
      cancelAnimationFrame(this._enterFrame);
      this._enterFrame = requestAnimationFrame(() => {
        this._enterFrame = requestAnimationFrame(() => {
          this._entered = true;
          if (this._visible && this._root?.isConnected) this._draw(this.props as DrawerProps);
        });
      });
    } else if (!open && this._visible) {
      this._visible = false;
      this._entered = false;
      this._asking?.destroy();
      this._asking = null;
      cancelAnimationFrame(this._enterFrame);
      this._release?.();
      this._release = null;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this._afterLeave(), DRAWER_DURATION);
    }
    this._lock(this._visible && p.mask !== false);
    if (this._root && this._root.isConnected) this._draw(p);
    if (opening) {
      const onEscape = (e: KeyboardEvent) => this._close('escape', e);
      const keyboard = () => !!this.prop('keyboard');
      if (p.mask !== false) {
        this._release = openOverlay(() => this._panel, { onEscape, keyboard, trapFocus: () => this.prop('mask') !== false, lockScroll: false });
        // the first field, once the elements inside have drawn (only while focus is still on the panel)
        if (p.initialFocus !== 'panel') {
          void Promise.resolve().then(() => {
            if (this._visible && document.activeElement === this._panel) focusFirstField(this._body);
          });
        }
      } else {
        this._release = this._openNonModal(onEscape, keyboard);
      }
    }
  }

  _lock(on: boolean): void {
    if (on === this._locked) return;
    this._locked = on;
    if (on) lockScroll();
    else unlockScroll();
  }

  /**
   * Without a mask the page stays usable: Esc still closes it (top layer first), but focus stays where it
   * is; on closing it goes back to the opener only when it was inside the drawer (or got lost with it).
   */
  _openNonModal(onEscape: (e: KeyboardEvent) => void, keyboard: () => boolean): () => void {
    const restore = rememberFocus();
    const closeLayer = escapeLayer((e) => {
      if (!keyboard()) return;
      e.stopPropagation();
      onEscape(e);
    });
    return () => {
      closeLayer();
      const panel = this._panel;
      const focused = document.activeElement;
      if (!focused || focused === document.body || panel?.contains(focused)) restore(panel);
    };
  }

  override disconnected(): void {
    this._asking?.destroy();
    this._asking = null;
    clearTimeout(this._timer);
    cancelAnimationFrame(this._enterFrame);
    this._lock(false);
    this._release?.();
    this._release = null;
    this._visible = false;
    this._entered = false;
    this._mounted = false;
    this._root?.remove();
    for (const name of SLOTS) this.slotTarget(name, null);
  }

  /** Opens the drawer (fires open-change). */
  show(): void {
    this._setOpen(true);
  }

  /** Closes the drawer without a close event (fires open-change). */
  close(): void {
    this._setOpen(false);
  }

  _setOpen(value: boolean): void {
    if (!!this.prop('open') === value) return;
    if (Object.prototype.hasOwnProperty.call(this._own, 'open')) this._own.open = value;
    // not toggleAttribute: it would keep an open="false" attribute when opening
    if (value) this.setAttribute('open', '');
    else this.removeAttribute('open');
    this.requestUpdate();
    this.emit('open-change', { open: value } satisfies OpenChangeDetail);
  }

  _afterLeave(): void {
    this._mounted = false;
    const p = this.props as DrawerProps;
    if (p.destroyOnHidden ?? p.destroyOnClose) {
      this._root?.remove();
      for (const name of SLOTS) this.slotTarget(name, null);
    } else if (this._root) {
      this._draw(p);
    }
    this.emit('after-open-change', { open: false } satisfies OpenChangeDetail);
  }

  _close(trigger: 'close' | 'mask' | 'escape', originalEvent: Event): void {
    const action = dirtyCloseAction(!!this.prop('dirty'), trigger);
    if (action === 'ignore') return;
    if (action === 'ask') {
      if (this._asking) return;
      const texts = this.texts('Modal', undefined) as Required<typeof modalTexts>;
      this._asking = confirm({
        title: texts.discardTitle,
        content: texts.discardContent,
        okText: texts.discardOk,
        cancelText: texts.discardCancel,
        okButtonDanger: true,
        zIndex: (this.prop('zIndex') as number) + 1,
        onOk: () => {
          this._asking = null;
          // after the question has closed and let go of the focus, so focus goes back to the opener
          setTimeout(() => {
            if (this._visible) this._emitClose(trigger, originalEvent);
          });
        },
        onCancel: () => {
          this._asking = null;
        },
      });
      return;
    }
    this._emitClose(trigger, originalEvent);
  }

  _emitClose(trigger: 'close' | 'mask' | 'escape', originalEvent: Event): void {
    if (this.emit('close', { trigger, originalEvent } satisfies DrawerCloseDetail, { cancelable: true })) this._setOpen(false);
  }

  _build(): void {
    if (this._root) return;
    const root = h('div', { attrs: { 'data-eui-overlay': '' } });
    (root as EuiOwned).euiOwner = this;
    this._root = root;
    this._mask = h('div', { attrs: { 'aria-hidden': 'true' }, on: { click: (e) => this.prop('maskClosable') && this._close('mask', e) } });
    this._panel = h('div');
    this._header = h('div');
    this._closeBtn = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._close('close', e) } });
    this._title = h('div', { attrs: { id: this._titleId } });
    this._extra = h('div');
    this._body = h('div');
    this._footer = h('div');
    this._titleText = document.createTextNode('');
    this._extraText = document.createTextNode('');
    this._footerText = document.createTextNode('');
    for (const n of [root, this._mask, this._panel, this._header, this._closeBtn, this._title, this._extra, this._body, this._footer, this._titleText, this._extraText, this._footerText]) this.mark(n);
    this._targets = { default: this._body, title: this._title, extra: this._extra, footer: this._footer, 'close-icon': this._closeBtn };
  }

  /**
   * A text prop in a part, unless the slot of the same name has content.
   */
  _text(parent: Element, node: Text, value: string | undefined, slotted: boolean): void {
    if (!slotted && value) {
      if (node.data !== value) node.data = value;
      if (node.parentNode !== parent) parent.prepend(node);
    } else node.remove();
  }

  _draw(p: DrawerProps): void {
    // made by _build before the first draw
    const root = this._root as HTMLDivElement;
    const panel = this._panel as HTMLDivElement;
    const header = this._header as HTMLDivElement;
    const closeBtn = this._closeBtn as HTMLButtonElement;
    const title = this._title as HTMLDivElement;
    const extra = this._extra as HTMLDivElement;
    const footer = this._footer as HTMLDivElement;
    const part = this.parts(p);
    const texts = this.texts('Drawer', p.locale);
    const mask = p.mask !== false;

    const slottedTitle = this.hasSlotted('title');
    const hasTitle = !!p.title || slottedTitle;
    const slottedExtra = this.hasSlotted('extra');
    const hasExtra = !!p.extra || slottedExtra;
    const slottedFooter = this.hasSlotted('footer');
    const hasFooter = !!p.footer || slottedFooter;
    const showClose = !!p.closable && p.closeIcon !== false && p.closeIcon !== null;
    const look = drawerLook({ visible: this._visible && this._entered, placement: p.placement, size: p.size, width: p.width, height: p.height });

    // closing (animating out) or closed: out of the accessibility tree and not focusable
    setAttrs(root, { class: this._mounted ? null : 'hidden', hidden: !this._mounted, inert: !this._visible, 'aria-hidden': this._visible ? null : 'true' });
    setStyle(root, { position: 'fixed', inset: 0, zIndex: p.zIndex, pointerEvents: mask ? undefined : 'none', ...themeVars(this.config.theme) });
    place(root, [mask && this._mask, panel], [this._mask]);
    if (mask) this.applyPart(this._mask as HTMLDivElement, part('mask', look.mask));

    this.applyPart(panel, part('root', look.root, look.rootStyle));
    // a name for screen readers: the title, else the app's aria-label / aria-labelledby on the element, else the locale's label
    const label = this.getAttribute('aria-label') || (this.hasAttribute('aria-labelledby') ? null : texts.label);
    const labelledBy = hasTitle ? this._titleId : this.getAttribute('aria-labelledby');
    setAttrs(panel, {
      role: mask ? 'dialog' : 'complementary',
      'aria-modal': mask ? 'true' : null,
      'aria-labelledby': labelledBy,
      'aria-label': hasTitle ? null : label,
      tabindex: '-1',
    });
    const hasHeader = hasTitle || showClose || hasExtra;
    place(panel, [hasHeader && header, this._body, hasFooter && footer], [header, footer]);

    if (hasHeader) {
      this.applyPart(header, part('header', look.header));
      place(header, [showClose && closeBtn, title, hasExtra && extra], [closeBtn, extra]);
      this.applyPart(title, part('title', look.title));
      setAttrs(title, { id: this._titleId });
      this._text(title, this._titleText as Text, p.title, slottedTitle);
      if (hasExtra) {
        this.applyPart(extra, part('extra', look.extra));
        this._text(extra, this._extraText as Text, p.extra, slottedExtra);
      }
    }

    if (showClose) {
      this.applyPart(closeBtn, part('close', look.close));
      setAttrs(closeBtn, { 'aria-label': texts.close });
      const key = this.hasSlotted('close-icon') ? '' : typeof p.closeIcon === 'string' ? `name:${p.closeIcon}` : 'x';
      if (this._closeKey !== key) {
        this._closeIcon?.remove();
        this._closeIcon = key === '' ? null : key === 'x' ? svgIcon(X, { className: MODAL_CLOSE_ICON }) : builtInIcon(p.closeIcon as string, { className: MODAL_CLOSE_ICON });
        if (this._closeIcon) closeBtn.prepend(this.mark(this._closeIcon));
        this._closeKey = key;
      }
    }

    this.applyPart(this._body as HTMLDivElement, part('body', look.body));
    if (hasFooter) {
      this.applyPart(footer, part('footer', look.footer));
      this._text(footer, this._footerText as Text, p.footer, slottedFooter);
    }
  }
}

/** What render() / _draw() get. */
type DrawerProps = ElementProps<typeof EuiDrawer>;

EuiDrawer.define('eui-drawer');
