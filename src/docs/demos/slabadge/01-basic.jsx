/**
 * title: Sisa waktu dan keadaannya
 * title.en: Time left and its state
 * description: SlaBadge menghitung mundur sendiri ke deadline. Biru selama masih aman, kuning dengan ikon jam pasir dan teks "Hampir habis" saat mendekati batas (warnAt: bagian waktu yang sudah terpakai, bawaan 75%; atau warnBefore dalam ms), merah saat terlewat. Dengan doneAt tampil hasilnya (selesai lebih cepat / terlambat) dan hitungan berhenti. variant tag (bawaan), text, atau bar yang menunjukkan bagian waktu yang sudah terpakai (perlu start). Arahkan kursor untuk melihat tanggal deadline; pembaca layar mendengarnya bersama sisa waktu dalam kata lengkap.
 * description.en: SlaBadge counts down to a deadline by itself. Blue while there is time, yellow with an hourglass and "Almost due" text when the deadline is near (warnAt: the share of time used, default 75%; or warnBefore in ms), red once it has passed. With doneAt it shows how it ended (early / late) and stops counting. variant tag (default), text, or bar, which shows the share of time used (needs start). Hover to see the deadline date; screen readers hear it with the time left in full words.
 * control: variant = tag* | text | bar
 */
import { SlaBadge } from '@/components';

const h = 36e5;
const now = Date.now();

const rows = [
  { key: 'PR-0141', title: 'Approve: safety helmets', start: now - 4 * h, deadline: now + 20 * h },
  { key: 'PR-0138', title: 'Approve: hydraulic oil', start: now - 20 * h, deadline: now + 2 * h + 15 * 6e4 },
  { key: 'PR-0135', title: 'Vendor reply: steel pipe', start: now - 50 * h, deadline: now + 25 * 6e4 },
  { key: 'PR-0129', title: 'Approve: office chairs', start: now - 30 * h, deadline: now - 3 * h - 20 * 6e4 },
  { key: 'PR-0120', title: 'Approve: cable tray', start: now - 60 * h, deadline: now - 12 * h, doneAt: now - 17 * h },
  { key: 'PR-0117', title: 'Approve: printer toner', start: now - 80 * h, deadline: now - 30 * h, doneAt: now - 26 * h },
];

export default function Demo({ variant = 'tag' }) {
  return (
    <ul className="divide-y divide-line rounded-md border border-line dark:divide-line-dark dark:border-line-dark">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="min-w-0">
            <div className="text-sm font-medium">{r.title}</div>
            <div className="text-xs text-ink/65 dark:text-ink-dark/65">{r.key}</div>
          </div>
          <SlaBadge variant={variant} start={r.start} deadline={r.deadline} doneAt={r.doneAt} className={variant === 'bar' ? 'w-56' : undefined} />
        </li>
      ))}
    </ul>
  );
}
