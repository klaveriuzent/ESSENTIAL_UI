/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima angka (atau null bila kosong). min/max membatasi nilai, step mengatur kenaikan tombol − / + dan tombol panah keyboard, precision mengatur jumlah desimal. Tombol − / + ada di kedua sisi; controlsLayout="stacked" memakai sepasang tombol ▲ / ▼ di kanan. Keduanya selalu terlihat dan mati sendiri di batas min/max. Ketik 15 pada kotak pertama: kotak ditandai salah dengan pesan "Maksimal 10", dan saat ditinggalkan angkanya diubah ke 10 dengan pemberitahuan. Escape membatalkan ketikan, PageUp/PageDown melangkah 10, Home/End ke batas.
 * description.en: onChange receives a number (or null when empty). min/max limit the value, step sets the increment of the − / + buttons and arrow keys, precision sets the decimal places. The − / + buttons sit at both ends; controlsLayout="stacked" uses a ▲ / ▼ pair at the right. Both are always shown and turn off at min / max. Type 15 in the first field: it is marked invalid with the message "Maximum 10", and on blur it is changed to 10 with a notice. Escape undoes the typing, PageUp/PageDown step by 10, Home/End go to the bounds.
 * control: controlsLayout = sides* | stacked
 */
import { useState } from 'react';
import { InputNumber } from '@/components';

export default function Demo({ controlsLayout = 'sides' }) {
  const [qty, setQty] = useState(3);

  return (
    <div className="grid max-w-xs gap-3">
      <InputNumber controlsLayout={controlsLayout} min={1} max={10} value={qty} onChange={setQty} aria-label="Jumlah" />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(qty)}</p>
      <InputNumber controlsLayout={controlsLayout} step={0.5} precision={2} defaultValue={1.5} aria-label="Berat (kg)" />
      <InputNumber controlsLayout={controlsLayout} disabled defaultValue={7} aria-label="Jumlah terkunci" />
    </div>
  );
}
