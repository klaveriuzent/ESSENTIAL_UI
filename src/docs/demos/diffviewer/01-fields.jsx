/**
 * title: Revisi PO per field
 * title.en: PO revision field by field
 * description: Dengan dua objek, DiffViewer membandingkan per field. fields menentukan urutan, label, dan render (mis. format Rupiah). Field yang berubah diberi titik kuning, nilai lama berlatar merah dan nilai baru hijau; untuk angka ada selisihnya, untuk teks hanya kata yang berubah yang disorot. hideUnchanged menyembunyikan field yang sama, cocok untuk layar approval.
 * description.en: Given two objects, DiffViewer compares them field by field. fields sets the order, labels, and render (e.g. a currency format). Changed fields get a yellow dot, the old value a red tint and the new one green; numbers show the difference, text marks only the changed words. hideUnchanged leaves out the fields that stayed the same, good for approval screens.
 * control: hideUnchanged = boolean
 */
import { DiffViewer } from '@/components';

const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

const revision1 = {
  vendor: 'PT Alfa Komputer',
  item: 'Laptop kerja 14", RAM 16 GB',
  qty: 10,
  price: 12_450_000,
  total: 124_500_000,
  delivery: '15 Januari 2027',
  payment: 'Termin 30 hari',
  note: 'Kirim ke gudang Jakarta, lantai 2.',
};

const revision2 = {
  ...revision1,
  item: 'Laptop kerja 14", RAM 32 GB',
  qty: 12,
  price: 12_200_000,
  total: 146_400_000,
  delivery: '22 Januari 2027',
  note: 'Kirim ke gudang Bekasi, lantai 2. Konfirmasi H-1.',
};

const fields = [
  { key: 'vendor', label: 'Vendor' },
  { key: 'item', label: 'Barang' },
  { key: 'qty', label: 'Qty' },
  { key: 'price', label: 'Harga satuan', render: rupiah },
  { key: 'total', label: 'Total', render: rupiah },
  { key: 'delivery', label: 'Tanggal kirim' },
  { key: 'payment', label: 'Pembayaran' },
  { key: 'note', label: 'Catatan' },
];

export default function Demo({ hideUnchanged = false }) {
  return (
    <DiffViewer
      oldValue={revision1}
      newValue={revision2}
      fields={fields}
      hideUnchanged={hideUnchanged}
      oldTitle="Revisi 1"
      newTitle="Revisi 2"
      locale={{ field: 'Isian', changed: 'berubah', noChanges: 'Tidak ada perubahan', unchangedFields: (n) => `${n} isian tidak berubah` }}
      aria-label="Perbandingan PO revisi 1 dan 2"
      className="mx-auto max-w-3xl"
    />
  );
}
