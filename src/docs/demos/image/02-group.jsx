/**
 * title: Lampiran foto (PreviewGroup)
 * title.en: Photo attachments (PreviewGroup)
 * description: Image.PreviewGroup membuat semua gambar di dalamnya berbagi satu pratinjau: ada penghitung "Gambar 2 dari 4" yang juga dibacakan bersama alt-nya, tombol sebelumnya/berikutnya, PageUp/PageDown, dan panah kiri/kanan (saat diperbesar, panah menggeser gambar). preview={{ loop: true }} kembali ke foto pertama setelah yang terakhir, download: true menambah tombol unduh. Cocok untuk foto bukti penerimaan barang.
 * description.en: Image.PreviewGroup makes all images inside it share one preview: an "Image 2 of 4" counter that screen readers read with its alt, previous / next buttons, PageUp / PageDown, and the left / right arrow keys (when zoomed in, the arrows pan the image). preview={{ loop: true }} goes back to the first photo after the last, download: true adds a download button. Good for goods receipt photos.
 */
import { Image } from '@/components';
import { RECEIPT_PHOTOS } from './_photos.js';

export default function Demo() {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-line p-4 dark:border-line-dark">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">Good Receive GR-2026-0412</h3>
        <span className="text-xs text-ink/65 dark:text-ink-dark/65">PO-2026-1187 · PT Alfa Komputer</span>
      </div>
      <p className="mt-1 text-sm text-ink/70 dark:text-ink-dark/70">Lampiran foto ({RECEIPT_PHOTOS.length})</p>
      <Image.PreviewGroup preview={{ loop: true, download: true }}>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {RECEIPT_PHOTOS.map((p) => (
            <Image key={p.alt} src={p.src} alt={p.alt} rootClassName="aspect-square w-full rounded-md" />
          ))}
        </div>
      </Image.PreviewGroup>
    </div>
  );
}
