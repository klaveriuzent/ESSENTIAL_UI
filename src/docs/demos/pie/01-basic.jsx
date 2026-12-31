/**
 * title: Pie dan donat
 * title.en: Pie and donut
 * description: angleField memilih nilai, colorField memilih nama irisan. Persentase tampil di dalam irisan yang cukup lebar dan di legenda. innerRadius di atas 0 membuat donat dengan total di tengah; saat irisan disorot, bagian tengah menampilkan irisan itu.
 * description.en: angleField picks the value, colorField the slice name. Percentages show inside slices wide enough for them and in the legend. innerRadius above 0 makes a donut with the total in the middle; while a slice is hovered, the middle shows that slice.
 * control: type = pie | donut*
 */
import { Pie } from '@/components';
import { requestsByStatus } from '../column/_data.js';

export default function Demo({ type = 'donut' }) {
  return (
    <Pie
      data={requestsByStatus}
      angleField="count"
      colorField="status"
      innerRadius={type === 'donut' ? 0.6 : 0}
      meta={{ count: { alias: 'Permintaan' } }}
      aria-label="Permintaan pembelian per status"
    />
  );
}
