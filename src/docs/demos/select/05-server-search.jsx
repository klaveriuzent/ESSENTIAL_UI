/**
 * title: Cari ke server, memuat, dan gagal
 * title.en: Server search, loading and failure
 * description: onSearch memberi teks yang diketik, jadi pilihan bisa diambil dari server (filterOption={false}). Selama loading, daftar menampilkan "Memuat…" dan pembaca layar mengumumkannya. loadError menampilkan pesan gagal dengan tombol "Coba lagi" (onRetry); teks pencarian tetap ada. maxTagCount meringkas pilihan ganda menjadi "+n". Hapus pilihan dengan Backspace, × atau tombol kosongkan bisa diurungkan dengan Ctrl+Z.
 * description.en: onSearch gives the typed text, so options can come from a server (filterOption={false}). While loading, the list shows "Loading…" and screen readers announce it. loadError shows a failure message with a "Try again" button (onRetry); the search text stays. maxTagCount sums up multiple choices as "+n". Removing with Backspace, × or the clear button can be undone with Ctrl+Z.
 */
import { useEffect, useRef, useState } from 'react';
import { Checkbox, Select } from '@/components';

const ITEMS = ['Kertas A4', 'Tinta printer hitam', 'Map plastik', 'Pulpen biru', 'Stapler', 'Isi staples', 'Spidol papan', 'Penghapus papan', 'Amplop cokelat', 'Lakban bening'];

export default function Demo() {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fail, setFail] = useState(false);
  const text = useRef('');
  const timer = useRef(undefined);

  // a pretend server: answers after 600 ms (or fails when the box is ticked)
  const load = (q) => {
    text.current = q;
    clearTimeout(timer.current);
    setLoading(true);
    setFailed(false);
    timer.current = setTimeout(() => {
      setLoading(false);
      if (fail) {
        setFailed(true);
        return;
      }
      setOptions(ITEMS.filter((i) => i.toLowerCase().includes(q.toLowerCase())).map((i) => ({ label: i, value: i })));
    }, 600);
  };
  // no state change after the demo is gone
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="grid max-w-md gap-3">
      <Checkbox checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Buat server gagal
      </Checkbox>
      <Select
        mode="multiple"
        maxTagCount={2}
        allowClear
        options={options}
        filterOption={false}
        loading={loading}
        loadError={failed || undefined}
        onRetry={() => load(text.current)}
        onSearch={load}
        onOpenChange={(open) => open && options.length === 0 && !loading && load(text.current)}
        placeholder="Cari barang"
        aria-label="Barang"
      />
    </div>
  );
}
