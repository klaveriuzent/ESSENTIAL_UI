import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { transitionTheme } from '@klaveriuzent/essential-ui-core/themeTransition.js';
import { ChevronDown, Maximize, Menu, Minimize, Moon, Sun } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useAdminLayout } from '../AdminLayout/AdminLayout.tsx';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Badge from '../Badge/Badge.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { BadgeProps } from '../Badge/Badge.tsx';
import type { DropdownMenu } from '../Dropdown/Dropdown.tsx';
import type { HTMLAttributes, Key, MouseEvent, ReactNode } from 'react';

/** Parts of an AppHeader (classNames / styles keys; data-slot="app-header-<part>"). */
export type AppHeaderPart = 'root' | 'bar' | 'toggle' | 'menu' | 'menu-item' | 'actions' | 'action' | 'user' | 'sub';

/** A link on the left of the header. */
export interface HeaderMenuItem {
  /** Unique key, matched against selectedKeys */
  key: string;
  /** Link text */
  label?: ReactNode;
  /** Link URL; without it the link is an action (no jump to "#") */
  href?: string;
  /** Called when clicked */
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}

/** An icon button on the right of the header. */
export interface HeaderAction {
  /** Unique key */
  key?: Key;
  /** Icon, e.g. <Bell /> */
  icon?: ReactNode;
  /** Button name, shown as a tooltip */
  title?: string;
  /** Badge props, e.g. { count: 5 } or { dot: true } */
  badge?: BadgeProps;
  /** Called when clicked */
  onClick?: () => void;
  /** Turns it into a link */
  href?: string;
}

/** The signed-in user shown on the right of the header. */
export interface HeaderUser {
  /** Name; its initials show when there is no picture */
  name: string;
  /** Picture URL */
  src?: string;
  /** Second line in the user menu, e.g. a role */
  description?: ReactNode;
}

export interface AppHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<AppHeaderPart> {
  /** Links on the left (hidden on small screens). @default [] */
  menuItems?: HeaderMenuItem[];
  /** menuItems marked as current. @default [] */
  selectedKeys?: string[];
  /** Icon buttons on the right, e.g. notifications. @default [] */
  actions?: HeaderAction[];
  /** User data; without it there is no user menu */
  user?: HeaderUser;
  /** User dropdown content, Dropdown menu shape */
  userMenu?: DropdownMenu;
  /** Show the fullscreen button. @default true */
  showFullscreen?: boolean;
  /** Current theme, for the light / dark button. @default 'light' */
  theme?: 'light' | 'dark';
  /** Shows a moon / sun button next to fullscreen; pass the value on to AdminLayout's theme (and save it if needed) */
  onThemeChange?: (theme: 'light' | 'dark') => void;
  /**
   * Animate the light / dark button: the new look spreads in a circle from it (where the browser supports
   * view transitions and "reduce motion" is off). It needs onThemeChange to update React state (rendered
   * at once); turn it off when the app changes the theme some other way, e.g. after a request. @default true
   */
  themeTransition?: boolean;
  /** Free content on the right before the actions, e.g. a search box */
  children?: ReactNode;
  /** A second row under the header for anything, e.g. a Breadcrumb, the page title or tabs; it stays in view with the header */
  subHeader?: ReactNode;
  /** Content of each menuItems link; the link and its click keep working */
  menuItemRender?: { menuItemRender(item: HeaderMenuItem, info: { active: boolean }): ReactNode }['menuItemRender'];
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'AppHeader'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, Maximize, Menu, Minimize, Moon, Sun };

const DEFAULT_LOCALE = { toggleSidebar: 'Toggle sidebar', toggleFullscreen: 'Toggle fullscreen' };

const iconButton =
  'relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-[1.15rem]';

/** Icon button with an optional Badge; a link when `href` is set. */
function HeaderActionButton({ icon, title, badge, href, onClick, slot }: Omit<HeaderAction, 'key'> & { slot?: Slot<AppHeaderPart> }) {
  const content = badge ? <Badge {...badge}>{icon}</Badge> : icon;
  const part = slot ? slot('action', iconButton) : { className: iconButton };
  return href ? (
    <a href={href} title={title} aria-label={title} {...part}>
      {content}
    </a>
  ) : (
    <button type="button" title={title} aria-label={title} onClick={onClick} {...part}>
      {content}
    </button>
  );
}

// iPhone Safari has no element fullscreen API: the button is left out there (and during SSR).
const canFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;

function FullscreenButton({ slot }: { slot: Slot<AppHeaderPart> }) {
  const { Maximize, Minimize } = useIcons(ICONS);
  const locale = useComponentLocale('AppHeader', DEFAULT_LOCALE);
  const [isFull, setIsFull] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);

  useEffect(() => {
    const onChange = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = () => {
    // The browser may refuse (e.g. inside an iframe without fullscreen permission); ignore it.
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    p?.catch(() => {});
  };

  if (!canFullscreen()) return null;
  return <HeaderActionButton icon={isFull ? <Minimize /> : <Maximize />} title={locale.toggleFullscreen} onClick={toggle} slot={slot} />;
}

/** User dropdown, built on Dropdown; `menu` is the Dropdown menu prop: { items, onClick }. */
function UserMenu({ user, menu, slot }: { user: HeaderUser; menu?: DropdownMenu; slot: Slot<AppHeaderPart> }) {
  const { ChevronDown } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const avatar = (className: string) => (
    <Avatar src={user.src} className={className}>
      {initialsOf(user.name)}
    </Avatar>
  );

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={menu?.items?.length ? menu : undefined}
      onOpenChange={setOpen}
      popupRender={(menuNode) => (
        <div className="w-64 overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark">
          <div className="flex items-center gap-3 px-4 py-3">
            {avatar('size-10 text-sm')}
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              {user.description && <p className="truncate text-sm text-ink/65 dark:text-ink-dark/65">{user.description}</p>}
            </div>
          </div>
          {menuNode && (
            // the menu keeps its items but drops its own box, since this card is the box
            <div className="border-t border-line p-1 dark:border-line-dark [&>ul]:border-0 [&>ul]:p-0 [&>ul]:shadow-none">{menuNode}</div>
          )}
        </div>
      )}
    >
      <button
        type="button"
        {...slot('user', 'inline-flex h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-ink/75 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
      >
        {avatar('size-8 text-xs')}
        <span className="hidden max-w-40 truncate md:inline">{user.name}</span>
        <ChevronDown className={cx('size-4 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
    </Dropdown>
  );
}


/**
 * Page header (top navbar). Must be used inside AdminLayout.
 *
 * @param {{key, label, href?, onClick?}[]} menuItems   links on the left (hidden on small screens)
 * @param {string[]} selectedKeys             highlighted menuItems
 * @param {{key?, icon, title, href?, onClick?, badge?}[]} actions  icon buttons on the right; badge = Badge props
 * @param {{name: string, src?: string, description?: React.ReactNode}} user  shows the user menu
 * @param {{items: object[], onClick?: ({key}) => void}} userMenu  dropdown items, Dropdown `menu` shape
 * @param {boolean} showFullscreen
 * @param {'light'|'dark'} theme             current theme, for the light / dark button
 * @param {(theme: 'light'|'dark') => void} onThemeChange   shows a light / dark button next to fullscreen;
 *                                            pass the new theme on to AdminLayout's `theme` (and save it)
 * @param {boolean} themeTransition          animate that button: the new look spreads in a circle from it
 * @param {(item, info: { active }) => React.ReactNode} menuItemRender   content of a menuItems link
 * @param {object} classNames / styles   class / style per part: root, toggle, menu, menu-item, actions, action, user
 *                                       (parts carry data-slot="app-header-<part>")
 * Defaults can come from <ConfigProvider components={{ AppHeader: {...} }}>.
 * @param children  free content on the right, before the actions (e.g. a search box)
 * @param subHeader  a second row under the header (e.g. a Breadcrumb); parts bar = the main row, sub = that row
 */
export default function AppHeader(props: AppHeaderProps) {
  const {
  locale: localeProp,
  menuItems = [],
  selectedKeys = [],
  actions = [],
  user,
  userMenu,
  showFullscreen = true,
  theme = 'light',
  onThemeChange,
  themeTransition = true,
  menuItemRender,
  className,
  style,
  classNames,
  styles,
  children,
  subHeader,
  ...rest
  } = useComponentProps('AppHeader', props);
  const slot = slots('app-header', { className, style, classNames, styles });
  const { Menu, Moon, Sun } = useIcons(ICONS);
  const locale = useComponentLocale('AppHeader', DEFAULT_LOCALE, localeProp);
  const dark = theme === 'dark';
  const themeLabel = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const { toggle } = useAdminLayout();

  const box = 'sticky top-0 z-20 shrink-0 border-b border-line bg-surface dark:border-line-dark dark:bg-surface-dark';
  // the main row keeps its 57px (border included), level with the sidebar brand
  const row = 'flex items-center gap-1 px-2';
  const main = (
    <>
      <button type="button" {...slot('toggle', iconButton)} onClick={toggle} aria-label={locale.toggleSidebar}>
        <Menu className="!size-5" />
      </button>
      {menuItems.length > 0 && (
        <nav {...slot('menu', 'hidden items-center md:flex')}>
          {menuItems.map((m) => {
            const selected = selectedKeys.includes(m.key);
            return (
              <a
                key={m.key}
                href={m.href ?? '#'}
                // without href it is an action: do not jump to "#" (top of page / hash-router root)
                onClick={(e) => {
                  if (!m.href) e.preventDefault();
                  m.onClick?.(e);
                }}
                aria-current={selected ? 'page' : undefined}
                {...slot(
                  'menu-item',
                  cx(
                    'rounded-md px-3 py-2 transition-colors hover:bg-black/5 dark:hover:bg-white/10',
                    selected
                      ? 'font-medium text-ink dark:text-ink-dark'
                      : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
                  )
                )}
              >
                {menuItemRender ? menuItemRender(m, { active: selected }) : m.label}
              </a>
            );
          })}
        </nav>
      )}

      <div {...slot('actions', 'ml-auto flex min-w-0 items-center gap-1')}>
        {children}
        {actions.map(({ key, ...a }, i) => (
          <HeaderActionButton key={key ?? a.title ?? i} {...a} slot={slot} />
        ))}
        {onThemeChange && (
          <button type="button" title={themeLabel} aria-label={themeLabel} onClick={(e) => {
              const next = dark ? 'light' : 'dark';
              if (!themeTransition) onThemeChange(next);
              else void transitionTheme(() => flushSync(() => onThemeChange(next)), { from: e.currentTarget });
            }}
            {...slot('action', iconButton)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        )}
        {showFullscreen && <FullscreenButton slot={slot} />}
        {user && <UserMenu user={user} menu={userMenu} slot={slot} />}
      </div>
    </>
  );

  // without a second row the header stays one flex row, as before
  if (subHeader === undefined || subHeader === null || subHeader === false) return <header {...rest} {...slot('root', cx(box, row, 'h-[57px]'))}>{main}</header>;
  return (
    <header {...rest} {...slot('root', box)}>
      <div {...slot('bar', cx(row, 'h-14 border-b border-line dark:border-line-dark'))}>{main}</div>
      <div {...slot('sub', 'flex min-h-11 min-w-0 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5')}>{subHeader}</div>
    </header>
  );
}
