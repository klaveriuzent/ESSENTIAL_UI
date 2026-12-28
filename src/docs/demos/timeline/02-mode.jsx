/**
 * title: Label, posisi, dan urutan terbalik
 * title.en: Labels, mode, and reverse
 * description: label menaruh teks (mis. tanggal) di sisi lain garis. mode="alternate" menyusun isi bergantian kiri-kanan, mode="right" menaruh isi di kiri garis. reverse membalik urutan (terbaru di atas) dan memberi tahu pembaca layar. Di layar sempit (di bawah sm) kedua sisi dilipat jadi satu: label di atas isi.
 * description.en: label puts text (e.g. a date) on the other side of the line. mode="alternate" alternates the content left and right, mode="right" puts the content left of the line. reverse flips the order (newest first) and tells screen readers. On narrow screens (below sm) both sides fold into one: the label above the content.
 * control: mode = left | alternate | right
 * control: reverse = boolean
 */
import { Timeline } from '@/components';

const items = [
  { label: '10 Nov 2026', children: 'Purchase request created' },
  { label: '11 Nov 2026', children: 'Approved by head of department', color: 'green' },
  { label: '12 Nov 2026', children: 'PO sent to vendor' },
  { label: '20 Nov 2026', children: 'Goods received', color: 'green' },
];

export default function Demo({ mode = 'left', reverse = false }) {
  return <Timeline mode={mode} reverse={reverse} items={items} className="max-w-xl" />;
}
