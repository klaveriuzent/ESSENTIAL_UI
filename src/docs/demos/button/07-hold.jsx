/**
 * title: Tekan tahan
 * title.en: Press and hold
 * description: hold membuat onClick baru jalan setelah tombol ditahan sampai penuh, untuk aksi yang sulit dibatalkan seperti menghapus atau mengirim persetujuan. hold={1000} cukup untuk durasinya saja; objek mengatur semuanya: duration (ms), direction (arah isian: right, left, up, down, center), color (warna isian), release (saat dilepas sebelum penuh: reset kembali kosong, pause berhenti dan bisa dilanjutkan, drain turun perlahan), holdingText (teks selama ditahan, dengan {percent} dan {seconds}, atau fungsi), vibrate (getar singkat di HP saat selesai), serta onStart, onCancel(percent), dan onProgress(percent). Bisa dengan mouse, sentuhan, atau menahan Enter / Spasi. Pembaca layar membacakan petunjuknya; pengguna pembaca layar yang tidak bisa menahan cukup mengaktifkan tombol dua kali dalam 5 detik (di HP: ketuk dua kali lalu tahan), dan hasilnya diumumkan. Coba ubah pengaturannya di atas, lalu lihat catatan event di bawah tombol.
 * description.en: hold runs onClick only after the button is held until it is full, for actions that are hard to undo such as deleting or sending an approval. hold={1000} sets just the duration; an object sets everything: duration (ms), direction (which way the fill grows: right, left, up, down, center), color (fill color), release (letting go early: reset runs back to empty, pause stays and can be continued, drain runs back slowly), holdingText (text while held, with {percent} and {seconds}, or a function), vibrate (a short vibration on phones when done), and onStart, onCancel(percent) and onProgress(percent). Works with the mouse, touch, or holding Enter / Space. Screen readers read a hint; screen reader users who cannot hold activate the button twice within 5 seconds (on phones: double-tap and hold), and the result is announced. Change the settings above, then watch the event log under the buttons.
 * control: duration = 600 | 1000* | 1500 | 2500
 * control: direction = right* | left | up | down | center
 * control: release = reset* | pause | drain
 * control: holdingText = boolean on
 * control: vibrate = boolean on
 */
import { useState } from 'react';
import { Button, SendIcon, Trash2Icon } from '@/components';

export default function Demo({ duration = '1000', direction = 'right', release = 'reset', holdingText = true, vibrate = true }) {
  const [log, setLog] = useState([]);
  const add = (line) => setLog((l) => [line, ...l].slice(0, 4));

  const hold = {
    duration: Number(duration),
    direction,
    release,
    vibrate,
    onStart: () => add('onStart'),
    onCancel: (percent) => add(`onCancel: dilepas di ${percent}%`),
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button danger icon={<Trash2Icon />} hold={{ ...hold, holdingText: holdingText ? 'Tahan… {seconds} dtk' : undefined }} onClick={() => add('onClick: draft dihapus')}>
          Tahan untuk hapus
        </Button>
        <Button
          type="primary"
          icon={<SendIcon />}
          hold={{ ...hold, color: 'rgb(255 255 255 / 0.35)', holdingText: holdingText ? ({ percent }) => `Mengirim ${percent}%` : undefined }}
          onClick={() => add('onClick: persetujuan dikirim')}
        >
          Tahan untuk kirim
        </Button>
        <Button shape="circle" danger icon={<Trash2Icon />} hold={hold} aria-label="Tahan untuk hapus" onClick={() => add('onClick: dihapus (tombol bulat)')} />
      </div>
      <ul className="min-h-24 space-y-0.5 text-sm text-ink/65 dark:text-ink-dark/65" aria-live="polite">
        {log.length ? log.map((line, i) => <li key={log.length - i}>{line}</li>) : <li>Tahan salah satu tombol.</li>}
      </ul>
    </div>
  );
}
