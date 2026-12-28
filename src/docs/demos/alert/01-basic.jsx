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
      <Alert type="success" showIcon message="Purchase request submitted." />
      <Alert type="info" showIcon message="Approval runs every hour." />
      <Alert type="warning" showIcon message="92% of this month's budget is used." />
      <Alert type="error" showIcon message="The vendor email could not be sent." />
      <Alert
        type="warning"
        showIcon
        message="Price higher than the last order"
        description="Safety Helmet is Rp 185.000 per piece, 12% higher than the previous PO (Rp 165.000). Please confirm with the vendor before approving."
      />
    </div>
  );
}
