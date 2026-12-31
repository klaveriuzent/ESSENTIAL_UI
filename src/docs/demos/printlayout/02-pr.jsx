/**
 * title: Purchase Requisition
 * title.en: Purchase Requisition
 * description: Isi lembar bebas: di sini blok informasi pemohon, tabel barang dengan PrintLayout.Table (caption memberi nama tabel), dan empat kotak tanda tangan berjenjang. status ikut tercetak di bawah nomor; toolbarExtra menambah isi di samping tombol Cetak yang tidak ikut tercetak.
 * description.en: The sheet's content is free: here a requester block, an item table with PrintLayout.Table (caption names the table), and four signature boxes for the approval chain. status is printed under the number; toolbarExtra adds content next to the Print button that is not printed.
 */
import { PrintLayout, Tag } from '@/components';
import { COMPANY, LOCALE, qty, rupiah } from './_company.jsx';

const LINES = [
  { item: 'Perangkat A', note: 'Pengganti unit rusak', qty: 12, uom: 'unit', est: 12_200_000 },
  { item: 'Perangkat B', note: '', qty: 12, uom: 'unit', est: 1_850_000 },
  { item: 'Perangkat C', note: 'Untuk tim engineering', qty: 6, uom: 'unit', est: 2_300_000 },
].map((l, i) => ({ ...l, key: i, no: i + 1, amount: l.qty * l.est }));

const total = LINES.reduce((s, l) => s + l.amount, 0);

const columns = [
  { key: 'no', title: 'No', align: 'center', width: '7%' },
  { key: 'item', title: 'Barang / jasa', render: (v, row) => (<><div className="font-medium">{v}</div>{row.note && <div className="text-neutral-500">{row.note}</div>}</>) },
  { key: 'qty', title: 'Qty', align: 'right', width: '10%', render: (v, row) => `${qty(v)} ${row.uom}` },
  { key: 'est', title: 'Estimasi harga', align: 'right', width: '18%', render: rupiah },
  { key: 'amount', title: 'Estimasi jumlah', align: 'right', width: '19%', render: rupiah },
];

const info = [
  ['Pemohon', 'Andi Pratama'],
  ['Departemen', 'IT'],
  ['Cost center', 'CC-100-10'],
  ['Dibutuhkan', '20 Desember 2026'],
  ['Alasan', 'Penggantian perangkat tim yang melewati 5 tahun pemakaian'],
];

export default function Demo() {
  return (
    <PrintLayout
      company={COMPANY}
      title="PERMINTAAN PEMBELIAN"
      number="PR-2026-0422"
      meta={[{ label: 'Tanggal', value: '1 Desember 2026' }]}
      status="Menunggu approval"
      toolbarExtra={<Tag>Revisi 1</Tag>}
      signatures={[
        { role: 'Pemohon', name: 'Andi Pratama', date: '1 Desember 2026' },
        { role: 'Atasan', name: 'Maya Kusuma', title: 'IT Manager' },
        { role: 'Budget', name: 'Dewi Lestari', title: 'Finance Controller' },
        { role: 'Direktur', name: 'Ir. Santoso H.', title: 'Direktur Operasional' },
      ]}
      locale={LOCALE}
    >
      <dl className="mb-4 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1">
        {info.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-neutral-500">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <PrintLayout.Table caption="Barang yang diminta" columns={columns} data={LINES} summary={[{ label: 'Total estimasi', value: rupiah(total), strong: true }]} />
    </PrintLayout>
  );
}
