/**
 * title: Memuat, gagal, kosong, dan tampil bila diminta
 * title.en: Loading, error, empty, and shown on request
 * description: status="loading" | "error" | "empty" menampilkan pesan di tempat saran; onRetry memberi tombol Coba lagi saat gagal. reveal="onRequest" menampilkan tombol "Tampilkan saran AI" dulu, jadi pengguna menimbang sendiri sebelum melihat saran untuk keputusan penting.
 * description.en: status="loading" | "error" | "empty" shows a message in place of the suggestion; onRetry adds a Try again button on error. reveal="onRequest" shows a "Show AI suggestion" button first, so the user weighs it up before seeing the suggestion for important decisions.
 */
import { useState } from 'react';
import { AISuggestion, Radio } from '@/components';

const TEXTS = {
  suggestion: 'Saran AI',
  accept: 'Terima',
  dismiss: 'Abaikan',
  why: 'Kenapa?',
  whyTitle: 'Alasan saran',
  confidence: 'Keyakinan',
  source: 'Berdasarkan',
  accepted: 'Diterima',
  undo: 'Urungkan',
  confidenceHigh: 'Keyakinan tinggi',
  confidenceMedium: 'Keyakinan sedang',
  confidenceLow: 'Keyakinan rendah',
  loading: 'Mencari saran AI…',
  error: 'Saran AI tidak bisa dimuat.',
  retry: 'Coba lagi',
  empty: 'Tidak ada saran. Pilih sendiri.',
  reveal: 'Tampilkan saran AI',
};

const STATUSES = [
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
  { label: 'Ada saran', value: 'ready' },
];

export default function Demo() {
  const [status, setStatus] = useState('loading');

  return (
    <div className="mx-auto grid max-w-md gap-5">
      <div>
        <Radio.Group optionType="button" size="small" options={STATUSES} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Keadaan saran" />
        <p className="mt-3 mb-1 text-sm font-medium">Gudang tujuan</p>
        <AISuggestion
          value="Gudang Timur"
          confidence={0.74}
          reason="Stok barang ini paling sedikit di Gudang Timur."
          status={status === 'ready' ? undefined : status}
          onRetry={() => setStatus('loading')}
          locale={TEXTS}
        />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Keputusan persetujuan</p>
        <AISuggestion
          variant="callout"
          title="Rekomendasi persetujuan"
          value="Setujui dengan catatan"
          confidence={0.58}
          reason="Nilai PR di bawah batas anggaran, tetapi vendor baru pertama kali dipakai."
          reveal="onRequest"
          locale={TEXTS}
        />
      </div>
    </div>
  );
}
