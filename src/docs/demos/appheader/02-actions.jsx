/**
 * title: Tombol aksi dan isi tambahan
 * title.en: Actions and extra content
 * description: actions menampilkan tombol ikon; badge diisi props Badge (count, dot, color) dan ikut dibacakan pembaca layar, mis. "Notifikasi, 99+". children bebas diisi apa saja di kanan, misalnya kotak pencarian.
 * description.en: actions shows icon buttons; badge takes Badge props (count, dot, color) and screen readers hear it too, e.g. "Notifications, 99+". children can hold anything on the right, such as a search box.
 * iframe: 140
 */
import { AdminLayout, AppHeader, BellIcon, MailIcon, MessageCircleIcon, SearchIcon } from '@/components';

export default function Demo() {
  return (
    <AdminLayout
      header={
        <AppHeader
          actions={[
            { key: 'chat', icon: <MessageCircleIcon />, title: 'Chat', badge: { dot: true } },
            { key: 'mail', icon: <MailIcon />, title: 'Pesan', badge: { count: 3, color: 'primary' } },
            { key: 'notif', icon: <BellIcon />, title: 'Notifikasi', badge: { count: 120 }, onClick: () => alert('Notifikasi') },
          ]}
          user={{ name: 'Admin Demo' }}
        >
          <label className="hidden items-center gap-2 rounded-md border border-line px-2 sm:flex">
            <SearchIcon className="size-4 text-ink/65 dark:text-ink-dark/65" />
            <input type="search" placeholder="Cari..." aria-label="Cari" className="h-8 w-40 bg-transparent text-sm outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65" />
          </label>
        </AppHeader>
      }
    />
  );
}
