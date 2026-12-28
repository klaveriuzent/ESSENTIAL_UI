/**
 * title: Beberapa muat sekaligus
 * title.en: Several loads at once
 * description: useLoadingBar() menghitung muat yang berjalan: garis baru selesai setelah muat terakhir selesai, bukan saat muat pertama selesai. start() mengembalikan fungsi untuk mengakhirinya; error() menandai muat yang gagal, dan garis menampilkan galat setelah semuanya selesai.
 * description.en: useLoadingBar() counts the loads that run: the line ends only when the last load ends, not when the first one does. start() returns a function that ends it; error() marks a failed load, and the line shows the error once all of them end.
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, LoadingBar, Space, useLoadingBar } from '@/components';

const PARTS = [
  { name: 'Ringkasan', ms: 600 },
  { name: 'Grafik penjualan', ms: 1800 },
  { name: 'Daftar pesanan', ms: 3000 },
];

export default function Demo() {
  const bar = useLoadingBar();
  const [failed, setFailed] = useState(false);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const loadAll = (failOne) => {
    setFailed(false);
    PARTS.forEach((part, i) => {
      const stop = bar.start();
      timers.current.push(
        setTimeout(() => {
          if (failOne && i === 1) {
            bar.error();
            setFailed(true);
          } else stop();
        }, part.ms)
      );
    });
  };

  return (
    <div className="relative flex flex-col gap-4 rounded-md border border-line p-6 pt-8 dark:border-line-dark">
      <LoadingBar {...bar.props} fixed={false} />
      <Space wrap>
        <Button onClick={() => loadAll(false)} disabled={bar.active > 0}>
          Muat dasbor
        </Button>
        <Button onClick={() => loadAll(true)} disabled={bar.active > 0}>
          Muat dengan satu gagal
        </Button>
        <span className="text-sm text-secondary-strong dark:text-secondary-light">{bar.active > 0 ? `${bar.active} bagian masih dimuat` : 'Tidak ada yang dimuat'}</span>
      </Space>
      {failed && <Alert type="error" showIcon message="Grafik penjualan gagal dimuat. Bagian lain sudah tampil." />}
    </div>
  );
}
