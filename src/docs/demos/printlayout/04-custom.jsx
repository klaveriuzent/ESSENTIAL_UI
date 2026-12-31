/**
 * title: Atur tampilan lembar
 * title.en: Style the sheet
 * description: classNames dan styles mengatur bagian lembar: toolbar, page, header, company, meta, body, signatures, signature, footer. Class di page ikut tercetak. PrintLayout.Table punya bagiannya sendiri (header-row, header-cell, row, cell, summary), misalnya kepala tabel berwarna di bawah ini.
 * description.en: classNames and styles style the sheet's parts: toolbar, page, header, company, meta, body, signatures, signature, footer. The page's classes are printed too. PrintLayout.Table has its own parts (header-row, header-cell, row, cell, summary), e.g. the colored table head below.
 */
import { PrintLayout } from '@/components';
import { COMPANY, LOCALE, qty, rupiah } from './_company.jsx';

const LINES = [
  { key: 1, item: 'Office chairs', qty: 12, price: 1_250_000 },
  { key: 2, item: 'Printer toner', qty: 30, price: 450_000 },
  { key: 3, item: 'Safety helmets', qty: 50, price: 85_000 },
].map((l) => ({ ...l, amount: l.qty * l.price }));

const columns = [
  { key: 'item', title: 'Barang' },
  { key: 'qty', title: 'Qty', align: 'right', width: '12%', render: qty },
  { key: 'price', title: 'Harga', align: 'right', width: '20%', render: rupiah },
  { key: 'amount', title: 'Jumlah', align: 'right', width: '22%', render: rupiah },
];

export default function Demo() {
  return (
    <PrintLayout
      company={COMPANY}
      title="PESANAN PEMBELIAN"
      number="PO/2026/12/0108"
      meta={[{ label: 'Tanggal', value: '7 Desember 2026' }]}
      signatures={[{ role: 'Dibuat oleh', name: 'Andi Pratama' }, { role: 'Disetujui oleh', name: 'Sari Dewi' }]}
      locale={LOCALE}
      classNames={{
        header: 'border-b-4 border-primary',
        meta: 'rounded border border-neutral-300 px-3 py-2',
        signature: 'rounded border border-neutral-200 p-2',
      }}
      styles={{ page: { borderTop: '6px solid var(--color-primary)' } }}
    >
      <PrintLayout.Table
        aria-label="Daftar barang"
        columns={columns}
        data={LINES}
        summary={[{ label: 'Total', value: rupiah(LINES.reduce((s, l) => s + l.amount, 0)), strong: true }]}
        classNames={{ 'header-row': 'bg-primary text-white', 'header-cell': 'border-primary' }}
      />
    </PrintLayout>
  );
}
