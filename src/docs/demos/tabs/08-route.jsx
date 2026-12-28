/**
 * title: Tab aktif di alamat halaman
 * title.en: Active tab in the page address
 * description: Simpan tab aktif di alamat (di sini parameter ?tab=) lewat activeKey dan onChange, jadi tautan yang dibagikan atau halaman yang dimuat ulang membuka tab yang sama. Tombol kembali di peramban juga ikut.
 * description.en: Keep the active tab in the address (here the ?tab= parameter) through activeKey and onChange, so a shared link or a reloaded page opens the same tab. The browser's back button follows too.
 */
import { useEffect, useState } from 'react';
import { Tabs } from '@/components';

const items = [
  { key: 'ringkasan', label: 'Ringkasan', children: 'Ringkasan pesanan PO-2026-0012.' },
  { key: 'barang', label: 'Barang', children: 'Kursi kantor, toner printer, kertas A4.' },
  { key: 'riwayat', label: 'Riwayat', children: 'Dibuat 12 Nov · Disetujui 14 Nov' },
];
const keys = items.map((i) => i.key);

/** The tab named in ?tab=, or the first one. */
const fromUrl = () => {
  if (typeof window === 'undefined') return keys[0];
  const tab = new URLSearchParams(window.location.search).get('tab');
  return keys.includes(tab) ? tab : keys[0];
};

export default function Demo() {
  const [active, setActive] = useState(fromUrl);

  // the browser's back / forward buttons change the address: follow it
  useEffect(() => {
    const onPop = () => setActive(fromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const onChange = (key) => {
    setActive(key);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', key);
    window.history.pushState(null, '', url);
  };

  return <Tabs items={items} activeKey={active} onChange={onChange} />;
}
