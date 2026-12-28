/**
 * title: Filter tersimpan
 * title.en: Saved filters
 * description: savedFilters menampilkan menu "Saved filters" di kanan: klik satu untuk memakainya, tombol tempat sampah untuk menghapusnya (tombolnya bertanya "Hapus?" sekali lagi karena tidak bisa diurungkan). onSaveFilter mengisi kolom "Save current filters" sehingga pengguna bisa menyimpan filter yang sedang aktif dengan nama sendiri, mis. "PR saya yang pending". Simpan daftarnya di server atau localStorage. search={false} menyembunyikan kotak pencarian.
 * description.en: savedFilters shows a "Saved filters" menu on the right: click one to use it, the bin button to delete it (it asks "Delete?" once more, as this cannot be undone). onSaveFilter adds a "Save current filters" box so users can keep the active filters under their own name, e.g. "My pending requests". Store the list on the server or in localStorage. search={false} hides the search box.
 */
import { useState } from 'react';
import { FilterBar, message } from '@/components';

const fields = [
  { key: 'department', label: 'Department', type: 'select', options: ['Operations', 'Office', 'Maintenance', 'Finance'].map((v) => ({ label: v, value: v })) },
  { key: 'requester', label: 'Requester', type: 'text' },
  { key: 'total', label: 'Total', type: 'number' },
  { key: 'submitted', label: 'Submitted', type: 'date' },
];

let next = 3;

export default function Demo() {
  const [filters, setFilters] = useState([]);
  const [saved, setSaved] = useState([
    { key: 's1', label: 'Maintenance, this month', value: [{ field: 'department', op: 'in', value: ['Maintenance'] }, { field: 'submitted', op: 'between', value: ['2026-12-01', '2026-12-31'] }] },
    { key: 's2', label: 'Large requests', value: [{ field: 'total', op: 'gt', value: 100000000 }] },
  ]);

  return (
    <div className="space-y-3">
      <FilterBar
        fields={fields}
        value={filters}
        onChange={setFilters}
        search={false}
        savedFilters={saved}
        onSaveFilter={(label, value) => {
          setSaved((list) => [...list, { key: `s${next++}`, label, value }]);
          message.success(`Saved "${label}"`);
        }}
        onDeleteSavedFilter={(key) => setSaved((list) => list.filter((s) => s.key !== key))}
      />
      <pre className="overflow-x-auto rounded-md bg-black/[0.04] p-3 text-xs dark:bg-white/5">{JSON.stringify(filters, null, 2)}</pre>
    </div>
  );
}
