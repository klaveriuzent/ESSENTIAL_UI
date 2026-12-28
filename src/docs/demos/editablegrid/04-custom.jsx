/**
 * title: Atur tampilan baris dan sel
 * title.en: Style the rows and cells
 * description: classNames dan styles memakai nama bagian yang sama dengan Table (header-cell, row, cell, summary-cell, footer, ...). rowClassName memberi class per baris, di sini baris dengan stok di bawah minimum diberi warna. onCell di kolom memberi props per sel; class-nya menang atas class bawaan. Keyboard, salin-tempel, dan undo tetap jalan.
 * description.en: classNames and styles use the same part names as Table (header-cell, row, cell, summary-cell, footer, ...). rowClassName gives classes per row, here rows below the minimum stock are tinted. A column's onCell gives props per cell; its class wins over the built-in ones. Keys, copy-paste and undo keep working.
 */
import { useState } from 'react';
import { EditableGrid } from '@/components';

const columns = [
  { key: 'item', title: 'Barang', width: 200 },
  { key: 'stock', title: 'Stok', type: 'number', width: 90, summary: 'sum' },
  { key: 'min', title: 'Minimum', type: 'number', width: 90 },
  {
    key: 'order',
    title: 'Pesan',
    type: 'number',
    width: 90,
    summary: 'sum',
    onCell: (row) => (row.order > 0 ? { className: 'font-semibold text-primary-strong dark:text-primary-light' } : undefined),
  },
];

const initial = [
  { key: 1, item: 'Office chairs', stock: 4, min: 10, order: 6 },
  { key: 2, item: 'Printer toner', stock: 25, min: 10, order: 0 },
  { key: 3, item: 'Safety helmets', stock: 8, min: 20, order: 12 },
  { key: 4, item: 'Copy paper A4', stock: 60, min: 40, order: 0 },
];

export default function Demo() {
  const [rows, setRows] = useState(initial);
  return (
    <EditableGrid
      columns={columns}
      value={rows}
      onChange={setRows}
      height="min(260px, 60vh)"
      showRowNumbers={false}
      aria-label="Stok gudang"
      rowClassName={(row) => (row.stock < row.min ? 'bg-warning/10' : '')}
      classNames={{
        'header-cell': 'normal-case tracking-normal text-sm',
        'summary-cell': 'bg-primary/[0.06]',
        footer: 'bg-page dark:bg-page-dark',
      }}
      styles={{ root: { borderRadius: 12 } }}
    />
  );
}
