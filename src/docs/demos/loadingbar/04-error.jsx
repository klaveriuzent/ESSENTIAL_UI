/**
 * title: Gagal dimuat dan terlalu lama
 * title.en: Failed and slow loads
 * description: Bila muat gagal, berikan status="error": garis menjadi merah, tetap tampil sekitar 2 detik (tidak memudar seperti sukses), dan pembaca layar mendengar "Gagal memuat". Garis merah saja tidak cukup, jadi selalu tampilkan juga pesan galat di halaman dengan tombol untuk mencoba lagi. Bila muat lewat timeout, garis berwarna peringatan dan onTimeout dipanggil; di sini timeout dipersingkat menjadi 3 detik.
 * description.en: When a load fails, pass status="error": the line turns red, stays about 2 seconds (no fade like a success), and screen readers hear "Failed to load". A red line alone is not enough, so always show the error message on the page too, with a button to try again. When a load runs past timeout, the line turns to the warning color and onTimeout runs; here the timeout is cut to 3 seconds.
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, LoadingBar, Space } from '@/components';

export default function Demo() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('normal');
  const [notice, setNotice] = useState(null);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  // stands in for a real request: ends well, fails, or takes long
  const load = (outcome) => {
    clearTimeout(timer.current);
    setStatus('normal');
    setNotice(null);
    setLoading(true);
    timer.current = setTimeout(
      () => {
        setLoading(false);
        if (outcome === 'fail') {
          setStatus('error');
          setNotice('error');
        } else setNotice(null);
      },
      outcome === 'slow' ? 5000 : 1200
    );
  };

  return (
    <div className="relative flex flex-col gap-4 rounded-md border border-line p-6 pt-8 dark:border-line-dark">
      <LoadingBar loading={loading} status={status} fixed={false} timeout={3000} onTimeout={() => setNotice('slow')} />
      <Space wrap>
        <Button onClick={() => load('ok')} disabled={loading}>
          Muat berhasil
        </Button>
        <Button onClick={() => load('fail')} disabled={loading}>
          Muat gagal
        </Button>
        <Button onClick={() => load('slow')} disabled={loading}>
          Muat lama
        </Button>
      </Space>
      {notice === 'error' && (
        <Alert
          type="error"
          showIcon
          message="Daftar stok gagal dimuat"
          description="Koneksi ke server terputus. Periksa jaringan, lalu coba lagi."
          action={
            <Button size="small" onClick={() => load('ok')}>
              Coba lagi
            </Button>
          }
        />
      )}
      {notice === 'slow' && loading && <Alert type="warning" showIcon message="Masih memuat daftar stok. Ini lebih lama dari biasanya." />}
    </div>
  );
}
