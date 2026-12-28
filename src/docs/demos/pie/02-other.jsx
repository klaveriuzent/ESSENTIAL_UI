/**
 * title: Banyak kategori jadi "Lainnya"
 * title.en: Many categories into "Other"
 * description: Pie terbaca sampai sekitar 6 irisan. maxSlices (bawaan 6) menyimpan kategori terbesar dan menggabung sisanya menjadi irisan "Lainnya", jadi tidak ada dua irisan dengan warna yang sama. Tabel untuk pembaca layar tetap memuat semua kategori. Sembunyikan sebuah irisan lewat legenda: tengah donat menulis "Total (yang tampil)".
 * description.en: A pie reads well up to about 6 slices. maxSlices (default 6) keeps the largest categories and sums the rest into an "Other" slice, so no two slices share a color. The screen reader table still lists every category. Hide a slice in the legend: the donut center then says "Total (shown)".
 * control: maxSlices = 4 | 6* | 8
 */
import { Pie } from '@/components';

const data = [
  { item: 'Kertas', value: 420 },
  { item: 'Tinta', value: 310 },
  { item: 'Map', value: 160 },
  { item: 'Pulpen', value: 120 },
  { item: 'Stapler', value: 80 },
  { item: 'Amplop', value: 60 },
  { item: 'Spidol', value: 45 },
  { item: 'Penggaris', value: 30 },
  { item: 'Klip', value: 20 },
  { item: 'Lem', value: 15 },
];

export default function Demo({ maxSlices = '6' }) {
  return (
    <Pie
      data={data}
      angleField="value"
      colorField="item"
      innerRadius={0.6}
      maxSlices={Number(maxSlices)}
      meta={{ value: { alias: 'Jumlah' } }}
      aria-label="Pemakaian alat tulis per barang"
    />
  );
}
