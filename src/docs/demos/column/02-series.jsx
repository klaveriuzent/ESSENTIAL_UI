/**
 * title: Beberapa seri
 * title.en: Several series
 * description: colorField memecah data menjadi seri dengan warna tetap per seri. Tanpa stack, seri berdampingan; dengan stack, seri ditumpuk dan label menampilkan totalnya. Klik item legenda untuk menyembunyikan seri; bila semua disembunyikan, ada tombol untuk menampilkannya lagi. pattern memberi arsiran berbeda per seri agar tetap terbedakan tanpa warna.
 * description.en: colorField splits the data into series, each with a fixed color. Without stack the series sit side by side; with stack they are stacked and label shows the total. Click a legend item to hide that series; when all are hidden, a button shows them again. pattern gives each series its own hatch so they differ without color.
 * control: stack = boolean
 * control: label = boolean
 * control: pattern = boolean
 */
import { Column } from '@/components';
import { requestsByDept } from './_data.js';

export default function Demo({ stack = false, label = false, pattern = false }) {
  return (
    <Column
      data={requestsByDept}
      xField="month"
      yField="requests"
      colorField="dept"
      stack={stack}
      label={label}
      pattern={pattern}
      aria-label="Departemen mana yang paling banyak mengajukan permintaan tiap bulan?"
    />
  );
}
