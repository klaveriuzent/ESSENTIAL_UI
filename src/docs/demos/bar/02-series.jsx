/**
 * title: Beberapa seri
 * title.en: Several series
 * description: colorField memecah data menjadi seri; stack menumpuknya sehingga panjang batang menunjukkan total. pattern memberi arsiran berbeda per seri. Fokus lalu tekan panah atas/bawah untuk berpindah kategori.
 * description.en: colorField splits the data into series; stack piles them up so the bar length shows the total. pattern gives each series its own hatch. Focus and press Up/Down to move between categories.
 * control: stack = boolean on
 * control: label = boolean
 * control: pattern = boolean
 */
import { Bar } from '@/components';
import { ordersByVendor } from '../column/_data.js';

export default function Demo({ stack = true, label = false, pattern = false }) {
  return (
    <Bar
      data={ordersByVendor}
      xField="orders"
      yField="vendor"
      colorField="status"
      stack={stack}
      label={label}
      pattern={pattern}
      aria-label="Bagaimana status pengiriman pesanan tiap pemasok?"
    />
  );
}
