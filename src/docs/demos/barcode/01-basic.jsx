/**
 * title: Dasar
 * title.en: Basic
 * description: Barcode membuat kode Code 128 yang dibaca semua pemindai gudang. value boleh berisi huruf, angka, spasi, dan tanda baca biasa; deretan angka otomatis dipadatkan dua per simbol sehingga kode tetap pendek. height dan barWidth mengatur ukuran, showText={false} menyembunyikan teks di bawahnya. Hasilnya SVG, menyusut mengikuti lebar wadah tetapi tidak di bawah 1 px per garis; di layar sempit bungkus dengan overflow-x-auto agar bisa digulir. Nilai kosong menampilkan teks, bukan garis.
 * description.en: Barcode makes a Code 128 barcode that every warehouse scanner reads. value may hold letters, digits, spaces and common punctuation; runs of digits are packed two per symbol automatically so the code stays short. height and barWidth set the size, showText={false} hides the text under it. It is drawn as SVG and shrinks with its container, but not below 1 px per bar; on narrow screens wrap it in overflow-x-auto so it scrolls. An empty value shows a text instead of bars.
 * control: showText = boolean on
 */
import { Barcode } from '@/components';

export default function Demo({ showText = true }) {
  return (
    <div className="flex flex-col items-center gap-6">
      <figure className="flex max-w-full flex-col items-center gap-1">
        <div className="max-w-full overflow-x-auto">
          <Barcode value="GR-2026-00157" showText={showText} />
        </div>
        <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Nomor Good Receive</figcaption>
      </figure>
      <div className="flex flex-wrap items-end justify-center gap-8">
        <figure className="flex flex-col items-center gap-1">
          <Barcode value="MAT-100231" height={44} barWidth={1.5} fontSize={12} showText={showText} />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Kode material</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <Barcode value="8991002101234" height={44} barWidth={1.5} fontSize={12} showText={showText} />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Hanya angka (lebih padat)</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <Barcode value="" />
          <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Nilai kosong</figcaption>
        </figure>
      </div>
    </div>
  );
}
