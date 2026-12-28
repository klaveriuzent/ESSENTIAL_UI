/**
 * title: Horizontal
 * title.en: Horizontal
 * description: direction="horizontal" menaruh link dalam satu baris di atas isi, cocok untuk layar sempit atau halaman detail dengan beberapa bagian. Garis di bawah menandai bagian yang sedang dibaca; bila link tidak muat, barisnya bisa digeser ke samping, tepinya memudar di sisi yang masih ada link, dan link yang aktif digeser ke area terlihat. Judul lengkap muncul sebagai tooltip. Sub-link tidak ditampilkan dalam arah ini.
 * description.en: direction="horizontal" puts the links in one row above the content, good for narrow screens or detail pages with a few sections. A line under a link marks the section being read; when the links do not fit, the row scrolls sideways, its edge fades on the side where more links hide, and the active link is scrolled into view. The full title shows as a tooltip. Sub-links are not shown in this direction.
 */
import { useRef } from 'react';
import { Anchor, Descriptions } from '@/components';

export default function Demo() {
  const box = useRef(null);
  return (
    <div className="rounded-lg border border-line dark:border-line-dark">
      <Anchor
        direction="horizontal"
        affix={false}
        getContainer={() => box.current}
        updateHash={false}
        className="px-3 pt-1"
        items={[
          { href: '#emp-profile', title: 'Profil' },
          { href: '#emp-job', title: 'Pekerjaan' },
          { href: '#emp-leave', title: 'Cuti' },
          { href: '#emp-assets', title: 'Aset' },
          { href: '#emp-training', title: 'Pelatihan dan sertifikasi' },
        ]}
      />
      <div ref={box} className="h-64 overflow-y-auto px-5">
        <section id="emp-profile" className="min-h-48 pt-5">
          <Descriptions title="Profil" column={2} items={[{ label: 'Nama', children: 'Dimas Pratama' }, { label: 'NIK', children: 'EMP-0412' }, { label: 'Email', children: 'dimas@contoh.co.id' }]} />
        </section>
        <section id="emp-job" className="min-h-48 pt-5">
          <Descriptions title="Pekerjaan" column={2} items={[{ label: 'Jabatan', children: 'Staf Pembelian' }, { label: 'Departemen', children: 'Procurement' }]} />
        </section>
        <section id="emp-leave" className="min-h-48 pt-5">
          <Descriptions title="Cuti" column={2} items={[{ label: 'Sisa cuti', children: '9 hari' }, { label: 'Terakhir', children: '2 – 4 Desember 2026' }]} />
        </section>
        <section id="emp-assets" className="min-h-48 pt-5">
          <Descriptions title="Aset" column={2} items={[{ label: 'Laptop', children: 'AST-2291' }, { label: 'Kartu akses', children: 'Lantai 3' }]} />
        </section>
        <section id="emp-training" className="min-h-48 pt-5">
          <Descriptions title="Pelatihan dan sertifikasi" column={2} items={[{ label: 'Terakhir', children: 'K3 Perkantoran' }, { label: 'Berlaku sampai', children: 'Juni 2027' }]} />
        </section>
      </div>
    </div>
  );
}
