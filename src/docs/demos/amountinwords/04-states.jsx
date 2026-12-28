/**
 * title: Nominal kosong dan tidak valid
 * title.en: Empty and invalid amounts
 * description: Ketik nominal dengan format Indonesia, mis. 1.250.000,50; decimalSeparator="," membaca titik sebagai pemisah ribuan. Kosongkan isian untuk melihat tanda "—", atau ketik huruf untuk melihat "Nominal tidak valid" dengan atribut data-invalid="true", supaya dokumen cetak tidak pernah menampilkan baris terbilang yang kosong.
 * description.en: Type an amount in Indonesian format, e.g. 1.250.000,50; decimalSeparator="," reads dots as thousands separators. Clear the field to see the "—" mark, or type letters to see "Invalid amount" with data-invalid="true", so a printed document never shows an empty words line.
 */
import { useState } from 'react';
import { AmountInWords, Input } from '@/components';

export default function Demo() {
  const [value, setValue] = useState('1.250.000,50');

  return (
    <div className="flex max-w-xl flex-col gap-3">
      <Input value={value} onChange={(e) => setValue(e.target.value)} aria-label="Nominal" placeholder="mis. 1.250.000,50" />
      <AmountInWords value={value} lang="id" decimalSeparator="," label="Terbilang" locale={{ invalid: 'Nominal tidak valid', empty: 'Belum ada nominal' }} />
    </div>
  );
}
