/**
 * title: Kaki invoice
 * title.en: Invoice footer
 * description: LineItems, TaxSummary, dan AmountInWords bersama: baris barang diisi di LineItems (tanpa pajak), lalu nilainya diteruskan ke TaxSummary lewat lines untuk PPN, PPh 23, dan jumlah dibayar. inWords menambah baris terbilang dari jumlah dibayar. Saat jumlah barang diubah, pembaca layar mendengar jumlah dibayar yang baru setelah ketikan berhenti; fokus tetap di isian. computeTax() memberi angka yang sama untuk disimpan atau dicetak.
 * description.en: LineItems, TaxSummary, and AmountInWords together: lines are entered in LineItems (without tax), then passed to TaxSummary through lines for PPN, PPh 23, and the amount payable. inWords adds the amount payable in words. When a quantity changes, screen readers hear the new amount payable once typing stops; focus stays in the field. computeTax() gives the same numbers to save or print.
 * control: pph23 = boolean on
 * control: lang = id | en
 */
import { useState } from 'react';
import { LineItems, TaxSummary } from '@/components';

const LOCALE = {
  subtotal: 'Subtotal',
  ppn: 'PPN',
  total: 'Total',
  pph: 'PPh',
  payable: 'Jumlah dibayar',
  inWords: 'Terbilang',
};

const LINE_LOCALE = { item: 'Barang', unit: 'Satuan', price: 'Harga satuan', amount: 'Jumlah', add: 'Tambah baris', remove: 'Hapus baris', itemPlaceholder: 'Nama barang', empty: 'Belum ada barang' };

const initial = [
  { key: 'a', item: 'Material A', qty: 20, unit: 'Pcs', price: 185_000 },
  { key: 'b', item: 'Material B', qty: 4, unit: 'Box', price: 640_000 },
  { key: 'c', item: 'Jasa B', qty: 1, unit: 'Lot', price: 3_500_000 },
];

export default function Demo({ pph23 = true, lang = 'id' }) {
  const [rows, setRows] = useState(initial);

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm">
        <span className="text-ink/65 dark:text-ink-dark/65">Invoice untuk </span>
        <span className="font-semibold">PT Alfa Komputer</span>
        <span className="text-ink/65 dark:text-ink-dark/65"> · INV-2026-00417</span>
      </div>
      <LineItems value={rows} onChange={setRows} units={['Pcs', 'Box', 'Lot']} summary={false} locale={LINE_LOCALE} />
      <TaxSummary lines={rows} pph={pph23 ? '23' : undefined} inWords wordsProps={{ lang }} locale={LOCALE} />
    </div>
  );
}
