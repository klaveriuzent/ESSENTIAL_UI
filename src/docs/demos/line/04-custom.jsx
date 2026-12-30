/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: Semua grafik memakai bagian yang sama: root, legend, legend-item, plot (kotak gambar), axis, tooltip, dengan data-slot="chart-<bagian>". classNames / styles mengaturnya tanpa menyalin komponen, mis. legenda rata kanan dan tooltip gelap.
 * description.en: Every chart shares the same parts: root, legend, legend-item, plot (the drawing box), axis, tooltip, with data-slot="chart-<part>". classNames / styles style them without copying the component, e.g. a right-aligned legend and a dark tooltip.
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
      height={260}
      className="rounded-xl border border-line p-4 dark:border-line-dark"
      classNames={{
        legend: 'justify-end',
        'legend-item': 'font-medium',
        axis: 'text-[11px]',
        tooltip: 'border-transparent bg-ink text-white dark:bg-ink-dark dark:text-ink',
      }}
      aria-label="Lama persetujuan per tingkat"
    />
  );
}
