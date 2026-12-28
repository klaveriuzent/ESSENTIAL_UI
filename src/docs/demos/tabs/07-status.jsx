/**
 * title: Tanda isian salah atau belum disimpan
 * title.en: Errors or unsaved changes in a tab
 * description: status: 'error' memberi titik merah dan status: 'dirty' titik kuning pada tab, jadi kesalahan atau perubahan di tab lain tidak terlewat. Pembaca layar juga mendengar keterangannya. Isi panel yang sudah pernah dibuka tetap terpasang, jadi isian tidak hilang saat pindah tab.
 * description.en: status: 'error' puts a red dot and status: 'dirty' an amber dot on the tab, so errors or changes in another tab are not missed. Screen readers hear it too. Panels that were opened stay mounted, so what was typed is not lost when switching tabs.
 */
import { useState } from 'react';
import { Input, Tabs } from '@/components';

// the note as last saved
const SAVED_NOTE = '';

export default function Demo() {
  const [vendor, setVendor] = useState('');
  const [note, setNote] = useState('');

  const items = [
    {
      key: 'vendor',
      label: 'Pemasok',
      status: vendor.trim() ? undefined : 'error',
      children: (
        <label className="flex max-w-sm flex-col gap-1 text-sm">
          Nama pemasok (wajib)
          <Input value={vendor} onChange={(e) => setVendor(e.target.value)} status={vendor.trim() ? undefined : 'error'} />
        </label>
      ),
    },
    {
      key: 'note',
      label: 'Catatan',
      status: note !== SAVED_NOTE ? 'dirty' : undefined,
      children: (
        <label className="flex max-w-sm flex-col gap-1 text-sm">
          Catatan untuk gudang
          <Input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      ),
    },
  ];

  return <Tabs type="line" items={items} />;
}
