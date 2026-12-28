/**
 * title: Memuat, galat, dan notifikasi baru
 * title.en: Loading, error and new notifications
 * description: loading menampilkan baris kerangka selama data belum datang (bukan teks "Belum ada notifikasi"); error menampilkan pesan galat, dan onRetry menambah tombol "Coba lagi". Saat jumlah belum dibaca naik, pembaca layar mengumumkannya sekali ("1 notifikasi baru") tanpa memindahkan fokus. Nama lonceng ikut menyebut jumlahnya ("Notifikasi, 2 belum dibaca"). Setelah "Tandai semua sudah dibaca", tombol Urungkan mengembalikan notifikasi yang baru ditandai; bila status baca disimpan di data Anda (onRead), berikan onUnread.
 * description.en: loading shows skeleton rows while the data is not there yet (not the "No notifications yet" text); error shows an error message, and onRetry adds a "Try again" button. When the unread count rises, screen readers announce it once ("1 new notification") without moving focus. The bell's name says the count too ("Notifications, 2 unread"). After "Mark all as read", the Undo button brings back the ones just marked; when read state lives in your data (onRead), pass onUnread.
 */
import { useEffect, useRef, useState } from 'react';
import { Button, NotificationCenter, Space } from '@/components';

const m = 6e4;

export default function Demo() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const timer = useRef();
  const next = useRef(3);

  const load = (fail) => {
    setError(false);
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(false);
      if (fail) setError(true);
      else
        setItems([
          { key: 1, type: 'warning', title: 'PR-0138 mendekati batas SLA', description: 'Persetujuan toner printer jatuh tempo 2 jam lagi.', time: Date.now() - 12 * m },
          { key: 2, type: 'success', title: 'PO-2026-0057 disetujui', description: 'Kursi kantor siap dikirim.', time: Date.now() - 50 * m, read: true },
        ]);
    }, 1500);
  };
  useEffect(() => {
    load(false);
    return () => clearTimeout(timer.current);
  }, []);

  // read state lives here, so onRead and onUnread both update the data
  const setRead = (keys, read) => setItems((old) => old.map((it) => (keys.includes(it.key) ? { ...it, read } : it)));
  const addOne = () => {
    const key = next.current++;
    setItems((old) => [{ key, type: 'info', title: `Penawaran baru RFQ-${20 + key}`, description: 'Pemasok mengirim penawaran helm keselamatan.', time: Date.now() }, ...old]);
  };

  return (
    <div className="space-y-3">
      <Space wrap>
        <Button size="small" onClick={addOne} disabled={loading || error}>
          Notifikasi baru masuk
        </Button>
        <Button size="small" onClick={() => load(false)}>
          Muat ulang
        </Button>
        <Button size="small" onClick={() => load(true)}>
          Muat ulang (gagal)
        </Button>
      </Space>
      <div className="flex h-14 items-center justify-between rounded-md border border-line bg-surface px-4 dark:border-line-dark dark:bg-surface-dark">
        <span className="text-sm font-semibold">Pengadaan</span>
        <NotificationCenter
          items={items}
          loading={loading}
          error={error}
          onRetry={() => load(false)}
          onRead={(keys) => setRead(keys, true)}
          onUnread={(keys) => setRead(keys, false)}
        />
      </div>
    </div>
  );
}
