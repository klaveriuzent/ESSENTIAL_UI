/**
 * title: Lompat ke sel dari luar
 * title.en: Jump to a cell from outside
 * description: ref memberi focusCell(rowIndex, kolom) untuk memilih sel dan memfokuskan grid dari luar, mis. dari daftar masalah di bawah. rowLabel mengganti nomor baris dengan nomor dari file (di kolom nomor, pesan status, dan tombol hapus), dan aria-labelledby menamai grid dengan judul di atasnya.
 * description.en: The ref gives focusCell(rowIndex, column) to select a cell and focus the grid from outside, e.g. from the problem list below. rowLabel replaces the row number with the number from the file (in the number column, the status message and the delete button), and aria-labelledby names the grid with the heading above it.
 */
import { useId, useRef, useState } from 'react';
import { Button, EditableGrid } from '@/components';

const columns = [
  { key: 'code', title: 'Kode', width: 120, required: true },
  { key: 'name', title: 'Nama barang', width: 200, required: true },
  { key: 'qty', title: 'Qty', type: 'number', width: 90, min: 1 },
];

const initial = [
  { key: 'r12', line: 12, code: 'MAT-800012', name: 'Kertas HVS A4', qty: 10 },
  { key: 'r13', line: 13, code: '', name: 'Map plastik', qty: 25 },
  { key: 'r14', line: 14, code: 'MAT-800014', name: 'Pulpen hitam', qty: 0 },
];

export default function Demo() {
  const [rows, setRows] = useState(initial);
  const grid = useRef(null);
  const titleId = useId();
  // the problems as [row index, column key], in grid order
  const problems = rows.flatMap((row, r) => [!row.code && [r, 'code', 'Kode wajib diisi'], !row.name && [r, 'name', 'Nama wajib diisi'], typeof row.qty === 'number' && row.qty < 1 && [r, 'qty', 'Qty minimal 1']].filter(Boolean));

  return (
    <div className="mx-auto grid max-w-3xl gap-3">
      <h4 id={titleId} className="text-sm font-semibold">
        Baris dari file impor
      </h4>
      <EditableGrid ref={grid} columns={columns} value={rows} onChange={setRows} rowLabel={(row) => row.line ?? '-'} allowAddRow={false} height="min(240px, 60vh)" aria-labelledby={titleId} />
      {problems.length > 0 && (
        <ul className="grid gap-1 text-sm">
          {problems.map(([r, key, text]) => (
            <li key={`${r}:${key}`}>
              <Button type="link" size="small" onClick={() => grid.current?.focusCell(r, key)}>
                Baris {rows[r].line ?? '-'}: {text}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
