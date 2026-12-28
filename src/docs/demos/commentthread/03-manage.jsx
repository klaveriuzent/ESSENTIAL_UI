/**
 * title: Ubah, hapus, selesai, dan lampiran
 * title.en: Edit, delete, resolve, and files
 * description: Komentar milik currentUser punya tombol Ubah (onEdit) dan Hapus (onDelete). Hapus langsung menyembunyikan komentar dan menawarkan Urungkan selama undoDelay; onDelete baru dipanggil setelahnya. onResolve menambah Tandai selesai / Buka lagi pada komentar utama. maxLength menampilkan penghitung karakter, dan attachment menambah tombol lampiran (file ikut di info.files). Kirim pertama di sini sengaja gagal agar pesan "Coba lagi" terlihat.
 * description.en: The currentUser's comments get Edit (onEdit) and Delete (onDelete). Delete hides the comment at once and offers Undo for undoDelay; onDelete runs after that. onResolve adds Resolve / Reopen on top-level comments. maxLength shows a character counter, and attachment adds an attach button (the files come in info.files). The first send here fails on purpose so the "Try again" message shows.
 */
import { useRef, useState } from 'react';
import { CommentThread, message } from '@/components';

const h = 36e5;
const now = Date.now();
const start = [
  { key: 'c1', author: 'Rina Wati', content: 'Stok kertas A4 tinggal 12 rim. Perlu pesan lagi minggu ini?', time: now - 6 * h },
  { key: 'c2', author: 'Admin Demo', content: 'Ya, saya buat permintaan pembelian hari ini.', time: now - 5 * h },
];

let next = 1;

export default function Demo() {
  const [items, setItems] = useState(start);
  const tries = useRef(0);

  const update = (key, change) => setItems((list) => list.map((it) => (it.key === key ? change(it) : { ...it, replies: it.replies?.map((r) => (r.key === key ? change(r) : r)) })));

  const onSubmit = (text, { replyTo, files = [] }) =>
    new Promise((resolve, reject) => setTimeout(tries.current++ === 0 ? () => reject(new Error('offline')) : resolve, 500)).then(() => {
      const item = { key: `n${next++}`, author: 'Admin Demo', content: text, time: Date.now(), attachments: files.map((f) => ({ name: f.name, size: `${Math.ceil(f.size / 1024)} KB` })) };
      setItems((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
    });

  return (
    <CommentThread
      items={items}
      users={['Rina Wati', 'Budi Santoso']}
      currentUser="Admin Demo"
      onSubmit={onSubmit}
      onEdit={(it, text) => update(it.key, (c) => ({ ...c, content: text }))}
      onDelete={(it) => {
        setItems((list) => list.filter((c) => c.key !== it.key).map((c) => ({ ...c, replies: c.replies?.filter((r) => r.key !== it.key) })));
        message.success('Komentar dihapus');
      }}
      onResolve={(it, resolved) => update(it.key, (c) => ({ ...c, resolved }))}
      maxLength={280}
      attachment
      className="max-w-2xl"
    />
  );
}
