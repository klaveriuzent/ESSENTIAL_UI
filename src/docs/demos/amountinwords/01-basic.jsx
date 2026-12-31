/**
 * title: Terbilang
 * title.en: Amount in words
 * description: AmountInWords menuliskan nominal dengan huruf, seperti baris "Terbilang" di invoice dan bukti bayar. Ketik nominal lalu ganti bahasa, mata uang, desimal (koma atau sen), dan huruf besar. Fungsi terbilang(nilai, opsi) memberi teks yang sama untuk dipakai di luar komponen, mis. saat membuat PDF.
 * description.en: AmountInWords writes an amount out in words, like the "In words" line on invoices and payment vouchers. Type an amount, then change the language, currency, decimals (point or cents), and capitalization. The terbilang(value, options) function returns the same text for use outside the component, e.g. when building a PDF.
 * control: lang = id | en
 * control: currency = rupiah | dolar | none
 * control: fraction = point | cents
 * control: capitalize = sentence | title | upper
 */
import { useId, useState } from 'react';
import { AmountInWords, CurrencyInput, terbilang } from '@/components';

export default function Demo({ lang = 'id', currency = 'rupiah', fraction = 'point', capitalize = 'sentence' }) {
  const [value, setValue] = useState(1_250_000.5);
  const wordsId = useId();
  const words = { lang, currency: currency === 'none' ? '' : currency, fraction, capitalize };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <CurrencyInput value={value} onChange={setValue} precision={2} aria-label="Nominal" aria-describedby={wordsId} />
      {/* the words describe the field: a screen reader reads them after the number */}
      <AmountInWords id={wordsId} value={value} {...words} label={lang === 'id' ? 'Terbilang' : 'In words'} />
      <div className="rounded-lg border border-line p-3 text-sm dark:border-line-dark">
        <div className="mb-1 text-xs text-ink/65 dark:text-ink-dark/65">terbilang(...)</div>
        <ul className="flex flex-col gap-1">
          {[0, 11, 100, 1000, 1_001_000, 1e12, -2500].map((n) => (
            <li key={n} className="flex gap-3">
              <span className="w-32 shrink-0 text-right tabular-nums text-ink/65 dark:text-ink-dark/65">{n.toLocaleString('id-ID')}</span>
              <span className="italic">{terbilang(n, words)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
