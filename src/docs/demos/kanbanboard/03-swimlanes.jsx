/**
 * title: Swimlane, daftar, tambah kartu, dan batas kerja
 * title.en: Swimlanes, list layout, adding cards, and limits
 * description: lanes membagi papan menjadi baris (di sini per departemen); kartu bisa diseret antar kolom maupun antar baris, dan field laneField ('lane') ikut berubah. Judul baris bisa diklik untuk melipatnya. layout="list" menyusun kolom ke bawah sebagai kelompok yang bisa dilipat, cocok untuk layar sempit; layout="auto" memakai papan biasa dan berganti ke daftar saat papan lebih sempit dari 576 px (misalnya di ponsel). onAddItem menampilkan "+ Add card" di bawah setiap kolom atau sel. limit di kolom menampilkan bar batas kerja: hijau, kuning saat hampir penuh, merah saat terlewati.
 * description.en: lanes split the board into rows (here per department); cards can be dragged between columns and between rows, and the laneField ('lane') follows along. Click a row title to fold it. layout="list" stacks the columns as groups that fold, good for narrow screens; layout="auto" shows the board and switches to the list when the board is narrower than 576px (e.g. on a phone). onAddItem shows "+ Add card" at the bottom of every column or cell. limit on a column shows a work-in-progress bar: green, yellow when nearly full, red when exceeded.
 * control: layout = board* | list | auto
 */
import { useState } from 'react';
import { KanbanBoard, message } from '@/components';

const columns = [
  { key: 'draft', title: 'Draft', color: 'secondary' },
  { key: 'review', title: 'In review', color: 'warning', limit: 3 },
  { key: 'approved', title: 'Approved', color: 'success' },
];

const lanes = [
  { key: 'ops', title: 'Operations', color: 'primary' },
  { key: 'office', title: 'Office', color: 'info' },
];

const start = [
  { key: 'PR-51', column: 'draft', lane: 'ops', title: 'Conveyor belt spare parts', assignees: ['Andi Pratama'], tags: ['Maintenance'] },
  { key: 'PR-52', column: 'review', lane: 'ops', title: 'Forklift tyres, 4 pcs', assignees: ['Rina Wati'], due: '2026-12-08' },
  { key: 'PR-53', column: 'review', lane: 'ops', title: 'Safety shoes, 30 pairs', assignees: ['Rina Wati'], tags: [{ label: 'Urgent', color: 'error' }] },
  { key: 'PR-54', column: 'review', lane: 'office', title: 'Printer for finance', assignees: ['Sari Dewi'] },
  { key: 'PR-55', column: 'approved', lane: 'office', title: 'Office paper A4, 20 reams', assignees: ['Budi Santoso'], progress: 100 },
];

let next = 56;

export default function Demo({ layout = 'board' }) {
  const [items, setItems] = useState(start);

  return (
    <KanbanBoard
      columns={columns}
      lanes={lanes}
      layout={layout}
      items={items}
      size="small"
      collapsible
      onChange={(list) => setItems(list)}
      onAddItem={(column, lane) => {
        const item = { key: `PR-${next++}`, column, lane: lane ?? 'ops', title: 'New request', assignees: ['Admin Demo'] };
        setItems((list) => [...list, item]);
        message.success(`${item.key} added`);
      }}
    />
  );
}
