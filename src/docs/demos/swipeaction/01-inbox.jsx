/**
 * title: Kotak masuk approval
 * title.en: Approval inbox
 * description: Geser baris ke kanan untuk menyetujui, ke kiri untuk Delegasi atau Tolak. Geser jauh (lebih dari 60% lebar) ke kanan langsung menyetujui, dengan getaran singkat di HP yang mendukung; sisi Tolak (warna danger) hanya terbuka, jadi penolakan selalu butuh ketukan. Tombol Aksi di ujung baris (actionsButton) membuka menu berisi semua aksi, untuk pengguna mouse atau yang tidak bisa menggeser. Pengguna keyboard cukup menekan Tab: baris terbuka sendiri saat tombol aksinya difokus, dan Esc menutupnya. Batalkan tetap tampil sampai ditutup.
 * description.en: Swipe a row right to approve, left for Delegate or Reject. A long swipe (past 60% of the width) to the right approves straight away, with a short vibration on phones that support it; the Reject side (danger color) only opens, so rejecting always takes a tap. The Actions button at the end of the row (actionsButton) opens a menu with every action, for mouse users and people who cannot swipe. Keyboard users just press Tab: the row opens by itself when one of its actions gets focus, and Esc closes it. Undo stays until it is closed.
 */
import { useState } from 'react';
import { CheckIcon, SwipeAction, Tag, XIcon } from '@/components';
import { APPROVALS, Phone, rupiah } from './_phone.jsx';

const left = [{ key: 'approve', text: 'Setujui', color: 'success', icon: <CheckIcon /> }];
const right = [
  { key: 'delegate', text: 'Delegasi', color: 'default' },
  { key: 'reject', text: 'Tolak', color: 'danger', icon: <XIcon /> },
];

export default function Demo() {
  const [rows, setRows] = useState(APPROVALS);
  const [last, setLast] = useState(null);

  const onAction = (row) => (action) => {
    if (action.key === 'delegate') {
      setLast({ row, text: `${row.id} didelegasikan`, keep: true });
      return;
    }
    setRows((list) => list.filter((r) => r.id !== row.id));
    setLast({ row, text: `${row.id} ${action.key === 'approve' ? 'disetujui' : 'ditolak'}` });
  };

  const undo = () => {
    if (!last || last.keep) return setLast(null);
    setRows((list) => APPROVALS.filter((r) => r.id === last.row.id || list.some((x) => x.id === r.id)));
    setLast(null);
  };

  return (
    <Phone title="Persetujuan" action={<span className="rounded-full bg-black/20 px-2 py-0.5 text-xs font-medium">{rows.length}</span>}>
      <div className="h-full overflow-y-auto">
        <p className="px-4 pt-3 pb-1 text-xs text-ink/65 dark:text-ink-dark/65">Geser kanan untuk setujui, kiri untuk tolak, atau ketuk Aksi</p>
        <ul className="divide-y divide-line border-y border-line dark:divide-line-dark dark:border-line-dark">
          {rows.map((r) => (
            <li key={r.id}>
              <SwipeAction leftActions={left} rightActions={right} label={r.id} actionsButton onAction={onAction(r)}>
                <div className="flex cursor-default gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{r.id}</span>
                      {r.urgent && <Tag color="error">Mendesak</Tag>}
                    </div>
                    <p className="truncate text-sm text-ink/70 dark:text-ink-dark/70">{r.item}</p>
                    <p className="truncate text-xs text-ink/65 dark:text-ink-dark/65">
                      {r.vendor} · {r.requester}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums">{rupiah(r.amount)}</p>
                    <p className={`text-xs ${r.urgent ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65'}`}>{r.sla}</p>
                  </div>
                </div>
              </SwipeAction>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-ink/65 dark:text-ink-dark/65">Semua dokumen sudah ditinjau 🎉</p>}
      </div>
      {last && (
        <div role="status" className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-neutral-700">
          <span className="min-w-0 flex-1 truncate">{last.text}</span>
          {!last.keep && (
            <button type="button" onClick={undo} className="cursor-pointer font-semibold text-primary-light hover:underline">
              Batalkan
            </button>
          )}
          <button type="button" aria-label="Tutup" onClick={() => setLast(null)} className="cursor-pointer text-white/60 hover:text-white">
            <XIcon className="size-4" />
          </button>
        </div>
      )}
    </Phone>
  );
}
