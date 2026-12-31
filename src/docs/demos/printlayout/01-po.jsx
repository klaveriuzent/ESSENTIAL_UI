/**
 * title: Purchase Order
 * title.en: Purchase Order
 * description: PrintLayout membuat lembar A4 siap cetak: kop perusahaan, judul dan nomor dokumen, isi Anda, kotak tanda tangan, dan nomor halaman "Halaman x dari y" di kertas. Tombol Cetak hanya mencetak lembar ini (bukan seluruh halaman aplikasi); header tabel diulang di setiap halaman dan baris tidak terpotong. PrintLayout.Table memberi tabel bergaya kertas. Kertas tetap putih di mode gelap, seperti hasil cetaknya.
 * description.en: PrintLayout makes a print-ready A4 sheet: company letterhead, document title and number, your content, signature boxes, and "Page x of y" page numbers on paper. The Print button prints only this sheet (not the whole app page); the table header repeats on every page and rows are not cut. PrintLayout.Table gives a paper-style table. The paper stays white in dark mode, like the printout.
 */
import { PrintLayout } from '@/components';
import { COMPANY, LOCALE, qty, rupiah } from './_company.jsx';

const LINES = [
  { item: 'Material A', code: 'MAT-500112', qty: 40, uom: 'pcs', price: 185_000 },
  { item: 'Material B', code: 'MAT-500118', qty: 40, uom: 'pcs', price: 210_000 },
  { item: 'Material C', code: 'MAT-510020', qty: 12, uom: 'pail', price: 1_450_000 },
  { item: 'Material D', code: 'MAT-520331', qty: 2, uom: 'set', price: 3_800_000 },
  { item: 'Material E', code: 'MAT-510044', qty: 6, uom: 'pail', price: 980_000 },
].map((l, i) => ({ ...l, key: i, no: i + 1, amount: l.qty * l.price }));

const subtotal = LINES.reduce((s, l) => s + l.amount, 0);
const ppn = Math.round(subtotal * 0.11);

const columns = [
  { key: 'no', title: 'No', align: 'center', width: '7%' },
  { key: 'item', title: 'Barang', render: (v, row) => (<><div className="font-medium">{v}</div><div className="text-neutral-500">{row.code}</div></>) },
  { key: 'qty', title: 'Qty', align: 'right', width: '9%', render: (v, row) => `${qty(v)} ${row.uom}` },
  { key: 'price', title: 'Harga satuan', align: 'right', width: '18%', render: rupiah },
  { key: 'amount', title: 'Jumlah', align: 'right', width: '18%', render: rupiah },
];

export default function Demo() {
  return (
    <PrintLayout
      company={COMPANY}
      title="PESANAN PEMBELIAN"
      number="PO-2026-000781"
      meta={[
        { label: 'Tanggal', value: '2 Desember 2026' },
        { label: 'Ref. PR', value: 'PR-2026-0418' },
        { label: 'Cost center', value: 'CC-101-20' },
      ]}
      footerNote="PO-2026-000781"
      signatures={[
        { role: 'Dibuat oleh', name: 'Rina Wulandari', title: 'Purchasing Staff', date: '2 Desember 2026' },
        { role: 'Disetujui oleh', name: 'Hendra Wijaya', title: 'Purchasing Manager', date: '3 Desember 2026' },
        { role: 'Diterima vendor', title: 'PT Lima Teknik Mandiri' },
      ]}
      footer="PO ini sah tanpa tanda tangan basah bila dikirim melalui sistem. Mohon cantumkan nomor PO pada surat jalan dan invoice."
      locale={LOCALE}
    >
      <div className="mb-4 grid grid-cols-2 gap-6">
        <div>
          <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kepada</div>
          <div className="font-semibold">PT Lima Teknik Mandiri</div>
          <div className="text-neutral-600">Jl. Sisingamangaraja Km 7, Medan</div>
          <div className="text-neutral-600">UP: Bpk. Joko Susilo · 0812 6600 1122</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kirim ke</div>
          <div className="font-semibold">Cabang Surabaya</div>
          <div className="text-neutral-600">Jl. Contoh Raya No. 18, Surabaya</div>
          <div className="text-neutral-600">Paling lambat 16 Desember 2026</div>
        </div>
      </div>
      <PrintLayout.Table
        aria-label="Daftar barang"
        columns={columns}
        data={LINES}
        summary={[
          { label: 'Subtotal', value: rupiah(subtotal) },
          { label: 'PPN 11%', value: rupiah(ppn) },
          { label: 'Total', value: rupiah(subtotal + ppn), strong: true },
        ]}
      />
      <div className="mt-4 text-[11px]">
        <div className="font-semibold">Syarat pembayaran</div>
        <div className="text-neutral-600">Termin 30 hari setelah invoice dan Good Receive lengkap diterima.</div>
      </div>
    </PrintLayout>
  );
}
