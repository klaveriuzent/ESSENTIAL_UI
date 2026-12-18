/**
 * title: Tandai tanggal dan atur tampilan
 * title.en: Mark dates and style the parts
 * description: cellRender mengatur isi tiap tanggal di kalender, misalnya titik merah untuk hari libur dan titik kuning untuk batas waktu pengiriman. Fungsi ini menerima tanggal 'YYYY-MM-DD' dan info { date, today, selected, disabled }. renderExtraFooter menambah keterangan di bawah kalender. classNames dan styles mengatur bagian (root, input, suffix, clear, popup, header, body, weekday, cell, extra, footer); classNames.popup sampai ke panel yang terbuka. RangePicker memakai cara yang sama, dengan bagian tambahan presets, preset, panel, dan separator.
 * description.en: cellRender sets each day's content in the calendar, e.g. a red dot for holidays and a yellow one for delivery deadlines. It receives the date as 'YYYY-MM-DD' and info { date, today, selected, disabled }. renderExtraFooter adds a note under the calendar. classNames and styles style the parts (root, input, suffix, clear, popup, header, body, weekday, cell, extra, footer); classNames.popup reaches the open panel. RangePicker works the same way, with the extra parts presets, preset, panel and separator.
 */
import { useState } from 'react';
import { DatePicker } from '@/components';

const { RangePicker } = DatePicker;

const pad = (n) => String(n).padStart(2, '0');
const month = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
})();
// a few days of the current month, so the marks are visible right away
const holidays = new Set([`${month}-01`, `${month}-17`]);
const deadlines = new Set([`${month}-10`, `${month}-24`]);

const mark = (iso, { date, selected }) => {
  const dot = holidays.has(iso) ? 'bg-danger' : deadlines.has(iso) ? 'bg-warning' : null;
  return (
    <span className={holidays.has(iso) && !selected ? 'text-danger' : undefined}>
      {date.getDate()}
      {dot && <span className={`absolute top-0.5 right-0.5 size-1.5 rounded-full ${dot}`} />}
    </span>
  );
};

const legend = () => (
  <span className="flex gap-3 text-xs text-ink/65 dark:text-ink-dark/65">
    <span className="flex items-center gap-1">
      <span className="size-1.5 rounded-full bg-danger" /> Hari libur
    </span>
    <span className="flex items-center gap-1">
      <span className="size-1.5 rounded-full bg-warning" /> Batas kirim
    </span>
  </span>
);

export default function Demo() {
  const [date, setDate] = useState(null);
  const [range, setRange] = useState(null);
  return (
    <div className="grid max-w-md grid-cols-1 gap-4">
      <DatePicker
        aria-label="Tanggal kirim"
        value={date}
        onChange={setDate}
        cellRender={mark}
        renderExtraFooter={legend}
        className="rounded-full"
        classNames={{ input: 'font-mono', popup: 'rounded-xl', header: 'bg-page dark:bg-page-dark rounded-t-xl' }}
      />
      <RangePicker
        aria-label="Periode"
        value={range}
        onChange={setRange}
        presets={['thisWeek', 'thisMonth']}
        cellRender={mark}
        renderExtraFooter={legend}
        classNames={{ separator: 'text-primary', preset: 'text-xs' }}
      />
    </div>
  );
}
