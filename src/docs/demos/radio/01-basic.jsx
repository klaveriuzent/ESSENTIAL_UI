/**
 * title: Dasar dan gaya tombol
 * title.en: Basic and button style
 * description: Radio.Group menerima options; onChange memberi event dengan e.target.value. optionType="button" menampilkan pilihan sebagai segmen dalam satu jalur abu; pilihan aktif menjadi segmen putih yang terangkat, atau berwarna primary dengan buttonStyle="solid"; latarnya bergeser saat pilihan berganti, dan segmen turun baris di layar sempit. Pilihan nonaktif bisa memberi alasan lewat disabledReason.
 * description.en: Radio.Group takes options; onChange gives an event with e.target.value. optionType="button" shows the choices as segments of one grey track; the chosen one becomes a raised white segment, or a primary one with buttonStyle="solid"; its background slides when the choice changes, and the segments wrap on a narrow screen. A disabled option can give its reason with disabledReason.
 */
import { useState } from 'react';
import { Radio } from '@/components';

const options = [
  { label: 'Harian', value: 'daily' },
  { label: 'Mingguan', value: 'weekly' },
  { label: 'Bulanan', value: 'monthly' },
];

export default function Demo() {
  const [value, setValue] = useState('weekly');

  return (
    <div className="space-y-4">
      <Radio.Group aria-label="Periode laporan" options={options} value={value} onChange={(e) => setValue(e.target.value)} />
      <div>
        <Radio.Group aria-label="Periode laporan" options={options} value={value} onChange={(e) => setValue(e.target.value)} optionType="button" />
      </div>
      <div>
        <Radio.Group aria-label="Periode laporan" options={options} value={value} onChange={(e) => setValue(e.target.value)} optionType="button" buttonStyle="solid" />
      </div>
      <Radio.Group
        aria-label="Periode laporan"
        options={[...options, { label: 'Tahunan', value: 'yearly', disabled: true, disabledReason: 'Butuh data minimal 12 bulan' }]}
        defaultValue="daily"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(value)}</p>
    </div>
  );
}
