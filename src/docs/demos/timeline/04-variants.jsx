/**
 * title: Variasi tampilan
 * title.en: Variants
 * description: variant mengganti tampilan; bawaannya compact, atau classic bila mode diisi. card: titik solid berikon dan tiap kejadian di dalam kartu dengan waktu di pojoknya, cocok untuk riwayat approval. compact: titik kotak kecil dengan waktu sebagai chip di depan teks, rapat untuk log aktivitas. steps: titik bernomor (✓ bila hijau, ✕ bila merah) dan garis berwarna setelah langkah yang selesai. classic: titik berongga dengan waktu di seberang garis. Semua variant bisa vertikal atau horizontal. title dan content bisa dipakai sebagai pengganti label dan children.
 * description.en: variant changes the look; the default is compact, or classic when mode is set. card: solid dots with an icon and each event in a card with its time in the corner, good for approval histories. compact: small square dots with the time as a chip before the text, dense for activity logs. steps: numbered dots (✓ when green, ✕ when red) and the line colored after finished steps. classic: hollow dots with the time across the line. Every variant works vertically or horizontally. title and content work in place of label and children.
 * control: variant = card* | compact | steps | classic
 * control: orientation = vertical* | horizontal
 */
import { Timeline } from '@/components';

const items = [
  {
    title: <time dateTime="2026-11-10T09:12">10 Nov 09.12</time>,
    color: 'green',
    content: (
      <>
        <div className="font-medium">Permintaan dibuat</div>
        <div className="text-ink/65 dark:text-ink-dark/65">PR-2026-0042 oleh Admin Demo</div>
      </>
    ),
  },
  {
    title: <time dateTime="2026-11-11T14:30">11 Nov 14.30</time>,
    color: 'green',
    content: (
      <>
        <div className="font-medium">Disetujui kepala departemen</div>
        <div className="text-ink/65 dark:text-ink-dark/65">"Silakan, mendesak untuk lini 2."</div>
      </>
    ),
  },
  {
    title: <time dateTime="2026-11-12T08:05">12 Nov 08.05</time>,
    content: (
      <>
        <div className="font-medium">Menunggu bagian pembelian</div>
        <div className="text-ink/65 dark:text-ink-dark/65">Membandingkan 3 penawaran</div>
      </>
    ),
  },
  { title: '-', color: 'gray', content: <div className="font-medium">Pesanan pembelian</div> },
];

export default function Demo({ variant = 'card', orientation = 'vertical' }) {
  return <Timeline variant={variant} orientation={orientation} items={items} className={orientation === 'vertical' ? 'max-w-lg' : undefined} />;
}
