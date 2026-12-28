/**
 * title: Evaluasi vendor
 * title.en: Vendor evaluation
 * description: Beberapa Rate untuk menilai vendor per kriteria, dengan nilai rata-rata yang ikut berubah. character mengganti bintang dengan simbol lain (ReactNode, atau fungsi yang menerima { index, value }), dan color mengganti warnanya.
 * description.en: Several Rates to score a vendor per criterion, with an average that follows. character replaces the star with another symbol (a ReactNode, or a function receiving { index, value }), and color changes its color.
 */
import { useState } from 'react';
import { Rate } from '@/components';

const CRITERIA = [
  { key: 'quality', label: 'Kualitas barang' },
  { key: 'delivery', label: 'Ketepatan kirim' },
  { key: 'price', label: 'Harga' },
  { key: 'service', label: 'Layanan purna jual' },
];
const HINTS = ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'];

export default function Demo() {
  const [scores, setScores] = useState({ quality: 4, delivery: 3, price: 5, service: 4 });
  const [risk, setRisk] = useState(2);
  const values = Object.values(scores);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-lg border border-line dark:border-line-dark">
      <div className="flex items-center justify-between border-b border-line bg-page px-4 py-3 dark:border-line-dark dark:bg-page-dark">
        <div>
          <p className="font-medium">PT Alfa Komputer</p>
          <p className="text-xs text-ink/65 dark:text-ink-dark/65">Evaluasi vendor · Semester 2</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums">{avg.toFixed(1)}</p>
          <Rate readOnly allowHalf size="small" value={Math.round(avg * 2) / 2} aria-label="Rata-rata" />
        </div>
      </div>
      <div className="divide-y divide-line dark:divide-line-dark">
        {CRITERIA.map((c) => (
          <div key={c.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-sm">{c.label}</span>
            <Rate value={scores[c.key]} onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))} tooltips={HINTS} aria-label={c.label} />
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span className="text-sm">Risiko pasokan</span>
          <Rate
            value={risk}
            onChange={setRisk}
            character={({ index }) => <span className="block w-[1em] text-center text-[0.8em] leading-[1.25em] font-bold">{index + 1}</span>}
            color="var(--color-danger)"
            aria-label="Risiko pasokan"
          />
        </div>
      </div>
    </div>
  );
}
