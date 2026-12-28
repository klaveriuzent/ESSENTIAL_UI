/**
 * title: Memuat, gagal, kosong
 * title.en: Loading, failed, empty
 * description: Saat data pertama belum ada, loading menampilkan kerangka berbentuk grafik (bukan "Tidak ada data"). error menampilkan pesan dan tombol "Muat ulang" (onRetry) di tempat grafik. emptyText mengganti teks saat data memang kosong. summary menampilkan satu kalimat ringkasan di atas grafik.
 * description.en: While the first data is not there yet, loading shows a chart-shaped placeholder (not "No data"). error shows a message and a "Reload" button (onRetry) in place of the chart. emptyText replaces the text when there really is no data. summary shows one summary sentence above the chart.
 * control: state = loading | error | empty | data
 */
import { useState } from 'react';
import { Column } from '@/components';
import { requestsPerMonth } from './_data.js';

export default function Demo({ state = 'loading' }) {
  const [retries, setRetries] = useState(0);
  return (
    <Column
      data={state === 'data' ? requestsPerMonth : []}
      xField="month"
      yField="requests"
      meta={{ requests: { alias: 'Permintaan pembelian' } }}
      height={240}
      loading={state === 'loading'}
      error={state === 'error' ? `Data permintaan tidak bisa diambil${retries ? ` (dicoba ${retries}x)` : ''}.` : undefined}
      onRetry={() => setRetries((n) => n + 1)}
      emptyText="Belum ada permintaan pada periode ini"
      summary={state === 'data' ? 'Permintaan naik dari 42 di Januari menjadi 72 di Juni.' : undefined}
      aria-label="Berapa permintaan pembelian tiap bulan?"
    />
  );
}
