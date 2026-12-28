/**
 * title: Peta sebelum dan sesudah
 * title.en: Map before and after
 * description: Seret garis pembatas, ketuk/klik satu titik di peta untuk memindahnya ke sana, atau fokuskan lalu tekan panah, PageUp/PageDown, Home, End, untuk membandingkan peta blok tahun 2024 dengan 2026. before tampil di kiri, after di kanan; keduanya selalu sama ukuran dan posisinya sehingga batas blok dan sungai tepat berimpit. layout="vertical" menaruh before di atas. Label di pojok memudar saat pembatas hampir menutupinya.
 * description.en: Drag the divider line, tap / click a point of the map to move it there, or focus it and press the arrows, PageUp/PageDown, Home, End, to compare the block map of 2024 with 2026. before shows on the left, after on the right; both always keep the same size and position, so the block boundary and the river line up exactly. layout="vertical" puts before on top. The corner labels fade when the divider is about to cover them.
 * control: layout = horizontal* | vertical
 */
import { Compare } from '@/components';
import { EstateMap } from './_map.jsx';

export default function Demo({ layout = 'horizontal' }) {
  return (
    <Compare
      layout={layout}
      beforeLabel="2024"
      afterLabel="2026"
      before={<EstateMap year={2024} />}
      after={<EstateMap year={2026} />}
      className="max-w-3xl rounded-lg border border-line dark:border-line-dark"
    />
  );
}
