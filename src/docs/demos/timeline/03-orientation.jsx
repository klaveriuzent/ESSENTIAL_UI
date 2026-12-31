/**
 * title: Vertikal dan horizontal
 * title.en: Vertical and horizontal
 * description: orientation="horizontal" menjajarkan titik di satu garis mendatar: isi di bawah garis, label (mis. tanggal) di atasnya. mode="alternate" membuat isi bergantian atas-bawah, mode="right" menaruh isi di atas. Bila ruangnya sempit, timeline horizontal bisa di-scroll ke samping. pending dan reverse tetap berlaku.
 * description.en: orientation="horizontal" lines the dots up on one horizontal line: content below it, labels (e.g. dates) above. mode="alternate" alternates the content above and below, mode="right" puts it above. When space is tight, a horizontal timeline scrolls sideways. pending and reverse still apply.
 * control: orientation = vertical | horizontal*
 * control: mode = left | alternate | right
 * control: pending = boolean on
 */
import { Timeline } from '@/components';

const items = [
  { label: <time dateTime="2026-11-10">10 Nov</time>, children: 'Permintaan dibuat' },
  { label: <time dateTime="2026-11-11">11 Nov</time>, children: 'Disetujui kepala departemen', color: 'green' },
  { label: <time dateTime="2026-11-12">12 Nov</time>, children: 'Disetujui bagian pembelian', color: 'green' },
  { label: <time dateTime="2026-11-13">13 Nov</time>, children: 'PO dikirim ke PT Alfa Jaya' },
  { label: <time dateTime="2026-11-18">18 Nov</time>, children: 'Dikirim sebagian (60%)', color: 'orange' },
];

export default function Demo({ orientation = 'horizontal', mode = 'left', pending = true }) {
  return <Timeline orientation={orientation} mode={mode} pending={pending && 'Menunggu sisanya…'} items={items} />;
}
