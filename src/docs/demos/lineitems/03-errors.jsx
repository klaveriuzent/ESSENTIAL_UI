/**
 * title: Pesan salah per baris dan urungkan hapus
 * title.en: Errors per line and undo remove
 * description: errors menaruh pesan di bawah field baris yang salah (dengan aria-invalid dan aria-describedby); bila lebih dari satu, daftar di atas baris menautkan tiap pesan ke field-nya. Kuantitas 0 dan harga di bawah 0 sudah ditandai sendiri. Setelah hapus muncul "Baris 2 dihapus" dengan Urungkan. Sebelum menyimpan, buang baris kosong dengan isBlankLine.
 * description.en: errors puts a message under the field of the wrong line (with aria-invalid and aria-describedby); with more than one, a list above the lines links each message to its field. A quantity of 0 and a price below 0 are flagged on their own. After a remove, "Row 2 removed" shows with Undo. Before saving, drop blank lines with isBlankLine.
 */
import { useState } from 'react';
import { Button, LineItems } from '@/components';
import { isBlankLine } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';

const START = [
  { key: '1', item: 'Kertas A4', qty: 0, unit: 'Rim', price: 52000 },
  { key: '2', item: '', qty: 2, unit: 'Box', price: 38000 },
  { key: '3', item: 'Map plastik', qty: 10, unit: 'Pcs', price: 3500 },
];

export default function Demo() {
  const [lines, setLines] = useState(START);
  const [saved, setSaved] = useState(null);
  // the app's own check: an item name is needed on every line that is not blank
  const errors = Object.fromEntries(lines.filter((l) => !isBlankLine(l) && !String(l.item ?? '').trim()).map((l) => [l.key, { item: 'Isi nama barang' }]));
  const save = () => setSaved(lines.filter((l) => !isBlankLine(l)).length);

  return (
    <>
      <LineItems value={lines} onChange={setLines} units={['Rim', 'Box', 'Pcs']} errors={errors} />
      <div className="mt-3 flex items-center gap-3">
        <Button type="primary" onClick={save}>
          Simpan
        </Button>
        {saved !== null && <span className="text-sm text-ink/65 dark:text-ink-dark/65">{saved} baris disimpan (baris kosong tidak ikut).</span>}
      </div>
    </>
  );
}
