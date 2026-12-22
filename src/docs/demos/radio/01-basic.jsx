/**
 * title: Dasar dan gaya tombol
 * title.en: Basic and button style
 * description: Radio.Group menerima options; onChange memberi event dengan e.target.value. optionType="button" menampilkan pilihan sebagai segmen dalam satu jalur abu; pilihan aktif menjadi segmen putih yang terangkat, atau berwarna primary dengan buttonStyle="solid"; latarnya bergeser saat pilihan berganti.
 * description.en: Radio.Group takes options; onChange gives an event with e.target.value. optionType="button" shows the choices as segments of one grey track; the chosen one becomes a raised white segment, or a primary one with buttonStyle="solid"; its background slides when the choice changes.
 */
import { useState } from 'react';
import { Radio } from '@/components';

const options = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];

export default function Demo() {
  const [value, setValue] = useState('weekly');

  return (
    <div className="space-y-4">
      <Radio.Group aria-label="Report period" options={options} value={value} onChange={(e) => setValue(e.target.value)} />
      <div>
        <Radio.Group aria-label="Report period" options={options} value={value} onChange={(e) => setValue(e.target.value)} optionType="button" />
      </div>
      <div>
        <Radio.Group aria-label="Report period" options={options} value={value} onChange={(e) => setValue(e.target.value)} optionType="button" buttonStyle="solid" />
      </div>
      <Radio.Group aria-label="Report period" options={[...options, { label: 'Yearly (disabled)', value: 'yearly', disabled: true }]} defaultValue="daily" />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(value)}</p>
    </div>
  );
}
