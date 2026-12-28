/**
 * title: Dengan menu dropdown
 * title.en: With a dropdown menu
 * description: Item dengan menu (bentuk menu Dropdown: { items, onClick }) membuka daftar halaman sejenis untuk pindah cepat ke halaman lain di level yang sama. Tanpa href, judulnya menjadi tombol yang membuka menu dengan klik / ketuk, Enter, Spasi, atau Panah Bawah (Esc menutup dan fokus kembali). Dengan href, link tetap menuju halamannya dan menu dibuka lewat tombol chevron di sebelahnya. Item terakhir bermenu tetap ditandai sebagai halaman saat ini.
 * description.en: An item with menu (Dropdown menu shape: { items, onClick }) opens a list of sibling pages, to jump quickly between pages on the same level. Without href the title is a button that opens the menu on click / tap, Enter, Space or ArrowDown (Escape closes it and gives the focus back). With href the link still goes to its page and a chevron button next to it opens the menu. A last item with a menu is still marked as the current page.
 */
import { Breadcrumb, message } from '@/components';

const docs = {
  items: [
    { key: 'pr', label: 'Permintaan Pembelian' },
    { key: 'po', label: 'Pesanan Pembelian' },
    { key: 'gr', label: 'Penerimaan Barang' },
  ],
  onClick: ({ key }) => message.info(`Buka ${key}`),
};

export default function Demo() {
  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ title: 'Beranda', href: '#' }, { title: 'Transaksi', menu: docs }, { title: 'PO-2026-0012' }]} />
      <Breadcrumb items={[{ title: 'Beranda', href: '#' }, { title: 'Transaksi', href: '#', menu: docs }, { title: 'Pesanan Pembelian', menu: docs }]} />
    </div>
  );
}
