/**
 * title: Aksi baris, hapus dengan Urungkan, memuat, dan galat
 * title.en: Row actions, delete with Undo, loading and errors
 * description: actions memberi tiap baris tombol "Lainnya" yang selalu terlihat, di samping tombol baris (bukan di dalamnya), sehingga bisa dicapai dengan Tab tanpa hover. onDelete menambah "Hapus" di paling bawah menu: baris langsung hilang, bilah "Urungkan" muncul selama undoDuration, dan fokus pindah ke baris berikutnya. onDelete baru dipanggil saat waktunya habis. loading menampilkan baris kerangka; error dengan onRetry menampilkan pesan dan tombol "Muat ulang". Kotak cari tanpa hasil menyebut kata yang dicari dan memberi tombol "Hapus pencarian".
 * description.en: actions gives each row an always visible "more" button beside the row button (not inside it), so it can be reached with Tab without hovering. onDelete adds "Delete" at the bottom of the menu: the row goes at once, an "Undo" bar shows for undoDuration, and focus moves to the next row. onDelete is only called once that time is up. loading shows placeholder rows; error with onRetry shows a message and a "Reload" button. A search without matches names the search text and offers a "Clear search" button.
 * control: state = list* | loading | error
 */
import { useState } from 'react';
import { Conversations, message } from '@/components';

const m = 6e4;
const h = 36e5;
const t = Date.now();

const start = [
  { key: 1, title: 'Rina Wati', description: 'Penawaran sudah saya lampirkan.', time: t - 8 * m, unread: 1, online: true },
  { key: 2, title: 'Tim pembelian', description: 'Dedi: PR minggu ini sudah disetujui.', time: t - 2 * h, pinned: true },
  { key: 3, title: 'Budi Santoso', description: 'Baik, saya cek dulu stoknya.', time: t - 26 * h },
  { key: 4, title: 'Gudang Cabang Timur — penerimaan barang dan retur bulanan', description: 'Laporan retur sudah dikirim.', time: t - 4 * 24 * h },
];

export default function Demo({ state = 'list' }) {
  const [items, setItems] = useState(start);
  const [active, setActive] = useState(1);
  const update = (key, patch) => setItems((list) => list.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  return (
    <Conversations
      title="Percakapan"
      showSearch
      items={state === 'list' ? items : []}
      loading={state === 'loading'}
      error={state === 'error'}
      onRetry={() => message.info('Memuat ulang percakapan')}
      activeKey={active}
      onActiveChange={(key) => {
        setActive(key);
        update(key, { unread: 0 });
      }}
      actions={(it) => [
        { key: 'pin', label: it.pinned ? 'Lepas sematan' : 'Sematkan' },
        { key: 'read', label: 'Tandai sudah dibaca', disabled: !it.unread },
      ]}
      onAction={(key, it) => (key === 'pin' ? update(it.key, { pinned: !it.pinned }) : update(it.key, { unread: 0 }))}
      onDelete={(it) => setItems((list) => list.filter((x) => x.key !== it.key))}
      className="h-96 max-w-sm rounded-lg border border-line p-2 dark:border-line-dark"
    />
  );
}
