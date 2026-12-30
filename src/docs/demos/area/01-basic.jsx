/**
 * title: Dasar dan bertumpuk
 * title.en: Basic and stacked
 * description: Area adalah Line dengan bidang terisi. Dengan colorField dan stack, seri ditumpuk sehingga tepi atasnya menunjukkan jumlah semua departemen; tooltip tetap menampilkan nilai masing-masing. Bulan tanpa data pada satu seri ditandai lingkaran kosong dan tertulis "Tidak ada data" di tooltip. Arsiran selalu mulai dari 0: yAxis zero: false diabaikan.
 * description.en: Area is a Line with a filled space below it. With colorField and stack, the series pile up so the top edge shows the sum of all departments; the tooltip still lists each value. A month without data in one series gets a hollow marker and reads "No data" in the tooltip. The fill always starts at 0: yAxis zero: false is ignored.
 * control: stack = boolean on
 * control: smooth = boolean
 */
import { Area } from '@/components';
import { requestsByDept } from '../column/_data.js';

export default function Demo({ stack = true, smooth = false }) {
  return (
    <Area
      data={requestsByDept}
      xField="month"
      yField="requests"
      colorField="dept"
      stack={stack}
      smooth={smooth}
      aria-label="Permintaan per bulan menurut departemen"
    />
  );
}
