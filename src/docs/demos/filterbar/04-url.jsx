/**
 * title: Filter di alamat halaman
 * title.en: Filters in the page address
 * description: serializeFilters(filters) mengubah filter menjadi teks pendek untuk parameter URL, parseFilters(teks, fields) membacanya kembali (teks rusak menghasilkan []). Simpan dengan history.replaceState agar tautan bisa dibagikan dan filter tetap ada setelah halaman dimuat ulang. searchDebounce={300} menunggu pengguna selesai mengetik sebelum onSearch dipanggil, sehingga jumlah hasil di extra dibacakan sekali, bukan di setiap ketukan. maxChips={2} melipat chip berikutnya di balik tombol "+N filter".
 * description.en: serializeFilters(filters) turns the filters into a short text for a URL parameter, parseFilters(text, fields) reads it back (a broken text gives []). Store it with history.replaceState so links can be shared and the filters survive a reload. searchDebounce={300} waits until the user stops typing before calling onSearch, so the result count in extra is read out once, not on every keystroke. maxChips={2} folds further chips behind a "+N filters" button.
 */
import { useState } from 'react';
import { Button, FilterBar, Typography, applyFilters, parseFilters, serializeFilters } from '@/components';

const option = (v) => ({ label: v, value: v });

const fields = [
  { key: 'item', label: 'Barang', type: 'text' },
  { key: 'warehouse', label: 'Gudang', type: 'select', options: ['Gudang A', 'Gudang B', 'Gudang C'].map(option) },
  { key: 'stock', label: 'Stok', type: 'number' },
];

const rows = [
  { item: 'Kursi kantor', warehouse: 'Gudang A', stock: 40 },
  { item: 'Meja lipat', warehouse: 'Gudang B', stock: 12 },
  { item: 'Lemari arsip', warehouse: 'Gudang A', stock: 5 },
  { item: 'Helm proyek', warehouse: 'Gudang C', stock: 120 },
  { item: 'Sarung tangan', warehouse: 'Gudang C', stock: 300 },
];

// In an app: const start = parseFilters(new URLSearchParams(location.search).get('f'), fields);
const START = '?f=' + encodeURIComponent(serializeFilters([{ field: 'warehouse', op: 'in', value: ['Gudang A', 'Gudang C'] }, { field: 'stock', op: 'gte', value: 10 }]));

export default function Demo() {
  const [address, setAddress] = useState(START);
  const [filters, setFilters] = useState(() => parseFilters(new URLSearchParams(START).get('f'), fields));
  const [search, setSearch] = useState('');
  const shown = applyFilters(rows, filters, fields, search);

  const change = (next) => {
    setFilters(next);
    const text = serializeFilters(next);
    // In an app: history.replaceState(null, '', text ? `?f=${encodeURIComponent(text)}` : location.pathname);
    setAddress(text ? '?f=' + encodeURIComponent(text) : '');
  };

  return (
    <div className="space-y-3">
      <FilterBar fields={fields} value={filters} onChange={change} onSearch={setSearch} searchDebounce={300} maxChips={2} extra={`${shown.length} dari ${rows.length} barang`} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Typography.Text type="secondary">Alamat halaman:</Typography.Text>
        <Typography.Text code className="break-all">
          /stok{address}
        </Typography.Text>
        <Button size="small" onClick={() => setFilters(parseFilters(new URLSearchParams(address).get('f'), fields))}>
          Muat ulang dari alamat
        </Button>
      </div>
      <ul className="list-disc pl-5 text-sm">
        {shown.map((r) => (
          <li key={r.item}>
            {r.item} · {r.warehouse} · {r.stock}
          </li>
        ))}
      </ul>
    </div>
  );
}
