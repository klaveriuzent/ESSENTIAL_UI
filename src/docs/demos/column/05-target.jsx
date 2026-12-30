/**
 * title: Garis target
 * title.en: Target line
 * description: referenceLine menarik garis putus-putus di nilai tetap, mis. target atau batas anggaran. Sumbu melebar agar garisnya selalu terlihat, dan nilainya ikut tampil di tooltip. Beberapa garis ditulis sebagai array; Bar menerima prop yang sama dengan garis tegak.
 * description.en: referenceLine draws a dashed line at a fixed value, e.g. a target or a budget limit. The axis grows so the line always shows, and its value is in the tooltip too. Pass an array for several lines; Bar takes the same prop with an upright line.
 * control: lines = target* | keduanya
 */
import { Column } from '@/components';
import { poValue, rupiah } from './_data.js';

const target = { value: 550e6, label: 'Target' };
const limit = { value: 800e6, label: 'Batas anggaran', color: 'var(--color-danger)' };

export default function Demo({ lines = 'target' }) {
  return (
    <Column
      data={poValue}
      xField="month"
      yField="value"
      referenceLine={lines === 'target' ? target : [target, limit]}
      meta={{ value: { alias: 'Nilai PO', formatter: rupiah }, month: { alias: 'Bulan' } }}
      aria-label="Nilai PO per bulan terhadap target"
    />
  );
}
