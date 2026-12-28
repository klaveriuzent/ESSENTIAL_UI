/**
 * title: Dasar
 * title.en: Basic
 * description: Tombol bulat yang melayang di pojok kanan bawah layar, untuk aksi yang selalu dibutuhkan (mis. buat PR baru, bantuan). type="primary" memberi warna tema, tooltip memberi keterangan saat disorot, shape="square" dengan description menampilkan teks kecil di bawah ikon, dan badge memberi angka atau titik. Di contoh ini position="absolute" agar tombol menempel di kotak contoh, bukan di jendela; geser letaknya lewat style (right / bottom). Setiap tombol perlu nama untuk pembaca layar: tooltip, description, atau aria-label berupa teks (tanpa itu muncul peringatan di mode pengembangan). Tombol yang menempel di layar bisa menutupi elemen yang sedang difokus di bagian bawah halaman: beri ruang dengan html { scroll-padding-bottom: 96px } (setinggi tombol ditambah jaraknya).
 * description.en: A round button floating at the bottom right of the screen, for an action that is always needed (e.g. new request, help). type="primary" uses the theme color, tooltip explains it on hover, shape="square" with description shows small text under the icon, and badge adds a number or dot. Here position="absolute" pins the buttons to the example box instead of the window; move them with style (right / bottom). Every button needs a name for screen readers: a text tooltip, description or aria-label (without one a warning shows in development). A button pinned to the screen can cover the focused element near the bottom of the page: leave room with html { scroll-padding-bottom: 96px } (the button's height plus its gap).
 */
import { BellIcon, FloatButton, InfoIcon, MessageSquareIcon, PlusIcon } from '@/components';
import { FakePage } from './_page.jsx';

export default function Demo() {
  return (
    <FakePage>
      <FloatButton position="absolute" style={{ right: 24, bottom: 24 }} type="primary" icon={<PlusIcon />} tooltip="Buat PR baru" />
      <FloatButton position="absolute" style={{ right: 80, bottom: 24 }} icon={<InfoIcon />} tooltip="Bantuan" />
      <FloatButton position="absolute" style={{ right: 136, bottom: 24 }} icon={<BellIcon />} badge={{ count: 5 }} tooltip="Notifikasi" />
      <FloatButton position="absolute" style={{ right: 192, bottom: 24 }} shape="square" icon={<MessageSquareIcon />} description="Chat" badge={{ dot: true }} />
    </FakePage>
  );
}
