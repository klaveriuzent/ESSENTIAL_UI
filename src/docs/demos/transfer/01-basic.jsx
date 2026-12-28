/**
 * title: Anggota grup approver
 * title.en: Approver group members
 * description: Centang user di daftar asal lalu klik tombol panah; namanya menyebut jumlah dan daftar tujuan, mis. "Pindahkan 2 user ke Approver PO". Setelah pindah, fokus ke baris tetangga dan muncul catatan dengan tombol Batalkan. Klik dua kali satu baris adalah pintasan. Nilainya targetKeys: key di daftar tujuan. showSearch memberi pencarian per daftar; kotak di judul mencentang semua hasil. User yang disabled tidak bisa dipindah, dan disabledReason menjelaskan alasannya. oneWay hanya memindah ke tujuan; tiap baris tujuan punya tombol hapus. Di layar sempit daftar bertumpuk.
 * description.en: Tick users in the source list and click the arrow button; its name says how many and to which list, e.g. "Move 2 users to Approver PO". After the move, focus goes to the neighbour row and a note with an Undo button appears. A double click on a row is a shortcut. The value is targetKeys: the keys in the target list. showSearch adds a search per list; the header box ticks every result. Disabled users cannot move, and disabledReason says why. oneWay only moves to the target; each target row gets a remove button. On narrow screens the lists stack.
 * control: oneWay = boolean
 */
import { useState } from 'react';
import { Transfer } from '@/components';

const USERS = [
  { key: 'u01', title: 'Andi Pratama', description: 'Manager Purchasing' },
  { key: 'u02', title: 'Budi Santoso', description: 'Kepala Gudang' },
  { key: 'u03', title: 'Citra Lestari', description: 'Finance Controller' },
  { key: 'u04', title: 'Dewi Anggraini', description: 'Direktur Operasional' },
  { key: 'u05', title: 'Eko Saputra', description: 'Staff Purchasing' },
  { key: 'u06', title: 'Fajar Nugroho', description: 'Manager Cabang', disabled: true, disabledReason: 'Sedang cuti sampai 5 Jan' },
  { key: 'u07', title: 'Gita Permata', description: 'Kepala Akuntansi' },
  { key: 'u08', title: 'Hendra Wijaya', description: 'Manager IT' },
  { key: 'u09', title: 'Indah Sari', description: 'Direktur Keuangan' },
];

export default function Demo({ oneWay = false }) {
  const [members, setMembers] = useState(['u04', 'u09']);

  return (
    <div className="mx-auto grid max-w-3xl gap-3">
      <Transfer
        dataSource={USERS}
        targetKeys={members}
        onChange={setMembers}
        titles={['Semua user', 'Approver PO > Rp 100 jt']}
        showSearch
        oneWay={oneWay}
        locale={{
          items: (n) => `${n} user`,
          selected: (n, total) => `${n} dipilih dari ${total} user`,
          notFound: 'Belum ada user',
          noMatch: (q) => `Tidak ada user yang cocok dengan "${q}"`,
          moveTo: (n, list) => (n ? `Pindahkan ${n} user ke ${list}` : `Pindahkan ke ${list}`),
          moved: (n, list) => `${n} user dipindah ke ${list}`,
          remove: (name) => `Keluarkan ${name}`,
        }}
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">targetKeys: {JSON.stringify(members)}</p>
    </div>
  );
}
