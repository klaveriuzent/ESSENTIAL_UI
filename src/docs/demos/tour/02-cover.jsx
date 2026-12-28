/**
 * title: Sambutan, cover & warna
 * title.en: Welcome, cover & color
 * description: Langkah tanpa target tampil di tengah layar, cocok untuk sambutan; cover menaruh gambar di atas panel. type="primary" memberi panel warna tema, mask={false} membiarkan halaman tidak diredupkan dan tetap bisa dipakai (sorotan tetap ditandai garis, Tab bisa keluar dari panel, Esc tetap menutup). onChange memberi langkah yang aktif, onFinish dipanggil saat tombol terakhir diklik. onClose(current, reason) memberi alasan tutup: 'finish', 'skip', 'close' atau 'escape'. Pilihan "jangan tampilkan lagi" disimpan aplikasi per pengguna, mis. saat alasannya 'finish' atau 'skip'.
 * description.en: A step without a target shows in the middle of the screen, good for a welcome; cover puts a picture on top of the panel. type="primary" uses the theme color for the panel, mask={false} leaves the page undimmed and usable (the highlight keeps its outline, Tab can leave the panel, Esc still closes). onChange reports the active step, onFinish runs when the last button is clicked. onClose(current, reason) gives the reason: 'finish', 'skip', 'close' or 'escape'. A "do not show again" choice is stored by the app per user, e.g. when the reason is 'finish' or 'skip'.
 * control: type = default | primary*
 * control: mask = boolean on
 */
import { useRef, useState } from 'react';
import { Button, Tour, message } from '@/components';
import { TEAM_PHOTO } from '../image/_photos.js';

export default function Demo({ type = 'primary', mask = true }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const approve = useRef(null);
  const sla = useRef(null);

  const steps = [
    {
      title: 'Selamat datang!',
      description: 'Dua langkah singkat untuk mengenal halaman approval.',
      cover: <img src={TEAM_PHOTO} alt="" />,
    },
    { title: 'Sisa waktu SLA', description: 'Warna berubah kuning lalu merah saat batas waktu approval mendekat.', target: () => sla.current },
    { title: 'Setujui atau tolak', description: 'Penolakan wajib disertai alasan agar pemohon bisa memperbaiki PR.', target: () => approve.current },
  ];

  return (
    <div className="mx-auto grid max-w-xl gap-4">
      <div className="flex items-center justify-center gap-3">
        <Button
          type="primary"
          onClick={() => {
            setStep(0);
            setOpen(true);
          }}
        >
          Lihat panduan
        </Button>
        <span className="text-sm text-ink/65 dark:text-ink-dark/65">
          langkah {step + 1} dari {steps.length}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark">
        <div className="mr-auto">
          <p className="font-semibold">PR-2026-0311 · Laptop kerja 14"</p>
          <p className="text-sm text-ink/65 dark:text-ink-dark/65">Diajukan Rina Wulandari · Rp 124.500.000</p>
        </div>
        <span ref={sla} className="rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-warning">
          SLA 5 jam lagi
        </span>
        <span ref={approve} className="flex gap-2">
          <Button danger>Tolak</Button>
          <Button type="primary">Setujui</Button>
        </span>
      </div>
      <Tour
        key={`${type}-${mask}`}
        open={open}
        current={step}
        onChange={setStep}
        onClose={(_, reason) => {
          setOpen(false);
          if (reason === 'skip') message.info('Panduan dilewati. Buka lagi lewat tombol Lihat panduan.');
        }}
        onFinish={() => message.success('Panduan selesai')}
        steps={steps}
        type={type}
        mask={mask}
        locale={{ next: 'Lanjut', previous: 'Kembali', finish: 'Selesai', close: 'Tutup' }}
      />
    </div>
  );
}
