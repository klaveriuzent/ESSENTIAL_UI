/**
 * title: Kalender kecil & batas tanggal
 * title.en: Small calendar & date limits
 * description: fullscreen={false} membuat kalender kecil untuk diletakkan di kartu atau samping form; jadwal tampil sebagai titik berwarna. validRange membatasi tanggal yang bisa dipilih (di sini 60 hari ke depan) dan disabledDate menonaktifkan tanggal tertentu (di sini Sabtu dan Minggu); bila mengembalikan teks, teks itu menjadi alasan yang tampil saat kursor di atas tanggal dan dibacakan pembaca layar. cellRender menambahkan isi sendiri ke sel.
 * description.en: fullscreen={false} gives a small calendar for a card or next to a form; events show as colored dots. validRange limits the dates that can be picked (here the next 60 days) and disabledDate turns off particular dates (here Saturdays and Sundays); when it returns a text, that text is the reason shown on hover and read out by screen readers. cellRender adds your own content to a cell.
 */
import { useState } from 'react';
import { Calendar } from '@/components';
import { EVENTS, ID_LOCALE } from './_data.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = new Date();
const limit = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);

export default function Demo() {
  const [date, setDate] = useState(null);

  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <Calendar
        fullscreen={false}
        value={date}
        onChange={setDate}
        events={EVENTS}
        validRange={[iso(today), iso(limit)]}
        disabledDate={(_, d) => (d.getDay() === 0 || d.getDay() === 6) && 'Gudang tutup'}
        firstDayOfWeek={1}
        locale={ID_LOCALE}
        aria-label="Tanggal kirim"
      />
      <div className="max-w-56 text-sm">
        <p className="font-medium">Tanggal kirim</p>
        <p className="mt-1 text-ink/70 dark:text-ink-dark/70">{date ?? 'Pilih hari kerja dalam 60 hari ke depan.'}</p>
      </div>
    </div>
  );
}
