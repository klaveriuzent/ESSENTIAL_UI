/**
 * title: Beberapa panel terbuka dan variasi tampilan
 * title.en: Several open panels and display variants
 * description: Tanpa accordion, beberapa panel boleh terbuka bersamaan (activeKey berupa array). extra menaruh isi di kanan judul, di luar tombol judul, tanpa membuka/menutup panel. expandIconPosition="end" memindah panah ke kanan, ghost menghilangkan latar dan garis, size mengatur kerapatan. collapsible="disabled" mengunci panel; disabledReason menuliskan alasannya di judul. status="error" atau "dirty" memberi tanda di judul walau panel tertutup.
 * description.en: Without accordion, several panels can be open at once (activeKey is an array). extra puts content on the right of the title, outside the title button, without toggling the panel. expandIconPosition="end" moves the arrow to the right, ghost removes the background and borders, size sets the density. collapsible="disabled" locks a panel; disabledReason writes the reason in the title. status="error" or "dirty" marks the title even when the panel is closed.
 */
import { useState } from 'react';
import { Badge, Button, Collapse, SettingsIcon } from '@/components';

const items = [
  { key: 'items', label: 'Items (3)', status: 'error', children: 'Office Paper A4 × 20, Printer Toner × 2, Safety Helmet × 10' },
  { key: 'vendor', label: 'Vendor', extra: <Badge count="Verified" color="success" />, children: 'PT Alfa Jaya · Jl. Industri No. 12, Bekasi' },
  { key: 'notes', label: 'Notes', status: 'dirty', children: 'Deliver before the end of the month.' },
  { key: 'audit', label: 'Audit log', collapsible: 'disabled', disabledReason: 'Hanya untuk tim audit', children: '-' },
];

export default function Demo() {
  const [open, setOpen] = useState(['items', 'vendor']);

  return (
    <div className="space-y-6">
      <Collapse
        items={items.map((i) =>
          i.key === 'notes' ? { ...i, extra: <Button type="text" size="small" icon={<SettingsIcon />} aria-label="Pengaturan catatan" onClick={() => alert('settings')} /> } : i
        )}
        activeKey={open}
        onChange={setOpen}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">activeKey: {JSON.stringify(open)}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <Collapse items={items.slice(0, 3)} expandIconPosition="end" size="small" defaultActiveKey={['items']} />
        <Collapse items={items.slice(0, 3)} ghost defaultActiveKey={['vendor']} />
      </div>
    </div>
  );
}
