/**
 * title: Dasar
 * title.en: Basic
 * description: menuItems di kiri (selectedKeys menandai halaman sekarang), tombol layar penuh, dan menu user di kanan. userMenu berbentuk { items, onClick }. Klik nama user untuk membukanya. Di layar sempit link pindah ke tombol "Link lainnya" dan tombol user tetap bernama "Menu akun ..." walau hanya avatar yang tampil.
 * description.en: menuItems on the left (selectedKeys marks the current page), the fullscreen button, and the user menu on the right. userMenu takes { items, onClick }. Click the user name to open it. On narrow screens the links move into a "More links" button, and the user button keeps its "Account menu ..." name while only the avatar shows.
 * iframe: 340
 */
import { AdminLayout, AppHeader, LogOutIcon, SettingsIcon, UserIcon } from '@/components';

export default function Demo() {
  return (
    <AdminLayout
      header={
        <AppHeader
          menuItems={[
            { key: 'home', label: 'Beranda', href: '#' },
            { key: 'reports', label: 'Laporan', href: '#' },
            { key: 'contact', label: 'Kontak', href: '#' },
          ]}
          selectedKeys={['home']}
          user={{ name: 'Admin Demo', description: 'Purchasing' }}
          userMenu={{
            items: [
              { key: 'profile', label: 'Profil', icon: <UserIcon /> },
              { key: 'settings', label: 'Pengaturan', icon: <SettingsIcon /> },
              { type: 'divider' },
              { key: 'logout', label: 'Keluar', icon: <LogOutIcon /> },
            ],
            onClick: ({ key }) => alert(`Diklik: ${key}`),
          }}
        />
      }
    />
  );
}
