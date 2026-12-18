/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: AdminLayout, AppHeader, AppSidebar, dan AppFooter menerima classNames dan styles per bagian, misalnya content, title, toggle, menu-item, atau extra. Class Anda menang atas class bawaan untuk properti yang sama. Setiap bagian bertanda data-slot (admin-layout-content, app-sidebar-menu-item, ...) sehingga bisa diatur dari CSS sendiri.
 * description.en: AdminLayout, AppHeader, AppSidebar and AppFooter take classNames and styles per part, e.g. content, title, toggle, menu-item or extra. Your classes win over the built-in ones for the same property. Every part carries data-slot (admin-layout-content, app-sidebar-menu-item, ...) so your own CSS can reach it.
 * iframe: 420
 */
import { AdminLayout, AppFooter, AppHeader, AppSidebar, Card, FileTextIcon, GaugeIcon, ShoppingCartIcon } from '@/components';

const menu = [
  { key: 'dashboard', label: 'Dashboard', icon: <GaugeIcon /> },
  { key: 'pr', label: 'Purchase requests', icon: <FileTextIcon /> },
  { key: 'po', label: 'Purchase orders', icon: <ShoppingCartIcon /> },
];

export default function Demo() {
  return (
    <AdminLayout
      title="Dashboard"
      breadcrumb={[{ title: 'Home', href: '#' }, { title: 'Dashboard' }]}
      classNames={{ title: 'text-xl font-semibold', content: 'px-6', main: 'bg-page dark:bg-page-dark' }}
      header={<AppHeader user={{ name: 'Admin Demo' }} classNames={{ root: 'h-12', toggle: 'size-8 rounded-full' }} />}
      sider={
        <AppSidebar
          title="PT Alfa Jaya"
          items={menu}
          defaultSelectedKeys={['dashboard']}
          classNames={{ 'menu-item': 'rounded-full', title: 'font-semibold text-base' }}
        />
      }
      footer={
        <AppFooter extra="v2.4" classNames={{ root: 'py-2 text-xs', extra: 'font-mono' }}>
          © 2026 PT Alfa Jaya
        </AppFooter>
      }
    >
      <Card title="Content">The title, header, menu items and footer above are restyled with classNames.</Card>
    </AdminLayout>
  );
}
