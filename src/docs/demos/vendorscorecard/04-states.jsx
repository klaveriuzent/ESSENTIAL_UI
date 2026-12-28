/**
 * title: Belum lengkap, memuat, dan kosong
 * title.en: Partly scored, loading, and empty
 * description: Vendor yang baru dinilai sebagian kriteria menampilkan "dinilai N dari M" di sel total. Skornya dihitung dari kriteria yang sudah dinilai saja, jadi rankIncomplete={false} membuatnya tanpa peringkat dan ditaruh di bawah. loading menampilkan baris kerangka, dan tanpa vendor tampil teks kosong (prop empty untuk menggantinya).
 * description.en: A vendor scored on only some criteria shows "scored N of M" in the total cell. Its score uses only the scored criteria, so rankIncomplete={false} leaves it without a rank, at the bottom. loading shows placeholder rows, and with no vendors an empty text shows (the empty prop replaces it).
 * control: state = sebagian* | memuat | kosong
 * control: rankIncomplete = boolean
 */
import { VendorScorecard } from '@/components';
import { CRITERIA, LOCALE, VENDORS } from './_data.js';

const PARTIAL = [...VENDORS.slice(0, 3), { key: 'baru', name: 'PT Delta Niaga', description: 'Vendor baru · 1 PO', scores: { quality: 4.9 } }];

export default function Demo({ state = 'sebagian', rankIncomplete = false }) {
  return (
    <VendorScorecard.Compare
      className="mx-auto max-w-5xl"
      vendors={state === 'kosong' ? [] : PARTIAL}
      criteria={CRITERIA}
      locale={LOCALE}
      loading={state === 'memuat'}
      rankIncomplete={rankIncomplete}
      empty="Belum ada vendor yang dinilai untuk kategori ini."
    />
  );
}
