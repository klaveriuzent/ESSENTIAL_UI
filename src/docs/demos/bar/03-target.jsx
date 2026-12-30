/**
 * title: Garis batas
 * title.en: Limit line
 * description: referenceLine di Bar menarik garis tegak di nilai tetap; labelnya ditulis di atas batang. Di sini: batas belanja per vendor.
 * description.en: referenceLine on a Bar draws an upright line at a fixed value, with its label above the bars. Here: the spending limit per vendor.
 */
import { Bar } from '@/components';
import { rupiah, spendByVendor } from '../column/_data.js';

export default function Demo() {
  return (
    <Bar
      data={spendByVendor}
      xField="spend"
      yField="vendor"
      label
      referenceLine={{ value: 800e6, label: 'Batas per vendor' }}
      meta={{ spend: { alias: 'Belanja', formatter: rupiah }, vendor: { alias: 'Vendor' } }}
      aria-label="Belanja per vendor terhadap batas"
    />
  );
}
