/**
 * title: Tarik untuk memuat ulang
 * title.en: Pull to refresh
 * description: Di HP, tarik daftar ke bawah dari posisi paling atas: panah berbalik saat jarak cukup, lepaskan untuk memuat ulang, lalu muncul tanda centang. onRefresh boleh berupa fungsi async; indikator berputar sampai ia selesai. Tombol Muat ulang di atas daftar selalu terlihat, jadi siapa pun bisa memuat ulang tanpa gerakan tarik; lastUpdated menampilkan waktu data terakhir dimuat. Bila onRefresh gagal atau melewati timeout, daftar tetap utuh, muncul pesan gagal beserta tombol Coba lagi (nyalakan kontrol gagal untuk mencoba). Di desktop tarikan mouse hanya aktif dengan prop mouse.
 * description.en: On a phone, pull the list down from the very top: the arrow turns once it is far enough, let go to refresh, then a check mark shows. onRefresh may be an async function; the indicator spins until it settles. The Refresh button above the list is always shown, so anyone can refresh without the pull gesture; lastUpdated shows when the data was last loaded. When onRefresh fails or runs past timeout, the list stays, an error shows with a Try again button (turn on the fail control to try it). On desktop a mouse pull only works with the mouse prop.
 * control: mouse = boolean on
 * control: fail = boolean
 */
import { useState } from 'react';
import { PullToRefresh, Tag, idID } from '@/components';
import { APPROVALS, Phone, rupiah } from '../swipeaction/_phone.jsx';

const INCOMING = [
  { id: 'PR-2026-004633', vendor: 'PT Oscar Baja', item: 'Material A × 20', amount: 31_500_000, sla: 'baru masuk', urgent: false },
  { id: 'PO-2026-000168', vendor: 'CV Yankee Elektrik', item: 'Material B × 200 m', amount: 28_400_000, sla: 'baru masuk', urgent: true },
  { id: 'PR-2026-004640', vendor: 'PT Charlie Stationery', item: 'Barang C × 100 rim', amount: 5_200_000, sla: 'baru masuk', urgent: false },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo({ mouse = true, fail = false }) {
  const [rows, setRows] = useState(APPROVALS.slice(0, 4));
  const [fresh, setFresh] = useState(null);
  const [updated, setUpdated] = useState(() => new Date(new Date().setHours(9, 41, 0, 0)));

  const refresh = async () => {
    await wait(1200);
    if (fail) throw new Error('Jaringan terputus');
    const next = INCOMING.find((r) => !rows.some((x) => x.id === r.id));
    if (next) {
      setRows((list) => [next, ...list]);
      setFresh(next.id);
    }
    setUpdated(new Date());
  };

  return (
    <Phone title="Persetujuan">
      <PullToRefresh
        onRefresh={refresh}
        mouse={mouse}
        className="h-full"
        lastUpdated={updated}
        locale={idID.PullToRefresh}
      >
        <ul className="divide-y divide-line border-y border-line bg-surface dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark">
          {rows.map((r) => (
            <li key={r.id} className={`flex gap-3 px-4 py-3 transition-colors duration-1000 ${fresh === r.id ? 'bg-primary/[0.07]' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{r.id}</span>
                  {fresh === r.id && <Tag color="processing">Baru</Tag>}
                  {r.urgent && <Tag color="error">Mendesak</Tag>}
                </div>
                <p className="truncate text-sm text-ink/70 dark:text-ink-dark/70">{r.item}</p>
                <p className="truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.vendor}</p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{rupiah(r.amount)}</span>
            </li>
          ))}
        </ul>
        <p className="px-4 py-6 text-center text-xs text-ink/65 dark:text-ink-dark/65">Tidak ada dokumen lain</p>
      </PullToRefresh>
    </Phone>
  );
}
