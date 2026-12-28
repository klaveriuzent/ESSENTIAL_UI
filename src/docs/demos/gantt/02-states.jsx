/**
 * title: Memuat, gagal, kosong
 * title.en: Loading, failed, empty
 * description: Saat jadwal belum ada, loading menampilkan kerangka berbentuk baris seukuran grafik. error menampilkan pesan dan tombol "Muat ulang" (onRetry) di tempat grafik. emptyText mengganti kalimat saat memang belum ada pekerjaan. Ketiganya dibacakan pembaca layar tanpa memindah fokus.
 * description.en: While there is no schedule yet, loading shows a row-shaped placeholder the size of the chart. error shows a message and a "Reload" button (onRetry) in place of the chart. emptyText replaces the sentence when there really are no tasks. A screen reader reads all three without moving focus.
 * control: state = loading | error | empty | data
 */
import { useState } from 'react';
import { ConfigProvider, Gantt, idID } from '@/components';

const tasks = [
  { id: 'survey', name: 'Survei lokasi gudang', start: '2026-12-01', end: '2026-12-04', progress: 1 },
  { id: 'quote', name: 'Minta penawaran rak', start: '2026-12-07', end: '2026-12-11', progress: 0.4, dependencies: ['survey'] },
  { id: 'order', name: 'PO rak terbit', start: '2026-12-14', milestone: true, dependencies: ['quote'] },
];

export default function Demo({ state = 'loading' }) {
  const [retries, setRetries] = useState(0);
  return (
    <ConfigProvider locale={{ ...idID, global: { ...idID.global, lang: 'id-ID' } }}>
      <Gantt
        tasks={state === 'data' ? tasks : []}
        loading={state === 'loading'}
        error={state === 'error' ? `Jadwal tidak bisa diambil${retries ? ` (dicoba ${retries}x)` : ''}.` : undefined}
        onRetry={() => setRetries((n) => n + 1)}
        emptyText="Belum ada pekerjaan di proyek ini"
        today="2026-12-08"
        aria-label="Jadwal penataan gudang"
      />
    </ConfigProvider>
  );
}
