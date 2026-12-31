/**
 * title: Halaman lengkap
 * title.en: Full page
 * description: Contoh aplikasi lengkap: setiap menu membuka halaman contoh yang berbeda (dashboard dengan grafik, tabel dengan pencarian dan Modal, Drawer detail vendor, form PR dengan Steps lalu SLA dan diskusi, tab PO dengan FilterBar, SLA, Progress dan Popconfirm, laporan, pengaturan); lonceng di header adalah NotificationCenter. Saat halaman dibuka, di-reload, atau berpindah menu, AdminLayout loading menampilkan garis LoadingBar di paling atas sementara isi halaman memakai Skeleton sampai datanya siap. Judul dan breadcrumb ikut berubah; tombol ☰ membuka/menutup sidebar, dan tombol bulan/matahari di header mengganti mode gelap lewat theme. Di mode Mobile, menu yang terbuka bersifat dialog: Tab hanya berputar di dalam menu sampai ditutup dengan Esc atau klik di luar. Isi tiap halaman ada di _pages.jsx (tab tersendiri di Lihat kode).
 * description.en: A complete sample app: every menu item opens a different sample page (a dashboard with charts, a table with search and a Modal, a vendor detail Drawer, a request form with Steps then an SLA and a discussion, PO tabs with FilterBar, SLA, Progress and Popconfirm, reports, settings); the bell in the header is NotificationCenter. When the page opens, is reloaded, or the menu changes, AdminLayout's loading shows a LoadingBar line at the very top while the content uses Skeleton until the data is ready. The title and breadcrumb follow along; the ☰ button opens/closes the sidebar, and the moon / sun button in the header switches dark mode through theme. In Mobile mode the open menu acts as a dialog: Tab stays inside the menu until Esc or a click outside closes it. The pages live in _pages.jsx (its own tab under Show code).
 * iframe: 640
 */
import { useEffect, useState } from 'react';
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Badge, ConfigProvider, DatabaseIcon, FileChartColumnIcon, GaugeIcon, LogOutIcon, NotificationCenter, SettingsIcon, ShoppingCartIcon, UserIcon, findItem, findParentKeys, idID } from '@/components';
import { PAGES, PageSkeleton } from './_pages.jsx';

const menu = [
  {
    type: 'group',
    label: 'Menu utama',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      {
        key: 'master', label: 'Data Master', icon: <DatabaseIcon />,
        children: [
          { key: 'items', label: 'Barang' },
          { key: 'vendors', label: 'Vendor' },
        ],
      },
      {
        key: 'transactions', label: 'Transaksi', icon: <ShoppingCartIcon />,
        children: [
          { key: 'pr', label: 'Permintaan pembelian' },
          { key: 'po', label: 'Pesanan pembelian', extra: <Badge count={3} /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Lainnya',
    children: [
      { key: 'reports', label: 'Laporan', icon: <FileChartColumnIcon /> },
      { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
    ],
  },
];

const now = Date.now();
const notifications = [
  { key: 1, type: 'warning', title: '3 pesanan hampir melewati SLA persetujuan', description: 'Buka Pesanan pembelian untuk melihatnya.', time: now - 15 * 6e4, page: 'po' },
  { key: 2, avatar: { name: 'Budi Santoso' }, title: 'Budi Santoso menyebut Anda', description: '"@Admin Demo kode anggarannya sudah benar."', time: now - 2 * 36e5, page: 'pr' },
  { key: 3, type: 'success', title: 'PO-2026-0057 disetujui', time: now - 5 * 36e5, page: 'po' },
  { key: 4, type: 'info', title: 'Laporan bulanan sudah siap', description: 'November 2026', time: now - 30 * 36e5, page: 'reports', read: true },
];

export default function Demo() {
  const [selectedKey, setSelectedKey] = useState('dashboard');
  // light / dark: AppHeader shows the button, AdminLayout applies it to the whole page
  const [theme, setTheme] = useState(() => (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const current = findItem(menu, selectedKey);
  const parent = findParentKeys(menu, selectedKey).map((k) => findItem(menu, k).label);
  const Page = PAGES[selectedKey];

  // Pretend each page fetches its data (on first load, after Reload, and on every menu change):
  // the LoadingBar runs along the top and the content shows a skeleton until the data is there.
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, [selectedKey]);

  return (
    <ConfigProvider locale={idID}>
      <AdminLayout
        theme={theme}
        loading={loading}
        title={current.label}
        breadcrumb={[{ title: 'Beranda', href: '#' }, ...parent.map((title) => ({ title })), { title: current.label }]}
        header={
          <AppHeader
            menuItems={[
              { key: 'home', label: 'Beranda', href: '#' },
              { key: 'contact', label: 'Kontak', href: '#' },
            ]}
            selectedKeys={['home']}
            theme={theme}
            onThemeChange={setTheme}
            user={{ name: 'Admin Demo', description: 'Pembelian' }}
            userMenu={{
              items: [
                { key: 'profile', label: 'Profil', icon: <UserIcon /> },
                { type: 'divider' },
                { key: 'logout', label: 'Keluar', icon: <LogOutIcon />, danger: true },
              ],
              onClick: ({ key }) => (key === 'profile' ? setSelectedKey('settings') : alert(key)),
            }}
          >
            <NotificationCenter items={notifications} onItemClick={(it) => it.page && setSelectedKey(it.page)} />
          </AppHeader>
        }
        sider={
          <AppSidebar
            title="Essential Project"
            items={menu}
            selectedKeys={[selectedKey]}
            onSelect={({ key }) => setSelectedKey(key)}
          />
        }
        footer={<AppFooter extra="Versi 0.1"><strong>© 2026 Essential Project.</strong></AppFooter>}
      >
        {loading ? <PageSkeleton page={selectedKey} /> : <Page />}
      </AdminLayout>
    </ConfigProvider>
  );
}
