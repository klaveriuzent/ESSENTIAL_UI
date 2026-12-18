/**
 * title: Letak keterangan dan ringkasan
 * title.en: Placing the legend and the summary
 * description: legend mengatur keterangan kurva: position top-end (bawaan, di baris judul sebelah tombol), top (baris sendiri di atas tabel), bottom (di bawah tabel), atau overlay (kotak kecil di atas area kurva, pojoknya dipilih dengan corner); false menyembunyikannya. Klik salah satu keterangan untuk menyembunyikan atau menampilkan kurvanya, misalnya mematikan Rencana awal supaya realisasinya lebih jelas; kurva yang disembunyikan juga tidak ikut dicetak dan hilang dari tooltip, dan daftarnya bisa dikendalikan dengan hiddenCurves / onHiddenCurvesChange. summary mengatur ringkasan progres: position top atau bottom, items untuk memilih bagian yang tampil (progress, level, finish, earnedValue), dan render(info, node) untuk menggambarnya sendiri dari angkanya. Coba ubah pengaturannya di atas.
 * description.en: legend sets up the curve legend: position top-end (default, in the title bar next to the buttons), top (its own row above the table), bottom (below the table) or overlay (a small box over the curve area, its corner set by corner); false hides it. Click an entry to hide or show its curve, e.g. turn off the Original plan so the actual stands out; a hidden curve is left out of the printout and the tooltip too, and hiddenCurves / onHiddenCurvesChange control the list. summary sets up the progress summary: position top or bottom, items to pick the pieces to show (progress, level, finish, earnedValue), and render(info, node) to draw it yourself from its numbers. Change the settings above.
 * control: legend = top-end* | top | bottom | overlay | false
 * control: corner = top-start* | top-end | bottom-start | bottom-end
 * control: summary = top* | bottom | false
 * control: custom = boolean
 */
import { ConfigProvider, SCurveSchedule, idID } from '@/components';
import { baseline, items, milestones, options, today } from './_project.js';

const LEVEL = { ok: 'Wajar', warning: 'Waspada', critical: 'Kritis' };
const pct = (v) => (v === null ? '–' : `${v.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`);

// a summary drawn from its numbers: three figures instead of the line of text
function Figures({ info }) {
  const figure = (label, value, tone = '') => (
    <div className="min-w-28 rounded-md border border-line px-3 py-2 dark:border-line-dark">
      <div className="text-xs text-ink/65 dark:text-ink-dark/65">{label}</div>
      <div className={`text-lg font-semibold tabular-nums ${tone}`}>{value}</div>
    </div>
  );
  return (
    <div className="flex flex-wrap gap-3">
      {figure('Realisasi', pct(info.actual))}
      {figure('Rencana', pct(info.plan))}
      {figure(
        'Deviasi',
        `${info.gap > 0 ? '+' : ''}${pct(info.gap)}${info.level && info.level !== 'ok' ? ` · ${LEVEL[info.level]}` : ''}`,
        info.gap < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light',
      )}
      {info.finishDate && figure('Perkiraan selesai', new Date(`${info.finishDate}T00:00:00Z`).toLocaleDateString('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }))}
    </div>
  );
}

export default function Demo({ legend = 'top-end', corner = 'top-start', summary = 'top', custom = false }) {
  return (
    <ConfigProvider locale={idID}>
      <SCurveSchedule
        title="Pembangunan gudang Kebun Utara"
        items={items}
        {...options}
        today={today}
        baseline={baseline}
        milestones={milestones}
        maxHeight={480}
        legend={legend === 'false' ? false : { position: legend, corner }}
        summary={summary === 'false' ? false : { position: summary, render: custom ? (info) => <Figures info={info} /> : undefined }}
      />
    </ConfigProvider>
  );
}
