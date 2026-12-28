/**
 * title: Pembaca sendiri (mis. model AI)
 * title.en: Your own reader (e.g. an AI model)
 * description: parse menerima fungsi async milik aplikasi, mis. yang memanggil model bahasa lewat server Anda; SmartFilter sendiri tidak pernah menghubungi layanan apa pun. Fungsi ini dipanggil setelah jeda mengetik (parseDelay) dengan teks, fields, dan hasil pembacaan bawaan (builtIn), lalu mengembalikan { filters, search, parts }. Di dekat chip tertulis sumbernya: "Dibaca otomatis" (pembacaan bawaan, juga selama AI masih membaca) atau "Dibaca AI". Bila parse gagal atau melewati parseTimeout, pembacaan bawaan tetap dipakai dengan pesan dan tombol Coba lagi; ctx.signal membatalkan panggilan yang sudah tidak dipakai. Di demo ini "pembaca AI" hanyalah fungsi lokal dengan jeda buatan yang menambah pemahaman kata "mendesak".
 * description.en: parse takes an async function of the app, e.g. one that calls a language model through your server; SmartFilter itself never contacts any service. It runs after a typing pause (parseDelay) with the text, the fields and the built-in reading (builtIn), and returns { filters, search, parts }. A label next to the chips names the source: "Read automatically" (the built-in reading, also while the AI is still reading) or "Read by AI". If parse fails or runs past parseTimeout, the built-in reading stays with a message and Try again; ctx.signal aborts calls that are no longer needed. In this demo the "AI reader" is just a local function with an artificial delay that also understands the word "urgent" (mendesak).
 */
import { useState } from 'react';
import { applyFilters, SmartFilter } from '@/components';
import { orders } from '../table/_data.js';
import { DEMO_NOW, FIELDS, ID_TEXTS } from './_fields.js';

const fields = [...FIELDS, { key: 'urgent', label: 'Mendesak', type: 'select', options: [{ label: 'Ya', value: true }, { label: 'Tidak', value: false }] }];

/** Stand-in for a call to your own API: waits, then improves on the built-in reading. */
async function fakeAiReader(text, { builtIn, signal }) {
  await new Promise((r, reject) => {
    const timer = setTimeout(r, 700);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
  const urgent = /\b(mendesak|urgent|segera|prioritas)\b/i.exec(text);
  if (!urgent) return builtIn;
  const filters = [...builtIn.filters, { field: 'urgent', op: 'in', value: [true] }];
  const search = builtIn.search
    .split(' ')
    .filter((w) => w.toLowerCase() !== urgent[0].toLowerCase())
    .join(' ');
  // keep the built-in marks and mark the word as belonging to the new filter
  const index = filters.length - 1;
  const parts = builtIn.parts.flatMap((p) => {
    const at = p.filter === undefined ? p.text.toLowerCase().indexOf(urgent[0].toLowerCase()) : -1;
    if (at < 0) return [p];
    return [{ text: p.text.slice(0, at) }, { text: p.text.slice(at, at + urgent[0].length), filter: index }, { text: p.text.slice(at + urgent[0].length) }].filter((x) => x.text);
  });
  return { filters, search, parts };
}

export default function Demo() {
  const [applied, setApplied] = useState(null);
  const rows = applied ? applyFilters(orders, applied.filters, fields, applied.search) : [];

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <SmartFilter
        label="Cari pesanan"
        fields={fields}
        now={DEMO_NOW}
        parse={fakeAiReader}
        defaultValue="PO mendesak status menunggu di atas 30 juta"
        stopWords={['po']}
        locale={ID_TEXTS}
        onApply={setApplied}
      />
      {applied && (
        <div className="rounded-lg border border-line bg-page p-3 text-xs dark:border-line-dark dark:bg-page-dark">
          <p className="mb-1 font-medium">
            onApply → {rows.length} PO cocok
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap text-ink/70 dark:text-ink-dark/70">{JSON.stringify({ filters: applied.filters, search: applied.search }, null, 1)}</pre>
        </div>
      )}
    </div>
  );
}
