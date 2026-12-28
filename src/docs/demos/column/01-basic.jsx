/**
 * title: Dasar
 * title.en: Basic
 * description: data berisi baris biasa; xField memilih kategori, yField memilih nilai. Lebarnya mengikuti wadah. Arahkan kursor, ketuk (sentuh), atau fokus lalu tekan panah kiri/kanan untuk melihat nilainya; pembaca layar membacakan nilai aktif. label menampilkan angka di atas batang; loading meredupkan grafik terakhir selama data dimuat. tableToggle menambah tombol "Tampilkan tabel". Nama grafik (aria-label) sebaiknya berupa pertanyaan yang dijawab grafik.
 * description.en: data holds plain rows; xField picks the category, yField the value. The width follows the container. Hover, tap (touch), or focus and press the left/right arrows to read the values; screen readers hear the active value. label shows the value above each column; loading dims the last drawing while data loads. tableToggle adds a "Show table" button. Name the chart (aria-label) after the question it answers.
 * control: label = boolean
 * control: loading = boolean
 * control: tableToggle = boolean
 */
import { Column } from '@/components';
import { requestsPerMonth } from './_data.js';

export default function Demo({ label = false, loading = false, tableToggle = false }) {
  return (
    <Column
      data={requestsPerMonth}
      xField="month"
      yField="requests"
      meta={{ requests: { alias: 'Permintaan pembelian' } }}
      label={label}
      loading={loading}
      tableToggle={tableToggle}
      aria-label="Berapa permintaan pembelian tiap bulan?"
    />
  );
}
