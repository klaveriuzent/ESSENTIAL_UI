/**
 * title: Dasar
 * title.en: Basic
 * description: Pilih satu item dari data bertingkat, satu kolom per tingkat: perusahaan → plant → gudang. Nilainya berupa path ['SIM', 'MDN1', 'WH-MDN-02'], dan onChange menerima (path, selectedOptions). expandTrigger="hover" membuka kolom berikutnya saat kursor lewat. Opsi bisa dinonaktifkan dengan disabled. Keyboard: panah atas/bawah di dalam kolom, kanan/kiri pindah tingkat, Enter memilih, Esc menutup.
 * description.en: Pick one item from nested data, one column per level: company → plant → warehouse. The value is a path ['SIM', 'MDN1', 'WH-MDN-02'], and onChange receives (path, selectedOptions). expandTrigger="hover" opens the next column as the pointer passes. Options can be turned off with disabled. Keyboard: up / down inside a column, right / left to change level, Enter picks, Esc closes.
 * control: expandTrigger = click | hover
 */
import { useState } from 'react';
import { Cascader } from '@/components';
import { LOCATIONS } from './_data.js';

export default function Demo({ expandTrigger = 'click' }) {
  const [path, setPath] = useState(['SIM', 'MDN1', 'WH-MDN-02']);

  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-2">
      <span className="text-sm font-medium">Lokasi penerimaan barang</span>
      <Cascader options={LOCATIONS} value={path} onChange={setPath} expandTrigger={expandTrigger} allowClear placeholder="Pilih perusahaan / plant / gudang" aria-label="Lokasi penerimaan barang" />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(path)}</p>
    </div>
  );
}
