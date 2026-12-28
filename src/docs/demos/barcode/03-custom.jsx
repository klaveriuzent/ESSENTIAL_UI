/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Barcode: root (SVG), bars (kelompok garis), text (nilai di bawah garis), error (pesan yang menyebut karakter yang tidak bisa dipakai), empty (teks saat nilai kosong).
 * description.en: classNames / styles style the Barcode parts: root (the SVG), bars (the group of bars), text (the value under the bars), error (the message naming the character that cannot be used), empty (the text when there is no value).
 */
import { Barcode } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <Barcode value="MAT-204115" color="#0a3d91" className="rounded-lg shadow-sm" classNames={{ text: 'font-semibold' }} />
      <Barcode value="Helm ✓" classNames={{ error: 'font-medium' }} />
    </div>
  );
}
