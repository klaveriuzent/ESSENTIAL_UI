/**
 * title: Detail dokumen
 * title.en: Document details
 * description: Ketuk sebuah PO untuk membuka detailnya di sheet bawah. Sheet berhenti di titik snapPoints (di sini 45% dan 92%): seret pegangan atau judulnya ke atas untuk memperbesar, lempar ke bawah untuk menutup. Di titik yang lebih rendah, seret jari pada isi mengubah tinggi sheet, sedangkan roda mouse dan keyboard tetap menggulir isinya; di titik tertinggi jari juga menggulir isi. Pegangan juga tombol: klik atau tekan panah atas/bawah untuk pindah titik (panah tidak pernah menutup sheet); Esc menutup. getContainer={false} membuat sheet tampil di dalam bingkai HP ini, bukan di seluruh layar.
 * description.en: Tap a PO to open its details in a bottom sheet. The sheet rests at the snapPoints (here 45% and 92%): drag the handle or title up to enlarge, fling down to close. At a lower point a finger drag on the content resizes the sheet, while the mouse wheel and the keyboard still scroll it; at the highest point a finger scrolls the content too. The handle is a button too: click it or press the up / down arrows to change point (the arrows never close the sheet); Esc closes. getContainer={false} keeps the sheet inside this phone frame instead of the whole screen.
 * control: snap = 45% + 92% | 30% + 60% + 100%
 */
import { useState } from 'react';
import { BottomSheet, Button, Tag } from '@/components';
import { APPROVALS, Phone, rupiah } from '../swipeaction/_phone.jsx';

const SNAPS = { '45% + 92%': [0.45, 0.92], '30% + 60% + 100%': [0.3, 0.6, 1] };

const LINES = [
  ['Perangkat A', 10, 12_450_000],
  ['Perangkat D', 10, 350_000],
  ['Perangkat B', 4, 1_850_000],
  ['Perangkat C', 4, 2_300_000],
];

export default function Demo({ snap = '45% + 92%' }) {
  const [doc, setDoc] = useState(null);

  return (
    <Phone title="PO menunggu">
      <ul className="h-full divide-y divide-line overflow-y-auto dark:divide-line-dark">
        {APPROVALS.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setDoc(r)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/5">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{r.id}</span>
                <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.vendor}</span>
              </span>
              <span className="text-sm font-medium tabular-nums">{rupiah(r.amount)}</span>
            </button>
          </li>
        ))}
      </ul>

      <BottomSheet
        open={!!doc}
        onClose={() => setDoc(null)}
        snapPoints={SNAPS[snap]}
        getContainer={false}
        title={doc?.id}
        locale={{ close: 'Tutup', resize: 'Ubah tinggi', resizeHint: 'Panah atas dan bawah mengubah tinggi.', dialog: 'Detail' }}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button danger onClick={() => setDoc(null)}>
              Tolak
            </Button>
            <Button type="primary" onClick={() => setDoc(null)}>
              Setujui
            </Button>
          </div>
        }
      >
        {doc && (
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xl font-semibold text-primary tabular-nums dark:text-primary-light">{rupiah(doc.amount)}</span>
              {doc.urgent ? <Tag color="error">SLA {doc.sla}</Tag> : <Tag color="processing">SLA {doc.sla}</Tag>}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-ink/65 dark:text-ink-dark/65">Vendor</dt>
              <dd>{doc.vendor}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Pemohon</dt>
              <dd>{doc.requester}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Plant</dt>
              <dd>{doc.plant}</dd>
            </dl>
            <div>
              <h4 className="mb-2 font-semibold">Baris barang</h4>
              <ul className="divide-y divide-line rounded-lg border border-line dark:divide-line-dark dark:border-line-dark">
                {LINES.map(([name, qty, price]) => (
                  <li key={name} className="flex gap-3 px-3 py-2">
                    <span className="min-w-0 flex-1">
                      {name}
                      <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                        {qty} × {rupiah(price)}
                      </span>
                    </span>
                    <span className="tabular-nums">{rupiah(qty * price)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 font-semibold">Catatan pemohon</h4>
              <p className="text-ink/70 dark:text-ink-dark/70">
                Pengganti perangkat tim lapangan yang sudah lebih dari 5 tahun. Mohon dikirim ke gudang Jakarta lantai 2 sebelum akhir bulan, konfirmasi ke bagian umum H-1.
              </p>
            </div>
            <div>
              <h4 className="mb-2 font-semibold">Riwayat</h4>
              <ol className="grid gap-2 text-ink/70 dark:text-ink-dark/70">
                <li>04 Des 09.12 · Dibuat oleh {doc.requester}</li>
                <li>04 Des 10.30 · Disetujui Kepala Bagian</li>
                <li>04 Des 13.05 · Menunggu persetujuan Anda</li>
              </ol>
            </div>
          </div>
        )}
      </BottomSheet>
    </Phone>
  );
}
