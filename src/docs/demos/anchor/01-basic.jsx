/**
 * title: Dasar
 * title.en: Basic
 * description: Daftar link di samping isi. Bagian yang sedang di atas ditandai saat isi digulir, dan klik link menggulir ke bagiannya dengan halus. Setelah link dipakai, fokus pindah ke bagian tujuan, jadi Tab berikutnya lanjut di bagian itu. Sub-link ditulis di children. Judul yang panjang turun baris. Setiap bagian butuh id yang sama dengan href-nya. Di sini isinya punya kotak gulir sendiri (getContainer); tanpa getContainer, Anchor mengikuti gulir halaman dan menempel di layar (affix) dengan jarak offsetTop dari atas.
 * description.en: A list of links beside the content. The section at the top is marked while the content scrolls, and a click scrolls smoothly to its section. After a link is used, focus moves to its section, so the next Tab goes on inside it. Sub-links go in children. Long titles wrap. Each section needs the id its href names. Here the content has a scroll box of its own (getContainer); without getContainer, Anchor follows the page scroll and stays on screen (affix) offsetTop from the top.
 */
import { useRef } from 'react';
import { Anchor } from '@/components';

const sections = [
  { id: 'po-vendor', title: 'Vendor', text: 'CV Sinar Abadi Teknik, Jl. Industri Raya No. 12. Kontak: bagian penjualan, termin pembayaran 30 hari.' },
  { id: 'po-items', title: 'Barang', text: 'Kursi kantor 24 pcs, meja kerja 12 unit, lemari arsip 4 unit. Harga sudah termasuk ongkos kirim ke gudang pusat.' },
  { id: 'po-tax', title: 'Pajak', text: 'PPN 11% dihitung dari subtotal setelah diskon. Faktur pajak dikirim bersama invoice.' },
  { id: 'po-files', title: 'Lampiran', text: 'Penawaran harga, gambar spesifikasi, dan surat jalan dari pengiriman sebelumnya.' },
  { id: 'po-approval', title: 'Persetujuan', text: 'Kepala Bagian sudah menyetujui. Menunggu Manajer Pembelian.' },
];

export default function Demo() {
  const box = useRef(null);
  return (
    <div className="flex gap-6">
      <div ref={box} className="h-72 min-w-0 flex-1 overflow-y-auto rounded-lg border border-line px-5 dark:border-line-dark">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="min-h-40 pt-5 pb-1">
            <h3 className="mb-2 text-base font-semibold">{s.title}</h3>
            <p className="text-sm text-ink/70 dark:text-ink-dark/75">{s.text}</p>
          </section>
        ))}
      </div>
      <Anchor
        className="w-40 shrink-0"
        affix={false}
        getContainer={() => box.current}
        updateHash={false}
        items={[
          { href: '#po-vendor', title: 'Vendor' },
          { href: '#po-items', title: 'Barang', children: [{ href: '#po-tax', title: 'Pajak' }] },
          { href: '#po-files', title: 'Lampiran' },
          { href: '#po-approval', title: 'Persetujuan' },
        ]}
      />
    </div>
  );
}
