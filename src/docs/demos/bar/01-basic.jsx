/**
 * title: Peringkat
 * title.en: Ranking
 * description: Batang mendatar cocok untuk peringkat dan nama yang panjang (nama yang terlalu panjang dipotong, nama lengkapnya ada di tooltip). xField berisi nilai dan yField berisi kategori; urutan dari atas mengikuti data. Tinggi grafik menyesuaikan jumlah kategori.
 * description.en: Horizontal bars suit rankings and long names (names that are too long get cut; the full name is in the tooltip). xField holds the value and yField the category; the order from the top follows the data. The height grows with the number of categories.
 * control: label = boolean on
 */
import { Bar } from '@/components';
import { rupiah, spendByVendor } from '../column/_data.js';

export default function Demo({ label = true }) {
  return (
    <Bar
      data={spendByVendor}
      xField="spend"
      yField="vendor"
      label={label}
      meta={{ spend: { alias: 'Belanja', formatter: rupiah }, vendor: { alias: 'Vendor' } }}
      aria-label="Pemasok mana dengan belanja terbesar?"
    />
  );
}
