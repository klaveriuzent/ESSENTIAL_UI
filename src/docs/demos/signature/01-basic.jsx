/**
 * title: Tanda tangan saat menyetujui
 * title.en: Signing an approval
 * description: Tanda tangani area putih dengan mouse, jari, atau pena, atau pilih Ketik lalu ketik nama (cara untuk pengguna keyboard dan pembaca layar). Setiap goresan atau ketikan memanggil onChange dengan gambar PNG (data URL). Urungkan membatalkan goresan terakhir; Hapus mengosongkan area dan bisa dibatalkan dengan Urungkan hapus. Di dalam Form.Item, label dibacakan sebagai nama field dan rules required menolak area yang masih kosong. Setelah disetujui, hasilnya bisa ditampilkan lagi dengan readOnly dan alt.
 * description.en: Sign the white pad with a mouse, finger, or pen, or pick Type and type a name (the way for keyboard and screen reader users). Every stroke or typed change calls onChange with a PNG image (data URL). Undo takes back the last stroke; Clear empties the pad and can be undone with Undo clear. Inside Form.Item, the label is read as the field name and a required rule rejects an empty pad. Once approved, the result can be shown again with readOnly and alt.
 */
import { useState } from 'react';
import { Button, Form, Signature } from '@/components';

export default function Demo() {
  const [signed, setSigned] = useState(null);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Form layout="vertical" onFinish={(values) => setSigned(values.signature)}>
        <Form.Item label="Approver signature" name="signature" rules={[{ required: true, message: 'Please sign before approving' }]}>
          <Signature />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Approve PR-2026-0042
        </Button>
      </Form>
      <div>
        <div className="mb-1.5 text-sm font-medium text-ink/85 dark:text-ink-dark/85">Saved signature (readOnly)</div>
        {signed ? (
          <Signature value={signed} readOnly height={120} alt="Approver signature on PR-2026-0042" />
        ) : (
          <p className="text-sm text-ink/65 dark:text-ink-dark/65">Approve the request to see the saved image here.</p>
        )}
      </div>
    </div>
  );
}
