/**
 * title: Tombol alat di judul
 * title.en: Header tools
 * description: tools menaruh tombol kecil di kanan judul. collapse melipat isi kartu (collapsed / defaultCollapsed / onCollapse untuk mengaturnya), maximize membuka kartu memenuhi layar (Esc atau klik di luar untuk kembali), reload memanggil onReload (bila mengembalikan Promise, isi kartu menampilkan placeholder sampai selesai), dan close menghapus kartu lalu memindah fokus ke elemen berikutnya (onClose dengan e.preventDefault() untuk membatalkan, misalnya untuk menghapus kartu sendiri dan menawarkan Urungkan seperti kartu Notes). Bila onReload gagal (Promise ditolak), kartu menampilkan pesan dengan tombol Coba lagi. Setiap tombol alat menyebut judul kartunya untuk pembaca layar. Elemen lain di dalam tools tampil apa adanya, dan extra tetap bisa dipakai bersama tools.
 * description.en: tools puts small buttons at the right of the header. collapse folds the card body away (collapsed / defaultCollapsed / onCollapse control it), maximize opens the card over the whole window (Esc or a click outside goes back), reload calls onReload (when it returns a Promise, the body shows the placeholder until it settles), and close removes the card and moves the focus to the next element (onClose with e.preventDefault() cancels it, e.g. to remove the card yourself and offer Undo like the Notes card). When onReload fails (a rejected Promise), the card shows a message with a Try again button. Every tool button names its card for screen readers. Any other element in tools is shown as is, and extra still works next to tools.
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Card, Statistic, Tiny } from '@/components';

const fetchLatest = () => new Promise((resolve) => setTimeout(resolve, 900)); // stands in for an API call

export default function Demo() {
  const [orders, setOrders] = useState([12, 18, 15, 22, 19, 27, 31]);
  const [notesOpen, setNotesOpen] = useState(true);
  const undoRef = useRef(null);
  // the closed card leaves an Undo button behind; the focus goes there so keyboard users keep their place
  useEffect(() => {
    if (!notesOpen) undoRef.current?.querySelector('button')?.focus();
  }, [notesOpen]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card
        title="Orders this week"
        tools={['collapse', 'maximize', 'reload', 'close']}
        onReload={async () => {
          await fetchLatest();
          setOrders((list) => [...list.slice(1), Math.round(15 + Math.random() * 20)]);
        }}
      >
        <Statistic title="Today" value={orders.at(-1)} />
        <Tiny.Area data={orders} height={56} className="mt-3" />
      </Card>
      {notesOpen ? (
        <Card
          title="Notes"
          size="small"
          tools={['collapse', 'close']}
          defaultCollapsed
          onClose={(e) => {
            e.preventDefault(); // the page removes the card itself, so it can bring it back
            setNotesOpen(false);
          }}
        >
          Vendor visit on Thursday 10:00. Bring the revised quotation for the helmets.
        </Card>
      ) : (
        <div ref={undoRef} role="status" className="flex items-center gap-3 rounded-md border border-dashed border-line p-3 text-sm dark:border-line-dark">
          Notes card closed.
          <Button size="small" onClick={() => setNotesOpen(true)}>
            Undo
          </Button>
        </div>
      )}
    </div>
  );
}
