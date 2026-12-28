/**
 * title: Ringkasan PO untuk approver
 * title.en: A PO summary for the approver
 * description: Klik Ringkas: onGenerate dipanggil dengan { signal } dan teksnya tampil sambil mengalir, dengan kursor berkedip. Tombol Hentikan membatalkan (signal ikut dibatalkan), lalu tombol salin dan buat ulang muncul setelah selesai; fokus pindah ke tombol yang menggantikannya. Buat ulang menyimpan ringkasan lama sampai versi baru selesai: bila gagal atau dihentikan, versi lama tampil lagi, dan sesudahnya tetap bisa dibuka lewat Lihat versi sebelumnya. Pembaca layar hanya mendengar "Sedang menulis ringkasan…" sekali dan satu pesan saat selesai, dihentikan, atau gagal. Penilaian bisa diubah, dan Kurang membantu menawarkan alasan (feedbackReasons). Teks boleh memakai markdown ringan (## judul, - / 1. daftar, **tebal**). Komponen ini tidak memanggil layanan apa pun; onGenerate adalah fungsi aplikasi, mis. fetch ke server Anda yang meneruskan ke model AI, dan boleh mengembalikan string, Promise, async iterable, atau ReadableStream (fetch(...).body). Di demo ini teksnya disiapkan dan dialirkan per kata.
 * description.en: Click Summarize: onGenerate is called with { signal } and the text appears as it streams in, with a blinking caret. Stop cancels (the signal is aborted too), and copy and regenerate appear once it is done; focus moves to the button that takes its place. Regenerate keeps the old summary until the new one is complete: a failed or stopped run shows the old one again, and afterwards it stays one click away under Show previous version. Screen readers hear "Writing the summary…" once and one message when it is done, stopped or failed. The rating can be changed, and Not helpful offers reasons (feedbackReasons). The text may use light markdown (## headings, - / 1. lists, **bold**). The component calls no service; onGenerate is the app's function, e.g. a fetch to your server that forwards to an AI model, and may return a string, a Promise, an async iterable or a ReadableStream (fetch(...).body). In this demo the text is prepared and streamed word by word.
 * control: source = stream | promise | error | empty
 */
import { AISummary, idID } from '@/components';
import { PO_SUMMARY, fakeStream } from './_fake.js';

// the Indonesian texts of the library, with a title and intro for this page
const TEXTS = {
  ...idID.AISummary,
  title: 'Ringkasan AI',
  intro: 'Ringkas PO ini: isi, nilai, dan hal yang perlu diperhatikan sebelum menyetujui.',
};

const SOURCES = {
  stream: ({ signal }) => fakeStream(PO_SUMMARY, signal),
  promise: () => new Promise((r) => setTimeout(() => r(PO_SUMMARY), 900)),
  error: () => new Promise((_, reject) => setTimeout(() => reject(new Error('503')), 900)),
  empty: () => new Promise((r) => setTimeout(() => r(''), 600)),
};

export default function Demo({ source = 'stream' }) {
  return (
    <AISummary
      key={source}
      className="mx-auto max-w-2xl"
      onGenerate={SOURCES[source]}
      onFeedback={(value, text, reason) => console.log('feedback', value, reason)}
      feedbackReasons={['Angka keliru', 'Terlalu panjang', 'Ada yang terlewat']}
      locale={TEXTS}
    />
  );
}
