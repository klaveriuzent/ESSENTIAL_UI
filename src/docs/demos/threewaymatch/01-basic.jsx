/**
 * title: Cocokkan PO, GR, dan invoice
 * title.en: Match PO, GR, and invoice
 * description: Setiap baris membandingkan qty dan harga PO dengan qty yang diterima (penerimaan barang) dan qty serta harga di invoice. tolerance mengatur selisih yang masih boleh (qty %, harga % atau nominal); sel yang selisih diberi ikon, teks untuk pembaca layar, dan selisihnya dalam angka serta persen. Penerimaan sebagian yang ditagih sesuai yang diterima tetap cocok. onAccept menampilkan tombol untuk menerima selisih: baris di luar toleransi meminta alasan dulu. onUnaccept menampilkan Urungkan setelah menerima dan tombol Batalkan penerimaan di baris yang sudah diterima. extraActions menambah tombol sendiri, mis. Tahan. view="compact" merangkum qty dan harga dalam dua kolom.
 * description.en: Each line compares the PO quantity and price with the quantity received (goods receipt) and the quantity and price on the invoice. tolerance sets the allowed difference (qty %, price % or amount); a differing cell gets an icon, screen-reader text and the difference in numbers and percent. A partial receipt billed as received still matches. onAccept shows a button to accept a variance: a line beyond the tolerance asks for a reason first. onUnaccept shows Undo after accepting and an Undo acceptance button on accepted lines. extraActions adds your own buttons, e.g. Hold. view="compact" sums quantities and prices up in two columns.
 * control: view = expanded | compact
 */
import { useState } from 'react';
import { Button, message, ThreeWayMatch } from '@/components';

const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;

const LINES = [
  { key: '10', item: 'Material A', code: 'MAT-500112', uom: 'pcs', po: { qty: 40, price: 185_000 }, gr: { qty: 40 }, invoice: { qty: 40, price: 185_000 } },
  { key: '20', item: 'Material B', code: 'MAT-500118', uom: 'pcs', po: { qty: 40, price: 210_000 }, gr: { qty: 40 }, invoice: { qty: 40, price: 213_000 } },
  { key: '30', item: 'Material C', code: 'MAT-510020', uom: 'pail', po: { qty: 12, price: 1_450_000 }, gr: { qty: 10 }, invoice: { qty: 12, price: 1_450_000 } },
  { key: '40', item: 'Material D', code: 'MAT-520331', uom: 'set', po: { qty: 2, price: 3_800_000 }, gr: { qty: 2 }, invoice: { qty: 2, price: 4_250_000 } },
  { key: '50', item: 'Material E', code: 'MAT-510044', uom: 'pail', po: { qty: 6, price: 980_000 }, gr: { qty: 4 }, invoice: { qty: 4, price: 980_000 } },
  { key: '60', item: 'Material F', code: 'MAT-530210', uom: 'pcs', po: { qty: 8, price: 640_000 }, gr: { qty: 8 }, invoice: null },
];

const LOCALE = {
  item: 'Barang',
  po: 'Pesanan pembelian (PO)',
  gr: 'Penerimaan barang',
  invoice: 'Invoice',
  qty: 'Qty',
  price: 'Harga',
  amount: 'Nilai',
  variance: 'Selisih',
  status: 'Status',
  ordered: 'Pesan',
  received: 'Terima',
  billed: 'Tagih',
  total: 'Total',
  partial: 'diterima sebagian',
  accept: 'Terima selisih',
  unaccept: 'Batalkan penerimaan',
  actions: 'Aksi',
  caption: 'Pencocokan PO, penerimaan barang, dan invoice',
  empty: 'Belum ada baris PO untuk dicocokkan',
  noLines: 'Belum ada baris',
  loading: 'Memuat baris',
  error: 'Baris gagal dimuat',
  retry: 'Muat ulang',
  undo: 'Urungkan',
  dismiss: 'Tutup',
  statuses: {
    match: 'Cocok',
    tolerance: 'Dalam toleransi',
    mismatch: 'Tidak cocok',
    'missing-gr': 'Belum ada GR',
    'missing-invoice': 'Belum ditagih',
    accepted: 'Selisih diterima',
  },
  marks: { tolerance: 'dalam toleransi', mismatch: 'di luar toleransi' },
  summary: (c, n) => `${c.match + c.accepted} dari ${n} baris beres`,
  toleranceNote: (t) => `Toleransi: qty ${t.qtyPercent}%, harga ${t.pricePercent}%`,
  varianceNote: 'Selisih = nilai invoice − qty diterima × harga PO',
  acceptDescription: (item, variance) => `${item} berselisih ${variance}, di luar toleransi. Tulis alasan untuk menerimanya.`,
  accepted: (item) => `Selisih ${item} diterima`,
};

export default function Demo({ view = 'expanded' }) {
  const [accepted, setAccepted] = useState([]);
  return (
    <ThreeWayMatch
      title="PO-2026-000781 · PT Lima Teknik Mandiri"
      lines={LINES}
      tolerance={{ qtyPercent: 0, pricePercent: 2 }}
      view={view}
      acceptedKeys={accepted}
      onAccept={(key) => setAccepted((a) => [...a, key])}
      onUnaccept={(key) => setAccepted((a) => a.filter((k) => k !== key))}
      extraActions={(line, result) =>
        result.status === 'mismatch' ? (
          <Button size="small" type="text" aria-label={`Tahan: ${line.item}`} onClick={() => message.info(`${line.item} ditahan untuk dicek`)}>
            Tahan
          </Button>
        ) : null
      }
      formatter={rupiah}
      locale={LOCALE}
    />
  );
}
