/**
 * title: Sumbu waktu
 * title.en: Time axis
 * description: Dengan timeUnit, nilai x dibaca sebagai tanggal ('2026-03', '2026-03-15' atau Date): diurutkan, dan periode yang tidak punya baris ditambahkan sebagai jeda, sehingga garis terputus di sana dan tidak diam-diam melompati bulan yang hilang. Label tampil sebagai tanggal sesuai bahasa (bawaan Indonesia). Di sini data April tidak ada.
 * description.en: With timeUnit the x values are read as dates ('2026-03', '2026-03-15' or Date): sorted, and periods without a row are added as gaps, so the line breaks there instead of silently skipping a missing month. Labels show as dates in the locale's language (Indonesian by default). Here April has no data.
 */
import { Line } from '@/components';

const data = [
  { bulan: '2026-01', gudang: 'Gudang A', stok: 120 },
  { bulan: '2026-02', gudang: 'Gudang A', stok: 135 },
  { bulan: '2026-03', gudang: 'Gudang A', stok: 128 },
  { bulan: '2026-05', gudang: 'Gudang A', stok: 142 },
  { bulan: '2026-06', gudang: 'Gudang A', stok: 150 },
  { bulan: '2026-01', gudang: 'Gudang B', stok: 80 },
  { bulan: '2026-02', gudang: 'Gudang B', stok: 92 },
  { bulan: '2026-03', gudang: 'Gudang B', stok: 88 },
  { bulan: '2026-05', gudang: 'Gudang B', stok: 101 },
  { bulan: '2026-06', gudang: 'Gudang B', stok: 97 },
];

export default function Demo() {
  return (
    <Line
      data={data}
      xField="bulan"
      yField="stok"
      colorField="gudang"
      timeUnit="month"
      point
      meta={{ bulan: { alias: 'Bulan' }, stok: { alias: 'Stok' } }}
      locale={{ noData: 'Tidak ada data' }}
      aria-label="Stok akhir bulan per gudang"
    />
  );
}
