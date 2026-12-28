/**
 * title: Tanggal lahir dan hari yang diblok
 * title.en: Birth dates and blocked days
 * description: Klik judul kalender untuk masuk ke tampilan bulan, lalu klik lagi untuk tampilan tahun, jadi tahun yang jauh cepat dicapai. disabledDate memblok hari tertentu; bila mengembalikan teks, teks itu menjadi alasan yang tampil dan dibacakan saat hari itu dipilih atau diketik. Coba ketik 31/02/2026 lalu Tab untuk melihat pesan dengan saran.
 * description.en: Click the calendar title for the month view, then again for the year view, so far years are quick to reach. disabledDate blocks days; when it returns a text, that text is the reason shown and read out when the day is chosen or typed. Try typing 31/02/2026 and Tab to see the message with a suggestion.
 */
import { useState } from 'react';
import { DatePicker } from '@/components';

// weekends are closed; the reason is shown when someone picks one
const officeDays = (date) => {
  const day = new Date(`${date}T00:00`).getDay();
  return day === 0 || day === 6 ? 'Kantor tutup di akhir pekan' : false;
};

export default function Demo() {
  const [birth, setBirth] = useState(null);

  return (
    <div className="grid max-w-xs gap-3">
      <DatePicker aria-label="Tanggal lahir" placeholder="Tanggal lahir" max="2026-12-31" value={birth} onChange={setBirth} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(birth)}</p>
      <DatePicker aria-label="Tanggal kunjungan" placeholder="Tanggal kunjungan" disabledDate={officeDays} />
    </div>
  );
}
