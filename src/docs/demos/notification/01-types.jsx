/**
 * title: Jenis notifikasi
 * title.en: Notification types
 * description: Kartu notifikasi di pojok kanan atas dengan judul (message) dan penjelasan (description). Info dan sukses hilang sendiri setelah 10 detik dan berhenti menghitung saat kursor atau fokus keyboard ada di atasnya. Galat dan peringatan tetap tampil sampai ditutup, karena isinya perlu dibaca dan ditindaklanjuti; duration mengubahnya. showProgress menampilkan garis sisa waktu di tepi bawah.
 * description.en: A notification card in the top right corner with a title (message) and an explanation (description). Info and success close by themselves after 10 seconds and pause while the pointer or keyboard focus is on them. Errors and warnings stay until closed, as they need to be read and acted on; duration changes that. showProgress draws a bar with the time left along the bottom edge.
 */
import { Button, notification } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() =>
          notification.success({ message: 'PO disetujui', description: 'PO-2026-0012 disetujui manajer pembelian.' })
        }
      >
        Sukses
      </Button>
      <Button onClick={() => notification.info({ message: 'Penawaran baru', description: 'PT Alfa Jaya membalas RFQ-2026-0040.' })}>
        Info
      </Button>
      <Button
        onClick={() => notification.warning({ message: 'Pengiriman terlambat', description: 'PO-2026-0007 sudah 3 hari lewat tanggal kirim.' })}
      >
        Peringatan
      </Button>
      <Button
        onClick={() =>
          notification.error({
            message: 'Sinkronisasi gagal',
            description: 'Daftar PO belum diperbarui. Coba lagi beberapa menit lagi.',
          })
        }
      >
        Galat (tetap tampil)
      </Button>
      <Button
        onClick={() =>
          notification.success({ message: 'Draf tersimpan', description: 'Garis di bawah menunjukkan sisa waktu kartu ini.', showProgress: true })
        }
      >
        Dengan sisa waktu
      </Button>
    </div>
  );
}
