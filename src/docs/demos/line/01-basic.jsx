/**
 * title: Dasar
 * title.en: Basic
 * description: Tren satu nilai dari waktu ke waktu. meta mengatur nama tampilan (alias) dan format angka (formatter) untuk sumbu dan tooltip, di sini Rupiah ringkas. smooth membuat garis melengkung tanpa melewati data, point menampilkan titik, area menambah arsiran.
 * description.en: One value over time. meta sets the display name (alias) and number format (formatter) for the axis and tooltip, here compact rupiah. smooth curves the line without overshooting the data, point shows the dots, area adds a light fill.
 * control: smooth = boolean
 * control: point = boolean
 * control: area = boolean
 */
import { Line } from '@/components';
import { poValue, rupiah } from '../column/_data.js';

export default function Demo({ smooth = false, point = false, area = false }) {
  return (
    <Line
      data={poValue}
      xField="month"
      yField="value"
      meta={{ value: { alias: 'Nilai PO', formatter: rupiah } }}
      smooth={smooth}
      point={point}
      area={area}
      aria-label="Nilai PO per bulan"
    />
  );
}
