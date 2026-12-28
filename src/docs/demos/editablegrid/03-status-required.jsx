/**
 * title: Warna sel dan wajib bersyarat
 * title.en: Cell colors and conditional required
 * description: cellStatus(value, row, rowIndex) mewarnai sel dengan 'success', 'warning', atau 'error': di sini selisih qty terima dengan qty pesan hijau bila lebih dan merah bila kurang, dengan tanda + atau - di angkanya supaya tidak hanya lewat warna. required juga bisa berupa fungsi (row) yang mengembalikan true (pesan bawaan "Wajib diisi") atau teks pesan sendiri; aturan ini diperiksa pada sel kosong, jadi aturan "keterangan wajib bila ada selisih" tinggal di sel Keterangan. Sel itu mendapat sudut merah, pesannya dibacakan pembaca layar lewat aria-description dan muncul di bilah status saat sel aktif.
 * description.en: cellStatus(value, row, rowIndex) colors a cell with 'success', 'warning' or 'error': here the difference between received and ordered quantity is green when over and red when short, with a + or - sign so the meaning does not rely on color alone. required can also be a function (row) that returns true (the built-in "Required" text) or its own message; it is checked on empty cells, so the rule "a note is needed when there is a difference" lives on the Note cell. That cell gets a red corner, its message is read by screen readers through aria-description and shows in the status bar while the cell is active.
 * control: size = middle | small
 */
import { useState } from 'react';
import { EditableGrid } from '@/components';

const withDiff = (rows) => rows.map((r) => ({ ...r, diff: typeof r.received === 'number' ? r.received - r.ordered : null }));
const signed = (v) => (v > 0 ? `+${v}` : String(v));

const columns = [
  { key: 'item', title: 'Barang', width: 200, readOnly: true },
  { key: 'ordered', title: 'Qty pesan', type: 'number', width: 100, readOnly: true },
  { key: 'received', title: 'Qty terima', type: 'number', width: 100, min: 0, required: true },
  { key: 'diff', title: 'Selisih', type: 'number', width: 90, readOnly: true, format: signed, cellStatus: (v) => (v > 0 ? 'success' : v < 0 ? 'error' : undefined) },
  { key: 'note', title: 'Keterangan', width: 220, required: (row) => (row.diff ? 'Isi keterangan karena ada selisih' : false) },
];

const initial = withDiff([
  { key: 'g1', item: 'Kertas A4 80 gsm', ordered: 40, received: 40, note: null },
  { key: 'g2', item: 'Tinta printer hitam', ordered: 12, received: 10, note: 'Sisa dikirim minggu depan' },
  { key: 'g3', item: 'Map dokumen', ordered: 50, received: 55, note: null },
  { key: 'g4', item: 'Baterai AA', ordered: 24, received: 20, note: null },
  { key: 'g5', item: 'Label pengiriman', ordered: 10, received: null, note: null },
]);

export default function Demo({ size = 'middle' }) {
  const [rows, setRows] = useState(initial);
  return (
    <EditableGrid
      columns={columns}
      value={rows}
      onChange={(next) => setRows(withDiff(next))}
      allowAddRow={false}
      allowDeleteRow={false}
      size={size}
      height="min(280px, 60vh)"
      aria-label="Cek penerimaan barang"
      locale={{
        errors: (n) => `${n} masalah`,
        noErrors: 'Tidak ada masalah',
        required: 'Wajib diisi',
        number: 'Isi dengan angka',
        min: (v) => `Minimal ${v}`,
        cellLabel: (r, c) => `Baris ${r}, ${c}`,
        edited: 'diubah',
        undo: 'Batalkan',
        redo: 'Ulangi',
      }}
    />
  );
}
