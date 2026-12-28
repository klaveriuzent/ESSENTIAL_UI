/**
 * title: Daftar & detail
 * title.en: List & detail
 * description: Splitter membagi area menjadi panel dengan pembatas yang bisa diseret, atau digeser satu langkah dengan tombol panah di samping pegangan (muncul saat disorot, selalu tampil di layar sentuh). Splitter.Panel menerima defaultSize (px atau %), min, dan max; di layar sempit yang tidak muat semua min, min diperkecil supaya isi tidak terpotong. Keyboard: fokus pembatas lalu panah (Shift = langkah besar), Home/End ke batas, Enter melipat panel kiri dan Shift+Enter panel kanan. Escape saat menyeret mengembalikan ukuran; klik dua kali mengembalikan ukuran awal, klik dua kali lagi membatalkannya. onResize memberi ukuran tiap panel dalam px.
 * description.en: Splitter divides an area into panels with dividers you can drag, or move one step with the arrow buttons beside the grip (shown on hover, always on touch screens). Splitter.Panel takes defaultSize (px or %), min, and max; on a narrow screen where the minimums do not fit, they are scaled down so nothing is cut off. Keyboard: focus a divider, then the arrows (Shift = bigger steps), Home / End to the limits, Enter folds the left panel and Shift+Enter the right one. Escape while dragging puts the sizes back; a double-click restores the starting sizes, and a second double-click undoes that. onResize reports each panel's size in px.
 */
import { useState } from 'react';
import { Splitter, Tag } from '@/components';

const PRS = [
  { no: 'PR-2026-0311', item: 'Laptop kerja 14"', qty: 10, status: 'Menunggu approval', color: 'warning' },
  { no: 'PR-2026-0312', item: 'Helm safety kelas E', qty: 120, status: 'Disetujui', color: 'success' },
  { no: 'PR-2026-0313', item: 'Printer laser A4', qty: 3, status: 'Draf', color: 'default' },
  { no: 'PR-2026-0314', item: 'Paket ATK kantor', qty: 40, status: 'Ditolak', color: 'error' },
];

export default function Demo() {
  const [active, setActive] = useState(PRS[0]);
  const [sizes, setSizes] = useState(null);

  return (
    <div className="mx-auto grid max-w-3xl gap-2">
      <Splitter onResize={setSizes} className="h-80 rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
        <Splitter.Panel defaultSize="38%" min={200} max="60%" collapsible>
          <ul className="divide-y divide-line dark:divide-line-dark">
            {PRS.map((pr) => (
              <li key={pr.no}>
                <button
                  type="button"
                  onClick={() => setActive(pr)}
                  className={`block w-full cursor-pointer px-4 py-3 text-left transition-colors ${pr.no === active.no ? 'bg-primary/10' : 'hover:bg-black/[0.03] dark:hover:bg-white/5'}`}
                >
                  <span className="block text-sm font-medium">{pr.no}</span>
                  <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{pr.item}</span>
                </button>
              </li>
            ))}
          </ul>
        </Splitter.Panel>
        <Splitter.Panel min={260}>
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold">{active.no}</h3>
              <Tag color={active.color}>{active.status}</Tag>
            </div>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-ink/65 dark:text-ink-dark/65">Barang</dt>
              <dd>{active.item}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Qty</dt>
              <dd>{active.qty} unit</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Pemohon</dt>
              <dd>Rina Wulandari · Divisi IT</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Dibutuhkan</dt>
              <dd>15 Januari 2027</dd>
            </dl>
          </div>
        </Splitter.Panel>
      </Splitter>
      <p className="text-xs text-ink/65 dark:text-ink-dark/65">{sizes ? `Ukuran panel: ${sizes.map((s) => `${Math.round(s)}px`).join(' · ')}` : 'Seret pembatas untuk melihat ukurannya.'}</p>
    </div>
  );
}
