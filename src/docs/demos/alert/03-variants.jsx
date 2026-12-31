/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan. accent (bawaan): kotak putih dengan garis warna tebal di kiri, tenang di halaman yang ramai. soft: kotak berwarna lembut dengan garis tipis (bawaan untuk banner). solid: kotak berwarna penuh dengan teks terang, untuk pesan yang harus menonjol. banner membuatnya selebar halaman tanpa sudut membulat, dan bisa digabung dengan variant.
 * description.en: variant changes the look. accent (default): a white box with a thick colored stripe on the left, calm on busy pages. soft: a tinted box with a thin border (the default for banner). solid: a full-color box with light text, for messages that must stand out. banner makes it full width without rounded corners, and combines with any variant.
 * control: variant = accent* | soft | solid
 * control: banner = boolean
 */
import { Alert } from '@/components';

export default function Demo({ variant = 'accent', banner = false }) {
  return (
    <div className="space-y-3">
      <Alert variant={variant} banner={banner} type="success" showIcon message="Permintaan pembelian PR-0112 sudah dikirim." />
      <Alert variant={variant} banner={banner} type="info" showIcon message="Persetujuan diproses setiap jam." />
      <Alert variant={variant} banner={banner} type="warning" showIcon message="92% anggaran bulan ini sudah terpakai." closable />
      <Alert
        variant={variant}
        banner={banner}
        type="error"
        showIcon
        message="Email ke PT Alfa Jaya gagal terkirim"
        description="Alamatnya ditolak server email vendor. Periksa alamat email vendor, lalu kirim ulang."
      />
    </div>
  );
}
