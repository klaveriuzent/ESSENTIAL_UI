/**
 * title: Memuat, kosong, dan mode ikon
 * title.en: Loading, empty, and icon mode
 * description: loading menampilkan baris kerangka selagi menu dimuat dari server. Bila items kosong, tampil teks "Belum ada menu" dari locale. Saat sidebar diciutkan ke ikon, nama menu (beserta lencana) tampil di tooltip saat hover dan saat fokus keyboard, dan induk dari halaman sekarang diberi tanda.
 * description.en: loading shows placeholder rows while the menu loads from a server. When items is empty, the locale text "No menu items" shows. When the sidebar is collapsed to icons, the item name (with its badge) shows in a tooltip on hover and on keyboard focus, and the parent of the current page is marked.
 * iframe: 420
 */
import { useState } from 'react';
import { AdminLayout, AppHeader, AppSidebar, Badge, Button, Card, DatabaseIcon, GaugeIcon, ShoppingCartIcon, Space } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
  {
    key: 'master', label: 'Data Master', icon: <DatabaseIcon />,
    children: [
      { key: 'items', label: 'Barang' },
      { key: 'vendors', label: 'Pemasok' },
    ],
  },
  { key: 'orders', label: 'Pesanan pembelian', icon: <ShoppingCartIcon />, extra: <Badge count={3} /> },
];

export default function Demo() {
  const [state, setState] = useState('ready');
  const [collapsed, setCollapsed] = useState(true);

  return (
    <AdminLayout
      title="Menu"
      collapsed={collapsed}
      onCollapse={setCollapsed}
      header={<AppHeader />}
      sider={
        <AppSidebar
          title="Gudang"
          items={state === 'empty' ? [] : menu}
          loading={state === 'loading'}
          defaultSelectedKeys={['vendors']}
        />
      }
    >
      <Card>
        <Space wrap>
          <Button type={state === 'ready' ? 'primary' : 'default'} onClick={() => setState('ready')}>Siap</Button>
          <Button type={state === 'loading' ? 'primary' : 'default'} onClick={() => setState('loading')}>Memuat</Button>
          <Button type={state === 'empty' ? 'primary' : 'default'} onClick={() => setState('empty')}>Kosong</Button>
          <Button onClick={() => setCollapsed((c) => !c)}>{collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}</Button>
        </Space>
      </Card>
    </AdminLayout>
  );
}
