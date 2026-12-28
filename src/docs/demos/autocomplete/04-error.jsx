/**
 * title: Saat server gagal
 * title.en: When the server fails
 * description: Bila pencarian ke server gagal, isi error agar daftar menampilkan pesan galat dan tombol "Coba lagi" (bukan "tidak ada saran"); teks yang sudah diketik tetap ada. Coba lagi bisa lewat Enter di field, Tab ke tombolnya, atau klik; bawaannya memanggil onSearch lagi dengan teks yang sama (atau onRetry). Selama memuat, jumlah saran, "Mencari…", dan galat juga diumumkan ke pembaca layar. Nyalakan gagal untuk mencoba.
 * description.en: When the server search fails, set error so the list shows an error message and a "Try again" button (not "no suggestions"); the typed text stays. Try again works with Enter in the field, Tab to the button, or a click; by default it calls onSearch again with the same text (or onRetry). While loading, the number of suggestions, "Searching…" and the error are also announced to screen readers. Turn on fail to try it.
 * control: fail = boolean
 */
import { useEffect, useRef, useState } from 'react';
import { AutoComplete } from '@/components';

const UNITS = ['Gudang Pusat', 'Gudang Barat', 'Gudang Timur', 'Kantor Cabang Utara', 'Kantor Cabang Selatan', 'Bengkel Alat Berat'];

/** Pretend server: answers after 0.6 s, or fails while `fail` is on. */
const searchUnits = (q, fail) =>
  new Promise((resolve, reject) => {
    setTimeout(() => (fail ? reject(new Error('timeout')) : resolve(UNITS.filter((u) => u.toLowerCase().includes(q.trim().toLowerCase())))), 600);
  });

export default function Demo({ fail = false }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const last = useRef(0);
  const failRef = useRef(fail);
  failRef.current = fail;

  useEffect(
    () => () => {
      last.current = -1; // ignore answers that arrive after unmount
    },
    []
  );

  const search = (q) => {
    const call = ++last.current;
    setError(false);
    if (!q.trim()) {
      setOptions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    searchUnits(q, failRef.current).then(
      (rows) => {
        if (call !== last.current) return; // an older answer arriving late
        setOptions(rows);
        setLoading(false);
      },
      () => {
        if (call !== last.current) return;
        setError(true);
        setLoading(false);
      }
    );
  };

  return (
    <div className="mx-auto grid max-w-md gap-2">
      <span className="text-sm font-medium">Unit penerima</span>
      <AutoComplete
        value={text}
        onChange={setText}
        onSearch={search}
        options={options}
        filterOption={false}
        loading={loading}
        error={error}
        allowClear
        placeholder="Ketik nama unit, mis. gudang"
        aria-label="Unit penerima"
      />
    </div>
  );
}
