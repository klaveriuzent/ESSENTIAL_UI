/**
 * title: Beberapa garis
 * title.en: Several lines
 * description: colorField membuat satu garis per nilai. Tooltip menampilkan semua seri pada bulan yang disorot. Nilai yang kosong (null) memutus garis, jadi data yang belum ada tidak tampak seperti angka nol; tooltip menulis "Tidak ada data". Tiap garis juga punya pola garis putus-putus dan bentuk titik sendiri (legenda ikut), jadi seri tetap terbedakan tanpa warna, misalnya saat dicetak hitam-putih. patterns={false} mematikannya.
 * description.en: colorField draws one line per value. The tooltip lists every series for the hovered month. A missing value (null) breaks the line, so data that isn't there yet doesn't look like a zero; the tooltip says "No data". Each line also gets its own dash pattern and marker shape (so does the legend), so the series stay apart without color, e.g. printed in black and white. patterns={false} turns this off.
 */
import { Line } from '@/components';
import { approvalDays } from '../column/_data.js';

export default function Demo() {
  return (
    <Line
      data={approvalDays}
      xField="month"
      yField="days"
      colorField="level"
      point
      meta={{ days: { formatter: (v) => `${v} hari` } }}
      aria-label="Rata-rata lama persetujuan per tingkat"
    />
  );
}
