/**
 * title: Posisi terkendali
 * title.en: Controlled position
 * description: value dan onChange memegang posisi pembatas dari luar, mis. tombol "Sebelum / Tengah / Sesudah" atau posisi yang disimpan. Saat posisi berubah dari luar (atau lewat tombol panah) pembatas meluncur halus ke tempat barunya; saat diseret, pembatas langsung menempel di kursor. Untuk video, taruh <video> di before dan after lalu samakan currentTime keduanya (putar, jeda, dan seek dari satu kontrol) agar frame yang dibandingkan selalu sama.
 * description.en: value and onChange hold the divider position from outside, e.g. "Before / Middle / After" buttons or a saved position. When the position changes from outside (or with the arrow keys) the divider glides to its new place; while dragged it stays right under the pointer. For videos, put a <video> in before and after and keep their currentTime equal (play, pause and seek from one control) so the frames compared always match.
 */
import { useState } from 'react';
import { Button, Compare, Space } from '@/components';
import { EstateMap } from './_map.jsx';

// 100 shows only the earlier state, 0 only the later one
const POSITIONS = [
  ['Sebelum', 100],
  ['Tengah', 50],
  ['Sesudah', 0],
];

export default function Demo() {
  const [value, setValue] = useState(30);
  return (
    <div className="max-w-3xl">
      <Space className="mb-3" wrap>
        {POSITIONS.map(([label, at]) => (
          <Button key={at} size="small" type={Math.round(value) === at ? 'primary' : 'default'} aria-pressed={Math.round(value) === at} onClick={() => setValue(at)}>
            {label}
          </Button>
        ))}
        <span className="text-sm text-ink/65 tabular-nums dark:text-ink-dark/65">Posisi: {Math.round(value)}%</span>
      </Space>
      <Compare value={value} onChange={setValue} step={5} beforeLabel="2024" afterLabel="2026" before={<EstateMap year={2024} />} after={<EstateMap year={2026} />} className="rounded-lg border border-line dark:border-line-dark" />
    </div>
  );
}
