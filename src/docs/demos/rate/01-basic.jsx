/**
 * title: Dasar
 * title.en: Basic
 * description: onChange menerima angka bintang. allowHalf mengizinkan setengah bintang (klik separuh kiri bintang). Mengklik nilai yang sama mengosongkannya (allowClear, bawaan aktif); petunjuknya muncul saat kursor ada di bintang terpilih, dan klik ganda tidak mengosongkan. tooltips memberi keterangan tiap bintang, juga di atas bintang saat difokus dengan keyboard. Dengan keyboard: panah, Home/End, atau ketik angkanya (0 mengosongkan). readOnly menjadi gambar berlabel ("Rata-rata: 4,5 dari 5 bintang") yang tidak bisa difokus, disabled menonaktifkan. Tanpa aria-label, namanya diambil dari label Form.Item atau "Penilaian".
 * description.en: onChange receives the number of stars. allowHalf allows half stars (click the left half of a star). Clicking the same value again clears it (allowClear, on by default); a hint shows while the pointer is on the chosen star, and a double click does not clear. tooltips gives each star a hint, also above the stars while they have keyboard focus. With the keyboard: arrows, Home/End, or type the number (0 clears). readOnly becomes a named image ("Average: 4.5 of 5 stars") that is not focusable, disabled turns it off. Without aria-label the name comes from the Form.Item label, else "Rating".
 * control: size = small | middle* | large
 */
import { useState } from 'react';
import { Rate } from '@/components';

const HINTS = ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];
const row = 'flex flex-wrap items-center gap-3';
const label = 'w-28 shrink-0 text-sm text-ink/65 dark:text-ink-dark/65';

export default function Demo({ size = 'middle' }) {
  const [value, setValue] = useState(3);
  const [half, setHalf] = useState(3.5);

  return (
    <div className="mx-auto grid max-w-md gap-4">
      <div className={row}>
        <span className={label}>Dasar</span>
        <Rate size={size} value={value} onChange={setValue} tooltips={HINTS} aria-label="Penilaian" />
        <span className="text-sm">{value ? HINTS[value - 1] : '—'}</span>
      </div>
      <div className={row}>
        <span className={label}>allowHalf</span>
        <Rate size={size} allowHalf value={half} onChange={setHalf} aria-label="Penilaian setengah bintang" />
        <span className="text-sm tabular-nums">{half}</span>
      </div>
      <div className={row}>
        <span className={label}>readOnly</span>
        <Rate size={size} readOnly allowHalf defaultValue={4.5} aria-label="Rata-rata" />
      </div>
      <div className={row}>
        <span className={label}>disabled</span>
        <Rate size={size} disabled defaultValue={2} aria-label="Nonaktif" />
      </div>
    </div>
  );
}
