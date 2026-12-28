/**
 * title: Isi PR dari surat penawaran
 * title.en: Fill a PR from a quotation
 * description: Hasil baca dokumen (dari layanan OCR atau AI milik aplikasi) diberikan lewat fields: nilai, keyakinan 0–1, dan bbox sumbernya dalam persen halaman. Kotak di dokumen berwarna sesuai keyakinan (hijau tinggi, kuning sedang, merah rendah); arahkan kursor ke field untuk menyorot kotaknya dan sebaliknya, klik kotak untuk lompat ke field-nya. Kotak hanya satu langkah Tab (panah untuk pindah kotak), dan Enter pada kotak memindahkan fokus ke baris field-nya. Terima, ubah (nilai lama tetap terlihat), atau tolak per field, atau terima sekaligus semua yang di atas threshold lalu urungkan sekaligus bila perlu. Nilai yang diubah dicek menurut type: tanggal diketik dd/mm/yyyy, uang menerima Rp 1.250.000,50, NPWP harus 15 atau 16 digit. Field berkeyakinan rendah (di sini NPWP) wajib diputuskan dulu: tombol Pakai menampilkan daftarnya dengan tautan. Dokumen bisa diperbesar atau disembunyikan. onSubmit menerima nilai field yang diterima dan diubah. Komponen ini tidak membaca dokumen sendiri.
 * description.en: What a document reader returned (your app's OCR or AI service) goes in fields: the value, a 0–1 confidence and the source bbox in percent of the page. Boxes on the document are colored by confidence (green high, yellow medium, red low); point at a field to light up its box and the other way round, click a box to jump to its field. The boxes are a single Tab stop (arrows move between them), and Enter on a box moves focus to its field row. Accept, edit (the old value stays visible) or reject per field, or accept everything above the threshold at once and undo them together if needed. Corrected values are checked by type: dates are typed as dd/mm/yyyy, money takes Rp 1.250.000,50, an NPWP needs 15 or 16 digits. Low-confidence fields (here NPWP) need a decision first: the Use button lists them with links. The document can be zoomed or hidden. onSubmit receives the values of the accepted and edited fields. The component does not read documents itself.
 */
import { useState } from 'react';
import { ExtractReview } from '@/components';
import { EXTRACTED, ID_TEXTS, QUOTATION_SRC } from './_quotation.js';

export default function Demo() {
  const [result, setResult] = useState(null);

  return (
    <div className="space-y-3">
      <ExtractReview
        document={{ src: QUOTATION_SRC, alt: 'Surat penawaran PT Alfa Komputer' }}
        fields={EXTRACTED}
        threshold={0.85}
        previewHeight={560}
        locale={ID_TEXTS}
        onSubmit={(values) => setResult(values)}
      />
      {result && (
        <pre className="overflow-x-auto rounded-lg border border-line bg-page p-3 text-xs text-ink/75 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/75">
          onSubmit → {JSON.stringify(result, null, 1)}
        </pre>
      )}
    </div>
  );
}
