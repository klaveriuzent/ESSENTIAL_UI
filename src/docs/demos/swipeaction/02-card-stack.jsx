/**
 * title: Tumpukan kartu approval
 * title.en: Approval card stack
 * description: Satu dokumen per kartu, ditinjau satu per satu: geser jauh ke kanan untuk menyetujui atau ke kiri untuk menolak, kartu terbang keluar dan kartu berikutnya naik. fullSwipe menjalankan aksi tanpa perlu mengetuk tombol; bila kartu baru digeser sedikit, mengetuk Setujui / Tolak juga menerbangkan kartu. Tombol di bawah kartu memanggil ref.swipeOut(side) sehingga kartu terbang dengan animasi yang sama tanpa menggeser, dan Batalkan mengembalikan kartu terakhir.
 * description.en: One document per card, reviewed one at a time: swipe far right to approve or left to reject, the card flies out and the next one moves up. fullSwipe runs the action without tapping a button; after a short swipe, tapping Approve / Reject flies the card out too. The buttons under the card call ref.swipeOut(side), so the card flies out the same way without swiping, and Undo brings the last card back.
 */
import { useEffect, useRef, useState } from 'react';
import { Button, CheckIcon, createIcon, SwipeAction, Tag, XIcon } from '@/components';
import { APPROVALS, Phone, rupiah } from './_phone.jsx';

const UndoIcon = createIcon('Undo', [
  ['path', { d: 'M9 14 4 9l5-5' }],
  ['path', { d: 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11' }],
]);

// a card's place in the stack: 0 = on top, 1 and 2 peek out behind it
const place = (depth) => `translateY(${depth * 10}px) scale(${1 - depth * 0.04})`;

/** True one frame after mounting: a new card first renders one step further back, then moves to its place. */
function useArrived() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setArrived(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);
  return arrived;
}

/** Moves forward from one step behind its place (and fades in when it is new at the back). */
function StackCard({ depth, className = '', style, children, ...rest }) {
  const arrived = useArrived();
  return (
    <div
      {...rest}
      className={`absolute inset-x-0 top-0 h-full origin-bottom transition-[transform,opacity] duration-300 ease-out ${className}`}
      style={{ ...style, transform: place(arrived ? depth : depth + 1), opacity: arrived || depth < 2 ? 1 : 0 }}
    >
      {children}
    </div>
  );
}

export default function Demo() {
  const [queue, setQueue] = useState(APPROVALS.slice(0, 5));
  const [history, setHistory] = useState([]); // [{ doc, decision }]
  const card = useRef(null);

  const decide = (decision) => {
    const [doc, ...rest] = queue;
    if (!doc) return;
    setQueue(rest);
    setHistory((h) => [...h, { doc, decision }]);
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setQueue((q) => [last.doc, ...q]);
  };

  const approved = history.filter((h) => h.decision === 'approve').length;
  const doc = queue[0];

  return (
    <Phone title="Tinjau PO" action={<span className="text-xs text-white">{history.length} / {history.length + queue.length}</span>}>
      <div className="flex h-full flex-col gap-4 p-4">
        <div className="relative min-h-0 flex-1">
          {/* the next cards peek out behind */}
          {queue.slice(1, 3).map((d, i) => (
            <StackCard
              key={d.id}
              depth={i + 1}
              aria-hidden="true"
              className="rounded-2xl border border-line bg-surface shadow-sm dark:border-line-dark dark:bg-surface-dark"
              style={{ zIndex: -i }}
            />
          ))}
          {/* the top card moves forward from where it peeked out */}
          {doc ? (
            <StackCard key={doc.id} depth={0}>
              <SwipeAction
                ref={card}
                className="h-full rounded-2xl shadow-md"
                leftActions={[{ key: 'approve', text: 'Setujui', color: 'success', icon: <CheckIcon /> }]}
                rightActions={[{ key: 'reject', text: 'Tolak', color: 'danger', icon: <XIcon /> }]}
                // Reject is a danger action: a long swipe runs it only because Undo brings the card back
                fullSwipe
                onAction={(a) => decide(a.key)}
              >
                <article className="flex h-full min-h-[360px] flex-col gap-3 rounded-2xl border border-line p-5 dark:border-line-dark">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-ink/65 dark:text-ink-dark/65">{doc.plant}</p>
                      <h4 className="text-lg font-semibold">{doc.id}</h4>
                    </div>
                    {doc.urgent ? <Tag color="error">Mendesak</Tag> : <Tag color="processing">Menunggu</Tag>}
                  </div>
                  <p className="text-2xl font-semibold text-primary tabular-nums dark:text-primary-light">{rupiah(doc.amount)}</p>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-ink/65 dark:text-ink-dark/65">Barang</dt>
                    <dd>{doc.item}</dd>
                    <dt className="text-ink/65 dark:text-ink-dark/65">Vendor</dt>
                    <dd>{doc.vendor}</dd>
                    <dt className="text-ink/65 dark:text-ink-dark/65">Pemohon</dt>
                    <dd>{doc.requester}</dd>
                    <dt className="text-ink/65 dark:text-ink-dark/65">Batas SLA</dt>
                    <dd className={doc.urgent ? 'text-danger dark:text-danger-light' : ''}>{doc.sla}</dd>
                  </dl>
                  <p className="mt-auto text-center text-xs text-ink/65 dark:text-ink-dark/65">← tolak · geser · setujui →</p>
                </article>
              </SwipeAction>
            </StackCard>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-center dark:border-line-dark">
              <CheckIcon className="size-10 text-success dark:text-success-light" />
              <p className="font-semibold">Semua PO sudah ditinjau</p>
              <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                {approved} disetujui, {history.length - approved} ditolak
              </p>
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-3">
          {/* swipeOut flies the card out to that side, then onAction records the decision */}
          <Button shape="circle" size="large" danger aria-label="Tolak" icon={<XIcon />} disabled={!doc} onClick={() => card.current?.swipeOut('right')} />
          <Button shape="circle" aria-label="Batalkan" icon={<UndoIcon />} disabled={!history.length} onClick={undo} />
          <Button shape="circle" size="large" type="primary" aria-label="Setujui" icon={<CheckIcon />} disabled={!doc} onClick={() => card.current?.swipeOut('left')} />
        </div>
      </div>
    </Phone>
  );
}
