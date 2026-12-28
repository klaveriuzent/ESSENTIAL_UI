/**
 * title: Dasar
 * title.en: Basic
 * description: Klik kotak warna untuk membuka panel: area saturasi/kecerahan, jalur hue dan opacity, serta isian HEX/RGB/HSB. Semua bisa digeser dengan mouse atau panah keyboard (Shift = 10 langkah; Home / End / PageUp / PageDown juga). Saat panel dibuka, fokus pindah ke area warna; Escape menutup dan mengembalikan fokus ke tombol. Kode hex yang salah tetap di kolom dengan petunjuknya. onChange menerima (warna dalam format terpilih, hex). showText menampilkan teks warnanya, allowClear menambah tombol hapus (nilai jadi null; bisa dibatalkan dengan Kembalikan selama panel terbuka), disabledAlpha mematikan opacity.
 * description.en: Click the swatch to open the panel: a saturation / brightness area, hue and opacity tracks, and HEX / RGB / HSB inputs. All of them move with the mouse or the arrow keys (Shift = 10 steps; Home / End / PageUp / PageDown too). Opening the panel moves focus to the color area; Escape closes it and returns focus to the button. A wrong hex code stays in the field with a hint. onChange receives (the color in the chosen format, hex). showText shows the color as text, allowClear adds a clear button (the value becomes null; Restore takes it back while the panel is open), disabledAlpha turns opacity off.
 * control: size = small | middle* | large
 */
import { useState } from 'react';
import { ColorPicker } from '@/components';

export default function Demo({ size = 'middle' }) {
  const [color, setColor] = useState('#0d6efd');
  const [log, setLog] = useState('');

  return (
    <div className="mx-auto grid max-w-md gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ColorPicker size={size} value={color} onChange={(c, hex) => (setColor(c), setLog(`onChange: ${c} · hex ${hex}`))} showText allowClear />
        <ColorPicker size={size} defaultValue="#19875480" />
        <ColorPicker size={size} defaultValue="#fd7e14" disabledAlpha showText />
        <ColorPicker size={size} defaultValue="#6c757d" disabled />
      </div>
      <p className="font-mono text-xs text-ink/65 dark:text-ink-dark/65">{log || `value: ${color}`}</p>
    </div>
  );
}
