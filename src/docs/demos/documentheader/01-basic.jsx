/**
 * title: Aksi mengikuti status
 * title.en: Actions follow the status
 * description: Setiap aksi bisa diberi statuses (hanya tampil pada status itu) dan can (izin pengguna). Paling banyak maxActions tombol yang tampil; sisanya, dan aksi dengan overflow, masuk menu ⋯. Tombol utama (type primary) selalu paling kanan; aksi danger selalu paling bawah di menu, dipisah garis, dan confirm membuat aksi bertanya dulu (fokus awal di tombol Kembali). disabledReason menjelaskan kenapa aksi tidak bisa dipakai. Bila lebar header di bawah collapseBelow (mis. di HP), hanya aksi utama yang tetap tombol. meta berisi fakta penting dokumen; onBack menampilkan tombol kembali dan breadcrumb tampil di atas judul.
 * description.en: Each action can have statuses (shown only in those statuses) and can (user permission). At most maxActions buttons show; the rest, and actions marked overflow, go into the ⋯ menu. The primary button always sits rightmost; danger actions always sit at the bottom of the menu under a line, and confirm makes an action ask first (the focus starts on Go back). disabledReason says why an action cannot be used. When the header is narrower than collapseBelow (e.g. on a phone), only the main action stays a button. meta holds the document's key facts; onBack shows a back button and breadcrumb sits above the title.
 * control: status = draft | pending* | approved | rejected
 */
import { Breadcrumb, CheckIcon, DocumentHeader, message, PencilIcon, PrinterIcon, XIcon } from '@/components';

const TAGS = {
  draft: { label: 'Draf', color: 'default' },
  pending: { label: 'Menunggu approval', color: 'warning' },
  approved: { label: 'Disetujui', color: 'success' },
  rejected: { label: 'Ditolak', color: 'error' },
};

const say = (text) => () => message.info(text);

const ACTIONS = [
  { key: 'submit', label: 'Ajukan', type: 'primary', statuses: ['draft'], onClick: say('Diajukan untuk approval') },
  { key: 'edit', label: 'Ubah', icon: <PencilIcon />, statuses: ['draft', 'rejected'], onClick: say('Buka form ubah') },
  { key: 'approve', label: 'Setujui', type: 'primary', icon: <CheckIcon />, statuses: ['pending'], onClick: say('Disetujui') },
  { key: 'reject', label: 'Tolak', danger: true, icon: <XIcon />, statuses: ['pending'], onClick: say('Minta alasan penolakan') },
  { key: 'revise', label: 'Minta revisi', statuses: ['pending'], onClick: say('Kembalikan untuk revisi') },
  { key: 'print', label: 'Cetak', icon: <PrinterIcon />, statuses: ['approved'], onClick: say('Cetak PO') },
  { key: 'send', label: 'Kirim ke vendor', type: 'primary', statuses: ['approved'], onClick: say('Email ke vendor') },
  // the current user may not cancel an approved PO
  {
    key: 'cancel',
    label: 'Batalkan PO',
    danger: true,
    overflow: true,
    can: (s) => s !== 'approved',
    confirm: { content: 'Vendor akan diberi tahu dan budget PO ini dilepas. Tindakan ini tidak bisa dibatalkan.' },
    onClick: say('PO dibatalkan'),
  },
  { key: 'close', label: 'Tutup PO', statuses: ['approved'], disabled: true, disabledReason: 'Barang belum diterima semua', overflow: true },
  { key: 'history', label: 'Riwayat perubahan', overflow: true, onClick: say('Buka riwayat') },
];

export default function Demo({ status = 'pending' }) {
  return (
    <div className="mx-auto max-w-4xl overflow-hidden rounded-lg border border-line dark:border-line-dark">
      <DocumentHeader
        type="Purchase Order"
        number="PO-2026-000781"
        title="Material A untuk Cabang Surabaya"
        status={status}
        statusTag={TAGS[status]}
        actions={ACTIONS}
        onBack={say('Kembali ke daftar PO')}
        breadcrumb={<Breadcrumb items={[{ title: 'Purchasing', href: '#' }, { title: 'Purchase Order', href: '#' }, { title: 'PO-2026-000781' }]} />}
        meta={[
          { label: 'Vendor', value: 'PT Lima Teknik Mandiri' },
          { label: 'Dibuat oleh', value: 'Rina Wulandari' },
          { label: 'Tanggal PO', value: '02 Des 2026' },
          { label: 'Kirim paling lambat', value: '16 Des 2026' },
          { label: 'Total', value: 'Rp 47.835.000' },
        ]}
        locale={{ back: 'Kembali', more: 'Aksi lainnya', actions: 'Aksi', confirmTitle: (action, no) => `${action} ${no}?`, confirmContent: 'Tindakan ini tidak bisa dibatalkan.', confirmCancel: 'Kembali' }}
        className="border-b-0"
      />
    </div>
  );
}
