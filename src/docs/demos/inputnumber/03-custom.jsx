/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field (root, box, input, prefix, decrease, increase, controls, addon-before, addon-after, message). formatter mengubah teks yang tampil saat kotak tidak sedang diketik (mis. titik ribuan atau satuan), parser membacanya kembali menjadi angka. Setiap bagian bertanda data-slot (input-number, input-number-box, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field (root, box, input, prefix, decrease, increase, controls, addon-before, addon-after, message). formatter changes the text shown while the field is not being typed in (e.g. thousands dots or a unit), parser reads it back into a number. Every part carries data-slot (input-number, input-number-box, ...) for your own CSS.
 */
import { useState } from 'react';
import { InputNumber } from '@/components';

const dots = (t) => t.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export default function Demo() {
  const [qty, setQty] = useState(1250);
  return (
    <div className="grid max-w-xs gap-4">
      <InputNumber
        aria-label="Jumlah helm safety"
        value={qty}
        onChange={setQty}
        min={0}
        step={50}
        formatter={(t) => (t ? `${dots(t)} unit` : '')}
        parser={(t) => t.replace(/[^\d-]/g, '')}
        classNames={{ box: 'rounded-full', decrease: 'text-danger', increase: 'text-success' }}
      />
      <InputNumber
        aria-label="Diskon"
        defaultValue={10}
        min={0}
        max={100}
        controlsLayout="stacked"
        addonAfter="%"
        classNames={{ input: 'font-semibold', 'addon-after': 'bg-primary/10 text-primary-strong dark:text-primary-light' }}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">Nilai: {qty ?? '-'}</p>
    </div>
  );
}
