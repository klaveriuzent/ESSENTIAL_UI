/**
 * title: Jejak panjang dilipat
 * title.en: Folding a long trail
 * description: maxItems membatasi jumlah item yang tampil, cocok untuk layar sempit. Item pertama dan maxItems - 1 item terakhir tetap tampil; sisanya dilipat menjadi tombol "…" yang menampilkan seluruh jejak lagi dan memindahkan fokus ke item pertama yang tadi tersembunyi. Link breadcrumb setinggi minimal 24 px, 44 px di layar sentuh.
 * description.en: maxItems limits how many items show, good for narrow screens. The first item and the last maxItems - 1 stay; the rest fold into a "…" button that shows the whole trail again and moves the focus to the first item that was hidden. Breadcrumb links are at least 24px tall, 44px on touch screens.
 */
import { Breadcrumb } from '@/components';

export default function Demo() {
  return (
    <Breadcrumb
      maxItems={3}
      items={[
        { title: 'Beranda', href: '#' },
        { title: 'Gudang', href: '#' },
        { title: 'Gudang Utama', href: '#' },
        { title: 'Rak A', href: '#' },
        { title: 'Kartu Stok' },
      ]}
    />
  );
}
