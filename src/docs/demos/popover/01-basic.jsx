/**
 * title: Dasar
 * title.en: Basic
 * description: Seperti Tooltip, tetapi berupa kartu dengan title dan content. Mode hover (bawaan) cocok untuk teks saja. Isi yang bisa diklik (tautan, tombol) taruh di trigger="click": klik atau Enter membuka kartu, fokus pindah ke tautan pertama, dan Esc atau klik di luar menutupnya lalu fokus kembali ke tombol.
 * description.en: Like a Tooltip, but a card with a title and content. Hover mode (the default) suits text only. Put clickable content (links, buttons) in trigger="click": a click or Enter opens the card, focus moves to the first link, and Esc or a click outside closes it and returns focus to the button.
 */
import { Button, Popover } from '@/components';

const info = (
  <div className="space-y-1">
    <p>Kontak: Budi · 0812-0000-0000</p>
    <p>Termin bayar: 30 hari</p>
  </div>
);

const withLink = (
  <div className="space-y-1">
    {info}
    <a href="#" className="text-primary dark:text-primary-light">
      Buka halaman vendor
    </a>
  </div>
);

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Popover title="PT Alfa Jaya" content={info}>
        <Button>Arahkan kursor</Button>
      </Popover>
      <Popover title="PT Alfa Jaya" content={withLink} trigger="click" placement="bottomLeft">
        <Button type="primary">Klik</Button>
      </Popover>
    </div>
  );
}
