/**
 * title: Surat jalan (A5 landscape)
 * title.en: Delivery note (A5 landscape)
 * description: size dan orientation mengatur ukuran kertas (A4, A5, Letter, Legal; portrait atau landscape), di layar maupun saat dicetak. margin mengatur tepi kertas. Surat jalan biasanya dicetak di A5 mendatar dengan tiga tanda tangan: pengirim, sopir, dan penerima.
 * description.en: size and orientation set the paper (A4, A5, Letter, Legal; portrait or landscape), on screen and when printed. margin sets the page edges. A delivery note is usually printed on A5 landscape with three signatures: sender, driver, and receiver.
 */
import { PrintLayout } from '@/components';
import { COMPANY, LOCALE, qty } from './_company.jsx';

const LINES = [
  { item: 'Material A', code: 'MAT-500112', qty: 40, uom: 'pcs', note: '2 dus' },
  { item: 'Material B', code: 'MAT-500118', qty: 40, uom: 'pcs', note: '2 dus' },
  { item: 'Material C', code: 'MAT-510020', qty: 10, uom: 'pail', note: 'Sisa 2 pail menyusul' },
].map((l, i) => ({ ...l, key: i, no: i + 1 }));

const columns = [
  { key: 'no', title: 'No', align: 'center', width: '6%' },
  { key: 'code', title: 'Kode', width: '16%' },
  { key: 'item', title: 'Barang' },
  { key: 'qty', title: 'Qty', align: 'right', width: '12%', render: (v, row) => `${qty(v)} ${row.uom}` },
  { key: 'note', title: 'Keterangan', width: '24%' },
];

export default function Demo() {
  return (
    <PrintLayout
      size="A5"
      orientation="landscape"
      margin="10mm"
      company={{ ...COMPANY, address: 'Gudang Pusat Medan' }}
      title="SURAT JALAN"
      number="SJ-2026-03311"
      meta={[
        { label: 'Tanggal', value: '04 Des 2026' },
        { label: 'Ref. PO', value: 'PO-2026-000781' },
        { label: 'Kendaraan', value: 'BK 8812 QA' },
      ]}
      signatures={[{ role: 'Pengirim', name: 'Gudang Pusat' }, { role: 'Sopir', name: 'Ahmad Rifai' }, { role: 'Penerima', title: 'Cabang Surabaya' }]}
      locale={LOCALE}
    >
      <div className="mb-3">
        <span className="text-neutral-500">Tujuan: </span>
        <span className="font-medium">Cabang Surabaya, Jl. Contoh Raya No. 18, Surabaya</span>
      </div>
      <PrintLayout.Table aria-label="Daftar barang" columns={columns} data={LINES} />
    </PrintLayout>
  );
}
