/**
 * title: Periode, memuat, kosong, dan gagal
 * title.en: Period, loading, empty and error
 * description: period dan asOf menulis periode angka dan waktu data diambil (Date diformat sesuai locale). loading menampilkan placeholder dengan teks "Memuat" untuk pembaca layar dan menyisakan tempat baris tren. Nilai kosong tampil sebagai "–" dengan teks "Belum ada data" untuk pembaca layar; error menampilkan "–" dan teks kesalahan (true: teks dari locale).
 * description.en: period and asOf say which period the number covers and when the data was taken (a Date is formatted in the locale). loading shows a placeholder with "Loading" for screen readers and keeps the trend line's room. An empty value shows as "–" with "No data" for screen readers; error shows "–" and the error text (true: the locale text).
 */
import { Card, Statistic } from '@/components';

const asOf = new Date();

export default function Demo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <Statistic title="Open purchase orders" value={128} period="November 2026" asOf={asOf} trend={{ value: 6.5, label: 'vs October' }} />
      </Card>
      <Card>
        <Statistic title="Open purchase orders" value={128} loading trend={{ value: 6.5, label: 'vs October' }} />
      </Card>
      <Card>
        <Statistic title="Returned items" period="November 2026" />
      </Card>
      <Card>
        <Statistic title="Budget used" suffix="%" error />
      </Card>
    </div>
  );
}
