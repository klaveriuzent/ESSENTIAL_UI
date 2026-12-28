/**
 * title: Filter dengan satu titik
 * title.en: Filter with one point
 * description: Dengan satu snap point sheet hanya punya satu tinggi, cocok untuk filter atau pilihan cepat. dismissible={false} membuatnya tidak tertutup oleh tarikan ke bawah, klik di luar, atau Esc, jadi Batal di footer menjadi jalan keluar yang selalu ada. Reset hanya mengosongkan pilihan, Terapkan memakainya lalu menutup. handle={false} menyembunyikan pegangan.
 * description.en: With one snap point the sheet has a single height, good for filters or quick choices. dismissible={false} stops a downward drag, an outside click, or Esc from closing it, so Cancel in the footer is the way out that is always there. Reset only clears the choices, Apply uses them and closes. handle={false} hides the handle.
 * control: dismissible = boolean on
 */
import { useState } from 'react';
import { BottomSheet, Button, Checkbox, Radio } from '@/components';
import { APPROVALS, Phone, rupiah } from '../swipeaction/_phone.jsx';

const FilterIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 5h18l-7 8v6l-4 2v-8z" />
  </svg>
);

export default function Demo({ dismissible = true }) {
  const [open, setOpen] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [sort, setSort] = useState('sla');
  const [draft, setDraft] = useState({ urgentOnly, sort });

  const rows = APPROVALS.filter((r) => !urgentOnly || r.urgent).sort((a, b) => (sort === 'amount' ? b.amount - a.amount : 0));
  const show = () => {
    setDraft({ urgentOnly, sort });
    setOpen(true);
  };

  return (
    <Phone
      title="PO menunggu"
      action={
        <button type="button" aria-label="Filter" onClick={show} className="flex size-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/15">
          <FilterIcon />
        </button>
      }
    >
      <ul className="h-full divide-y divide-line overflow-y-auto dark:divide-line-dark">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{r.id}</span>
              <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.sla}</span>
            </span>
            <span className="text-sm tabular-nums">{rupiah(r.amount)}</span>
          </li>
        ))}
      </ul>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        snapPoints={[330]}
        dismissible={dismissible}
        handle={dismissible}
        getContainer={false}
        title="Filter"
        locale={{ close: 'Tutup', resize: 'Ubah tinggi' }}
        footer={
          <div className="grid grid-cols-3 gap-2">
            <Button onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={() => setDraft({ urgentOnly: false, sort: 'sla' })}>
              Reset
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setUrgentOnly(draft.urgentOnly);
                setSort(draft.sort);
                setOpen(false);
              }}
            >
              Terapkan
            </Button>
          </div>
        }
      >
        <div className="grid gap-4">
          <Checkbox checked={draft.urgentOnly} onChange={(e) => setDraft((d) => ({ ...d, urgentOnly: e.target.checked }))}>
            Hanya yang mendesak
          </Checkbox>
          <div className="grid gap-2">
            <span className="font-medium">Urutkan</span>
            <Radio.Group
              value={draft.sort}
              onChange={(e) => setDraft((d) => ({ ...d, sort: e.target.value }))}
              options={[
                { label: 'Batas SLA terdekat', value: 'sla' },
                { label: 'Nilai terbesar', value: 'amount' },
              ]}
            />
          </div>
        </div>
      </BottomSheet>
    </Phone>
  );
}
