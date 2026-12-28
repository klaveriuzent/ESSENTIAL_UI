/**
 * title: Kotak masuk approval
 * title.en: Approval inbox
 * description: Tab Semua / Mendesak / Didelegasikan dengan jumlahnya, pencarian, dan sisa waktu SLA per dokumen; daftar diurutkan dari tenggat terdekat. Setujui satu dokumen langsung jalan, lalu muncul pesan dengan Urungkan (onUndo). Centang beberapa dokumen lalu Setujui (dialog menyebut jumlah, total, dan nomor) atau Tolak (selalu meminta alasan); aksi massal hanya mengenai dokumen yang terlihat di tab dan pencarian sekarang. Bila gagal, pesan menawarkan Coba lagi; bila sebagian gagal ({ failed }), yang gagal tetap dicentang dengan alasannya. Klik baris (atau Enter) membuka dokumen; panah atas/bawah berpindah baris, Spasi mencentang, A menyetujui, R menolak. loading dan error + onRetry untuk saat memuat. delegation menampilkan banner saat approver sedang cuti.
 * description.en: All / Urgent / Delegated tabs with counts, search, and the SLA time left per document; the list is sorted by the nearest deadline. Approving one document runs at once, then a message shows with Undo (onUndo). Tick several documents, then approve (a dialog names the count, total and numbers) or reject them (always asks for a reason); bulk actions only touch the documents visible in the current tab and search. On failure the message offers Try again; when some fail ({ failed }), the failed ones stay ticked with the reason. Clicking a row (or Enter) opens the document; up / down arrows move between rows, Space ticks, A approves, R rejects. loading and error + onRetry cover loading. delegation shows a banner while the approver is out of office.
 * control: result = ok* | partial | fail
 * control: loading = boolean
 * control: delegation = boolean
 */
import { useState } from 'react';
import { ApprovalInbox, message } from '@/components';

const H = 3600 * 1000;
const at = (hours) => new Date(Date.now() + hours * H).toISOString();
const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

const START = [
  { key: '1', type: 'PR', number: 'PR-2026-0418', title: 'Material A', requester: 'Budi Santoso', amount: 64_750_000, submittedAt: at(-40), deadline: at(6) },
  { key: '2', type: 'PO', number: 'PO-2026-000781', title: 'Material B untuk Cabang Surabaya', requester: 'Rina Wulandari', amount: 47_835_000, submittedAt: at(-20), deadline: at(52) },
  { key: '3', type: 'PR', number: 'PR-2026-0422', title: 'Perangkat A (12 unit)', requester: 'Andi Pratama', amount: 146_400_000, submittedAt: at(-70), deadline: at(-3) },
  { key: '4', type: 'Invoice', number: 'INV-SM-2026-1192', title: 'Jasa C', requester: 'Dewi Lestari', amount: 18_200_000, submittedAt: at(-10), deadline: at(110), delegatedFrom: 'Hendra' },
  { key: '5', type: 'PO', number: 'PO-2026-000790', title: 'Barang APD D', requester: 'Siti Rahma', amount: 12_400_000, submittedAt: at(-4), deadline: at(140), urgent: true },
  { key: '6', type: 'PR', number: 'PR-2026-0425', title: 'ATK kantor Desember', requester: 'Yoga Saputra', amount: 4_500_000, submittedAt: at(-2), deadline: at(160), delegatedFrom: 'Hendra' },
];

const LOCALE = {
  tabs: { all: 'Semua', urgent: 'Mendesak', delegated: 'Didelegasikan' },
  search: 'Cari nomor, judul, pemohon',
  selectAll: 'Pilih semua',
  selected: (n) => `${n} dipilih`,
  clear: 'Batal pilih',
  approve: 'Setujui',
  reject: 'Tolak',
  approveOne: (no) => `Setujui ${no}`,
  rejectOne: (no) => `Tolak ${no}`,
  rejectTitle: (n) => (n === 1 ? 'Tolak dokumen ini?' : `Tolak ${n} dokumen?`),
  rejectDescription: 'Pemohon akan menerima alasan Anda lewat email.',
  urgent: 'Mendesak',
  from: (name) => `dari ${name}`,
  by: (name) => `oleh ${name}`,
  empty: 'Semua beres: tidak ada dokumen yang menunggu approval Anda',
  emptyUrgent: 'Semua beres: tidak ada dokumen mendesak',
  emptyDelegated: 'Tidak ada dokumen yang didelegasikan kepada Anda',
  emptySearch: 'Tidak ada dokumen yang cocok',
  emptySearchFor: (q) => `Tidak ada dokumen yang cocok dengan "${q}"`,
  clearSearch: 'Hapus pencarian',
  approveTitle: (n) => `Setujui ${n} dokumen?`,
  total: 'Total',
  cancel: 'Batal',
  approved: (label, n) => (n === 1 ? `${label} disetujui` : `${n} dokumen disetujui`),
  rejected: (label, n) => (n === 1 ? `${label} ditolak` : `${n} dokumen ditolak`),
  approveFailed: (n) => (n === 1 ? 'Dokumen gagal disetujui. Periksa koneksi lalu coba lagi.' : `${n} dokumen gagal disetujui. Periksa koneksi lalu coba lagi.`),
  rejectFailed: (n) => (n === 1 ? 'Dokumen gagal ditolak. Alasan Anda tetap tersimpan.' : `${n} dokumen gagal ditolak. Alasan Anda tetap tersimpan.`),
  partlyFailed: (done, failed) => `${done} berhasil, ${failed} gagal. Yang gagal tetap dicentang.`,
  undo: 'Urungkan',
  undone: (label, n) => (n === 1 ? `${label} kembali menunggu approval` : `${n} dokumen kembali menunggu approval`),
  undoFailed: 'Approval gagal diurungkan.',
  retry: 'Coba lagi',
  dismiss: 'Tutup pesan',
  loading: 'Memuat dokumen',
  loadFailed: 'Dokumen gagal dimuat.',
  shortcuts: 'Tombol: A setujui, R tolak, Spasi pilih, Enter buka',
  delegationTitle: 'Anda sedang cuti',
  delegationText: (to, until) => `Approval baru dialihkan ke ${to}${until ? ` sampai ${until}` : ''}.`,
  endDelegation: 'Akhiri delegasi',
  list: 'Dokumen menunggu approval',
  reasonModal: { quickReasons: 'Alasan umum', note: 'Catatan', placeholder: 'Jelaskan alasan penolakan', required: 'Isi alasan dulu', cancel: 'Batal' },
  sla: { left: (d) => `sisa ${d}`, overdue: (d) => `lewat ${d}`, units: { d: 'h', h: 'j', m: 'm', s: 'd' }, lang: 'id' },
};

const wait = () => new Promise((r) => setTimeout(r, 600));

export default function Demo({ result = 'ok', loading = false, delegation = false }) {
  const [items, setItems] = useState(START);
  const remove = (keys) => setItems((list) => list.filter((i) => !keys.includes(i.key)));
  // simulated server answer: everything goes through, the first document fails, or the call fails
  const answer = async (keys) => {
    await wait();
    if (result === 'fail') throw new Error('offline');
    const failed = result === 'partial' && keys.length > 1 ? [{ key: keys[0], message: 'Budget periode ini sudah ditutup' }] : [];
    remove(keys.filter((k) => !failed.some((f) => f.key === k)));
    return { failed };
  };

  return (
    <ApprovalInbox
      className="mx-auto max-w-4xl"
      items={items}
      formatter={rupiah}
      rejectReasons={['Melebihi budget', 'Spesifikasi kurang jelas', 'Minta penawaran pembanding', 'Tidak sesuai kebutuhan']}
      loading={loading}
      onApprove={answer}
      onReject={(keys) => answer(keys)}
      onUndo={async (keys) => {
        await wait();
        setItems((list) => [...list, ...START.filter((i) => keys.includes(i.key) && !list.some((x) => x.key === i.key))]);
      }}
      onOpen={(item) => message.info(`Buka ${item.number}`)}
      delegation={delegation ? { to: 'Hendra Wijaya', until: '12 Des 2026', onEnd: () => message.info('Delegasi diakhiri') } : undefined}
      maxHeight={420}
      locale={LOCALE}
    />
  );
}
