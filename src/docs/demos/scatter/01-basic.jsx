/**
 * title: Vendor menurut harga dan lama kirim
 * title.en: Vendors by price and delivery time
 * description: Satu titik per vendor: indeks harga (100 = harga rata-rata) melawan rata-rata lama pengiriman. colorField mengelompokkan menurut kategori; labelField memberi nama titik di tooltip. quadrant menarik garis di nilai rata-rata, sehingga vendor murah dan cepat terkumpul di kiri bawah. Judul sumbu x dan y diambil dari alias meta (tulis satuannya di sana). Tiap kategori punya bentuk titik sendiri selain warna; bila beberapa titik bertumpuk, tooltip menyebut jumlahnya. Arahkan kursor ke titik, atau fokuskan grafik lalu tekan panah kiri/kanan.
 * description.en: One point per vendor: a price index (100 = the average price) against the average delivery time. colorField groups them by category; labelField names each point in the tooltip. quadrant draws lines at the averages, so cheap and fast vendors gather at the bottom left. The x and y axis titles come from the meta alias (put the unit there). Each category has its own marker shape besides its color; where points sit on top of each other, the tooltip says how many. Hover a point, or focus the chart and press the left/right arrows.
 */
import { Scatter } from '@/components';

const data = [
  { vendor: 'CV Sinar Abadi', category: 'ATK', price: 92, days: 3 },
  { vendor: 'CV Lestari Jaya', category: 'ATK', price: 104, days: 2 },
  { vendor: 'UD Karya Baru', category: 'ATK', price: 97, days: 6 },
  { vendor: 'PT Mitra Logam', category: 'Sparepart', price: 110, days: 9 },
  { vendor: 'PT Teknik Nusantara', category: 'Sparepart', price: 95, days: 12 },
  { vendor: 'CV Daya Mesin', category: 'Sparepart', price: 88, days: 14 },
  { vendor: 'PT Bumi Kimia', category: 'Kimia', price: 101, days: 7 },
  { vendor: 'CV Andalan Kimia', category: 'Kimia', price: 113, days: 4 },
  { vendor: 'UD Sumber Rejeki', category: 'Kimia', price: 99, days: 10 },
];
const avg = (k) => data.reduce((s, d) => s + d[k], 0) / data.length;

export default function Demo() {
  return (
    <Scatter
      data={data}
      xField="price"
      yField="days"
      colorField="category"
      labelField="vendor"
      quadrant={{ x: avg('price'), y: avg('days') }}
      meta={{ price: { alias: 'Indeks harga (100 = rata-rata)' }, days: { alias: 'Lama kirim (hari)', formatter: (v) => `${v} hari` }, category: { alias: 'Kategori' } }}
      aria-label="Vendor menurut indeks harga dan lama kirim"
    />
  );
}
