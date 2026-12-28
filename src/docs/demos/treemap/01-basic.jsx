/**
 * title: Belanja per kategori dan barang
 * title.en: Spend per category and item
 * description: Data berkelompok { name, children }: setiap kategori menjadi petak berwarna yang memuat barang-barangnya, luasnya mengikuti nilai belanja. meta.value memberi nama dan format nilai. Arahkan kursor ke petak, atau fokuskan grafik lalu tekan tombol panah. Legenda menamai setiap kategori. Klik petak atau tekan Enter untuk membuka kategori (Tinta di ATK punya tingkat ketiga); Backspace atau breadcrumb di atas untuk kembali. Tabel untuk pembaca layar memuat subtotal setiap kategori.
 * description.en: Grouped data { name, children }: each category becomes a colored tile holding its items, with areas following the spend. meta.value names and formats the values. Hover a tile, or focus the chart and press the arrow keys. The legend names each category. Click a tile or press Enter to open a category (Tinta in ATK has a third level); Backspace or the breadcrumb above goes back. The screen reader table holds a subtotal per category.
 * control: label = boolean on
 */
import { Treemap } from '@/components';

const data = [
  {
    name: 'Sparepart',
    children: [
      { name: 'Bearing', value: 420 },
      { name: 'V-belt', value: 260 },
      { name: 'Filter oli', value: 180 },
      { name: 'Seal kit', value: 90 },
    ],
  },
  {
    name: 'Bahan kimia',
    children: [
      { name: 'Pupuk NPK', value: 510 },
      { name: 'Herbisida', value: 230 },
    ],
  },
  {
    name: 'ATK',
    children: [
      { name: 'Kertas', value: 110 },
      { name: 'Tinta', children: [{ name: 'Hitam', value: 45 }, { name: 'Warna', value: 25 }] },
      { name: 'Map', value: 25 },
    ],
  },
  { name: 'Jasa servis', value: 300 },
];

export default function Demo({ label = true }) {
  return <Treemap data={data} label={label} meta={{ value: { alias: 'Belanja', formatter: (v) => `Rp ${v} jt` } }} aria-label="Belanja per kategori dan barang" />;
}
