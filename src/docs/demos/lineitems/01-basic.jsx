/**
 * title: Baris barang PR/PO
 * title.en: PR / PO lines
 * description: Ubah nama barang, qty, satuan, atau harga; jumlah per baris, subtotal, diskon, PPN, dan total langsung dihitung ulang. Tambah baris dengan tombol di bawah, hapus dengan ikon tempat sampah (lalu Urungkan bila keliru). units mengisi pilihan satuan, taxRate={0.11} menambah baris PPN 11%, discount mengurangi sebelum pajak. readOnly menampilkannya sebagai teks, mis. di halaman detail PO.
 * description.en: Change an item, quantity, unit, or price; the line amount, subtotal, discount, PPN, and total update right away. Add a line with the button below, remove one with the trash icon (then Undo if it was a mistake). units fills the unit choices, taxRate={0.11} adds a PPN 11% row, discount comes off before tax. readOnly shows it as text, e.g. on a PO detail page.
 * control: readOnly = boolean
 * control: discount = boolean
 */
import { useState } from 'react';
import { LineItems } from '@/components';

const initial = [
  { key: 'a', item: 'Safety Helmet', qty: 10, unit: 'Pcs', price: 185000 },
  { key: 'b', item: 'Work Gloves', qty: 25, unit: 'Pair', price: 42000 },
  { key: 'c', item: 'Hydraulic Oil 20L', qty: 2, unit: 'Pail', price: 1250000 },
];

export default function Demo({ readOnly = false, discount = false }) {
  const [rows, setRows] = useState(initial);
  const [sum, setSum] = useState(null);

  return (
    <>
      <LineItems
        value={rows}
        onChange={setRows}
        units={['Pcs', 'Pair', 'Box', 'Pail', 'Unit']}
        taxRate={0.11}
        taxLabel="PPN 11%"
        discount={discount ? 250000 : 0}
        readOnly={readOnly}
        onTotalsChange={setSum}
      />
      <p className="mt-3 text-sm break-all text-ink/65 dark:text-ink-dark/65">onTotalsChange: {JSON.stringify(sum)}</p>
    </>
  );
}
