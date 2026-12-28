/**
 * title: Dasar
 * title.en: Basic
 * description: CommandPalette membuka kotak pencarian perintah dari mana saja di aplikasi. Bawaannya dibuka dengan Ctrl+K (Cmd+K di Mac); di halaman docs ini Ctrl+K sudah dipakai pencarian docs, jadi contoh memakai hotkey="mod+j". CommandPalette.Trigger memberi tombol yang terlihat beserta tombol pintasnya. items dikelompokkan lewat group; keywords membantu pencarian ("po" menemukan Purchase Order); shortcut hanya tampilan; disabledReason menjelaskan kenapa perintah tidak bisa dipilih. recentKey mengingat perintah yang terakhir dipilih dan menampilkannya paling atas saat kotak cari kosong. Panah atas/bawah memilih, Enter menjalankan onSelect (atau membuka href), Esc menutup.
 * description.en: CommandPalette opens a command search box from anywhere in the app. By default it opens with Ctrl+K (Cmd+K on a Mac); on this docs page Ctrl+K is taken by the docs search, so the example uses hotkey="mod+j". CommandPalette.Trigger gives a visible button with its shortcut. items are grouped with group; keywords help the search ("po" finds Purchase Order); shortcut is display only; disabledReason says why a command can't be chosen. recentKey remembers the last chosen commands and lists them first while the search box is empty. Up/down arrows pick, Enter runs onSelect (or opens href), Esc closes.
 */
import { useState } from 'react';
import {
  BellIcon,
  CommandPalette,
  FilePlusIcon,
  FileTextIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MoonIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TruckIcon,
  UsersIcon,
  message,
} from '@/components';

const go = (page) => () => message.info(`Buka ${page}`);

const items = [
  { key: 'new-pr', group: 'Buat baru', label: 'Purchase Request baru', icon: <FilePlusIcon />, keywords: ['pr', 'permintaan'], shortcut: 'mod+shift+n', onSelect: go('form PR baru') },
  { key: 'new-po', group: 'Buat baru', label: 'Purchase Order baru', icon: <ShoppingCartIcon />, keywords: ['po', 'pesanan'], onSelect: go('form PO baru') },
  { key: 'dash', group: 'Halaman', label: 'Dashboard', icon: <LayoutDashboardIcon />, shortcut: 'g+d', onSelect: go('Dashboard') },
  { key: 'inbox', group: 'Halaman', label: 'Kotak masuk persetujuan', description: '12 dokumen menunggu', icon: <InboxIcon />, keywords: ['approval', 'setujui'], onSelect: go('Kotak masuk') },
  { key: 'pr-list', group: 'Halaman', label: 'Daftar Purchase Request', icon: <FileTextIcon />, keywords: ['pr'], onSelect: go('Daftar PR') },
  { key: 'gr', group: 'Halaman', label: 'Penerimaan barang', icon: <TruckIcon />, keywords: ['gr', 'good receive'], onSelect: go('Penerimaan barang') },
  { key: 'vendors', group: 'Halaman', label: 'Master vendor', icon: <UsersIcon />, onSelect: go('Master vendor') },
  { key: 'theme', group: 'Pengaturan', label: 'Ganti tema gelap / terang', icon: <MoonIcon />, onSelect: go('tema') },
  { key: 'notif', group: 'Pengaturan', label: 'Pengaturan notifikasi', icon: <BellIcon />, onSelect: go('notifikasi') },
  { key: 'settings', group: 'Pengaturan', label: 'Pengaturan aplikasi', icon: <SettingsIcon />, disabled: true, disabledReason: 'Hanya untuk admin' },
];

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CommandPalette.Trigger hotkey="mod+j" className="w-64" onClick={() => setOpen(true)} />
      <CommandPalette
        items={items}
        open={open}
        onOpenChange={setOpen}
        hotkey="mod+j"
        recentKey="docs-commandpalette-recent"
        locale={{ placeholder: 'Ketik perintah atau cari halaman...', emptyText: 'Tidak ada yang cocok' }}
      />
    </>
  );
}
