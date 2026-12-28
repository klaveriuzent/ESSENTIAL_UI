/**
 * title: Memuat & gagal
 * title.en: Loading & error
 * description: loading menampilkan ikon putar di field dan "Memuat…" di dropdown. error menampilkan pesan gagal di dropdown (true memakai teks locale), dan onRetry menambah tombol "Coba lagi". Pembaca layar mendengar status ini, jumlah hasil cari, dan tag yang dihapus.
 * description.en: loading shows a spinner in the field and "Loading…" in the dropdown. error shows a failure message in the dropdown (true uses the locale text), and onRetry adds a "Retry" button. Screen readers hear these states, the number of search results and removed tags.
 */
import { useEffect, useRef, useState } from 'react';
import { TreeSelect } from '@/components';
import { COST_CENTERS } from '../tree/_data.jsx';

export default function Demo() {
  const [state, setState] = useState('loading');
  const [value, setValue] = useState();
  const attempt = useRef(0);
  const timer = useRef(undefined);

  // the first load fails, a retry succeeds
  const load = () => {
    setState('loading');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(attempt.current++ === 0 ? 'error' : 'done'), 1200);
  };
  useEffect(() => {
    load();
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <div className="grid max-w-md gap-1.5">
      <span className="text-sm font-medium">Pusat biaya</span>
      <TreeSelect
        treeData={state === 'done' ? COST_CENTERS : []}
        loading={state === 'loading'}
        error={state === 'error'}
        onRetry={load}
        value={value}
        onChange={setValue}
        showSearch
        allowClear
        treeDefaultExpandAll
        placeholder="Pilih pusat biaya"
        aria-label="Pusat biaya"
      />
    </div>
  );
}
