/**
 * title: Menyusun rute approval (editor)
 * title.en: Building an approval route (editor)
 * description: editable menjadikan diagram editor. Tarik dari titik keluar sebuah langkah ke langkah lain untuk menyambungkannya. Tanpa menyeret: buka menu langkah (klik kanan, Shift+F10, atau tombol ⋯ di samping langkah terpilih) lalu Sambungkan ke; Sambungan keluar memilih, mengubah label, atau menghapus sambungan. Shift + tombol panah memindah langkah terpilih. Tombol + di ujung titik keluar yang belum tersambung (atau Add step di toolbar) menambah langkah dari nodeTemplates. Klik langkah atau garis lalu tekan Delete (atau tombol tempat sampah) untuk menghapus; Ctrl+Z / Ctrl+Y untuk undo / redo. Setiap perubahan masuk ke onChange({ nodes, edges }, action) sehingga bisa disimpan; canConnect menolak sambungan tertentu, di sini tidak ada yang boleh kembali ke langkah Request.
 * description.en: editable turns the diagram into an editor. Drag from a step's output dot to another step to link them. Without dragging: open the step's menu (right-click, Shift+F10, or the ⋯ button beside the selected step) and pick Connect to; Outgoing links selects, relabels or deletes a link. Shift + arrow keys move the selected step. The + after an output that has no link yet (or Add step in the toolbar) adds a step from nodeTemplates. Click a step or a link and press Delete (or the bin button) to remove it; Ctrl+Z / Ctrl+Y undo / redo. Every change reaches onChange({ nodes, edges }, action) so it can be saved; canConnect refuses some links, here nothing may lead back into the Request step.
 */
import { useState } from 'react';
import { Building2Icon, ClipboardCheckIcon, FileCheck2Icon, FlowDiagram, GitBranchIcon, MailIcon, SendIcon, UserCheckIcon, message } from '@/components';

const templates = [
  { type: 'approver', title: 'Approver', description: 'one person approves', icon: <UserCheckIcon /> },
  { type: 'condition', title: 'Condition', description: 'splits the route', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
  { type: 'notify', title: 'Notify', description: 'sends an email', icon: <MailIcon />, color: 'info' },
  { type: 'purchasing', title: 'Purchasing', description: 'quotations', icon: <ClipboardCheckIcon />, color: 'success' },
  { type: 'end', title: 'PO issued', description: 'end of the route', icon: <FileCheck2Icon />, color: 'success' },
];

const start = {
  nodes: [
    { key: 'request', title: 'Request', description: 'by the requester', icon: <SendIcon /> },
    { key: 'amount', title: 'Amount', description: 'over 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['yes', 'no'] },
    { key: 'director', title: 'Director', description: 'final approval', icon: <Building2Icon />, color: 'info' },
    { key: 'po', title: 'PO issued', description: 'end of the route', icon: <FileCheck2Icon />, color: 'success' },
  ],
  edges: [
    { from: 'request', to: 'amount' },
    { from: 'amount', to: 'director', fromPort: 'yes' },
    { from: 'director', to: 'po' },
  ],
};

export default function Demo() {
  const [route, setRoute] = useState(start);
  const [last, setLast] = useState('-');

  return (
    <div className="space-y-3">
      <FlowDiagram
        editable
        nodes={route.nodes}
        edges={route.edges}
        nodeTemplates={templates}
        canConnect={(edge) => {
          if (edge.to !== 'request') return true;
          message.warning('Nothing can lead back into the request');
          return false;
        }}
        onChange={(next, action) => {
          setRoute(next);
          setLast(action.type);
        }}
        height={380}
        aria-label="Approval route editor"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        {route.nodes.length} steps, {route.edges.length} links · last change: {last}
      </p>
    </div>
  );
}
