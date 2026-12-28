/**
 * title: Bisa ditutup, aksi, dan banner
 * title.en: Closable, action, and banner
 * description: closable menampilkan tombol × (kotak menyusut halus saat ditutup, lalu fokus pindah ke elemen berikutnya). Pakai × hanya untuk pesan yang boleh diabaikan; galat atau peringatan yang masih berlaku tetap tampil tanpa × sampai masalahnya selesai. Alert tidak mengingat bahwa ia sudah ditutup: simpan statusnya di aplikasi lewat onClose (di sini localStorage) agar banner tidak muncul lagi setelah halaman dimuat ulang. action menaruh tombol di kanan (di layar sempit turun ke bawah teks).
 * description.en: closable shows a × button (the box shrinks smoothly when closed, then the focus moves to the next element). Use × only for messages that may be ignored; an error or warning that still applies stays without × until the problem is solved. Alert does not remember that it was closed: store that in the app through onClose (here localStorage) so the banner does not come back after a reload. action puts a button on the right (on narrow screens it moves under the text).
 */
import { useEffect, useState } from 'react';
import { Alert, Button } from '@/components';

const KEY = 'demo-alert-maintenance-closed';

export default function Demo() {
  // read after mount: there is no localStorage while rendering on the server
  const [bannerClosed, setBannerClosed] = useState(null);
  useEffect(() => {
    setBannerClosed(localStorage.getItem(KEY) === '1');
  }, []);

  return (
    <div className="space-y-3">
      {bannerClosed === false && (
        <Alert
          banner
          closable
          message="Pemeliharaan sistem hari Sabtu pukul 22.00 - 23.00. Simpan pekerjaan Anda sebelumnya."
          onClose={() => localStorage.setItem(KEY, '1')}
          afterClose={() => setBannerClosed(true)}
        />
      )}
      {bannerClosed === true && (
        <Button
          size="small"
          onClick={() => {
            localStorage.removeItem(KEY);
            setBannerClosed(false);
          }}
        >
          Tampilkan lagi banner pemeliharaan
        </Button>
      )}
      <Alert type="info" message="3 permintaan pembelian menunggu persetujuan Anda." action={<Button size="small" type="primary">Tinjau</Button>} />
      <Alert type="success" message="Permintaan pembelian PR-0112 sudah dikirim." closable />
      <Alert
        type="error"
        message="Impor gagal: 1 baris belum bisa disimpan"
        description="Baris 14: kode vendor VND-0991 tidak terdaftar. Perbaiki kode vendor di file lalu unggah ulang."
        action={<Button size="small">Unggah ulang</Button>}
      />
    </div>
  );
}
