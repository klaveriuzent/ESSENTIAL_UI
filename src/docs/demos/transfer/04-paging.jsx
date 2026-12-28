/**
 * title: Daftar panjang dengan halaman
 * title.en: Long lists with pages
 * description: pageSize membagi tiap daftar per halaman dengan teks "1–20 dari 120" dan tombol halaman. Kotak di judul tetap mencentang semua hasil, juga yang ada di halaman lain. Panah atas / bawah, Home, dan End berpindah antarbaris.
 * description.en: pageSize splits each list into pages with a "1–20 of 120" text and page buttons. The header box still ticks every result, also ones on other pages. Arrow up / down, Home and End move between rows.
 */
import { useState } from 'react';
import { Transfer } from '@/components';

const AREAS = ['Gudang A', 'Gudang B', 'Gudang C', 'Toko Pusat', 'Toko Cabang', 'Workshop'];
const LOCATIONS = Array.from({ length: 120 }, (_, i) => ({
  key: `LOC-${String(i + 1).padStart(3, '0')}`,
  title: `Rak ${String(i + 1).padStart(3, '0')}`,
  description: AREAS[i % AREAS.length],
}));

export default function Demo() {
  const [target, setTarget] = useState([]);
  return (
    <Transfer
      dataSource={LOCATIONS}
      targetKeys={target}
      onChange={setTarget}
      titles={['Semua lokasi', 'Ikut stock opname']}
      showSearch
      pageSize={20}
      listHeight={300}
    />
  );
}
