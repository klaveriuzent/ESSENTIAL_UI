/**
 * title: Dasar
 * title.en: Basic
 * description: Setiap level punya approver, status, waktu, dan catatan. Lencana kecil di avatar menunjukkan keputusannya, dan garis berubah hijau setelah level yang disetujui. Status yang tidak diisi dihitung otomatis: di contoh "Berjalan", hanya dua level pertama yang diberi status, sehingga level berikutnya otomatis menunggu. Waktu berupa Date atau teks ISO diformat sesuai bahasa; waitingSince menampilkan lama menunggu; approver.onBehalfOf untuk delegasi ("a.n."). Setelah ditolak, level berikutnya "Dihentikan". orientation="horizontal" untuk ringkasan di atas halaman detail; di layar sempit otomatis tersusun vertikal.
 * description.en: Each level has an approver, a status, a time, and a note. A small badge on the avatar shows the decision, and the line turns green after an approved level. Missing statuses are worked out: in the "in progress" case only the first two levels have a status, so the next one is waiting automatically. A Date or ISO time is formatted in the locale language; waitingSince shows how long a level waits; approver.onBehalfOf for a delegate. After a rejection the next levels are "Stopped". orientation="horizontal" for a summary at the top of a detail page; on narrow screens it stacks vertically.
 * control: scenario = progress* | revision | rejected | done
 * control: orientation = vertical* | horizontal
 */
import { ApprovalFlow } from '@/components';

const people = {
  spv: { name: 'Budi Santoso', description: 'Gudang' },
  mgr: { name: 'Sari Dewi', description: 'Pembelian' },
  fin: { name: 'Andi Pratama', description: 'Keuangan' },
  dir: { name: 'Rina Wijaya', description: 'Operasional' },
};

// the pending level has waited 2 days
const since = new Date(Date.now() - 2 * 864e5 - 3 * 36e5);

const scenarios = {
  progress: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '2026-11-11T09:12', comment: 'Dibutuhkan untuk lini 2 sebelum audit.' },
    { title: 'Manajer pembelian', approver: { ...people.mgr, name: 'Hendra Wijaya', onBehalfOf: 'Sari Dewi' }, status: 'approved', time: '2026-11-11T14:30' },
    { title: 'Keuangan', approver: people.fin, waitingSince: since },
    { title: 'Direktur', approver: people.dir },
  ],
  revision: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '2026-11-11T09:12' },
    { title: 'Manajer pembelian', approver: people.mgr, status: 'revision', time: '2026-11-11T15:02', comment: 'Harga 12% di atas PO terakhir. Mohon minta penawaran kedua.' },
    { title: 'Keuangan', approver: people.fin },
    { title: 'Direktur', approver: people.dir },
  ],
  rejected: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '2026-11-11T09:12' },
    {
      title: 'Manajer pembelian',
      approver: people.mgr,
      status: 'rejected',
      time: '2026-11-11T15:02',
      comment: 'Barang yang sama masih ada 40 unit di gudang cabang. Ajukan mutasi stok dulu sebelum membeli baru.',
    },
    { title: 'Keuangan', approver: people.fin },
    { title: 'Direktur', approver: people.dir },
  ],
  done: [
    { title: 'Supervisor', approver: people.spv, status: 'approved', time: '2026-11-11T09:12' },
    { title: 'Manajer pembelian', approver: people.mgr, status: 'approved', time: '2026-11-11T14:30' },
    { title: 'Keuangan', approver: people.fin, status: 'approved', time: '2026-11-12T10:05', comment: 'Masih dalam anggaran.' },
    { title: 'Direktur', approver: people.dir, status: 'skipped', time: '2026-11-12T10:05', comment: 'Di bawah Rp 25 jt: tidak perlu persetujuan direktur.' },
  ],
};

export default function Demo({ scenario = 'progress', orientation = 'vertical' }) {
  return <ApprovalFlow items={scenarios[scenario]} orientation={orientation} className={orientation === 'vertical' ? 'max-w-xl' : undefined} />;
}
