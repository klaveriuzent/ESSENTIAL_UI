/**
 * title: Pemisah angka, tempel, dan pesan batas
 * title.en: Number separators, paste and limit messages
 * description: Pemisah ribuan dan desimal mengikuti format global locale (id_ID: titik ribuan, koma desimal), jadi "1.000" dibaca 1000 dan "2,5" tampil "2,5". format="thousands" mengelompokkan angka saat kotak tidak diketik. Teks tempelan dibersihkan dulu: coba tempel "Rp 1.250.000". groupSeparator / decimalSeparator mengganti pemisahnya per kotak.
 * description.en: The thousands and decimal separators follow the locale's global format (id_ID: dot for thousands, comma for decimals), so "1.000" reads as 1000 and "2,5" shows as "2,5". format="thousands" groups the digits while the field is not being typed in. Pasted text is cleaned first: try pasting "Rp 1.250.000". groupSeparator / decimalSeparator change the separators per field.
 */
import { useState } from 'react';
import { ConfigProvider, InputNumber, idID } from '@/components';

export default function Demo() {
  const [budget, setBudget] = useState(1250000);
  const [rate, setRate] = useState(2.5);

  return (
    <ConfigProvider locale={idID}>
      <div className="grid max-w-xs gap-3">
        <InputNumber aria-label="Anggaran" addonBefore="Rp" format="thousands" min={0} max={50000000} value={budget} onChange={setBudget} />
        <InputNumber aria-label="Bunga per bulan" addonAfter="%" min={0} max={10} step={0.25} value={rate} onChange={setRate} />
        <InputNumber aria-label="Berat dengan pemisah sendiri" format="thousands" groupSeparator=" " decimalSeparator="," precision={2} defaultValue={12500.5} />
        <p className="text-sm text-ink/65 dark:text-ink-dark/65">
          Anggaran: {JSON.stringify(budget)} · Bunga: {JSON.stringify(rate)}
        </p>
      </div>
    </ConfigProvider>
  );
}
