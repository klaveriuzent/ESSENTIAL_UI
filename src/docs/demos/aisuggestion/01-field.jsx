/**
 * title: Saran di bawah field
 * title.en: A suggestion under a field
 * description: AISuggestion menampilkan nilai yang disarankan oleh layanan aplikasi dengan tanda "Saran AI", tombol Terima, Kenapa? (alasan, sumber, dan keyakinan di popover), dan × untuk mengabaikan. Keyakinan tampil dalam kata ("Keyakinan tinggi (92%)"); alasan yang pendek langsung tampil. Dengan for="id-input", Alt+Enter di input itu menerima saran, Tab baru menerima setelah Anda mengetik awal saran (Tab di input kosong hanya pindah field), dan Escape mengabaikannya. Setelah diterima muncul "Diterima: … · Urungkan"; onUndo mengembalikan nilai sebelumnya. current menampilkan koreksi "lama → baru". variant="callout" untuk kotak saran yang lebih menonjol.
 * description.en: AISuggestion shows a value suggested by the app's service, marked "AI suggestion", with Accept, Why? (reason, source and confidence in a popover), and × to dismiss. Confidence shows in words ("High confidence (92%)"); a short reason shows right away. With for="input-id", Alt+Enter in that input accepts it, Tab accepts only after you typed its start (Tab in an empty input just moves on), and Escape dismisses it. After accept, "Accepted: … · Undo" shows; onUndo restores the previous value. current shows a correction "old → new". variant="callout" for a more prominent suggestion box.
 */
import { useState } from 'react';
import { AISuggestion, Input, InputNumber, Select } from '@/components';

const TEXTS = {
  suggestion: 'Saran AI',
  accept: 'Terima',
  dismiss: 'Abaikan',
  why: 'Kenapa?',
  whyTitle: 'Alasan saran',
  confidence: 'Keyakinan',
  source: 'Berdasarkan',
  tabHint: 'Tab untuk menerima',
  shortcutHint: 'Alt+Enter untuk menerima',
  accepted: 'Diterima',
  undo: 'Urungkan',
  undone: 'Penerimaan dibatalkan',
  confidenceHigh: 'Keyakinan tinggi',
  confidenceMedium: 'Keyakinan sedang',
  confidenceLow: 'Keyakinan rendah',
};

const CATEGORIES = ['Perangkat IT', 'Alat tulis kantor', 'APD', 'Peralatan operasional'].map((v) => ({ label: v, value: v }));

export default function Demo() {
  const [vendor, setVendor] = useState('');
  const [category, setCategory] = useState(null);
  const [qty, setQty] = useState(10);

  return (
    <div className="mx-auto grid max-w-md gap-5">
      <div>
        <label htmlFor="pr-vendor" className="mb-1 block text-sm font-medium">
          Vendor
        </label>
        <Input id="pr-vendor" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Ketik atau tekan Tab" />
        <AISuggestion
          for="pr-vendor"
          value="PT Alfa Komputer"
          confidence={0.92}
          reason="Vendor ini memasok 9 dari 12 PO Perangkat A terakhir dengan harga terendah dan pengiriman tepat waktu."
          source="12 PO Perangkat A, Jan–Nov 2026"
          onAccept={setVendor}
          onUndo={(_, previous) => setVendor(previous ?? '')}
          locale={TEXTS}
        />
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">Kategori material</span>
        <Select options={CATEGORIES} value={category} onChange={setCategory} placeholder="Pilih kategori" aria-label="Kategori material" />
        <AISuggestion
          value="Perangkat IT"
          confidence={0.87}
          reason='Nama barang "Perangkat A" cocok dengan kategori Perangkat IT.'
          onAccept={setCategory}
          onUndo={() => setCategory(null)}
          locale={TEXTS}
        />
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium">Qty</span>
        <InputNumber value={qty} onChange={setQty} min={1} aria-label="Qty" />
        <AISuggestion
          variant="callout"
          className="mt-2"
          title="Koreksi qty"
          current={10}
          value={12}
          confidence={0.78}
          reason="Permintaan dari 2 unit lain untuk barang yang sama masih terbuka; menggabungkannya menghemat ongkos kirim."
          onAccept={setQty}
          onUndo={(_, previous) => setQty(previous)}
          locale={TEXTS}
        />
      </div>
    </div>
  );
}
