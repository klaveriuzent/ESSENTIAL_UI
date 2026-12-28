/**
 * title: Baris PR sekaligus
 * title.en: Purchase request lines in bulk
 * description: Klik sel atau pakai panah untuk berpindah, ketik langsung untuk mengisi (Enter atau F2 untuk mengubah isi yang ada, Esc membatalkan). Blok sel bisa disalin dan ditempel dari atau ke Excel dengan Ctrl+C / Ctrl+V; tempelan yang melewati baris terakhir menambah baris baru. Ctrl+D mengisi ke bawah, Delete mengosongkan, Ctrl+Delete (atau tombol Hapus baris) menghapus baris, Ctrl+Z / Ctrl+Y membatalkan dan mengulang; hasilnya dibacakan dan tampil di bawah grid. Daftar lengkap ada di tombol Pintasan keyboard. Sel bermasalah diberi sudut merah (pesannya tampil di baris status saat sel aktif; F8 atau tombol Ke masalah berikutnya melompat ke masalah berikutnya), sel yang diubah diberi titik biru, dan baris total menjumlahkan kolom dengan summary. Kolom Jumlah hanya-baca dan dihitung di onChange.
 * description.en: Click a cell or use the arrows to move, type to fill it (Enter or F2 edits what is there, Esc cancels). Blocks of cells copy and paste to and from a spreadsheet with Ctrl+C / Ctrl+V; a paste past the last row adds rows. Ctrl+D fills down, Delete empties, Ctrl+Delete (or the Delete row button) deletes rows, Ctrl+Z / Ctrl+Y undo and redo; the result is announced and shown below the grid. The Keyboard shortcuts button lists them all. Cells with a problem get a red corner (the status line shows the message of the active cell; F8 or the Next problem button jumps to the next problem), edited cells a blue dot, and the totals row adds up the columns with a summary. The Amount column is read-only and computed in onChange.
 * control: size = middle | small
 */
import { useState } from 'react';
import { EditableGrid } from '@/components';

const UOM = ['PCS', 'BOX', 'RIM', 'LITER', 'UNIT', 'SET'];
const COST_CENTERS = [
  { value: 'CC-101', label: 'CC-101 · Maintenance' },
  { value: 'CC-205', label: 'CC-205 · Produksi' },
  { value: 'CC-310', label: 'CC-310 · Gudang' },
  { value: 'CC-400', label: 'CC-400 · HSE' },
];

const columns = [
  { key: 'code', title: 'Kode material', width: 130, required: true, validate: (v) => (/^MAT-\d{6}$/.test(v) ? null : 'Format MAT-123456') },
  { key: 'name', title: 'Nama barang', width: 210, required: true },
  { key: 'qty', title: 'Qty', type: 'number', width: 80, required: true, min: 1, summary: 'sum' },
  { key: 'uom', title: 'Satuan', type: 'select', width: 90, options: UOM, required: true },
  { key: 'price', title: 'Harga satuan', type: 'currency', width: 140, required: true, min: 1 },
  { key: 'amount', title: 'Jumlah', type: 'currency', width: 150, readOnly: true, summary: 'sum' },
  { key: 'needBy', title: 'Dibutuhkan', type: 'date', width: 120 },
  { key: 'costCenter', title: 'Cost center', type: 'select', width: 170, options: COST_CENTERS, required: true },
];

const withAmount = (rows) => rows.map((r) => ({ ...r, amount: typeof r.qty === 'number' && typeof r.price === 'number' ? r.qty * r.price : null }));

const initial = withAmount([
  { key: 'l1', code: 'MAT-100231', name: 'Laptop kerja 14"', qty: 4, uom: 'UNIT', price: 12450000, needBy: '2027-01-15', costCenter: 'CC-310' },
  { key: 'l2', code: 'MAT-204115', name: 'Helm safety kelas E', qty: 25, uom: 'PCS', price: 185000, needBy: '2027-01-08', costCenter: 'CC-400' },
  { key: 'l3', code: 'MAT-300042', name: 'Kertas A4 80 gsm', qty: 40, uom: 'RIM', price: 52000, needBy: '2026-12-20', costCenter: 'CC-310' },
  { key: 'l4', code: 'MAT-5001', name: 'Cairan pembersih 20 L', qty: 0, uom: 'LITER', price: 1350000, needBy: null, costCenter: 'CC-101' },
  { key: 'l5', code: 'MAT-410077', name: '', qty: 6, uom: 'SET', price: null, needBy: null, costCenter: null },
]);

export default function Demo({ size = 'middle' }) {
  const [rows, setRows] = useState(initial);
  const [problems, setProblems] = useState(null);

  return (
    <div className="mx-auto grid max-w-5xl gap-2">
      <EditableGrid
        columns={columns}
        value={rows}
        onChange={(next, { errors }) => {
          setRows(withAmount(next));
          setProblems(errors.size);
        }}
        size={size}
        height="min(320px, 60vh)"
        aria-label="Baris purchase request"
        locale={{
          addRow: 'Tambah baris',
          deleteRow: 'Hapus baris',
          undo: 'Batalkan',
          redo: 'Ulangi',
          total: 'Total',
          errors: (n) => `${n} masalah`,
          noErrors: 'Tidak ada masalah',
          required: 'Wajib diisi',
          number: 'Isi dengan angka',
          date: 'Isi tanggal (dd/mm/yyyy)',
          option: 'Pilih salah satu opsi',
          min: (v) => `Minimal ${v}`,
          max: (v) => `Maksimal ${v}`,
          cellLabel: (r, c) => `Baris ${r}, ${c}`,
          edited: 'diubah',
          hint: 'Enter atau F2 untuk mengubah, Ctrl+C / Ctrl+V untuk salin dan tempel (juga dari Excel), Ctrl+D isi ke bawah, Ctrl+Z batalkan',
        }}
      />
      <p className="text-xs text-ink/65 dark:text-ink-dark/65">
        {rows.length} baris{problems !== null && ` · ${problems} masalah setelah perubahan terakhir`}
      </p>
    </div>
  );
}
