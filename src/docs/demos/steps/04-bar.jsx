/**
 * title: Bar dan titik
 * title.en: Bar and dots
 * description: type="bar" (bawaan untuk Steps mendatar) menampilkan setiap langkah sebagai potongan satu batang progres dengan keterangan "Step N" kecil dan judul di bawahnya; langkah yang sedang berjalan terisi setengah, status error menjadi merah dengan tanda silang di keterangannya (titik error berbentuk belah ketupat), jadi tetap terbedakan tanpa warna. Keterangan "Langkah N" mengikuti locale; stepLabel menggantinya. Judul panjang turun baris, tidak terpotong. type="numbered" memakai lingkaran bernomor (bawaan untuk Steps tegak dan layar sempit), progressDot memakai titik kecil.
 * description.en: type="bar" (the default for horizontal Steps) shows each step as a segment of one progress bar with a small "Step N" caption and the title below; the current step is half filled and an error status turns red with a cross in its caption (an error dot is a diamond), so it still differs without color. The "Step N" caption follows the locale; stepLabel replaces it. Long titles wrap instead of being cut off. type="numbered" uses numbered circles (the default for vertical Steps and narrow screens), progressDot uses small dots.
 * control: look = bar* | numbered | dots
 * control: current = 0 | 1 | 2* | 3
 * control: error = boolean
 */
import { Steps } from '@/components';

const items = [
  { title: 'Request', description: 'PR created' },
  { title: 'Approval', description: 'Department head' },
  { title: 'Purchase order', description: 'Sent to vendor' },
  { title: 'Received', description: 'Goods receipt' },
];

export default function Demo({ look = 'bar', current = '2', error = false }) {
  return (
    <Steps
      type={look === 'bar' ? 'bar' : 'numbered'}
      progressDot={look === 'dots'}
      current={Number(current)}
      status={error ? 'error' : 'process'}
      items={items}
    />
  );
}
