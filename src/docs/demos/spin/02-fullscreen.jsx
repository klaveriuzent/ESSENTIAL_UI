/**
 * title: Layar penuh dan indikator kustom
 * title.en: Fullscreen and custom indicator
 * description: fullscreen menutupi seluruh halaman, misalnya saat menyimpan data yang tidak boleh diganggu. Selama tampil, halaman di belakangnya tidak bisa dicapai dengan Tab atau Enter; setelah selesai fokus kembali ke tombol Simpan PO. indicator mengganti cincin berputar dengan ikon apa saja.
 * description.en: fullscreen covers the whole page, for example while saving data that must not be interrupted. While it shows, Tab and Enter cannot reach the page behind it; afterwards focus goes back to the Simpan PO button. indicator replaces the turning ring with any icon.
 */
import { useState } from 'react';
import { Button, Loader2Icon, Spin } from '@/components';

export default function Demo() {
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 2000);
  };

  return (
    <div className="flex items-center gap-6">
      <Button type="primary" onClick={save}>Simpan PO (2 detik)</Button>
      <Spin indicator={<Loader2Icon className="animate-spin" />} />
      <Spin size="large" indicator={<Loader2Icon className="animate-spin" />} />
      <Spin fullscreen spinning={saving} tip="Menyimpan pesanan pembelian…" />
    </div>
  );
}
