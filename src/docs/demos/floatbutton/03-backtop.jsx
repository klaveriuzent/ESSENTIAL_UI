/**
 * title: Kembali ke atas
 * title.en: Back to top
 * description: FloatButton.BackTop muncul setelah halaman digulir sejauh visibilityHeight (px) dan menggulir kembali ke atas dengan halus (langsung bila pengguna memilih kurangi gerakan). target menentukan elemen yang digulir; tanpa target yang dipakai jendela. Gulir daftar di bawah untuk mencobanya.
 * description.en: FloatButton.BackTop shows up once the page is scrolled past visibilityHeight (px) and scrolls smoothly back to the top (instantly when the user prefers reduced motion). target sets the scrolling element; without it the window is used. Scroll the list below to try it.
 */
import { useRef } from 'react';
import { FloatButton } from '@/components';

const ROWS = Array.from({ length: 40 }, (_, i) => ({
  no: `PO-2026-${String(1101 + i).padStart(4, '0')}`,
  vendor: ['PT Alfa Komputer', 'CV Foxtrot Safety', 'PT Charlie Stationery', 'PT Xray Teknik'][i % 4],
  total: (i * 7919) % 90 + 10,
}));

export default function Demo() {
  const list = useRef(null);
  return (
    <div className="relative mx-auto max-w-2xl overflow-hidden rounded-lg border border-line dark:border-line-dark">
      <div ref={list} className="h-72 overflow-y-auto">
        <table aria-label="Daftar PO" className="w-full text-sm">
          <thead className="sticky top-0 bg-page text-left dark:bg-page-dark">
            <tr>
              <th className="px-4 py-2 font-medium">No. PO</th>
              <th className="px-4 py-2 font-medium">Vendor</th>
              <th className="px-4 py-2 text-right font-medium">Total (juta)</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.no} className="border-t border-line dark:border-line-dark">
                <td className="px-4 py-2 font-medium">{r.no}</td>
                <td className="px-4 py-2 text-ink/70 dark:text-ink-dark/70">{r.vendor}</td>
                <td className="px-4 py-2 text-right tabular-nums">{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FloatButton.BackTop target={() => list.current} visibilityHeight={200} position="absolute" style={{ right: 24, bottom: 24 }} tooltip="Kembali ke atas" />
    </div>
  );
}
