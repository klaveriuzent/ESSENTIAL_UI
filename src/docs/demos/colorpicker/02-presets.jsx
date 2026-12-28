/**
 * title: Preset & label status
 * title.en: Presets & status labels
 * description: presets memberi kelompok warna siap pilih di bawah panel, mis. warna tema perusahaan. Warna bisa diberi nama lewat { color, label } agar terbaca jelas oleh pembaca layar; memilih preset menutup panel. Di sini setiap status dokumen bisa diberi warna labelnya sendiri; format mengatur teks yang diterima onChange ('hex', 'rgb', atau 'hsb'), dan bisa diganti di panel.
 * description.en: presets adds groups of ready colors under the panel, e.g. the company's theme colors. A color can get a name through { color, label } so screen readers read it clearly; picking a preset closes the panel. Here each document status gets its own label color; format sets the text onChange receives ('hex', 'rgb', or 'hsb'), and can be switched in the panel.
 * control: format = hex | rgb | hsb
 */
import { useState } from 'react';
import { ColorPicker } from '@/components';

/** Dark text on light label colors, white on dark ones. */
const textOn = (hex = '#000000') => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#212529' : '#fff';
};

const PRESETS = [
  {
    label: 'Warna tema',
    // { color, label } gives a preset its own name for screen readers; a plain string is named by its hue ("biru")
    colors: [
      { color: '#0d6efd', label: 'Biru utama' },
      { color: '#6c757d', label: 'Abu-abu netral' },
      { color: '#198754', label: 'Hijau sukses' },
      { color: '#dc3545', label: 'Merah bahaya' },
      { color: '#ffc107', label: 'Kuning peringatan' },
      { color: '#0dcaf0', label: 'Toska info' },
    ],
  },
  { label: 'Lembut', colors: ['#cfe2ff', '#d1e7dd', '#f8d7da', '#fff3cd', '#e2e3e5', '#cff4fc'] },
];

const STATUSES = [
  { key: 'draft', label: 'Draft', color: '#6c757d' },
  { key: 'waiting', label: 'Menunggu approval', color: '#ffc107' },
  { key: 'approved', label: 'Disetujui', color: '#198754' },
  { key: 'rejected', label: 'Ditolak', color: '#dc3545' },
];

export default function Demo({ format = 'hex' }) {
  const [colors, setColors] = useState(Object.fromEntries(STATUSES.map((s) => [s.key, s.color])));
  const [hexes, setHexes] = useState(colors);

  return (
    <div className="mx-auto max-w-md overflow-hidden rounded-lg border border-line dark:border-line-dark">
      {STATUSES.map((s) => (
        <div key={s.key} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 dark:border-line-dark">
          <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: hexes[s.key], color: textOn(hexes[s.key]?.slice(0, 7)) }}>
            {s.label}
          </span>
          <span className="ml-auto truncate font-mono text-xs text-ink/65 dark:text-ink-dark/65">{colors[s.key]}</span>
          <ColorPicker
            key={format}
            size="small"
            format={format}
            value={colors[s.key]}
            presets={PRESETS}
            disabledAlpha
            onChange={(c, hex) => {
              setColors((v) => ({ ...v, [s.key]: c }));
              setHexes((v) => ({ ...v, [s.key]: hex }));
            }}
            placement="bottomRight"
            aria-label={`Warna label ${s.label}`}
          />
        </div>
      ))}
    </div>
  );
}
