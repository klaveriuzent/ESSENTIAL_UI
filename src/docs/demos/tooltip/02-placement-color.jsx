/**
 * title: Posisi dan warna
 * title.en: Placement and color
 * description: placement punya 12 posisi; bila tidak muat di layar, tooltip otomatis pindah ke sisi lain dan panahnya tetap menunjuk elemen. color menerima nama warna tema atau warna CSS. arrow={false} menyembunyikan panah.
 * description.en: placement has 12 positions; if it does not fit on screen it flips to the other side and the arrow keeps pointing at the element. color takes a theme color name or any CSS color. arrow={false} hides the arrow.
 */
import { Button, Tooltip } from '@/components';

const grid = [
  ['', 'topLeft', 'top', 'topRight', ''],
  ['leftTop', '', '', '', 'rightTop'],
  ['left', '', '', '', 'right'],
  ['leftBottom', '', '', '', 'rightBottom'],
  ['', 'bottomLeft', 'bottom', 'bottomRight', ''],
];

export default function Demo() {
  return (
    <div className="space-y-6">
      {/* the 5 × 5 grid is wider than a phone: it scrolls sideways in its own box instead of the page */}
      <div className="max-w-full overflow-x-auto p-1">
        <div className="grid w-max grid-cols-[repeat(5,6rem)] gap-2">
          {grid.flat().map((p, i) =>
            p ? (
              <Tooltip key={p} title={`placement="${p}"`} placement={p}>
                <Button size="small" className="w-24">
                  {p}
                </Button>
              </Tooltip>
            ) : (
              <span key={i} />
            )
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {['primary', 'success', 'warning', 'danger', '#7c3aed'].map((c) => (
          <Tooltip key={c} title={`color="${c}"`} color={c}>
            <Button size="small">{c}</Button>
          </Tooltip>
        ))}
        <Tooltip title="No arrow" arrow={false}>
          <Button size="small">arrow=false</Button>
        </Tooltip>
      </div>
    </div>
  );
}
