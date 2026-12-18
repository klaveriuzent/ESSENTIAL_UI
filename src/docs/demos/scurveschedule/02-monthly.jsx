/**
 * title: Per bulan dengan nilai Rupiah
 * title.en: Monthly with amounts
 * description: Dengan value (mis. nilai RAB) pada setiap pekerjaan, bobotnya dihitung dari nilai / total nilai dan kolom Nilai ikut tampil. step="month" membuat satu kolom per bulan. plan membagi bobot pekerjaan per periode dengan perbandingan sendiri (di sini 20 : 15 : 10), bila pekerjaan tidak dibagi rata. actualCost (biaya yang sudah keluar per bulan) menambah baris nilai uang: nilai rencana, nilai hasil, biaya aktual, SPI (kecepatan), CPI (hemat atau boros), dan perkiraan biaya akhir. exportable menambah tombol unduh Excel berisi angkanya, lengkap dengan grafik kurva S asli Excel di bawah tabel (batang bobot per periode, garis kumulatif dengan skala 0–100 % di kanan) yang ikut berubah bila angkanya diubah; exportable={{ chart: false }} menghilangkan grafiknya.
 * description.en: With a value (e.g. the cost estimate) on each item, weights follow value / total value and a Value column shows. step="month" makes one column per month. plan splits an item's weight over the periods in its own ratio (here 20 : 15 : 10) when the work is not spread evenly. actualCost (money spent per month) adds the earned value line: planned and earned value, actual cost, SPI (pace), CPI (cost efficiency) and the estimate at completion. exportable adds a button that downloads the numbers as an Excel file, with a native Excel S-curve chart under the table (columns for the weight per period, lines for the running totals on a 0–100 % axis on the right) that follows edits to the numbers; exportable={{ chart: false }} leaves the chart out.
 */
import { ConfigProvider, SCurveSchedule, idID } from '@/components';

const items = [
  { name: 'Pengadaan mesin pengolah', value: 1_850_000_000, plan: [null, 20, 15, 10] },
  { name: 'Pekerjaan sipil pondasi mesin', value: 420_000_000, start: '2027-01-10', end: '2027-03-20' },
  { name: 'Instalasi & piping', value: 610_000_000, start: '2027-03-01', end: '2027-05-15' },
  { name: 'Panel listrik & kabel', value: 380_000_000, start: '2027-04-01', end: '2027-05-31' },
  { name: 'Uji coba & pelatihan operator', value: 140_000_000, start: '2027-06-01', end: '2027-06-20' },
];
const rupiah = (v) => `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 0 })} jt`;

export default function Demo() {
  return (
    <ConfigProvider locale={idID}>
      <SCurveSchedule
        title="Penggantian mesin pengolah"
        items={items}
        step="month"
        start="2027-01-01"
        end="2027-06-30"
        actual={[6.2, 17.5, 9]}
        actualCost={[210_000_000, 640_000_000, 390_000_000]}
        milestones={[{ label: 'Uang muka', value: 20 }, { label: 'Termin 2', value: 60 }]}
        precision={2}
        columnWidth={64}
        valueFormatter={rupiah}
        exportable
      />
    </ConfigProvider>
  );
}
