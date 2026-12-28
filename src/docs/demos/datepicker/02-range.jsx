/**
 * title: Rentang tanggal dengan preset
 * title.en: Date range with presets
 * description: DatePicker.RangePicker memilih tanggal awal dan akhir di panel dua bulan (satu bulan di layar sempit). Klik tanggal pertama, lalu tanggal kedua; rentangnya terlihat saat kursor digeser, dan jumlah harinya tampil di bawah. presets={true} menampilkan pilihan cepat (Hari ini, 7 hari terakhir, Bulan ini, Kuartal ini, ...); bisa juga daftar sendiri dari nama bawaan dan { label, value }; di layar sempit preset pindah ke atas bulan. Kedua input bisa diketik dalam format locale (01/12/2026) dan punya nama sendiri (Tanggal mulai / Tanggal selesai). Nilainya ['YYYY-MM-DD', 'YYYY-MM-DD'].
 * description.en: DatePicker.RangePicker picks a start and an end date in a two-month panel (one month on narrow screens). Click the first date, then the second; the range shows while you move the pointer, with the number of days below. presets={true} shows quick ranges (Today, Last 7 days, This month, This quarter, ...); you can also list your own from built-in names and { label, value }; on narrow screens the presets move above the month. Both inputs can be typed in the locale's format (01/12/2026) and have their own names (Start date / End date). The value is ['YYYY-MM-DD', 'YYYY-MM-DD'].
 */
import { useState } from 'react';
import { DatePicker } from '@/components';

const { RangePicker } = DatePicker;

const fiscal = [
  'thisWeek',
  'lastWeek',
  'thisMonth',
  'lastMonth',
  { label: 'Next 14 days', value: (today) => [today, new Date(today.getFullYear(), today.getMonth(), today.getDate() + 13)] },
  { label: 'Fiscal year 2026', value: ['2026-04-01', '2027-03-31'] },
];

export default function Demo() {
  const [range, setRange] = useState(['2026-12-01', '2026-12-07']);

  return (
    <div className="grid max-w-sm grid-cols-1 gap-3">
      <RangePicker presets value={range} onChange={setRange} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(range)}</p>
      <RangePicker presets={fiscal} placeholder={['From', 'Until']} />
      <RangePicker min="2026-12-01" max="2027-01-31" placeholder={['Dec 2026', 'Jan 2027 only']} />
    </div>
  );
}
