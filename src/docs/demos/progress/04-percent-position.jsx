/**
 * title: Posisi persen
 * title.en: Percent position
 * description: percentPosition mengatur letak angka pada bar. type 'inner' menaruh persen di dalam bagian yang terisi (bar menjadi sedikit lebih tebal); bila isinya masih terlalu pendek, angkanya tampil tepat di sebelahnya. align memilih start, center, atau end. Dengan type 'outer', align 'start' menaruh angka di depan bar.
 * description.en: percentPosition sets where the number sits on a bar. type 'inner' puts the percentage inside the filled part (the bar gets slightly taller); when the fill is still too short, the number shows right next to it. align picks start, center, or end. With type 'outer', align 'start' puts the number before the bar.
 * control: type = inner* | outer
 * control: align = start | center | end*
 */
import { Progress } from '@/components';

export default function Demo({ type = 'inner', align = 'end' }) {
  return (
    <div className="max-w-xl space-y-4">
      {[6, 35, 72, 100].map((p) => (
        <Progress key={p} aria-label="Task progress" percent={p} percentPosition={{ type, align }} />
      ))}
      <Progress aria-label="Goods received" percent={58} size="small" percentPosition={{ type, align }} status="active" />
    </div>
  );
}
