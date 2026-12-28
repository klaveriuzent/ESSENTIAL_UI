/**
 * title: Jenis pesan
 * title.en: Message types
 * description: Panggil message.success, info, warning, atau error dari mana saja, tanpa JSX. Pesan muncul di atas tengah halaman, tampil minimal 10 detik (lebih lama untuk teks panjang), dan berhenti menghitung saat ditunjuk mouse atau difokus. Pesan error tetap tampil sampai ditutup. Tiap pesan punya tombol tutup; Escape di dalam pesan menutupnya, F8 memindahkan fokus ke pesan terbaru.
 * description.en: Call message.success, info, warning, or error from anywhere, without JSX. The message appears at the top center of the page, stays at least 10 seconds (longer for long texts), and holds while pointed at or focused. An error stays until closed. Every message has a close button; Escape inside a message closes it, F8 moves focus to the newest message.
 */
import { Button, message } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => message.success('Permintaan pembelian tersimpan.')}>Berhasil</Button>
      <Button onClick={() => message.info('Persetujuan diproses setiap jam.')}>Info</Button>
      <Button onClick={() => message.warning('Anggaran bulan ini sudah terpakai 92%.')}>Peringatan</Button>
      <Button onClick={() => message.error('Email ke vendor gagal dikirim. Periksa alamat email lalu coba lagi.')}>Galat</Button>
    </div>
  );
}
