/**
 * title: Atur tampilan dan status
 * title.en: Custom look and statuses
 * description: classNames dan styles mengatur bagian di dalamnya (step, connector, avatar, title, name, status, note, ...). statusMap mengganti nama dan warna status, atau menambah status sendiri seperti "escalated". stepRender menggambar isi satu level sendiri; status tetap dihitung otomatis dan garis penghubung tetap ada.
 * description.en: classNames and styles style the parts inside (step, connector, avatar, title, name, status, note, ...). statusMap renames and recolors statuses, or adds your own such as "escalated". stepRender draws the content of one level yourself; statuses are still worked out and the connecting line stays.
 */
import { ApprovalFlow, Tag } from '@/components';

const items = [
  { title: 'Kepala gudang', approver: { name: 'Budi Santoso' }, status: 'approved', time: '2 Des 09:12', comment: 'Stok helm tinggal 4.' },
  { title: 'Manajer operasional', approver: { name: 'Sari Wulandari' }, status: 'escalated', time: '2 Des 13:40' },
  { title: 'Direktur', approver: { name: 'Hendra Wijaya' } },
];

const statusMap = {
  approved: { label: 'Disetujui' },
  pending: { label: 'Sedang ditinjau' },
  waiting: { label: 'Belum' },
  escalated: { label: 'Dinaikkan', color: 'warning', done: true },
};

export default function Demo() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <ApprovalFlow
        items={items}
        statusMap={statusMap}
        classNames={{
          step: 'pb-6',
          title: 'normal-case tracking-normal',
          name: 'text-primary dark:text-primary-light',
          note: 'border-l-4 border-warning bg-warning/10',
        }}
        styles={{ connector: { width: 3 } }}
      />
      <ApprovalFlow
        items={items}
        statusMap={statusMap}
        stepRender={(step, { avatar, label, color, index }) => (
          <div className="flex flex-1 items-center gap-3 rounded-lg border border-line px-3 py-2 dark:border-line-dark">
            {avatar}
            <div className="min-w-0 flex-1">
              <div className="font-medium">
                {index + 1}. {step.approver.name}
              </div>
              <div className="text-xs text-ink/65 dark:text-ink-dark/65">{step.title}</div>
            </div>
            <Tag color={color}>{label}</Tag>
          </div>
        )}
      />
    </div>
  );
}
