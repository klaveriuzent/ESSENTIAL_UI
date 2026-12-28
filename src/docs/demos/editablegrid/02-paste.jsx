/**
 * title: Tempel dari Excel
 * title.en: Paste from a spreadsheet
 * description: Salin beberapa baris dari Excel (atau dari kotak contoh di bawah), klik sel pertama grid, lalu Ctrl+V. Angka bergaya 1.250.000,50 maupun 1,250,000.50 dibaca benar, tanggal 04/12/2026 menjadi tanggal, dan satuan dicocokkan dengan opsinya tanpa peduli huruf besar-kecil. Nilai yang tidak terbaca tetap ditempel apa adanya dan ditandai merah agar bisa diperbaiki. Di bawah grid tampil berapa sel yang ditempel, yang tidak valid, dan kolom yang dilewati (hanya-baca atau di luar grid). readOnly hanya mengizinkan berpindah dan menyalin.
 * description.en: Copy a few rows from a spreadsheet (or from the sample box below), click the grid's first cell, then Ctrl+V. Numbers written 1.250.000,50 or 1,250,000.50 both read right, a date like 04/12/2026 becomes a date, and units match their options whatever the case. Values that cannot be read are pasted as they are and marked red so they can be fixed. Below the grid it says how many cells were pasted, how many are not valid and which columns were skipped (read-only or outside the grid). readOnly only allows moving and copying.
 * control: readOnly = boolean
 */
import { useState } from 'react';
import { EditableGrid } from '@/components';

const SAMPLE = [
  'MAT-700001\tSarung tangan kerja\t120\tpcs\t18.500\t04/01/2027',
  'MAT-700002\tKacamata safety\t60\tPCS\t42,000.00\t04/01/2027',
  'MAT-700003\tRompi reflektif\tdua puluh\tPCS\t95.000\t31/02/2027',
].join('\n');

const columns = [
  { key: 'code', title: 'Kode', width: 120, required: true },
  { key: 'name', title: 'Nama barang', width: 200, required: true },
  { key: 'qty', title: 'Qty', type: 'number', width: 90, summary: 'sum' },
  { key: 'uom', title: 'Satuan', type: 'select', width: 90, options: ['PCS', 'BOX', 'SET'] },
  { key: 'price', title: 'Harga', type: 'currency', width: 130 },
  { key: 'needBy', title: 'Dibutuhkan', type: 'date', width: 120 },
];

export default function Demo({ readOnly = false }) {
  const [rows, setRows] = useState([{ key: 'r1' }, { key: 'r2' }]);

  return (
    <div className="mx-auto grid max-w-4xl gap-3">
      <EditableGrid columns={columns} value={rows} onChange={setRows} readOnly={readOnly} height="min(260px, 60vh)" aria-label="Barang yang ditempel" />
      <label className="grid gap-1 text-xs text-ink/65 dark:text-ink-dark/65">
        Contoh data (pilih semua, salin, lalu tempel ke grid):
        <textarea
          readOnly
          value={SAMPLE}
          rows={3}
          onFocus={(e) => e.currentTarget.select()}
          className="resize-none rounded-md border border-line bg-page p-2 font-mono text-xs text-ink dark:border-line-dark dark:bg-page-dark dark:text-ink-dark"
        />
      </label>
    </div>
  );
}
