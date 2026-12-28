/**
 * title: Bandingkan vendor
 * title.en: Compare vendors
 * description: VendorScorecard.Compare menyusun beberapa vendor dari skor tertinggi, dengan nilai terbaik di tiap kriteria ditandai bintang dan latar, skor total, nilai, peringkat (dengan kata "seri" bila sama), dan tren mini beserta perubahannya. Di bawah tabel ada arti bintang dan cara hitung skor (legend={false} menyembunyikannya). onSelect menjadikan nama vendor tombol (Tab lalu Enter) dan barisnya bisa diklik, mis. untuk membuka rapor vendor itu.
 * description.en: VendorScorecard.Compare lists several vendors from the highest score, with the best value per criterion marked with a star and a background, the overall score, grade, rank (with "tie" when equal), and a small trend with its change. Under the table it explains the star and how the score is calculated (legend={false} hides it). onSelect turns the vendor name into a button (Tab, then Enter) and makes the row clickable, e.g. to open that vendor's scorecard.
 */
import { message, VendorScorecard } from '@/components';
import { CRITERIA, LOCALE, VENDORS } from './_data.js';

export default function Demo() {
  return <VendorScorecard.Compare caption="Perbandingan vendor 2026" className="mx-auto max-w-5xl" vendors={VENDORS} criteria={CRITERIA} locale={LOCALE} onSelect={(v) => message.info(`Buka rapor ${v.name}`)} />;
}
