/**
 * title: Daftar percakapan
 * title.en: Conversation list
 * description: Tiap baris menampilkan avatar (inisial dari judul, atau URL gambar di avatar), judul, pesan terakhir, dan waktu: jam untuk hari ini, "Kemarin", nama hari dalam seminggu terakhir, atau tanggal. unread memberi angka dan judul tebal; muted membuat angkanya abu-abu; pinned menaruhnya di atas; online memberi titik hijau. Panah atas/bawah, Home, dan End berpindah baris; daftar hanya satu langkah Tab. Baris yang terbuka ditandai bilah di kiri dan judul tebal; judul panjang turun ke baris kedua.
 * description.en: Each row shows an avatar (initials of the title, or an image URL in avatar), the title, the last message and the time: the clock time today, "Yesterday", a day name within the last week, or a date. unread adds a counter and a bold title; muted greys the counter; pinned puts it on top; online adds a green dot. Arrow up/down, Home and End move between rows; the list is a single Tab stop. The open row has a bar at its left and a bold title; long titles wrap onto a second line.
 * control: showSearch = boolean on
 */
import { useState } from 'react';
import { Conversations, message } from '@/components';

const m = 6e4;
const h = 36e5;
const t = Date.now();

const items = [
  { key: 1, title: 'Rina Wati', description: 'Apakah pengiriman bisa dibagi dua tahap?', time: t - 12 * m, unread: 2, online: true },
  { key: 2, title: 'Tim gudang', description: 'Sari: Rak B kurang 3 karton.', time: t - 40 * m, unread: 5, muted: true },
  { key: 3, title: 'PR-2026-0012', description: 'Anda: Ya, masuk peralatan IT.', time: t - 29 * h, pinned: true },
  { key: 4, title: 'Budi Santoso', description: 'Tahap pertama hari Senin bisa.', time: t - 3 * 24 * h, online: true },
  { key: 5, title: 'IT Helpdesk', description: 'Tiket #4471 Anda sudah selesai.', time: t - 12 * 24 * h },
  { key: 6, title: 'Vendor diarsipkan', description: 'Percakapan ini hanya bisa dibaca.', time: t - 90 * 24 * h, disabled: true },
];

export default function Demo({ showSearch = true }) {
  const [active, setActive] = useState(1);
  return (
    <Conversations
      items={items}
      activeKey={active}
      onActiveChange={(key, item) => {
        setActive(key);
        message.info(`Membuka ${item.title}`);
      }}
      showSearch={showSearch}
      className="max-w-sm rounded-lg border border-line p-2 dark:border-line-dark"
    />
  );
}
