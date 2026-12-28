/**
 * title: Urungkan dan simpan ke server
 * title.en: Undo and saving to the server
 * description: onChange menerima previous, yaitu array sebelum kartu dipindah. Simpan previous, tampilkan pesan dengan tombol Urungkan selama beberapa detik, dan kembalikan items ke previous bila tombol itu ditekan. Pola yang sama dipakai bila penyimpanan ke server gagal: kartu kembali ke tempat asalnya dan pesan gagal menjelaskan apa yang terjadi. Di sini setiap pindah ke "Ditolak" gagal disimpan.
 * description.en: onChange receives previous, the array before the card moved. Keep previous, show a message with an Undo button for a few seconds, and set items back to previous when it is pressed. The same pattern serves a save that fails on the server: the card goes back to where it was and an error message says what happened. Here every move to "Rejected" fails to save.
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, KanbanBoard } from '@/components';

const columns = [
  { key: 'baru', title: 'Baru', color: 'secondary' },
  { key: 'diproses', title: 'Diproses', color: 'warning' },
  { key: 'selesai', title: 'Selesai', color: 'success' },
  { key: 'ditolak', title: 'Ditolak', color: 'danger' },
];

const initial = [
  { key: 'TK-101', column: 'baru', title: 'Ganti lampu ruang rapat' },
  { key: 'TK-102', column: 'baru', title: 'Pasang rak arsip' },
  { key: 'TK-103', column: 'diproses', title: 'Servis pendingin ruangan' },
  { key: 'TK-104', column: 'selesai', title: 'Perbaiki kunci pintu gudang' },
];

const titleOf = (key) => columns.find((c) => c.key === key)?.title;
// a fake server call: moving to "Ditolak" fails
const save = (item) => new Promise((resolve, reject) => setTimeout(() => (item.column === 'ditolak' ? reject(new Error('server')) : resolve()), 600));

export default function Demo() {
  const [items, setItems] = useState(initial);
  const [last, setLast] = useState(null); // { text, previous?, type }
  const timer = useRef();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const show = (next) => {
    clearTimeout(timer.current);
    setLast(next);
    // the Undo offer stays 8 seconds; an error stays until closed
    if (next?.previous) timer.current = setTimeout(() => setLast(null), 8000);
  };

  return (
    <div className="grid gap-3">
      <div aria-live="polite">
        {last && (
          <Alert
            type={last.type}
            showIcon
            message={last.text}
            closable
            onClose={() => setLast(null)}
            action={
              last.previous && (
                <Button
                  size="small"
                  onClick={() => {
                    setItems(last.previous);
                    show(null);
                  }}
                >
                  Urungkan
                </Button>
              )
            }
          />
        )}
      </div>
      <KanbanBoard
        columns={columns}
        items={items}
        onChange={(next, { item, from, to, previous }) => {
          setItems(next);
          if (from === to) return;
          show({ type: 'info', text: `${item.key} dipindah ke ${titleOf(to)}.`, previous });
          save(item).catch(() => {
            if (!alive.current) return;
            // put the card back, unless the user moved something else meanwhile
            setItems((now) => (now === next ? previous : now));
            show({ type: 'error', text: `${item.key} gagal disimpan, kartu dikembalikan ke ${titleOf(from)}. Coba lagi nanti.` });
          });
        }}
      />
    </div>
  );
}
