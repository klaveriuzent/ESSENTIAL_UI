/**
 * title: Beberapa saran sekaligus
 * title.en: Several suggestions at once
 * description: AISuggestion.Group mengumpulkan saran untuk banyak field atau baris, mis. hasil pemeriksaan PR sebelum diajukan. Terima atau abaikan satu per satu, atau semuanya sekaligus; onAccept dipanggil per item (onAcceptAll bila ingin sekali jalan). Setelah menerima muncul "Diterima: … · Urungkan"; sesudah Terima semua, satu Urungkan membatalkan semuanya (onUndo). Item dengan reason atau source punya tombol ⓘ untuk alasannya.
 * description.en: AISuggestion.Group collects suggestions for many fields or rows, e.g. a check of a PR before it is submitted. Accept or dismiss them one by one, or all at once; onAccept runs per item (onAcceptAll to handle them in one go). After an accept, "Accepted: … · Undo" shows; after Accept all, one Undo takes them all back (onUndo). Items with a reason or source get an ⓘ button for it.
 */
import { useState } from 'react';
import { AISuggestion } from '@/components';

const ITEMS = [
  { key: 'cc', title: 'Cost center', current: 'CC-100-00', value: 'CC-101-20', label: 'CC-101-20 · Maintenance', confidence: 0.94, reason: 'Pemohon terdaftar di unit Maintenance; CC-100-00 adalah cost center umum.' },
  { key: 'cat', title: 'Baris 2 · Kategori', value: 'APD', confidence: 0.9, reason: 'Barang D termasuk alat pelindung diri.', source: 'Katalog material' },
  { key: 'price', title: 'Baris 1 · Harga satuan', current: 'Rp 12.900.000', value: 12200000, label: 'Rp 12.200.000', confidence: 0.81, reason: 'Harga kontrak 2026 dengan PT Alfa Komputer.', source: 'Kontrak K-2026-014' },
  { key: 'date', title: 'Tanggal dibutuhkan', current: '25 Des 2026', value: '2027-01-05', label: '5 Jan 2027', confidence: 0.66, reason: 'Gudang tutup 24 Des–2 Jan; pengiriman di masa itu akan tertahan.' },
];

export default function Demo() {
  const [log, setLog] = useState([]);
  const add = (line) => setLog((l) => [...l, line]);

  return (
    <div className="mx-auto grid max-w-2xl gap-3">
      <AISuggestion.Group
        title="Pemeriksaan PR-2026-0458"
        items={ITEMS}
        onAccept={(item) => add(`✓ ${item.title}: ${item.label ?? item.value}`)}
        onDismiss={(item) => add(`× ${item.title}`)}
        onUndo={(items) => add(`↶ ${items.map((item) => item.title).join(', ')}`)}
        locale={{
          suggestion: 'Saran AI',
          accept: 'Terima',
          dismiss: 'Abaikan',
          why: 'Kenapa?',
          whyTitle: 'Alasan saran',
          confidence: 'Keyakinan',
          source: 'Berdasarkan',
          acceptAll: 'Terima semua',
          dismissAll: 'Abaikan semua',
          allDone: 'Semua saran sudah ditangani.',
          accepted: 'Diterima',
          dismissed: 'Diabaikan',
          undo: 'Urungkan',
          undone: 'Penerimaan dibatalkan',
          acceptedCount: (n) => `${n} saran diterima`,
          left: (n) => `${n} saran tersisa`,
          confidenceHigh: 'Keyakinan tinggi',
          confidenceMedium: 'Keyakinan sedang',
          confidenceLow: 'Keyakinan rendah',
        }}
      />
      {log.length > 0 && (
        <ul className="rounded-lg border border-line bg-page px-3 py-2 text-xs text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
