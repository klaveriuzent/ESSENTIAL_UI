/**
 * title: Menu bertingkat
 * title.en: Nested menu
 * description: items berisi key, label, icon, children untuk sub-menu, type 'group' untuk grup berjudul, type 'divider' untuk garis, extra untuk isi di kanan (mis. Badge), dan disabledReason untuk alasan menu nonaktif. Sub-menu yang berisi menu terpilih otomatis terbuka.
 * description.en: items hold key, label, icon, children for submenus, type 'group' for titled groups, type 'divider' for a line, extra for content on the right (e.g. a Badge), and disabledReason to say why an item is disabled. The submenu containing the selected item opens automatically.
 * iframe: 440
 */
import { useState } from 'react';
import { AdminLayout, AppHeader, AppSidebar, Badge, Card, DatabaseIcon, FileChartColumnIcon, GaugeIcon, LifeBuoyIcon, ShoppingCartIcon, findItem } from '@/components';

const menu = [
  {
    type: 'group',
    label: 'Main menu',
    children: [
      { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
      {
        key: 'master', label: 'Data Master', icon: <DatabaseIcon />,
        children: [
          { key: 'items', label: 'Items' },
          { key: 'vendors', label: 'Vendors' },
        ],
      },
      {
        key: 'transactions', label: 'Transactions', icon: <ShoppingCartIcon />,
        children: [
          { key: 'pr', label: 'Purchase Request' },
          { key: 'po', label: 'Purchase Order', extra: <Badge count={3} /> },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Others',
    children: [
      { key: 'reports', label: 'Reports', icon: <FileChartColumnIcon />, extra: <Badge count="New" color="success" /> },
      { type: 'divider' },
      { key: 'help', label: 'Help', icon: <LifeBuoyIcon />, disabled: true, disabledReason: 'Pusat bantuan sedang dalam perbaikan' },
    ],
  },
];

export default function Demo() {
  const [lastClick, setLastClick] = useState({ key: 'po', keyPath: ['po', 'transactions'] });

  return (
    <AdminLayout
      title={findItem(menu, lastClick.key).label}
      header={<AppHeader />}
      sider={
        <AppSidebar
          title="Essential Project"
          items={menu}
          defaultSelectedKeys={['po']}
          onClick={({ key, keyPath }) => setLastClick({ key, keyPath })}
        />
      }
    >
      <Card>
        onClick → key: <code>{lastClick.key}</code>, keyPath: <code>{JSON.stringify(lastClick.keyPath)}</code>
      </Card>
    </AdminLayout>
  );
}
