/**
 * title: Approver paralel
 * title.en: Parallel approvers
 * description: Level dengan step yang sama dan parallel: true tampil sebagai satu langkah bersama, dengan keterangan "Semua harus setuju" (mode 'all') atau "Cukup salah satu" (mode 'any'). Selama belum diputuskan, semua approver di langkah itu "Menunggu persetujuan" dan tidak ada garis di antara mereka. Keluaran resolveApprovalMatrix() bisa langsung dipakai sebagai items. Langkah yang sedang berjalan ditandai aria-current="step", dan setiap langkah punya nomor ("Langkah 2 dari 3" untuk pembaca layar).
 * description.en: Levels with the same step and parallel: true show as one shared step, labelled "All must approve" (mode 'all') or "One approval is enough" (mode 'any'). Until they decide, every approver of that step is "Waiting for approval" and no line runs between them. The output of resolveApprovalMatrix() can be used as items directly. The running step carries aria-current="step", and every step has a number ("Step 2 of 3" for screen readers).
 * control: orientation = vertical* | horizontal
 */
import { ApprovalFlow } from '@/components';

const items = [
  { key: 'spv', step: 1, title: 'Supervisor', approver: { name: 'Budi Santoso', description: 'Gudang' }, status: 'approved', time: '2026-12-02T09:12' },
  { key: 'mgr-1', step: 2, parallel: true, mode: 'all', title: 'Manajer', approver: { name: 'Sari Dewi', description: 'Pembelian' }, status: 'approved', time: '2026-12-02T13:40' },
  { key: 'mgr-2', step: 2, parallel: true, mode: 'all', title: 'Manajer', approver: { name: 'Andi Pratama', description: 'Keuangan' } },
  { key: 'dir-1', step: 3, parallel: true, mode: 'any', title: 'Direktur', approver: { name: 'Rina Wijaya' } },
  { key: 'dir-2', step: 3, parallel: true, mode: 'any', title: 'Direktur', approver: { name: 'Hendra Gunawan' } },
];

export default function Demo({ orientation = 'vertical' }) {
  return <ApprovalFlow items={items} orientation={orientation} className={orientation === 'vertical' ? 'max-w-xl' : undefined} />;
}
