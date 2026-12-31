/**
 * title: Urutkan
 * title.en: Sorting
 * description: sorter: true mengurutkan otomatis (angka sebagai angka, lainnya sebagai teks). Isi dengan fungsi (a, b) untuk aturan sendiri. defaultSortOrder mengatur urutan awal. Klik judul: naik → turun → semula.
 * description.en: sorter: true sorts automatically (numbers as numbers, everything else as text). Pass a function (a, b) for your own rule. defaultSortOrder sets the initial order. Click a title: ascending → descending → original.
 */
import { Table } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_ORDER = ['Draft', 'Pending', 'Approved', 'Rejected'];

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', sorter: true, width: 150 },
  { title: 'Vendor', dataIndex: 'vendor', sorter: true },
  { title: 'Amount', dataIndex: 'amount', align: 'right', sorter: true, defaultSortOrder: 'descend', render: formatRupiah },
  { title: 'Date', dataIndex: 'date', sorter: true, render: formatDate, width: 140 },
  {
    title: 'Status',
    dataIndex: 'status',
    // custom rule: follow the approval flow instead of alphabetical order
    sorter: (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
    width: 120,
  },
];

export default function Demo() {
  return <Table aria-label="Purchase orders" dataSource={orders} columns={columns} pagination={{ pageSize: 5 }} scroll={{ x: 'max-content' }} />;
}
