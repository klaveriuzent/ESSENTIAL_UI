import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { DROPDOWN_PARTS, dropdownItemClass, dropdownSubmenuClass } from '@klaveriuzent/essential-ui-core/recipes/dropdown.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonProps } from '../Button/Button.tsx';
import type { AnchorRect, PopupPosition } from '@klaveriuzent/essential-ui-core/floating.js';
import type { HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Key of a menu item. */
export type DropdownMenuKey = string | number;

/** What item.onClick gets. */
export interface DropdownItemClickInfo {
  /** Key of the clicked item */
  key: DropdownMenuKey;
  /** Keys from the clicked item up to the top level */
  keyPath: DropdownMenuKey[];
  /** The click event */
  domEvent: MouseEvent<HTMLButtonElement>;
}

/** What menu.onClick gets. */
export interface DropdownMenuClickInfo extends DropdownItemClickInfo {
  /** The clicked item */
  item: DropdownMenuItem;
}

/** What menu.onSelect gets. */
export interface DropdownMenuSelectInfo {
  /** Key of the picked item */
  key: DropdownMenuKey;
  /** Keys from the picked item up to the top level */
  keyPath: DropdownMenuKey[];
  /** The picked item */
  item: DropdownMenuItem;
  /** The selected keys after the pick */
  selectedKeys: DropdownMenuKey[];
}

/** menu.items[]: a clickable item (or a submenu when it has children). */
export interface DropdownMenuItem {
  /** Unique key */
  key: DropdownMenuKey;
  /** Text */
  label?: ReactNode;
  /** Icon */
  icon?: ReactNode;
  /** Small text on the right, e.g. a shortcut */
  extra?: ReactNode;
  /** Red text. @default false */
  danger?: boolean;
  /** Not clickable. @default false */
  disabled?: boolean;
  /** Why a disabled item cannot be picked: small text under it, also read by screen readers */
  disabledReason?: ReactNode;
  /** Submenu */
  children?: DropdownMenuEntry[];
  /** Plain items have no type */
  type?: undefined;
  /** Called when this item is clicked */
  onClick?: (info: DropdownItemClickInfo) => void;
}

/** menu.items[]: a line between items. */
export interface DropdownMenuDivider {
  /** 'divider' = line */
  type: 'divider';
  /** Optional key */
  key?: DropdownMenuKey;
}

/** menu.items[]: a titled group of items. */
export interface DropdownMenuGroup {
  /** 'group' = titled group */
  type: 'group';
  /** Optional key */
  key?: DropdownMenuKey;
  /** Group title */
  label?: ReactNode;
  /** Items of the group */
  children?: DropdownMenuItem[];
}

/** One entry of menu.items; empty entries (null / false) are skipped. */
export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuDivider | DropdownMenuGroup | null | false | undefined;

/** The menu prop of a Dropdown. */
export interface DropdownMenu {
  /** Menu items */
  items?: DropdownMenuEntry[];
  /** Called when any item is clicked */
  onClick?: (info: DropdownMenuClickInfo) => void;
  /** The clicked item stays highlighted. @default false */
  selectable?: boolean;
  /** Highlighted keys (controlled) */
  selectedKeys?: DropdownMenuKey[];
  /** Highlighted keys at first (uncontrolled) */
  defaultSelectedKeys?: DropdownMenuKey[];
  /** Called when an item is picked in a selectable menu */
  onSelect?: (info: DropdownMenuSelectInfo) => void;
}

/** How a Dropdown opens. */
export type DropdownTrigger = 'hover' | 'click' | 'contextMenu';

/** Where the menu sits next to the trigger. */
export type DropdownPlacement = 'bottomLeft' | 'bottom' | 'bottomRight' | 'topLeft' | 'top' | 'topRight';

/** Parts of a Dropdown (classNames / styles keys; data-slot="dropdown-<part>"). */
export type DropdownPart = 'root' | 'popup' | 'arrow' | 'menu' | 'item' | 'label' | 'extra' | 'divider' | 'group' | 'group-title' | 'disabled-reason';

export interface DropdownProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children'>, PartProps<DropdownPart> {
  /** Menu content */
  menu?: DropdownMenu;
  /** How it opens; prefer 'click' for actions (hover is hard on touch screens). @default ['hover'] */
  trigger?: DropdownTrigger | DropdownTrigger[];
  /** Menu position; flips when it does not fit. @default 'bottomLeft' */
  placement?: DropdownPlacement;
  /** Small pointer to the trigger. @default false */
  arrow?: boolean;
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the menu opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Wrap or replace the menu (dropdownRender works too) */
  popupRender?: (menuNode: ReactNode) => ReactNode;
  /** Old name of popupRender */
  dropdownRender?: (menuNode: ReactNode) => ReactNode;
  /** Disabled. @default false */
  disabled?: boolean;
  /** Class for the popup (same as classNames.popup) */
  popupClassName?: string;
  /** Trigger element */
  children?: ReactNode;
}

/** Dropdown.Button */
export interface DropdownButtonProps extends Omit<DropdownProps, 'children'> {
  /** Main button text */
  children?: ReactNode;
  /** Main button clicked */
  onClick?: ButtonProps['onClick'];
  /** Same as Dropdown. @default ['click'] */
  trigger?: DropdownTrigger | DropdownTrigger[];
  /** Same as Dropdown. @default 'bottomRight' */
  placement?: DropdownPlacement;
  /** Same as Button. @default 'default' */
  type?: ButtonProps['type'];
  /** Same as Button */
  danger?: boolean;
  /** Same as Button */
  size?: ButtonProps['size'];
  /** Same as Button */
  loading?: boolean;
  /** Arrow button icon. @default <ChevronDown /> */
  icon?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Dropdown'>;
}

/** Called by a menu entry when an item is picked. */
type PickHandler = (item: DropdownMenuItem, keyPath: DropdownMenuKey[], domEvent: MouseEvent<HTMLButtonElement>) => void;

interface MenuListProps {
  items: DropdownMenuEntry[];
  menu: DropdownMenu;
  selectedKeys: DropdownMenuKey[] | undefined;
  onPick: PickHandler;
  parentKeys?: DropdownMenuKey[];
  nested?: boolean;
  autoFocus?: boolean;
  /** id of the top menu list (the trigger's aria-controls) */
  id?: string;
  slot: Slot<DropdownPart>;
}

interface MenuEntryProps {
  item: DropdownMenuItem;
  menu: DropdownMenu;
  selectedKeys: DropdownMenuKey[] | undefined;
  onPick: PickHandler;
  parentKeys: DropdownMenuKey[];
  openSub: DropdownMenuKey | null;
  /** opens (key) or closes (null) a submenu of this level at once */
  setOpenSub: (key: DropdownMenuKey | null) => void;
  /** the pointer is on an item: opens its submenu, after a short delay when another one is open */
  hoverSub: (key: DropdownMenuKey | null) => void;
  slot: Slot<DropdownPart>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = { more: 'More actions' };

/*
 * Dropdown:
 *   <Dropdown menu={{ items, onClick }} trigger={['click']}><Button>Actions</Button></Dropdown>
 * Menu items: { key, label, icon?, danger?, disabled?, disabledReason?, extra?, children? } | { type: 'divider' } | { type: 'group', label, children }
 */

const itemClass = dropdownItemClass;

// Items of this menu level, including those inside a type: 'group', but not those of a submenu.
// Disabled items count too: the arrow keys stop on them, so their disabledReason is read out.
const LEVEL = [':scope > li > [role=menuitem]', ':scope > li > ul[role=group] > li > [role=menuitem]'];
const LEVEL_ITEMS = LEVEL.join(', ');
const LEVEL_ENABLED = LEVEL.map((sel) => sel + ':not([aria-disabled])').join(', ');
/** Where the focus lands in a menu that opens: the first item that can be picked, else the first one. */
const firstOf = (list: Element | null | undefined): HTMLElement | null | undefined => list?.querySelector<HTMLElement>(LEVEL_ENABLED) ?? list?.querySelector<HTMLElement>(LEVEL_ITEMS);
// the trigger's part that takes focus and carries aria-haspopup / aria-expanded / aria-controls
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';
// the pointer moving across other items on its way into an open submenu does not switch it at once
const SUBMENU_DELAY = 150;
// typed letters for type-ahead are forgotten after this pause
const TYPEAHEAD_RESET = 500;

const hasSubmenu = (entries: DropdownMenuEntry[]): boolean =>
  entries.some((e) => e && (e.type === 'group' ? e.children?.some((c) => (c?.children?.length ?? 0) > 0) : e.type !== 'divider' && (e.children?.length ?? 0) > 0));

function MenuList({ items, menu, selectedKeys, onPick, parentKeys = [], nested = false, autoFocus = false, id, slot }: MenuListProps) {
  const [openSub, setOpenSubState] = useState<DropdownMenuKey | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const baseId = useId();
  const subTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typed = useRef<{ text: string; timer: ReturnType<typeof setTimeout> | undefined }>({ text: '', timer: undefined });
  // no timer may fire after the menu is gone
  useEffect(
    () => () => {
      clearTimeout(subTimer.current);
      clearTimeout(typed.current.timer);
    },
    []
  );

  const setOpenSub = (key: DropdownMenuKey | null) => {
    clearTimeout(subTimer.current);
    setOpenSubState(key);
  };
  const hoverSub = (key: DropdownMenuKey | null) => {
    clearTimeout(subTimer.current);
    if (openSub === null || openSub === key) setOpenSubState(key);
    else subTimer.current = setTimeout(() => setOpenSubState(key), SUBMENU_DELAY);
  };

  /** Arrow keys, Home / End and type-ahead move the focus between the items of this level. */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const typeahead = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!typeahead && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    // only keys pressed on a menu item (not in an input of a popupRender inside the list)
    if (!(e.target as Element).closest?.('[role=menuitem]')) return;
    // handled here: keep the key from reaching the parent menu of a submenu
    e.stopPropagation();
    const list = [...e.currentTarget.querySelectorAll<HTMLElement>(LEVEL_ITEMS)];
    if (!list.length) return;
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
      list[next]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      list[e.key === 'Home' ? 0 : list.length - 1]?.focus();
    } else {
      // type-ahead: the next item whose text starts with the typed letters
      const t = typed.current;
      clearTimeout(t.timer);
      t.text += e.key.toLowerCase();
      t.timer = setTimeout(() => (t.text = ''), TYPEAHEAD_RESET);
      const start = i + (t.text.length > 1 ? 0 : 1);
      const order = [...list.slice(Math.max(0, start)), ...list.slice(0, Math.max(0, start))];
      order.find((el) => (el.textContent ?? '').trim().toLowerCase().startsWith(t.text))?.focus();
    }
  };

  // A submenu opened with ArrowRight takes the focus as soon as it is in the DOM.
  useLayoutEffect(() => {
    if (autoFocus) firstOf(listRef.current)?.focus();
  }, [autoFocus]);

  // A submenu that would leave the screen opens to the left instead, and moves up when it is too low.
  const [fit, setFit] = useState({ left: false, top: 0 });
  useLayoutEffect(() => {
    if (!nested || !listRef.current) return;
    const r = listRef.current.getBoundingClientRect();
    const left = r.right > window.innerWidth - 8 && r.left - r.width - 8 > 0;
    const top = Math.min(0, window.innerHeight - 8 - r.bottom);
    if (left || top) setFit({ left, top });
  }, [nested]);

  // a level with submenus must not scroll: that would cut off the submenus next to it
  const scroll = !hasSubmenu(items);
  return (
    <ul
      ref={listRef}
      id={id}
      role="menu"
      onKeyDown={onKeyDown}
      {...slot(
        'menu',
        nested ? dropdownSubmenuClass(fit.left, scroll) : cx(DROPDOWN_PARTS.menu, scroll && DROPDOWN_PARTS.menuScroll),
        nested && fit.top ? { top: fit.top } : undefined
      )}
    >
      {items.map((item, i) => {
        if (!item) return null;
        if (item.type === 'divider') return <li key={`d-${i}`} role="separator" {...slot('divider', DROPDOWN_PARTS.divider)} />;
        if (item.type === 'group') {
          const titleId = item.label != null && item.label !== false ? `${baseId}g${i}` : undefined;
          return (
            <li key={item.key ?? `g-${i}`} role="presentation" {...slot('group')}>
              <div id={titleId} {...slot('group-title', DROPDOWN_PARTS.groupTitle)}>
                {item.label}
              </div>
              <ul role="group" aria-labelledby={titleId}>
                {item.children?.map(
                  (child) =>
                    child && (
                      <MenuEntry key={child.key} item={child} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={parentKeys} openSub={openSub} setOpenSub={setOpenSub} hoverSub={hoverSub} slot={slot} />
                    )
                )}
              </ul>
            </li>
          );
        }
        return (
          <MenuEntry key={item.key} item={item} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={parentKeys} openSub={openSub} setOpenSub={setOpenSub} hoverSub={hoverSub} slot={slot} />
        );
      })}
    </ul>
  );
}

function MenuEntry({ item, menu, selectedKeys, onPick, parentKeys, openSub, setOpenSub, hoverSub, slot }: MenuEntryProps) {
  const { ChevronRight } = useIcons(ICONS);
  const hasChildren = (item.children?.length ?? 0) > 0;
  const open = openSub === item.key;
  const [byKeyboard, setByKeyboard] = useState(false);
  const reasonId = useId();
  const reason = item.disabled && item.disabledReason != null && item.disabledReason !== false && item.disabledReason !== '';
  return (
    <li
      role="presentation"
      className={DROPDOWN_PARTS.entry}
      onMouseEnter={() => {
        setByKeyboard(false);
        hoverSub(hasChildren && !item.disabled ? item.key : null);
      }}
    >
      <button
        type="button"
        role="menuitem"
        // arrow keys move between items; Tab leaves the menu
        tabIndex={-1}
        aria-disabled={item.disabled || undefined}
        aria-describedby={reason ? reasonId : undefined}
        aria-haspopup={hasChildren || undefined}
        aria-expanded={hasChildren ? open : undefined}
        onClick={(e) => {
          if (item.disabled) return;
          if (hasChildren) {
            setByKeyboard(e.detail === 0); // detail 0 = Enter / Space rather than a mouse click
            setOpenSub(open ? null : item.key);
          }
          else onPick(item, [item.key, ...[...parentKeys].reverse()], e);
        }}
        onKeyDown={(e) => {
          if (hasChildren && !item.disabled && e.key === 'ArrowRight') {
            e.preventDefault();
            setByKeyboard(true);
            setOpenSub(item.key);
          }
        }}
        {...slot('item', itemClass(item.danger, selectedKeys?.includes(item.key), item.disabled))}
      >
        {item.icon}
        <span {...slot('label', DROPDOWN_PARTS.label)}>{item.label}</span>
        {item.extra && <span {...slot('extra', DROPDOWN_PARTS.extra)}>{item.extra}</span>}
        {hasChildren && <ChevronRight className={DROPDOWN_PARTS.submenuIcon} />}
      </button>
      {reason && (
        <span id={reasonId} {...slot('disabled-reason', cx(DROPDOWN_PARTS.disabledReason, item.icon != null && item.icon !== false && DROPDOWN_PARTS.disabledReasonIndent))}>
          {item.disabledReason}
        </span>
      )}
      {hasChildren && open && (
        <div
          onKeyDown={(e) => {
            // ArrowLeft and Esc close this submenu only (one level) and go back to its item
            if (e.key === 'ArrowLeft' || e.key === 'Escape') {
              e.stopPropagation();
              if (e.key === 'Escape') e.preventDefault();
              setOpenSub(null);
              (e.currentTarget.parentElement?.firstElementChild as HTMLElement | null)?.focus();
            }
          }}
        >
          <MenuList items={item.children ?? []} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={[...parentKeys, item.key]} nested autoFocus={byKeyboard} slot={slot} />
        </div>
      )}
    </li>
  );
}

/**
 * @param {{items, onClick?, selectable?, selectedKeys?, defaultSelectedKeys?, onSelect?}} menu
 * @param {('click'|'hover'|'contextMenu')[]} trigger
 * @param {'bottomLeft'|'bottom'|'bottomRight'|'topLeft'|'top'|'topRight'} placement
 * @param {boolean} open                    controlled
 * @param {(open: boolean) => void} onOpenChange
 * @param {boolean} arrow                   small arrow pointing at the trigger
 * @param {(menuNode) => React.ReactNode} popupRender  wrap / replace the menu (dropdownRender also works)
 * @param {boolean} disabled
 * @param {string} popupClassName          class for the popup (same as classNames.popup)
 * @param {object} classNames / styles     class / style per part: root (the trigger wrapper), popup, arrow, menu,
 *                                         item, label, extra, divider, group, group-title
 *                                         (parts carry data-slot="dropdown-<part>")
 * Defaults can come from <ConfigProvider components={{ Dropdown: {...} }}>.
 */
export default function Dropdown(props: DropdownProps) {
  const {
  menu,
  trigger = ['hover'],
  placement = 'bottomLeft',
  open: openProp,
  onOpenChange,
  arrow = false,
  popupRender,
  dropdownRender,
  disabled = false,
  popupClassName,
  className,
  style,
  classNames: classNamesProp,
  styles,
  children,
  ...rest
  } = useComponentProps('Dropdown', props);
  const classNames = popupClassName ? { ...classNamesProp, popup: cx(classNamesProp?.popup, popupClassName) } : classNamesProp;
  const slot = slots('dropdown', { className, style, classNames, styles });
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const [pos, setPos] = useState<PopupPosition | null>(null);
  const [shownAt, setShownAt] = useState(0); // bumps on every show(), e.g. a new right-click while open
  const [selected, setSelected] = useState<DropdownMenuKey[]>(menu?.defaultSelectedKeys ?? []);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<AnchorRect | null>(null); // rect to align with (trigger, or the cursor for contextMenu)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focusFirst = useRef(false); // opened from the keyboard: the first item takes the focus
  const ariaEl = useRef<Element | null>(null); // the element that carries aria-haspopup / aria-expanded
  const menuId = useId();
  const triggers: DropdownTrigger[] = ([] as DropdownTrigger[]).concat(trigger);
  const render = popupRender ?? dropdownRender;
  const selectedKeys = menu?.selectedKeys ?? selected;

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );

  const show = (rect?: AnchorRect, byKeyboard = false) => {
    if (disabled || !triggerRef.current) return;
    anchor.current = rect ?? triggerRef.current.getBoundingClientRect();
    focusFirst.current = byKeyboard;
    setShownAt((n) => n + 1);
    setOpen(true);
  };
  const hide = useCallback(() => {
    focusFirst.current = false;
    setOpen(false);
  }, [setOpen]);
  const focusTrigger = () => triggerRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  const firstItem = () => {
    const popup = popupRef.current;
    return firstOf(popup?.querySelector('[role=menu]')) ?? popup?.querySelector<HTMLElement>('[role=menuitem]:not([aria-disabled])');
  };

  // aria-haspopup / aria-expanded / aria-controls go on the trigger's first focusable part (the element
  // a screen reader is on), else on the wrapper; they follow the child when it changes.
  useLayoutEffect(() => {
    const wrap = triggerRef.current;
    if (!wrap) return;
    const target = wrap.querySelector(FOCUSABLE) ?? wrap;
    if (ariaEl.current && ariaEl.current !== target) ['aria-haspopup', 'aria-expanded', 'aria-controls'].forEach((a) => ariaEl.current?.removeAttribute(a));
    ariaEl.current = target;
    target.setAttribute('aria-haspopup', 'menu');
    target.setAttribute('aria-expanded', String(open));
    if (open && document.getElementById(menuId)) target.setAttribute('aria-controls', menuId);
    else target.removeAttribute('aria-controls');
  });

  // Position after the popup has a size; keep it attached on scroll/resize.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = triggers.includes('contextMenu') && anchor.current?.width === 0 ? anchor.current : triggerRef.current?.getBoundingClientRect();
      const el = popupRef.current;
      if (rect && el) setPos(computePosition(rect, el.offsetWidth, el.offsetHeight, placement, arrow ? 10 : 4));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, placement, arrow, shownAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Opened from the keyboard (Enter / Space / ArrowDown): the first enabled item takes the focus.
  useLayoutEffect(() => {
    if (!open || !focusFirst.current) return;
    focusFirst.current = false;
    firstItem()?.focus({ preventScroll: true });
  }, [open, shownAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes only this menu (not a Modal around it) and gives focus back to the trigger.
  useEscapeLayer(open, () => {
    hide();
    focusTrigger();
  });

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: globalThis.MouseEvent) =>
      !triggerRef.current?.contains(e.target as Node | null) && !popupRef.current?.contains(e.target as Node | null) && !inNestedPopup(e.target, popupRef.current) && hide();
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, hide]);

  const hoverOpen = () => {
    if (!triggers.includes('hover')) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => show(), 100);
  };
  const hoverClose = () => {
    if (!triggers.includes('hover')) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(hide, 150);
  };
  // a hover timer still pending when the trigger goes away would open a menu that has no trigger
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const pick: PickHandler = (item, keyPath, domEvent) => {
    item.onClick?.({ key: item.key, keyPath, domEvent });
    menu?.onClick?.({ key: item.key, keyPath, item, domEvent });
    if (menu?.selectable) {
      const next = [item.key];
      if (menu.selectedKeys === undefined) setSelected(next);
      menu.onSelect?.({ key: item.key, keyPath, item, selectedKeys: next });
    }
    // focus was on the picked item (and the handlers did not move it): give it back to the trigger,
    // not to <body> once the menu is gone
    if (popupRef.current?.contains(document.activeElement)) focusTrigger();
    hide();
  };

  const menuNode = menu?.items ? <MenuList id={menuId} items={menu.items} menu={menu} selectedKeys={menu.selectable ? selectedKeys : undefined} onPick={pick} slot={slot} /> : null;

  return (
    <>
      <span
        {...rest}
        ref={triggerRef}
        {...slot('root', DROPDOWN_PARTS.root)}
        onMouseEnter={hoverOpen}
        onMouseLeave={hoverClose}
        onClick={(e) => {
          if (triggers.includes('click')) {
            e.stopPropagation();
            // detail 0: Enter / Space (or a screen reader) rather than a mouse click: go into the menu
            if (open) hide();
            else show(undefined, e.detail === 0);
          }
        }}
        onContextMenu={(e) => {
          if (!triggers.includes('contextMenu')) return;
          e.preventDefault();
          show(new DOMRect(e.clientX, e.clientY, 0, 0));
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || (!open && (e.key === 'Enter' || e.key === ' ') && !triggers.includes('click'))) {
            e.preventDefault();
            if (open) firstItem()?.focus();
            else show(undefined, true);
          }
        }}
      >
        {children}
      </span>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-popup
            ref={popupRef}
            onMouseEnter={() => triggers.includes('hover') && clearTimeout(hoverTimer.current)}
            onMouseLeave={hoverClose}
            onKeyDown={(e) => {
              // Tab on an item leaves the menu: it closes and Tab goes on from the trigger
              if (e.key === 'Tab' && (e.target as Element).closest?.('[role=menuitem]')) {
                focusTrigger();
                hide();
              }
            }}
            {...slot('popup', DROPDOWN_PARTS.popup, { position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999 })}
          >
            {arrow && pos && (
              <span aria-hidden="true" {...slot('arrow', cx(arrowStyle(pos).className, DROPDOWN_PARTS.arrow), arrowStyle(pos, 10).style)} />
            )}
            {/* positioned, so it paints over the inner half of the arrow */}
            <div className="relative">{render ? render(menuNode) : menuNode}</div>
          </div>,
          document.body
        )}
    </>
  );
}

/**
 * Button with an attached dropdown arrow (Dropdown.Button).
 * onClick fires for the main button; the arrow opens the menu.
 */
function DropdownButton({
  children,
  onClick,
  menu,
  type = 'default',
  danger,
  size,
  disabled,
  loading,
  icon: iconProp,
  trigger = ['click'],
  placement = 'bottomRight',
  locale: localeProp,
  className,
  style,
  ...rest
}: DropdownButtonProps) {
  const { ChevronDown } = useIcons(ICONS);
  const icon = iconProp === undefined ? <ChevronDown /> : iconProp;
  const locale = useComponentLocale('Dropdown', DEFAULT_LOCALE, localeProp);
  return (
    // className / style belong to the whole button group (before, they landed on the arrow button's wrapper only)
    <span className={cx(DROPDOWN_PARTS.buttonGroup, className)} style={style}>
      <Button type={type} danger={danger} size={size} disabled={disabled} loading={loading} onClick={onClick}>
        {children}
      </Button>
      <Dropdown menu={menu} trigger={trigger} placement={placement} disabled={disabled} {...rest}>
        <Button type={type} danger={danger} size={size} disabled={disabled} icon={icon} aria-label={locale.more} />
      </Dropdown>
    </span>
  );
}

Dropdown.Button = DropdownButton;
