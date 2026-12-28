/**
 * title: Bintang dan spotlight
 * title.en: Stars and spotlight
 * description: stars menaburkan bintang kecil yang berkelip bergantian saat animated; posisinya tetap, jadi tampilan server dan browser sama. fade center menjaga bagian tengah di belakang teks tetap bersih. Background bisa ditumpuk: di sini spotlight berwarna di dalam latar bintang, untuk panel gelap seperti halaman tutup buku atau pengumuman. Karena bergerak terus, tombol Jeda gerakan menghentikan kedua lapisan lewat paused.
 * description.en: stars scatters small stars that twinkle in turn when animated; their places are fixed, so the server and the browser show the same. fade center keeps the middle behind the text clear. Backgrounds can be stacked: here a colored spotlight inside a star background, for a dark panel such as a year-end closing page or an announcement. Since it keeps moving, the Pause motion button holds both layers through paused.
 * control: animated = boolean on
 */
import { useState } from 'react';
import { Background, Button, CirclePauseIcon } from '@/components';

export default function Demo({ animated = true }) {
  const [paused, setPaused] = useState(false);
  return (
    <Background variant="stars" colors={['#fff']} fade="center" animated={animated} paused={paused} className="rounded-lg bg-[#0b1220] text-white print:text-ink">
      <Background variant="spotlight" colors={['purple', '#22d3ee']} animated={animated} paused={paused} opacity={0.6}>
        {animated && (
          <div className="absolute top-3 right-3 print:hidden">
            <Button size="small" icon={<CirclePauseIcon />} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
              Jeda gerakan
            </Button>
          </div>
        )}
        <div className="flex min-h-72 flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-xs font-semibold tracking-wide text-white/85 uppercase print:text-ink">Tutup buku 2026</p>
          <h3 className="text-2xl font-semibold">Semua transaksi Desember sudah diposting</h3>
          <p className="max-w-md text-sm text-white/85 print:text-ink">Laporan akhir tahun siap ditinjau oleh bagian keuangan.</p>
          <Button type="primary">Lihat laporan</Button>
        </div>
      </Background>
    </Background>
  );
}
