/**
 * title: Memuat, nilai kosong, dan tanpa data
 * title.en: Loading, empty values and no data
 * description: loading menampilkan batang abu-abu sesuai bentuk daftar selagi data dimuat, dan pembaca layar mendengar "Memuat". Nilai yang kosong (null, undefined, '') tampil sebagai "–" dan dibacakan "Tidak ada data" (teks locale Descriptions.empty). items=[] menampilkan kalimat "Belum ada rincian", bukan kotak kosong. Judul menjadi heading h3 (ubah dengan titleLevel) dan sekaligus nama daftar / tabel; tanpa judul, beri aria-label.
 * description.en: loading shows grey bars in the shape of the list while data loads, and screen readers hear "Loading". Empty values (null, undefined, '') show as "–" and are read as "No data" (locale text Descriptions.empty). items=[] shows the sentence "No details" instead of an empty box. The title becomes an h3 heading (change it with titleLevel) and also names the list / table; without a title, give aria-label.
 */
import { useState } from 'react';
import { Descriptions, Switch } from '@/components';

const items = [
  { label: 'Nomor PO', children: 'PO-2026-0012' },
  { label: 'Vendor', children: 'PT Contoh Sejahtera' },
  { label: 'Tanggal kirim', children: null },
  { label: 'Catatan', children: '' },
];

export default function Demo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="space-y-8">
      <label className="flex items-center gap-2 text-sm">
        <Switch checked={loading} onChange={setLoading} />
        Sedang memuat
      </label>
      <Descriptions bordered loading={loading} title="Purchase Order" column={{ xs: 1, md: 2 }} items={items} />
      <Descriptions aria-label="Lampiran" items={[]} />
    </div>
  );
}
