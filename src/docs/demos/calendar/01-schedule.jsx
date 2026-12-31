/**
 * title: Agenda bulanan
 * title.en: Monthly schedule
 * description: events menaruh agenda di sel tanggalnya (warna: primary, success, warning, danger, info, default, atau warna CSS); lebih dari maxEvents baris jadi "+n lainnya" yang membuka daftar lengkap. Klik tanggal untuk memilih, atau fokus kalender lalu pakai panah, PageUp/PageDown (bulan), Home/End, dan Enter. Dari tanggal yang difokus, Tab (atau F2) masuk ke agendanya, Enter membuka agenda itu, dan Esc kembali ke tanggal. Pembaca layar membacakan hari, tanggal, dan judul agenda. Tombol Bulan/Tahun mengganti tampilan; di tampilan tahun setiap bulan menunjukkan jumlah agendanya. Bila lebar kalender di bawah 640 px (mis. ponsel), tampilannya berganti menjadi daftar hari beserta agenda lengkapnya. locale berbahasa Indonesia juga membuat minggu dimulai hari Senin.
 * description.en: events puts schedules in their day's cell (colors: primary, success, warning, danger, info, default, or a CSS color); more than maxEvents lines become "+n more", which opens the full list. Click a date to select it, or focus the calendar and use the arrows, PageUp/PageDown (months), Home/End, and Enter. From the focused date, Tab (or F2) moves into its events, Enter opens one, and Esc goes back to the date. Screen readers read the weekday, date and event titles. The Month/Year switch changes the view; in the year view each month shows its number of events. Narrower than 640 px (e.g. a phone), the calendar turns into a list of days with their full events. The Indonesian locale also starts the week on Monday.
 */
import { useState } from 'react';
import { Calendar } from '@/components';
import { EVENTS, ID_LOCALE, day } from './_data.js';

export default function Demo() {
  const [date, setDate] = useState(day(15));
  const [clicked, setClicked] = useState(null);
  const list = EVENTS.filter((e) => e.date === date);

  return (
    <div className="grid gap-4">
      <Calendar value={date} onChange={setDate} events={EVENTS} onEventClick={(e) => setClicked(e.title)} locale={ID_LOCALE} aria-label="Agenda purchasing" />
      <div className="rounded-lg border border-line p-3 text-sm dark:border-line-dark">
        <p className="font-medium">
          {date} · {list.length ? `${list.length} agenda` : 'tidak ada agenda'}
        </p>
        {list.length > 0 && (
          <ul className="mt-1 list-disc pl-5 text-ink/70 dark:text-ink-dark/70">
            {list.map((e) => (
              <li key={e.title}>{e.title}</li>
            ))}
          </ul>
        )}
        {clicked && <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">onEventClick: {clicked}</p>}
      </div>
    </div>
  );
}
