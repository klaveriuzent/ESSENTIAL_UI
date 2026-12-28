/**
 * title: Cari ke server
 * title.en: Search on the server
 * description: Untuk data besar seperti master material, onSearch dipanggil setiap kali teks berubah; ambil hasilnya dari server lalu isi options. filterOption={false} karena hasil server sudah tersaring, dan loading menampilkan ikon putar selama menunggu; hasil lama tetap tampil redup di bawah baris "Mencari…". label boleh berupa elemen, mis. kode material di depan namanya.
 * description.en: For large data like the material master, onSearch is called whenever the text changes; fetch the results from the server and fill options. filterOption={false} because server results are already filtered, and loading shows a spinner while waiting; old results stay dimmed under a "Searching…" row. label may be an element, e.g. the material code before its name.
 */
import { useEffect, useRef, useState } from 'react';
import { AutoComplete, SearchIcon } from '@/components';

const MATERIALS = [
  ['MAT-100231', 'Laptop kerja 14", RAM 16 GB'],
  ['MAT-100587', 'Printer laser A4'],
  ['MAT-204115', 'Helm safety kelas E'],
  ['MAT-204118', 'Sepatu safety ukuran 42'],
  ['MAT-300042', 'Paket ATK kantor'],
  ['MAT-410007', 'Baja ringan C75 tebal 0,75 mm'],
  ['MAT-410019', 'Atap galvalum 0,35 mm'],
  ['MAT-520300', 'Tinta printer hitam, 1 liter'],
  ['MAT-520311', 'Filter air dispenser'],
];

/** Pretend server: finds code or name, answers after 0.5 s. */
const searchMaterials = (q) =>
  new Promise((resolve) => {
    const needle = q.trim().toLowerCase();
    setTimeout(() => resolve(MATERIALS.filter(([code, name]) => `${code} ${name}`.toLowerCase().includes(needle)).slice(0, 6)), 500);
  });

export default function Demo() {
  const [text, setText] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    if (!text.trim()) {
      setOptions([]);
      setLoading(false);
      return;
    }
    const call = ++last.current;
    setLoading(true);
    searchMaterials(text).then((rows) => {
      if (call !== last.current) return; // an older answer arriving late
      setOptions(
        rows.map(([code, name]) => ({
          value: name,
          label: (
            <span className="flex gap-2">
              <span className="font-mono text-xs leading-5 text-ink/65 dark:text-ink-dark/65">{code}</span>
              {name}
            </span>
          ),
        }))
      );
      setLoading(false);
    });
  }, [text]);

  return (
    <div className="mx-auto grid max-w-md gap-2">
      <span className="text-sm font-medium">Material</span>
      <AutoComplete
        value={text}
        onSearch={setText}
        onChange={setText}
        options={options}
        filterOption={false}
        loading={loading}
        prefix={<SearchIcon />}
        placeholder="Kode atau nama material"
        locale={{ notFound: 'Material tidak ditemukan', loading: 'Mencari…' }}
        aria-label="Material"
      />
    </div>
  );
}
