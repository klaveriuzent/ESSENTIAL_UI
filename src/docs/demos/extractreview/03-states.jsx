/**
 * title: Memuat, gagal, dan kosong
 * title.en: Loading, failed and empty
 * description: loading menampilkan status memuat selama layanan baca dokumen bekerja. error menampilkan pesan gagal (true untuk teks bawaan) dan tombol Coba lagi bila onRetry diberikan. Tanpa field terbaca, panel mengajak mengisi sendiri (ganti teksnya lewat empty). Selama memuat atau gagal, tombol Pakai tidak aktif.
 * description.en: loading shows a loading state while the document service works. error shows a failure message (true for the default text) and a Try again button when onRetry is given. With no fields read, the panel asks to fill them in by hand (change the text with empty). While loading or failed, the Use button is off.
 */
import { useEffect, useRef, useState } from 'react';
import { ExtractReview, Segmented } from '@/components';
import { EXTRACTED, ID_TEXTS, QUOTATION_SRC } from './_quotation.js';

const OPTIONS = [
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

export default function Demo() {
  const [state, setState] = useState('loading');
  const [fields, setFields] = useState([]);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // "try again": read for a moment, then show the fields
  const retry = () => {
    setState('loading');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setFields(EXTRACTED);
      setState('done');
    }, 1200);
  };

  return (
    <div className="space-y-3">
      <Segmented
        aria-label="Keadaan panel"
        options={OPTIONS}
        value={state === 'done' ? undefined : state}
        onChange={(v) => {
          clearTimeout(timer.current);
          setFields([]);
          setState(v);
        }}
      />
      <ExtractReview
        document={{ src: QUOTATION_SRC, alt: 'Surat penawaran' }}
        fields={fields}
        previewHeight={360}
        locale={ID_TEXTS}
        loading={state === 'loading'}
        error={state === 'error'}
        onRetry={retry}
        onSubmit={() => {}}
      />
    </div>
  );
}
