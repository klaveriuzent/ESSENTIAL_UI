/**
 * title: Nama, status, dan pengumuman
 * title.en: Name, status, and announcements
 * description: Pembaca layar membaca nama progres (aria-label, atau aria-labelledby ke judul yang tampil; tanpa keduanya dipakai nama bawaan "Progres"), lalu angka dan statusnya, mis. "70%, Gagal". valueText mengganti teks yang dibaca. announce mengumumkan 25/50/75% dan "Selesai" atau "Gagal" satu kali dengan sopan. percent={null} dipakai saat jumlahnya belum diketahui: tampil "Memuat…" tanpa angka.
 * description.en: Screen readers read the name of the progress (aria-label, or aria-labelledby pointing at a visible heading; without both the built-in "Progress" is used), then the number and status, e.g. "70%, Failed". valueText replaces the text read out. announce politely announces 25/50/75% and "Done" or "Failed" once. percent={null} is for when the amount is not known yet: it shows "Loading…" without a number.
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Progress } from '@/components';

export default function Demo() {
  const [percent, setPercent] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  const start = () => {
    clearInterval(timer.current);
    setPercent(0);
    setRunning(true);
    timer.current = setInterval(() => {
      setPercent((p) => {
        const next = Math.min(100, p + 5);
        if (next >= 100) {
          clearInterval(timer.current);
          setRunning(false);
        }
        return next;
      });
    }, 300);
  };

  return (
    <div className="max-w-md space-y-4">
      <div className="space-y-1">
        <div id="progress-upload-title" className="text-sm font-medium">
          Unggah laporan_bulanan.pdf
        </div>
        <Progress aria-labelledby="progress-upload-title" percent={percent} announce />
        <Button size="small" onClick={start} disabled={running}>
          {running ? 'Mengunggah…' : 'Mulai unggah'}
        </Button>
      </div>
      <Progress aria-label="Impor pemasok" percent={60} steps={5} valueText="3 dari 5 berkas" />
      <Progress aria-label="Menyiapkan ekspor" percent={null} />
    </div>
  );
}
