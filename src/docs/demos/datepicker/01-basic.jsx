/**
 * title: Dasar dan jenis picker
 * title.en: Basic and picker types
 * description: picker date (default) dan month punya panel kalender sendiri. Tanggal tampil sesuai locale (id_ID: 25/12/2026) dan bisa diketik longgar (25-12-26, 25.12.2026, 2026-12-25) atau dipilih dengan panah, Home/End, PageUp/PageDown, dan Enter. Nilainya tetap teks 'YYYY-MM-DD'. picker week, time, dan showTime memakai input bawaan browser. min/max membatasi tanggal; ketikan di luar batas mendapat pesan yang menyebut batasnya.
 * description.en: The date (default) and month pickers have their own calendar panel. Dates show in the locale's format (id_ID: 25/12/2026) and can be typed loosely (25-12-26, 25.12.2026, 2026-12-25) or picked with arrows, Home/End, PageUp/PageDown, and Enter. The value stays a 'YYYY-MM-DD' string. The week and time pickers and showTime use the browser's input. min/max limit the dates; typing outside them gets a message that names the limit.
 */
import { useState } from 'react';
import { DatePicker } from '@/components';

export default function Demo() {
  const [date, setDate] = useState('2026-11-30');

  return (
    <div className="grid max-w-xs gap-3">
      <DatePicker value={date} onChange={setDate} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(date)}</p>
      <DatePicker picker="month" defaultValue="2026-11" />
      <DatePicker picker="week" />
      <DatePicker picker="time" defaultValue="08:30" />
      <DatePicker showTime defaultValue="2026-11-30T14:00" />
      <DatePicker min="2026-11-01" max="2026-12-31" placeholder="Hanya Nov - Des 2026" />
    </div>
  );
}
