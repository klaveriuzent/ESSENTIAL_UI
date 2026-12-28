/**
 * title: Dasar
 * title.en: Basic
 * description: menu berisi {{ items, onClick }}. Item bisa punya icon, extra (mis. shortcut), danger, disabled (dengan disabledReason sebagai alasannya), type 'divider', dan children untuk sub-menu. Untuk menu aksi pakai trigger={['click']}; bawaannya hover, yang sulit di layar sentuh. Taruh item berbahaya paling bawah setelah divider, dan minta konfirmasi atau beri "urungkan" di onClick. Keyboard: Enter / Spasi / panah bawah membuka, panah dan huruf awal berpindah, Esc menutup satu tingkat, Tab keluar dari menu.
 * description.en: menu takes {{ items, onClick }}. Items can have an icon, extra (e.g. a shortcut), danger, disabled (with disabledReason as the reason), type 'divider', and children for a submenu. Use trigger={['click']} for action menus; the default is hover, which is hard on touch screens. Put dangerous items last, after a divider, and ask for confirmation or offer undo in onClick. Keyboard: Enter / Space / ArrowDown open, arrows and first letters move, Esc closes one level, Tab leaves the menu.
 */
import { useState } from 'react';
import { Button, ChevronDownIcon, CopyIcon, Dropdown, FileDownIcon, FileSpreadsheetIcon, FileTextIcon, PencilIcon, PrinterIcon, Trash2Icon } from '@/components';

const items = [
  { key: 'edit', label: 'Ubah', icon: <PencilIcon />, extra: 'Ctrl+E' },
  { key: 'duplicate', label: 'Duplikat', icon: <CopyIcon /> },
  {
    key: 'export',
    label: 'Ekspor',
    icon: <FileDownIcon />,
    children: [
      { key: 'pdf', label: 'PDF', icon: <FileTextIcon /> },
      { key: 'excel', label: 'Excel', icon: <FileSpreadsheetIcon /> },
    ],
  },
  { key: 'print', label: 'Cetak', icon: <PrinterIcon />, disabled: true, disabledReason: 'Dokumen masih draf' },
  { type: 'divider' },
  { key: 'delete', label: 'Hapus', icon: <Trash2Icon />, danger: true },
];

export default function Demo() {
  const [last, setLast] = useState('-');
  const menu = { items, onClick: ({ key, keyPath }) => setLast(`${key} (keyPath: ${keyPath.join(' ← ')})`) };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dropdown menu={menu} trigger={['click']}>
        <Button type="primary">
          Klik di sini <ChevronDownIcon />
        </Button>
      </Dropdown>
      <Dropdown menu={menu}>
        <Button>
          Arahkan kursor <ChevronDownIcon />
        </Button>
      </Dropdown>
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">onClick: {last}</span>
    </div>
  );
}
