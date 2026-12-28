/**
 * title: Dasar dan grup
 * title.en: Basic and group
 * description: Checkbox tunggal memakai checked/onChange (e.target.checked). Checkbox.Group menerima options dan mengembalikan array nilai yang dicentang; beri grup nama dengan aria-label (di dalam Form.Item namanya dari label). indeterminate cocok untuk kotak "pilih semua", dan teks "2 dari 4" menyebut cakupannya. Pilihan nonaktif bisa memberi alasan lewat disabledReason, dan description menambah teks di bawah label.
 * description.en: A single Checkbox uses checked/onChange (e.target.checked). Checkbox.Group takes options and returns the array of checked values; name the group with aria-label (inside a Form.Item the label names it). indeterminate suits a "select all" box, and a "2 of 4" text states its scope. A disabled option can give its reason with disabledReason, and description adds text under the label.
 */
import { useState } from 'react';
import { Checkbox } from '@/components';

const options = ['Kantor', 'Gudang', 'Pabrik', 'Toko'];

export default function Demo() {
  const [checked, setChecked] = useState(['Kantor']);
  const all = checked.length === options.length;

  return (
    <div className="space-y-4">
      <Checkbox defaultChecked>Ingat saya</Checkbox>
      <div>
        <Checkbox indeterminate={checked.length > 0 && !all} checked={all} onChange={(e) => setChecked(e.target.checked ? options : [])}>
          Semua lokasi ({checked.length} dari {options.length} lokasi dipilih)
        </Checkbox>
        <div className="mt-2 border-t border-line pt-2">
          <Checkbox.Group aria-label="Lokasi" options={options} value={checked} onChange={setChecked} />
        </div>
      </div>
      <Checkbox.Group
        aria-label="Notifikasi"
        options={[
          { label: 'Email', value: 'email', description: 'Ringkasan harian pukul 08.00' },
          { label: 'SMS', value: 'sms', disabled: true, disabledReason: 'Nomor ponsel belum diverifikasi' },
        ]}
        defaultValue={['email']}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(checked)}</p>
    </div>
  );
}
