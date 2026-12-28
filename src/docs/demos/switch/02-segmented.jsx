/**
 * title: Segmented
 * title.en: Segmented
 * description: variant="segmented" menampilkan kedua keadaan berdampingan dalam kotak kecil, dan sisi yang aktif terisi warna primary; isian itu bergeser saat keadaannya berganti. Cocok untuk pilihan dua sisi yang punya nama, mis. bahasa ID / EN, tampilan Tabel / Kartu, atau Off / On. unCheckedChildren menjadi label kiri dan checkedChildren label kanan (bawaannya Off / On, atau teks locale). Beri nama yang menyebut sisi kanan (keadaan hidup), mis. aria-label="Bahasa Inggris": pembaca layar lalu membaca "Bahasa Inggris, aktif" alih-alih "ID EN". size, loading, dan disabled tetap berlaku.
 * description.en: variant="segmented" shows both states side by side in a small box, with the active side filled in the primary color; the fill slides over when the state changes. Good for two named sides, e.g. language ID / EN, a Table / Cards view, or Off / On. unCheckedChildren is the left label and checkedChildren the right one (Off / On by default, or the locale text). Give it a name for the right side (the on state), e.g. aria-label="English": screen readers then read "English, on" instead of "ID EN". size, loading, and disabled still apply.
 */
import { useState } from 'react';
import { Switch } from '@/components';

export default function Demo() {
  const [english, setEnglish] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Switch variant="segmented" unCheckedChildren="ID" checkedChildren="EN" checked={english} onChange={setEnglish} aria-label="Bahasa Inggris" />
      <Switch variant="segmented" defaultChecked aria-label="Pengingat harian" />
      <Switch variant="segmented" unCheckedChildren="Tabel" checkedChildren="Kartu" aria-label="Tampilan kartu" />
      <Switch variant="segmented" size="small" defaultChecked aria-label="Mode ringkas" />
      <Switch variant="segmented" loading defaultChecked aria-label="Sinkron otomatis" />
      <Switch variant="segmented" disabled aria-label="Mode uji" />
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">bahasa: {english ? 'EN' : 'ID'}</span>
    </div>
  );
}
