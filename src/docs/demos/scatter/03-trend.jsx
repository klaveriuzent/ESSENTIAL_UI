/**
 * title: Garis tren
 * title.en: Trend line
 * description: trend menarik garis lurus yang paling cocok dengan titik-titiknya. Dengan 'series' tiap kategori punya garisnya sendiri. Garis hanya digambar sejauh datanya, dan pembaca layar mendengar arah serta kecocokannya (R², 0 sampai 1). Garis tren menunjukkan hubungan, bukan sebab.
 * description.en: trend draws the straight line that fits the points best. With 'series' each category gets its own line. A line only reaches as far as its data, and screen readers hear its direction and fit (R², 0 to 1). A trend line shows a relation, not a cause.
 * control: trend = semua* | seri
 */
import { Scatter } from '@/components';

const data = [
  { gudang: 'Gudang A', jarak: 40, hari: 1.5 },
  { gudang: 'Gudang A', jarak: 95, hari: 2.1 },
  { gudang: 'Gudang A', jarak: 160, hari: 2.4 },
  { gudang: 'Gudang A', jarak: 240, hari: 3.6 },
  { gudang: 'Gudang A', jarak: 310, hari: 3.9 },
  { gudang: 'Gudang B', jarak: 60, hari: 2.6 },
  { gudang: 'Gudang B', jarak: 130, hari: 3.2 },
  { gudang: 'Gudang B', jarak: 205, hari: 4.7 },
  { gudang: 'Gudang B', jarak: 280, hari: 5.1 },
  { gudang: 'Gudang B', jarak: 350, hari: 6.4 },
];

export default function Demo({ trend = 'semua' }) {
  return (
    <Scatter
      data={data}
      xField="jarak"
      yField="hari"
      colorField="gudang"
      trend={trend === 'seri' ? 'series' : true}
      meta={{ jarak: { alias: 'Jarak (km)' }, hari: { alias: 'Lama kirim (hari)' }, gudang: { alias: 'Gudang' } }}
      aria-label="Lama kirim menurut jarak"
    />
  );
}
