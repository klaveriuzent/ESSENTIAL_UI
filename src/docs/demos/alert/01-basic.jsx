/**
 * title: Jenis dan ikon
 * title.en: Types and icons
 * description: type tersedia success, info, warning, dan error. Ikon jenis tampil sebagai bawaan (showIcon={false} menyembunyikannya), dan pembaca layar membaca awalan seperti "Peringatan:" sebelum pesan, jadi jenis pesan tidak hanya dibedakan lewat warna. Galat memakai role alert (langsung dibacakan), jenis lain role status; role bisa diganti, misalnya role="" untuk catatan yang sudah ada sejak halaman dimuat. description menambah penjelasan di bawah pesan dan membuat kotak lebih besar.
 * description.en: type can be success, info, warning, or error. The type's icon shows by default (showIcon={false} hides it), and screen readers read a prefix such as "Warning:" before the message, so the type is not told by color alone. Errors use role alert (read out at once), the other types role status; role can be changed, e.g. role="" for a note that is there from page load. description adds an explanation below the message and makes the box larger.
 */
import { Alert } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-3">
      <Alert type="success" showIcon message="Permintaan pembelian PR-0112 sudah dikirim." />
      <Alert type="info" showIcon message="Persetujuan diproses setiap jam." />
      <Alert type="warning" showIcon message="92% anggaran bulan ini sudah terpakai." />
      <Alert type="error" showIcon message="Email ke PT Alfa Jaya gagal terkirim: alamatnya ditolak. Periksa alamat email vendor, lalu kirim ulang." />
      <Alert
        type="warning"
        showIcon
        message="Harga lebih tinggi dari pesanan terakhir"
        description="Helm keselamatan Rp 185.000 per buah, 12% di atas PO sebelumnya (Rp 165.000). Konfirmasikan ke vendor sebelum menyetujui."
      />
    </div>
  );
}
