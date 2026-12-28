/**
 * title: Memuat, gagal, dan kosong
 * title.en: Loading, failed and empty
 * description: loading menampilkan kerangka di grid dan pembaca layar mendengar "Memuat jadwal"; toolbar tetap bisa dipakai dan slot tidak bisa dipesan sampai data datang. error mengganti grid dengan pesan dan tombol "Coba lagi" yang memanggil onRetry; bila fokus ada di grid, fokus pindah ke tombol itu. Hari tanpa jadwal memberi tahu cara membuat booking. Persempit jendela di bawah 640 px untuk melihat daftar per ruang.
 * description.en: loading shows placeholders in the grid and screen readers hear "Loading schedule"; the toolbar still works and slots cannot be booked until the data arrives. error replaces the grid with a message and a "Try again" button that calls onRetry; when the focus was in the grid it moves to that button. A day without bookings says how to make one. Make the window narrower than 640 px to see the list per room.
 */
import { useEffect, useRef, useState } from 'react';
import { message, Radio, Scheduler } from '@/components';
import { ID_LOCALE, ROOMS, ROOM_EVENTS, dayISO } from './_data.js';

export default function Demo() {
  const [state, setState] = useState('loading');
  const [date, setDate] = useState(dayISO(0));
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const retry = () => {
    setState('loading');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('ready'), 1200);
  };

  return (
    <div className="flex flex-col gap-3">
      <Radio.Group
        optionType="button"
        size="small"
        aria-label="Keadaan data"
        value={state}
        onChange={(e) => setState(e.target.value)}
        options={[
          { label: 'Memuat', value: 'loading' },
          { label: 'Gagal', value: 'error' },
          { label: 'Kosong', value: 'empty' },
          { label: 'Ada data', value: 'ready' },
        ]}
      />
      <Scheduler
        resources={ROOMS}
        events={state === 'ready' ? ROOM_EVENTS : []}
        views={['day']}
        date={date}
        onDateChange={setDate}
        loading={state === 'loading'}
        error={state === 'error'}
        onRetry={retry}
        onSlotClick={({ start, end }) => message.info(`Pesan ${start.slice(11).replace(':', '.')}–${end.slice(11).replace(':', '.')}`)}
        locale={ID_LOCALE}
        aria-label="Jadwal ruang rapat"
      />
    </div>
  );
}
