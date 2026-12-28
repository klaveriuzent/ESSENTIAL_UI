/**
 * title: Dasar
 * title.en: Basic
 * description: value berisi teks atau link yang dikodekan (huruf apa pun, UTF-8). Hasilnya SVG, jadi tetap tajam saat dicetak. errorLevel mengatur seberapa rusak kode masih bisa dibaca (L 7%, M 15%, Q 25%, H 30%); makin tinggi, makin rapat kotaknya. color dan bgColor mengubah warna, tetapi tetap pakai warna gelap di atas terang agar mudah dipindai. bordered={false} menghilangkan bingkai. Ruang kosong di tepi (margin) bawaannya 4 kotak, sesuai kebutuhan pemindai. aria-label sebaiknya menyebut tujuan kode, dan showValue atau caption menulis nilainya di bawah kode untuk yang tidak bisa memindai.
 * description.en: value holds the text or link to encode (any characters, UTF-8). It is drawn as SVG, so it stays sharp in print. errorLevel sets how much damage it survives (L 7%, M 15%, Q 25%, H 30%); higher means denser. color and bgColor change the colors, but keep dark on light so scanners read it. bordered={false} drops the frame. The blank margin defaults to 4 modules, what scanners need. aria-label should say where the code leads, and showValue or caption writes the value under the code for people who cannot scan.
 * control: errorLevel = L | M* | Q | H
 */
import { QRCode } from '@/components';

export default function Demo({ errorLevel = 'M' }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8">
      <QRCode value="PO-2026-000123" errorLevel={errorLevel} aria-label="Kode QR nomor PO" showValue />
      <QRCode value="https://pengadaan.example.com/po/PO-2026-000123" errorLevel={errorLevel} size={120} color="#0a3d91" aria-label="Kode QR ke detail PO" showValue />
      <figure className="flex flex-col items-center gap-2">
        <QRCode value="AST-000781" errorLevel={errorLevel} size={96} bordered={false} />
        <figcaption className="text-sm text-ink/65 dark:text-ink-dark/65">Tanpa bingkai</figcaption>
      </figure>
    </div>
  );
}
