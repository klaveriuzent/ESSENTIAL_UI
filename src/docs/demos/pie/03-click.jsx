/**
 * title: Klik irisan
 * title.en: Click a slice
 * description: onSliceClick menerima irisan yang diklik, mis. untuk menyaring daftar di bawahnya. names berisi semua kategori di balik irisan, jadi irisan "Lainnya" pun bisa dibuka. Dengan keyboard, pilih irisan dengan panah kiri/kanan lalu tekan Enter.
 * description.en: onSliceClick gets the clicked slice, e.g. to filter a list below it. names holds every category behind the slice, so "Other" can be opened too. With the keyboard, pick a slice with the left/right arrows and press Enter.
 */
import { useState } from 'react';
import { Button, List, Pie } from '@/components';

const data = [
  { kategori: 'Suku cadang', permintaan: 38 },
  { kategori: 'Alat tulis kantor', permintaan: 21 },
  { kategori: 'Bahan kimia', permintaan: 14 },
  { kategori: 'Perangkat IT', permintaan: 9 },
  { kategori: 'Alat keselamatan', permintaan: 5 },
  { kategori: 'Perabot', permintaan: 3 },
];

export default function Demo() {
  const [picked, setPicked] = useState(null);
  const rows = picked ? data.filter((d) => picked.names.includes(d.kategori)) : data;
  return (
    <div className="space-y-4">
      <Pie
        data={data}
        angleField="permintaan"
        colorField="kategori"
        innerRadius={0.6}
        maxSlices={5}
        height={260}
        meta={{ permintaan: { alias: 'Permintaan' }, kategori: { alias: 'Kategori' } }}
        locale={{ other: 'Lainnya' }}
        onSliceClick={setPicked}
        aria-label="Permintaan per kategori"
      />
      <div className="flex min-h-8 items-center justify-between gap-3 text-sm">
        <span role="status">{picked ? `Kategori: ${picked.name} (${picked.value} permintaan)` : 'Semua kategori'}</span>
        {picked && (
          <Button size="small" onClick={() => setPicked(null)}>
            Tampilkan semua
          </Button>
        )}
      </div>
      <List size="small" bordered dataSource={rows} rowKey="kategori" renderItem={(d) => <List.Item extra={d.permintaan}>{d.kategori}</List.Item>} />
    </div>
  );
}
