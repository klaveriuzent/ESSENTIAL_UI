/**
 * title: Memuat, kosong, dan gagal
 * title.en: Loading, empty and failed
 * description: loading menampilkan kerangka berbentuk tabel setinggi maxHeight selama data belum ada (dengan data, tabel tetap tampil dan diredupkan). Tanpa uraian pekerjaan tampil kalimat yang menjelaskan isinya dan cara menambah (ganti lewat empty). error menampilkan pesan di tempat jadwal, dan onRetry menambah tombol Muat ulang. Semuanya dibacakan pelan tanpa memindah fokus.
 * description.en: loading shows a table-shaped placeholder as tall as maxHeight while there is no data yet (with data, the table stays, dimmed). Without work items a line tells what goes here and how to add it (replace it with empty). error shows a message in place of the schedule, and onRetry adds a Reload button. All are read out politely without moving the focus.
 */
import { useState } from 'react';
import { ConfigProvider, SCurveSchedule, Segmented, idID } from '@/components';

const items = [
  { name: 'Pekerjaan persiapan', weight: 20, start: '2027-01-04', end: '2027-01-17' },
  { name: 'Pekerjaan tanah', weight: 30, start: '2027-01-11', end: '2027-01-31' },
  { name: 'Pekerjaan struktur', weight: 50, start: '2027-01-25', end: '2027-02-21' },
];

export default function Demo() {
  const [state, setState] = useState('loading');
  return (
    <ConfigProvider locale={idID}>
      <Segmented
        className="mb-3"
        aria-label="Keadaan contoh"
        value={state}
        onChange={setState}
        options={[
          { label: 'Memuat', value: 'loading' },
          { label: 'Kosong', value: 'empty' },
          { label: 'Gagal', value: 'error' },
          { label: 'Ada data', value: 'data' },
        ]}
      />
      <SCurveSchedule
        title="Jadwal gudang Kebun Utara"
        items={state === 'data' ? items : []}
        loading={state === 'loading'}
        error={state === 'error'}
        onRetry={() => setState('data')}
        maxHeight={260}
      />
    </ConfigProvider>
  );
}
