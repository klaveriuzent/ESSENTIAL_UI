/**
 * title: Tegak & teks pembaca layar
 * title.en: Vertical & screen reader text
 * description: vertical memasang jalur tegak dari bawah (min) ke atas (max); beri tinggi lewat className (bawaan 10rem). ariaValueText menentukan nilai yang dibacakan pembaca layar, berguna bila tooltip berisi elemen. Escape menyembunyikan gelembung nilai. Di layar sentuh, menggeser jari menyilang jalur tetap menggulir halaman.
 * description.en: vertical puts the rail upright, from bottom (min) to top (max); set its height with className (default 10rem). ariaValueText sets the value screen readers say, useful when the tooltip holds an element. Escape hides the value bubble. On touch screens, a finger moving across the rail still scrolls the page.
 */
import { useState } from 'react';
import { Slider } from '@/components';

export default function Demo() {
  const [level, setLevel] = useState(40);
  const [range, setRange] = useState([20, 70]);

  return (
    <div className="flex flex-wrap items-end gap-10">
      <Slider
        vertical
        className="h-48"
        value={level}
        onChange={setLevel}
        marks={{ 0: 'Kosong', 50: 'Setengah', 100: 'Penuh' }}
        tooltip={{ formatter: (v) => <strong>{v}%</strong> }}
        ariaValueText={(v) => `${v} persen`}
        aria-label="Isi tangki"
      />
      <Slider vertical range className="h-48" value={range} onChange={setRange} aria-label="Suhu ruang" ariaValueText={(v) => `${v} derajat`} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        Isi tangki: {level}% · Suhu: {range[0]}–{range[1]}
      </p>
    </div>
  );
}
