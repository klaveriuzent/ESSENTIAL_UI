import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { getFocusable, trapTab } from '@klaveriuzent/essential-ui-core/focus.js';
import { lockScroll, unlockScroll, useEscapeLayer } from '../../lib/overlay.ts';
import Breadcrumb from '../Breadcrumb/Breadcrumb.tsx';
import LoadingBar from '../LoadingBar/LoadingBar.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { BreadcrumbItem } from '../Breadcrumb/Breadcrumb.tsx';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of an AdminLayout (classNames / styles keys; data-slot="admin-layout-<part>"). */
export type AdminLayoutPart = 'root' | 'skip-link' | 'body' | 'main' | 'page-header' | 'title' | 'breadcrumb' | 'content' | 'backdrop';

export interface AdminLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<AdminLayoutPart> {
  /** Page header, usually <AppHeader /> */
  header?: ReactNode;
  /** Sidebar, usually <AppSidebar /> */
  sider?: ReactNode;
  /** Footer, usually <AppFooter /> */
  footer?: ReactNode;
  /** Page title above the content */
  title?: ReactNode;
  /** Breadcrumb trail on the right of the title (Breadcrumb item shape). @default [] */
  breadcrumb?: BreadcrumbItem[];
  /** Color theme for the whole page ("dark" class on <html>). Leave it out when the app sets that class itself */
  theme?: 'light' | 'dark';
  /** Desktop sidebar collapsed (controlled) */
  collapsed?: boolean;
  /** Desktop sidebar starts collapsed. @default false */
  defaultCollapsed?: boolean;
  /** Called when the desktop sidebar collapses/expands */
  onCollapse?: (collapsed: boolean) => void;
  /** Text of the "skip to content" link shown on the first Tab press, to jump past the sidebar menu; false removes it. @default 'Skip to main content' */
  skipLink?: ReactNode | false;
  /** Shows a LoadingBar along the top of the window, e.g. while a page's data loads after navigation (show Skeleton in the content). `main` gets aria-busy meanwhile, and screen readers hear when it is done. @default false */
  loading?: boolean;
  /** Page content */
  children?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'AdminLayout'>;
}

/** Layout state from useAdminLayout(), for AppHeader / AppSidebar / your own components. */
export interface AdminLayoutContextValue {
  /** The screen is below lg (the sidebar floats over the content) */
  isMobile: boolean;
  /** The desktop sidebar is collapsed */
  collapsed: boolean;
  /** The sidebar is open on mobile */
  mobileOpen: boolean;
  /** false right after mount, so nothing animates on the first render */
  animate: boolean;
  /** Collapse / expand (desktop) or open / close (mobile) */
  toggle: () => void;
  /** Expand (desktop) or open (mobile) */
  open: () => void;
  /** Close the mobile sidebar */
  closeMobile: () => void;
  /** id of the element around the sidebar, for the menu button's aria-controls */
  siderId: string;
  /** Collapse or expand the desktop sidebar */
  setCollapsed: (collapsed: boolean) => void;
}

const DEFAULT_LOCALE = { skipLink: 'Skip to main content', menu: 'Main menu', loading: 'Loading', loaded: 'Page loaded' };

// Below Tailwind's `lg` breakpoint (1024px) the sidebar becomes off-canvas
// (floating over the content).
const MOBILE_QUERY = '(max-width: 1023.98px)';

const LayoutContext = createContext<AdminLayoutContextValue | null>(null);

/**
 * Layout state for AppHeader / AppSidebar / your own components:
 *  - isMobile     : screen is below lg
 *  - collapsed    : desktop sidebar is collapsed
 *  - mobileOpen   : sidebar is open on mobile
 *  - animate      : false right after mount, so nothing animates on first render
 *  - toggle()     : collapse/expand (desktop) or open/close (mobile)
 *  - open()       : expand (desktop) or open (mobile)
 *  - closeMobile(): close the mobile sidebar
 *  - setCollapsed(boolean)
 *  - siderId      : id around the sidebar, for aria-controls on the menu button
 */
export function useAdminLayout(): AdminLayoutContextValue {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error('useAdminLayout must be used inside <AdminLayout>');
  return ctx;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches); // false during SSR
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

function PageHeader({ title, breadcrumb, slot }: { title: ReactNode; breadcrumb: BreadcrumbItem[]; slot: Slot<AdminLayoutPart> }) {
  return (
    <div {...slot('page-header', 'flex flex-wrap items-center justify-between gap-2 px-4 py-4')}>
      <h1 {...slot('title', 'text-[1.75rem] leading-tight font-medium')}>{title}</h1>
      {breadcrumb.length > 0 && <Breadcrumb items={breadcrumb} className={slot.cls('breadcrumb')} style={slot.sty('breadcrumb')} />}
    </div>
  );
}

/**
 * Admin page shell: left sider, top header, page title + breadcrumb, content, footer.
 *
 * @param {React.ReactNode} header    usually <AppHeader />
 * @param {React.ReactNode} sider     usually <AppSidebar />
 * @param {React.ReactNode} footer    usually <AppFooter />
 * @param {React.ReactNode} title     page title above the content
 * @param {object[]} breadcrumb      Breadcrumb items: { title, href?, menu? }
 * @param {'light'|'dark'} theme      color theme for the whole page; leave it out when the app sets the
 *                                    "dark" class on <html> itself
 * @param {boolean} collapsed         desktop sidebar collapsed (controlled)
 * @param {boolean} defaultCollapsed  initial desktop state (uncontrolled)
 * @param {(collapsed: boolean) => void} onCollapse
 * @param {string|false} skipLink   text of the "skip to content" link shown on the first Tab press; false removes it
 * @param {boolean} loading          shows a LoadingBar along the top of the window, e.g. while a page's data
 *                                    loads after navigation (show Skeleton in the content meanwhile); `main`
 *                                    gets aria-busy, and a status line says when it is done
 * @param {object} classNames / styles   class / style per part: root, skip-link, body, main, page-header, title,
 *                                    breadcrumb, content, backdrop (parts carry data-slot="admin-layout-<part>")
 * Defaults can come from <ConfigProvider components={{ AdminLayout: {...} }}>.
 */
export default function AdminLayout(props: AdminLayoutProps) {
  const {
  header,
  sider,
  footer,
  title,
  breadcrumb = [],
  theme,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapse,
  skipLink: skipLinkProp,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest
  } = useComponentProps('AdminLayout', props);
  const slot = slots('admin-layout', { className, style, classNames, styles });
  const locale = useComponentLocale('AdminLayout', DEFAULT_LOCALE, localeProp);
  const skipLink = skipLinkProp === undefined ? locale.skipLink : skipLinkProp;
  const mainId = useId();
  const siderId = useId();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [animate, setAnimate] = useState(false);
  const desktopCollapsed = collapsedProp ?? innerCollapsed;

  // The mobile sidebar always starts closed after crossing the breakpoint.
  useEffect(() => setMobileOpen(false), [isMobile]);

  // Escape closes the sidebar on mobile, like other overlays.
  useEscapeLayer(isMobile && mobileOpen, () => setMobileOpen(false));

  // The open mobile sidebar acts like a modal drawer: the page behind it does not scroll and is inert,
  // focus moves into the menu, Tab / Shift+Tab stay inside it, and focus goes back (usually to the menu
  // button) when it closes.
  const siderRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isMobile || !mobileOpen) return undefined;
    lockScroll();
    const sider = siderRef.current;
    const before = document.activeElement;
    const id = requestAnimationFrame(() => getFocusable(sider)[0]?.focus({ preventScroll: true }));
    // An overlay opened from the menu (e.g. a portaled popup) handles its own Tab first.
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.defaultPrevented) trapTab(e, sider);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('keydown', onKeyDown);
      unlockScroll();
      // focus may already have dropped to <body> because the closed sidebar became inert
      const active = document.activeElement;
      if (before instanceof HTMLElement && (sider?.contains(active) || active === document.body || active === null)) before.focus({ preventScroll: true });
    };
  }, [isMobile, mobileOpen]);

  // Tell screen readers when the page has finished loading (the LoadingBar itself is silent when it ends).
  const [loadedText, setLoadedText] = useState('');
  const wasLoading = useRef(loading);
  useEffect(() => {
    if (loading) setLoadedText('');
    else if (wasLoading.current) setLoadedText(locale.loaded);
    wasLoading.current = loading;
  }, [loading, locale.loaded]);

  // Enable animations after the first render.
  useEffect(() => {
    const id = setTimeout(() => setAnimate(true), 100);
    return () => clearTimeout(id);
  }, []);

  // Dark mode: "dark" class on <html> (applied before the browser paints). Without a theme prop the
  // class is left alone; on cleanup it goes back to what it was, so an app's own toggle keeps working.
  useLayoutEffect(() => {
    if (theme === undefined) return undefined;
    const html = document.documentElement;
    const before = html.classList.contains('dark');
    html.classList.toggle('dark', theme === 'dark');
    return () => {
      html.classList.toggle('dark', before);
    };
  }, [theme]);

  const setCollapsed = useCallback(
    (value: boolean) => {
      if (collapsedProp === undefined) setInnerCollapsed(value);
      onCollapse?.(value);
    },
    [collapsedProp, onCollapse]
  );
  const toggle = useCallback(() => {
    if (isMobile) setMobileOpen((o) => !o);
    else setCollapsed(!desktopCollapsed);
  }, [isMobile, desktopCollapsed, setCollapsed]);
  const open = useCallback(() => {
    if (isMobile) setMobileOpen(true);
    else setCollapsed(false);
  }, [isMobile, setCollapsed]);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const ctx = useMemo<AdminLayoutContextValue>(
    () => ({
      isMobile,
      collapsed: !isMobile && desktopCollapsed,
      mobileOpen: isMobile && mobileOpen,
      animate,
      toggle,
      open,
      closeMobile,
      setCollapsed,
      siderId,
    }),
    [isMobile, desktopCollapsed, mobileOpen, animate, toggle, open, closeMobile, setCollapsed, siderId]
  );

  return (
    <LayoutContext.Provider value={ctx}>
      <LoadingBar loading={loading} aria-label={locale.loading} announce={false} />
      <div role="status" className="sr-only">
        {loadedText}
      </div>
      {skipLink && (
        // Hidden until focused: lets keyboard users jump past the sidebar menu.
        <a
          href={'#' + mainId}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(mainId)?.focus();
          }}
          {...slot('skip-link', 'sr-only rounded-md bg-primary text-sm font-medium text-white shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000]')}
        >
          {/* padding on the inner span: not-sr-only resets the link's own padding to 0 */}
          <span className="block px-4 py-2">{skipLink}</span>
        </a>
      )}
      <div {...rest} {...slot('root', 'flex min-h-screen')}>
        {/* On mobile the open sidebar is a modal dialog; on desktop it is part of the page */}
        <div
          ref={siderRef}
          id={siderId}
          className="contents"
          role={ctx.mobileOpen ? 'dialog' : undefined}
          aria-modal={ctx.mobileOpen || undefined}
          aria-label={ctx.mobileOpen ? locale.menu : undefined}
        >
          {sider}
        </div>
        <div inert={ctx.mobileOpen || undefined} {...slot('body', 'flex min-w-0 flex-1 flex-col')}>
          {header}
          <main id={mainId} tabIndex={-1} aria-busy={loading || undefined} {...slot('main', 'flex-1 outline-none')}>
            {title && <PageHeader title={title} breadcrumb={breadcrumb} slot={slot} />}
            <div {...slot('content', cx('px-4 pb-4', !title && 'pt-4'))}>{children}</div>
          </main>
          {footer}
        </div>
        {/* Backdrop behind the sidebar when open on mobile; click = close */}
        <div
          aria-hidden="true"
          onClick={closeMobile}
          {...slot('backdrop', cx('fixed inset-0 z-30 bg-black/20 transition-opacity duration-300 lg:hidden', ctx.mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'))}
        />
      </div>
    </LayoutContext.Provider>
  );
}
