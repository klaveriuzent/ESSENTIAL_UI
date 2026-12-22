/**
 * title: Segmented
 * title.en: Segmented
 * description: variant="segmented" menampilkan kedua keadaan berdampingan dalam kotak kecil, dan sisi yang aktif terisi warna primary; isian itu bergeser saat keadaannya berganti. Cocok untuk pilihan dua sisi yang punya nama, mis. bahasa ID / EN, tampilan Tabel / Kartu, atau Off / On. unCheckedChildren menjadi label kiri dan checkedChildren label kanan (bawaannya Off / On). size, loading, dan disabled tetap berlaku.
 * description.en: variant="segmented" shows both states side by side in a small box, with the active side filled in the primary color; the fill slides over when the state changes. Good for two named sides, e.g. language ID / EN, a Table / Cards view, or Off / On. unCheckedChildren is the left label and checkedChildren the right one (Off / On by default). size, loading, and disabled still apply.
 */
import { useState } from 'react';
import { Switch } from '@/components';

export default function Demo() {
  const [english, setEnglish] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Switch variant="segmented" unCheckedChildren="ID" checkedChildren="EN" checked={english} onChange={setEnglish} />
      <Switch variant="segmented" defaultChecked />
      <Switch variant="segmented" unCheckedChildren="Table" checkedChildren="Cards" />
      <Switch variant="segmented" size="small" defaultChecked />
      <Switch variant="segmented" loading defaultChecked />
      <Switch variant="segmented" disabled />
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">language: {english ? 'EN' : 'ID'}</span>
    </div>
  );
}
