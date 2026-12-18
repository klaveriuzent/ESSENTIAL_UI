/**
 * title: Progres sungguhan
 * title.en: Real progress
 * description: Bila progresnya diketahui (misalnya file yang sudah dimuat dari semuanya), berikan lewat percent. Garis mengikutinya dengan laju yang rata, tidak melesat di awal dan tidak melompat di akhir, lalu merayap pelan saat menunggu agar tidak terlihat macet. Di sini 12 file dimuat dengan jeda yang tidak teratur. Situs dokumentasi ini memakai cara yang sama saat memuat contoh.
 * description.en: When the progress is known (e.g. files loaded out of all), pass it as percent. The line follows it at one steady pace, no rush at the start and no jump at the end, and creeps slowly while it waits so it never looks stuck. Here 12 files load with uneven gaps. This documentation site does the same while it loads the examples.
 */
import { useRef, useState } from 'react';
import { Button, LoadingBar } from '@/components';

const FILES = 12;
// uneven gaps (ms) between files, like a real network
const GAPS = [120, 80, 450, 60, 90, 900, 70, 150, 60, 600, 100, 200];

export default function Demo() {
  const [loaded, setLoaded] = useState(null); // null: idle, else files loaded
  const timers = useRef([]);
  const start = () => {
    timers.current.forEach(clearTimeout);
    setLoaded(0);
    let at = 0;
    timers.current = GAPS.map((gap, i) => {
      at += gap;
      return setTimeout(() => setLoaded(i + 1 === FILES ? null : i + 1), at);
    });
  };
  const loading = loaded !== null;
  return (
    <div className="relative rounded-md border border-line p-6 pt-8 dark:border-line-dark">
      <LoadingBar loading={loading} fixed={false} percent={loading ? (loaded / FILES) * 100 : 100} />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={start} loading={loading}>
          Load 12 files
        </Button>
        <span className="text-sm text-ink/65 tabular-nums dark:text-ink-dark/65">{loading ? `${loaded} / ${FILES}` : 'Idle'}</span>
      </div>
    </div>
  );
}
