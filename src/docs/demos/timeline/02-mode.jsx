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
  { label: <time dateTime="2026-11-10">10 Nov 2026</time>, children: 'Permintaan pembelian dibuat' },
  { label: <time dateTime="2026-11-11">11 Nov 2026</time>, children: 'Disetujui kepala departemen', color: 'green' },
  { label: <time dateTime="2026-11-12">12 Nov 2026</time>, children: 'PO dikirim ke vendor' },
  { label: <time dateTime="2026-11-20">20 Nov 2026</time>, children: 'Barang diterima', color: 'green' },
];

export default function Demo({ mode = 'left', reverse = false }) {
  return <Timeline mode={mode} reverse={reverse} items={items} className="max-w-xl" />;
}
