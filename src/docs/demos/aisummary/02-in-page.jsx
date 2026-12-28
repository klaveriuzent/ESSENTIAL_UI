/**
 * title: Di halaman detail
 * title.en: On a detail page
 * description: Di samping rincian dokumen, autoGenerate langsung membuat ringkasan saat halaman dibuka, dan defaultText menampilkan ringkasan yang sudah disimpan sebelumnya tanpa memanggil onGenerate. generatedAt menampilkan kapan ringkasan dibuat, dan stale memunculkan catatan "Data berubah sejak ringkasan dibuat" dengan tombol Buat ulang (diumumkan ke pembaca layar). Ubah status PO untuk melihatnya. title dan disclaimer bisa diganti; biarkan catatan AI tetap tampil agar pembaca tahu teksnya bisa keliru.
 * description.en: Next to the record details, autoGenerate makes the summary as soon as the page opens, and defaultText shows a summary saved earlier without calling onGenerate. generatedAt shows when the summary was made, and stale shows the note "The data changed after this summary was made" with a Regenerate button (announced to screen readers). Change the PO status to see it. title and disclaimer can be changed; keep the AI note visible so readers know the text may be wrong.
 */
import { useState } from 'react';
import { AISummary, Button, Descriptions, Tag, idID } from '@/components';
import { fakeStream } from './_fake.js';

const THREAD = `Diskusi 14 komentar disimpulkan:
- Vendor setuju menurunkan harga Perangkat A menjadi **Rp 12.200.000**.
- Gudang meminta pengiriman ke **Bekasi**, bukan Jakarta.
- Masih menunggu konfirmasi budget dari Finance.`;

const SAVED = 'Harga dan termin sesuai kontrak 2026. **Tidak ada** catatan khusus.';

export default function Demo() {
  const [approved, setApproved] = useState(false);
  return (
    <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Descriptions
        title="PO-2026-000123"
        bordered
        column={1}
        size="small"
        items={[
          { key: 'v', label: 'Vendor', children: 'PT Alfa Komputer' },
          { key: 't', label: 'Total', children: 'Rp 166.000.000' },
          { key: 's', label: 'Status', children: approved ? <Tag color="success">Disetujui</Tag> : <Tag color="warning">Menunggu approval</Tag> },
          { key: 'd', label: 'Kirim', children: '15 Januari 2027' },
        ]}
      />
      <div className="grid content-start gap-4">
        <AISummary
          title="Ringkasan diskusi"
          autoGenerate
          onGenerate={({ signal }) => fakeStream(THREAD, signal, 45)}
          locale={{ ...idID.AISummary, disclaimer: 'Dibuat oleh AI dan bisa keliru.' }}
        />
        <AISummary
          title="Ringkasan tersimpan"
          defaultText={SAVED}
          generatedAt="2026-12-22T14:05:00"
          stale={approved}
          onGenerate={({ signal }) => fakeStream(`${SAVED} PO sudah **disetujui**.`, signal)}
          locale={idID.AISummary}
        />
        <Button onClick={() => setApproved((v) => !v)}>{approved ? 'Kembalikan status' : 'Setujui PO (data berubah)'}</Button>
      </div>
    </div>
  );
}
