/**
 * title: Banyak tab di layar sempit
 * title.en: Many tabs on a narrow screen
 * description: Bila tab tidak muat, bar tab bisa digeser. Tombol panah muncul di kedua ujung dan tepi yang masih menyimpan tab dibuat memudar, jadi tab yang tersembunyi tetap terlihat ada. Tab yang dipilih dari luar (misalnya lewat activeKey) selalu digeser masuk ke layar. Dengan keyboard, ← → tetap mencapai semua tab.
 * description.en: When the tabs do not fit, the tab bar scrolls. Arrow buttons show at both ends and the edges that still hold tabs fade out, so hidden tabs are still clearly there. A tab chosen from outside (e.g. through activeKey) is always scrolled into view. With the keyboard, ← → still reach every tab.
 */
import { useState } from 'react';
import { Button, Tabs } from '@/components';

const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus'];
const items = months.map((m) => ({ key: m, label: `${m} 2026`, children: `Laporan pembelian bulan ${m} 2026.` }));

export default function Demo() {
  const [active, setActive] = useState('Januari');

  return (
    <div className="max-w-[375px] rounded-md border border-line p-3 dark:border-line-dark">
      <Tabs type="line" items={items} activeKey={active} onChange={setActive} />
      <Button size="small" className="mt-3" onClick={() => setActive('Agustus')}>
        Buka Agustus
      </Button>
    </div>
  );
}
