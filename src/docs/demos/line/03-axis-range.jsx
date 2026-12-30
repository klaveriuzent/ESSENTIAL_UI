/**
 * title: Rentang sumbu nilai
 * title.en: Value axis range
 * description: Secara bawaan sumbu nilai dimulai dari 0, sehingga nilai dalam pita sempit (kehadiran 93–97%, kurs, suhu) tampak sebagai garis datar. yAxis={{ zero: false }} menyesuaikan sumbu dengan data dan tetap membulatkan tick (nice). yAxis={{ min, max }} menetapkan ujung sumbu; nilai di luar rentang dipotong di tepi area grafik, sedangkan tooltip dan tabel untuk pembaca layar tetap menampilkan nilai aslinya. Column dan Bar selalu memakai 0 sebagai dasar karena panjang batang mewakili nilainya.
 * description.en: By default the value axis starts at 0, so values in a narrow band (attendance 93–97%, an exchange rate, a temperature) draw as flat lines. yAxis={{ zero: false }} fits the axis to the data and still rounds the ticks (nice). yAxis={{ min, max }} fixes the axis ends; values outside are clipped at the edge of the plot, while the tooltip and the screen-reader table keep the real value. Column and Bar always keep 0 as their baseline because a bar's length stands for its value.
 * control: range = zero* | fit | fixed
 */
import { Line } from '@/components';

const weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10'];
const sites = {
  'Lokasi A': [96.2, 95.8, 96.9, 95.1, 96.4, 97.0, 96.6, 95.9, 96.8, 97.2],
  'Lokasi B': [93.1, 93.6, 94.4, 94.0, 93.2, 94.8, 95.3, 94.0, 95.6, 95.1],
};
const data = weeks.flatMap((week, i) => Object.entries(sites).map(([site, rates]) => ({ week, site, rate: rates[i] })));

const RANGES = {
  zero: undefined, // default: the axis starts at 0
  fit: { zero: false }, // fit the data, ticks rounded outward
  fixed: { min: 94, max: 98 }, // exact ends; values below 94 are clipped
};

export default function Demo({ range = 'zero' }) {
  return (
    <Line
      data={data}
      xField="week"
      yField="rate"
      colorField="site"
      point
      yAxis={RANGES[range]}
      meta={{ rate: { alias: 'Kehadiran', formatter: (v) => `${v}%` }, week: { alias: 'Minggu' } }}
      aria-label="Tingkat kehadiran mingguan per lokasi"
    />
  );
}
