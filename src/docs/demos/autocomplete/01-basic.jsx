/**
 * title: Dasar
 * title.en: Basic
 * description: Isian teks bebas dengan saran di bawahnya. options bisa berupa string atau { value, label, description }; saran disaring sesuai teks yang diketik dan bagian yang cocok ditebalkan. Panah atas/bawah memilih, Enter mengisi, Esc menutup (clearOnEscape: Esc kedua mengosongkan isian). Enter tanpa memilih hanya mengisi saran pertama bila salah satu katanya diawali teks ketikan, jadi nama baru tidak tertimpa. Bila nama vendor belum ada di daftar, teks yang diketik tetap menjadi nilainya. backfill mengisi field saat bergerak dengan panah.
 * description.en: A free text field with suggestions below it. options can be strings or { value, label, description }; suggestions are filtered by the typed text and the matching part is bold. Up / down choose, Enter fills in, Esc closes (clearOnEscape: a second Esc empties the field). Enter without choosing fills in the first suggestion only when one of its words starts with the typed text, so a new name is not replaced. When a vendor name is not in the list yet, the typed text simply stays the value. backfill fills the field while moving with the arrows.
 * control: backfill = boolean
 */
import { useState } from 'react';
import { AutoComplete } from '@/components';

const VENDORS = [
  { value: 'PT Alfa Komputer', description: 'IT & elektronik · Medan' },
  { value: 'PT Charlie Stationery', description: 'ATK · Jakarta' },
  { value: 'CV Foxtrot Safety', description: 'APD · Pekanbaru' },
  { value: 'PT Oscar Baja Prima', description: 'Material konstruksi · Palembang' },
  { value: 'PT Alfa Logistik Nusantara', description: 'Jasa angkut · Jakarta' },
  { value: 'CV Mike Teknik', description: 'Peralatan kantor · Medan', disabled: true },
];

export default function Demo({ backfill = false }) {
  const [vendor, setVendor] = useState('');
  const [picked, setPicked] = useState(null);

  return (
    <div className="mx-auto grid max-w-md gap-2">
      <span className="text-sm font-medium">Nama vendor</span>
      <AutoComplete
        options={VENDORS}
        value={vendor}
        onChange={setVendor}
        onSelect={(v) => setPicked(v)}
        backfill={backfill}
        allowClear
        clearOnEscape
        placeholder="Ketik nama vendor, mis. alfa"
        locale={{ notFound: 'Vendor baru, belum terdaftar. Teks yang diketik tetap dipakai' }}
        aria-label="Nama vendor"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        value: {JSON.stringify(vendor)} · onSelect: {JSON.stringify(picked)}
      </p>
    </div>
  );
}
