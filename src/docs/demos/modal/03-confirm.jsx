/**
 * title: Konfirmasi cepat (Modal.confirm)
 * title.en: Quick confirmation (Modal.confirm)
 * description: Modal.confirm, info, success, warning, dan error membuka dialog tanpa perlu state open. Bila onOk mengembalikan Promise, tombol OK berputar sampai selesai; Promise yang gagal membiarkan dialog tetap terbuka dan menampilkan pesan error-nya di dalam dialog. Coba "Kirim PO (gagal)".
 * description.en: Modal.confirm, info, success, warning, and error open a dialog without any open state. When onOk returns a Promise, the OK button spins until it settles; a rejected Promise keeps the dialog open and shows its error message inside. Try "Kirim PO (gagal)".
 */
import { Button, Modal } from '@/components';

export default function Demo() {
  const confirmDelete = () =>
    Modal.confirm({
      title: 'Hapus PO-2026-0012?',
      content: 'PO yang dihapus tidak bisa dikembalikan.',
      okText: 'Hapus PO',
      cancelText: 'Batal',
      okButtonDanger: true,
      onOk: () => new Promise((resolve) => setTimeout(resolve, 1200)),
    });

  const confirmSend = () =>
    Modal.confirm({
      title: 'Kirim PO-2026-0012 ke vendor?',
      content: 'Vendor menerima pesanan lewat email.',
      okText: 'Kirim PO',
      cancelText: 'Batal',
      onOk: () => new Promise((_, reject) => setTimeout(() => reject(new Error('Server email tidak menjawab. Coba lagi sebentar lagi.')), 1200)),
    });

  return (
    <div className="flex flex-wrap gap-2">
      <Button danger onClick={confirmDelete}>
        Hapus PO
      </Button>
      <Button onClick={confirmSend}>Kirim PO (gagal)</Button>
      <Button onClick={() => Modal.info({ title: 'Persetujuan diproses setiap jam', content: 'PR-0112 masuk antrean berikutnya pukul 14.00.' })}>Info</Button>
      <Button onClick={() => Modal.success({ title: 'PR-0112 terkirim', content: 'Permintaan pembelian menunggu persetujuan kepala departemen.' })}>Berhasil</Button>
      <Button onClick={() => Modal.warning({ title: 'Anggaran hampir habis', content: '92% anggaran bulan ini sudah terpakai.' })}>
        Peringatan
      </Button>
      <Button onClick={() => Modal.error({ title: 'Email ke PT Alfa Jaya gagal terkirim', content: 'Alamatnya ditolak server email vendor. Periksa alamatnya, lalu kirim ulang.' })}>Gagal</Button>
    </div>
  );
}
