/**
 * title: Dasar
 * title.en: Basic
 * description: Ketik angka saja; titik ribuan muncul otomatis dan kursor tetap di tempatnya. onChange menerima angka mentah (atau null bila kosong), siap disimpan. precision menambah desimal (dengan koma; titik dari keypad ponsel juga dibaca sebagai koma). Tempel "1,250,000.50" atau "Rp 1.250.000" dan angkanya terbaca benar; tempelan yang tidak jelas ditolak dengan contoh format. min/max diperiksa saat isian ditinggalkan atau Enter ditekan: nilainya tidak diubah diam-diam, melainkan muncul pesan "Maksimal Rp 50.000.000".
 * description.en: Just type digits; the thousands dots appear by themselves and the caret stays put. onChange receives the plain number (or null when empty), ready to save. precision adds decimals (after a comma; a dot from a phone keypad is read as the comma too). Paste "1,250,000.50" or "Rp 1.250.000" and the number is read right; an unclear paste is refused with an example of the format. min / max are checked when the field is left or Enter is pressed: the value is not changed silently, a message "At most Rp 50.000.000" shows instead.
 * control: precision = 0* | 2
 * control: variant = outlined* | filled | underlined
 */
import { useState } from 'react';
import { CurrencyInput } from '@/components';

export default function Demo({ precision = '0', variant = 'outlined' }) {
  const [price, setPrice] = useState(1250000);
  const [budget, setBudget] = useState(null);

  return (
    <div className="grid max-w-md gap-4">
      <label className="grid gap-1.5 text-sm">
        Harga satuan
        <CurrencyInput value={price} onChange={setPrice} precision={Number(precision)} variant={variant} allowClear />
      </label>
      <label className="grid gap-1.5 text-sm">
        Anggaran (Rp 10.000 sampai Rp 50.000.000)
        <CurrencyInput value={budget} onChange={setBudget} min={10000} max={50000000} placeholder="0" precision={Number(precision)} variant={variant} />
      </label>
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        value: {JSON.stringify(price)} · {JSON.stringify(budget)}
      </p>
    </div>
  );
}
