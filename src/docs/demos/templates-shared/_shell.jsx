// App frame shared by the page templates: AdminLayout with header, sidebar menu and footer.
// Copy it once into your app and give each page its menu key, title and breadcrumb.
import { useEffect, useRef, useState } from 'react';
import {
  AdminLayout,
  AppFooter,
  ConfigProvider,
  AppHeader,
  AppSidebar,
  Badge,
  Breadcrumb,
  Building2Icon,
  ClipboardListIcon,
  FilePlus2Icon,
  GaugeIcon,
  LogOutIcon,
  NotificationCenter,
  SettingsIcon,
  ShoppingCartIcon,
  UserIcon,
  idID,
  useAdminLayout,
} from '@/components';
import { NOW, REQUESTS, VENDOR_POS } from './_data.js';

// counted from the sample data, so the badges match the lists they lead to
const WAITING = REQUESTS.filter((r) => r.status === 'Diajukan');
const TO_RECEIVE = VENDOR_POS.filter((p) => p.status === 'Terbit' || p.status === 'Diterima sebagian').length;
const NEAR_DEADLINE = WAITING.filter((r) => r.deadline > NOW && r.deadline - NOW <= 8 * 36e5).length;

const countBadge = (n, text) => (n > 0 ? <Badge count={n} label={`${n} ${text}`} title={`${n} ${text}`} /> : undefined);

/** The purchasing menu; pass the live number of waiting requests when the page changes them. */
export const purchasingMenu = (waiting = WAITING.length) => [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      {
        key: 'pr',
        label: 'Permintaan pembelian',
        icon: <ClipboardListIcon />,
        children: [
          { key: 'pr-list', label: 'Daftar PR', extra: countBadge(waiting, 'PR menunggu persetujuan') },
          { key: 'pr-new', label: 'Buat PR', icon: <FilePlus2Icon /> },
        ],
      },
      {
        key: 'po',
        label: 'Pesanan pembelian',
        icon: <ShoppingCartIcon />,
        children: [
          { key: 'rfq', label: 'Perbandingan penawaran' },
          { key: 'po-new', label: 'Buat PO', icon: <FilePlus2Icon /> },
          { key: 'gr', label: 'Penerimaan barang', extra: countBadge(TO_RECEIVE, 'PO menunggu barang') },
        ],
      },
      { key: 'vendors', label: 'Vendor', icon: <Building2Icon /> },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [{ key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> }],
  },
];

export const MENU = purchasingMenu();

const NOTIFICATIONS = [
  { key: 1, type: 'warning', title: `${NEAR_DEADLINE} PR mendekati batas waktu persetujuan`, time: NOW - 20 * 6e4 },
  { key: 2, avatar: { name: 'Sari Dewi' }, title: 'Sari Dewi menyetujui PR-2026-0142', time: NOW - 3 * 36e5 },
  { key: 3, type: 'info', title: 'Laporan pembelian November siap', time: NOW - 26 * 36e5, read: true },
];

/** Route of the home page: the brand link and "Beranda" in the breadcrumb go here. */
export const HOME_HREF = '#/dashboard';

const USER = { name: 'Rina Kartika', description: 'Staf Purchasing' };

const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node) : '');

// Takes the mobile menu's close function out of AdminLayout, so a cancelled navigation can close the drawer.
function SidebarWithLayout({ closeRef, ...props }) {
  const { closeMobile } = useAdminLayout();
  useEffect(() => {
    closeRef.current = closeMobile;
  }, [closeRef, closeMobile]);
  return <AppSidebar {...props} />;
}

/**
 * @param {string} active        key of the current menu item
 * @param {ReactNode} title      page title
 * @param {boolean} titleHeading false = the title is shown as plain text, not as the page's h1; for pages whose
 *                               DocumentHeader already holds the h1 (default true)
 * @param {object[]} breadcrumb  trail after "Beranda"
 * @param {string} app           app name in the sidebar (default the purchasing app)
 * @param {string} homeHref      route of the brand link and "Beranda" (default HOME_HREF)
 * @param {object[]} menu        sidebar items (default MENU above)
 * @param {object} user          { name, description } in the header
 * @param {ReactNode} userRole   second line under the user's name, e.g. an acting role (default user.description)
 * @param {object[]} notifications  NotificationCenter items
 * @param {(item) => void} onNotificationClick  a notification was clicked (NotificationCenter onItemClick)
 * @param {string} documentTitle  browser tab title (default the title when it is text); "· app" is added
 * @param {(target, e) => void|false} onNavigate  called before the frame leaves the page: a side menu item,
 *                               a breadcrumb link, the brand link or a user menu item.
 *                               target = { type: 'menu'|'breadcrumb'|'brand'|'user-menu', key, label, href, current, go }.
 *                               Call e.preventDefault() or return false to stay (e.g. to ask about unsaved changes
 *                               first); target.go() later clicks the same link again without asking. On a phone the
 *                               menu drawer closes, so a dialog opened here is not hidden behind it.
 */
export function Shell({
  active,
  title,
  titleHeading = true,
  documentTitle,
  breadcrumb = [],
  app = 'E-Procurement',
  homeHref = HOME_HREF,
  menu = MENU,
  user = USER,
  userRole,
  notifications = NOTIFICATIONS,
  onNotificationClick,
  onNavigate,
  children,
}) {
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  // the browser tab names the page, so tabs and history entries can be told apart
  const tabTitle = documentTitle ?? (typeof title === 'string' || typeof title === 'number' ? String(title) : '');
  useEffect(() => {
    if (!tabTitle) return undefined;
    const before = document.title;
    document.title = app ? `${tabTitle} · ${app}` : tabTitle;
    return () => {
      document.title = before;
    };
  }, [tabTitle, app]);

  const closeMobile = useRef(null);
  const skipGuard = useRef(false);
  const navigate = useRef(onNavigate);
  navigate.current = onNavigate;

  /** Asks onNavigate; true when the navigation was cancelled. */
  const guard = (target, e) => {
    const handler = navigate.current;
    if (!handler || skipGuard.current) return false;
    const el = e?.currentTarget instanceof Element ? e.currentTarget : null;
    let cancelled = false;
    // the menu already stops "#" links on its own, so the handler gets its own event wrapper to tell its choice
    const event = e && {
      type: e.type,
      target: e.target,
      currentTarget: el,
      nativeEvent: e.nativeEvent,
      get defaultPrevented() {
        return cancelled;
      },
      preventDefault() {
        cancelled = true;
        e.preventDefault();
      },
      stopPropagation() {
        e.stopPropagation();
      },
    };
    const go = () => {
      if (!el?.isConnected) return;
      skipGuard.current = true;
      try {
        el.click();
      } finally {
        skipGuard.current = false;
      }
    };
    if (handler({ ...target, go }, event) === false) {
      cancelled = true;
      e?.preventDefault();
    }
    if (cancelled) closeMobile.current?.();
    return cancelled;
  };

  const crumbs = [{ title: 'Beranda', href: homeHref }, ...breadcrumb].map((item) =>
    item.href || item.onClick
      ? {
          ...item,
          onClick: (e) => {
            item.onClick?.(e);
            guard({ type: 'breadcrumb', key: item.key, label: textOf(item.title), href: item.href, current: false }, e);
          },
        }
      : item
  );

  const onSidebarClick = ({ key, item, domEvent }) => guard({ type: 'menu', key, label: textOf(item.label), href: item.href, current: key === active }, domEvent);
  // the brand link has no click prop of its own: catch its click on the way down
  const onBrandClick = (e) => {
    const link = e.target instanceof Element ? e.target.closest('[data-slot="app-sidebar-brand"]') : null;
    if (!link) return;
    guard({ type: 'brand', label: textOf(app), href: homeHref, current: active === 'dashboard' }, { ...e, currentTarget: link, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() });
  };

  const shownUser = userRole === undefined ? user : { ...user, description: userRole };
  const ownHeader = title && !titleHeading;

  // Indonesian component texts (field labels, amount in words, ...) for every page in the frame
  return (
    <ConfigProvider locale={idID}>
      <AdminLayout
        theme={theme}
        title={ownHeader ? undefined : title}
        breadcrumb={crumbs}
        header={
          <AppHeader
            theme={theme}
            onThemeChange={setTheme}
            user={shownUser}
            userMenu={{
              items: [
                { key: 'profile', label: 'Profil', icon: <UserIcon /> },
                { type: 'divider' },
                { key: 'logout', label: 'Keluar', icon: <LogOutIcon />, danger: true },
              ],
              onClick: ({ key, domEvent }) => guard({ type: 'user-menu', key, label: key === 'logout' ? 'Keluar' : 'Profil', current: false }, domEvent),
            }}
          >
            <NotificationCenter items={notifications} onItemClick={onNotificationClick} />
          </AppHeader>
        }
        sider={<SidebarWithLayout closeRef={closeMobile} title={app} href={homeHref} items={menu} selectedKeys={[active]} onClick={onSidebarClick} onClickCapture={onBrandClick} />}
        footer={<AppFooter extra="Versi 1.0">© 2026 PT Contoh Sejahtera</AppFooter>}
      >
        {ownHeader && (
          // the page's own h1 (its DocumentHeader) names the page; this line only repeats it for sighted users
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p aria-hidden="true" className="text-[1.75rem] leading-tight font-medium">
              {title}
            </p>
            <Breadcrumb items={crumbs} />
          </div>
        )}
        {children}
      </AdminLayout>
    </ConfigProvider>
  );
}
