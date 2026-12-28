/**
 * title: Kartu sebagai link dan level judul
 * title.en: Card as a link and heading level
 * description: href membuat seluruh kartu bisa diklik: judul menjadi link yang membentang ke seluruh kartu, sedangkan extra dan actions tetap bisa diklik sendiri. Bayangan saat kursor di atas kartu hanya cocok untuk kartu yang bisa diklik. Judul kartu dibacakan sebagai heading level 3; headingLevel mengubah levelnya agar sesuai struktur halaman, dan headingLevel={false} bila judul sudah berisi heading sendiri.
 * description.en: href makes the whole card clickable: the title becomes a link that stretches over the card, while extra and actions stay clickable on their own. The hover shadow only suits cards that can be clicked. The card title is read as a heading of level 3; headingLevel changes the level to fit the page outline, and headingLevel={false} when the title already holds its own heading.
 */
import { Card } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Permintaan pembelian PR-0012" href="#pr-0012" extra={<a href="#pr-0012-riwayat" className="text-primary dark:text-primary-light">Riwayat</a>}>
        Kursi kantor, 12 unit. Menunggu persetujuan atasan.
      </Card>
      <Card title="Ringkasan gudang" headingLevel={2} variant="outlined">
        Judul ini dibacakan sebagai heading level 2, tampilannya tetap sama.
      </Card>
    </div>
  );
}
