/**
 * title: Atur tampilan dan sumber ringkasan
 * title.en: Style the summary and show its sources
 * description: classNames dan styles mengatur bagian di dalam panel (root, accent, header, icon, title, badge, actions, body, sources, source, footer, ...). sources menampilkan dokumen yang menjadi dasar ringkasan di bawahnya; dengan href sumber bisa diklik dan dibuka di tab baru (pembaca layar mendengar "buka di tab baru"), dan renderSource menggambar satu sumber sendiri. actions menaruh tombol tambahan di kepala panel. Setiap bagian bertanda data-slot (ai-summary, ai-summary-header, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts inside the panel (root, accent, header, icon, title, badge, actions, body, sources, source, footer, ...). sources lists the documents the summary is based on under it; with href a source is a link that opens a new tab (screen readers hear "opens in a new tab"), and renderSource draws one source yourself. actions puts extra buttons in the header. Every part carries data-slot (ai-summary, ai-summary-header, ...) for your own CSS.
 */
import { AISummary, Button, message } from '@/components';

const TEXT = `## Isi PO
Pembelian **20 kursi kantor** dan **15 dus toner printer** dari PT Alfa Jaya, total **Rp 48.500.000**.

## Perlu diperhatikan
- Harga kursi 6% di atas PO terakhir.
- Pengiriman dijadwalkan 14 hari setelah PO terbit.`;

const sources = [
  { key: 'po', title: 'PO-2026-0057', href: '#po' },
  { key: 'q', title: 'Penawaran PT Alfa Jaya', description: 'Diterima 2 Desember 2026' },
  'Riwayat harga 12 bulan',
];

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <AISummary
        defaultText={TEXT}
        title="Ringkasan PO"
        sources={sources}
        actions={
          <Button size="small" type="text" onClick={() => message.info('Dikirim ke approver')}>
            Kirim
          </Button>
        }
        className="rounded-xl border-violet-300 dark:border-violet-500/40"
        classNames={{
          accent: 'h-1 from-violet-500 via-fuchsia-400 to-pink-400',
          icon: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
          badge: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
          source: 'rounded-full',
        }}
        styles={{ body: { fontSize: 13 } }}
        disclaimer="Dibuat AI, cocokkan dengan PO."
      />
      <AISummary
        defaultText={TEXT}
        title="Tanpa garis warna"
        sources={sources}
        renderSource={(s) => <span className="px-2 py-0.5 font-medium">{typeof s === 'string' ? s : s.title}</span>}
        classNames={{ accent: 'hidden', header: 'border-b border-line pb-3 dark:border-line-dark', body: 'pt-3', footer: 'bg-page dark:bg-white/5' }}
        onFeedback={() => {}}
      />
    </div>
  );
}
