/**
 * title: Dasar
 * title.en: Basic
 * description: Tour menunjuk bagian halaman satu per satu. Setiap langkah punya target (ref, elemen, atau fungsi), title, dan description. Bagian lain diredupkan dan sorotannya bergeser halus antar langkah; panel otomatis pindah sisi bila tidak muat. Pakai tombol, panah kiri/kanan, Lewati, atau Esc untuk menutup; selama halaman diredupkan fokus tetap di panel, lalu kembali ke tombol pembuka setelah selesai. Hitungan "Langkah 2 dari 4" ikut dibacakan pembaca layar.
 * description.en: Tour points at parts of the page one by one. Each step has a target (ref, element, or function), title, and description. The rest is dimmed and the highlight glides between steps; the panel switches sides when it does not fit. Use the buttons, the left / right arrows, Skip, or Esc to close; while the page is dimmed focus stays in the panel, and it returns to the opening button afterwards. The "Step 2 of 4" count is read out by screen readers.
 */
import { useRef, useState } from 'react';
import { Button, FilterIcon, Input, PlusIcon, Tour } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const create = useRef(null);
  const search = useRef(null);
  const filter = useRef(null);
  const list = useRef(null);

  const steps = [
    { title: 'Buat PR baru', description: 'Mulai permintaan pembelian dari sini. Draf tersimpan otomatis setiap 30 detik.', target: () => create.current },
    { title: 'Cari dokumen', description: 'Ketik nomor PR, nama barang, atau nama pemohon.', target: () => search.current },
    { title: 'Saring daftar', description: 'Tampilkan hanya PR dengan status atau divisi tertentu.', target: () => filter.current, placement: 'left' },
    { title: 'Daftar PR Anda', description: 'Klik baris untuk melihat detail, riwayat approval, dan lampiran.', target: () => list.current, placement: 'top' },
  ];

  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <div className="flex justify-center">
        <Button type="primary" onClick={() => setOpen(true)}>
          Mulai tur
        </Button>
      </div>

      <div className="rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-semibold">Purchase Request</h3>
          <span ref={search} className="inline-block w-48">
            <Input.Search placeholder="Cari PR..." />
          </span>
          <span ref={filter} className="inline-flex">
            <Button icon={<FilterIcon />}>Filter</Button>
          </span>
          <span ref={create} className="inline-flex">
            <Button type="primary" icon={<PlusIcon />}>
              PR baru
            </Button>
          </span>
        </div>
        <ul ref={list} className="mt-4 divide-y divide-line rounded-md border border-line text-sm dark:divide-line-dark dark:border-line-dark">
          {[
            ['PR-2026-0311', 'Laptop kerja 14"', 'Menunggu approval'],
            ['PR-2026-0312', 'Helm safety kelas E', 'Disetujui'],
            ['PR-2026-0313', 'Printer laser A4', 'Draf'],
          ].map(([no, item, status]) => (
            <li key={no} className="flex items-center gap-3 px-3 py-2">
              <span className="font-medium">{no}</span>
              <span className="text-ink/65 dark:text-ink-dark/65">{item}</span>
              <span className="ml-auto text-xs text-ink/65 dark:text-ink-dark/65">{status}</span>
            </li>
          ))}
        </ul>
      </div>

      <Tour open={open} onClose={() => setOpen(false)} steps={steps} locale={{ next: 'Lanjut', previous: 'Kembali', finish: 'Selesai', close: 'Tutup' }} />
    </div>
  );
}
