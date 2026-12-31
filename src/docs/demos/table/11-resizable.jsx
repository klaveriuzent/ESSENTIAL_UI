/**
 * title: Lebar kolom bisa diubah
 * title.en: Resizable columns
 * description: resizable membuat lebar kolom bisa diubah: seret garis di tepi kanan judul kolom. Kolom lain tidak ikut berubah; bila lebih lebar dari wadahnya, tabel bisa di-scroll ke samping. Nyalakan fit (resizable={{ fit: true }}) agar tabel tetap selebar wadah dan kolom lain yang menyesuaikan. Dengan keyboard, fokus ke garis itu (Tab) lalu tekan panah kiri/kanan; klik dua kali garis untuk kembali ke lebar awal. Tabel otomatis memakai tampilan bordered agar batas kolom terlihat. minWidth membatasi lebar terkecil, resizable: false mengunci satu kolom, dan onColumnResize memberi tahu lebar barunya (mis. untuk disimpan).
 * description.en: resizable lets users change column widths: drag the line on the right edge of a column title. The other columns keep their width; when wider than its container, the table scrolls sideways. Turn on fit (resizable={{ fit: true }}) to keep the table as wide as its container, so the other columns adjust. With the keyboard, focus that line (Tab) and press the left/right arrows; double-click the line to go back to the starting width. The table always gets the bordered look so the column edges show. minWidth sets the narrowest width, resizable: false locks a column, and onColumnResize reports the new width (e.g. to save it).
 * control: fit = boolean
 */
import { useState } from 'react';
import { Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 140, minWidth: 110 },
  { title: 'Vendor', dataIndex: 'vendor', width: 200 },
  { title: 'Item', dataIndex: 'item', ellipsis: true },
  { title: 'Date', dataIndex: 'date', width: 130, render: formatDate },
  { title: 'Amount', dataIndex: 'amount', align: 'right', width: 150, render: formatRupiah },
  { title: 'Status', dataIndex: 'status', width: 110, resizable: false, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
];

export default function Demo({ fit = false }) {
  const [last, setLast] = useState('-');

  return (
    <>
      <Table
        aria-label="Purchase orders"
        dataSource={orders}
        columns={columns}
        resizable={fit ? { fit: true } : true}
        onColumnResize={(column, width) => setLast(`${column.title}: ${width}px`)}
        pagination={{ pageSize: 5 }}
        scroll={{ x: 'max-content' }}
      />
      <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/65">onColumnResize: {last}</p>
    </>
  );
}
