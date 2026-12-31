/**
 * title: Grup, subtotal, pilihan kolom, ekspor, dan cetak
 * title.en: Groups, subtotals, column chooser, export, and print
 * description: groupBy mengelompokkan baris di bawah baris judul grup yang bisa dibuka-tutup (klik judulnya); kolom dengan aggregate ('sum', 'count', 'avg', 'min', 'max', atau fungsi) mendapat baris subtotal per grup, dan aggregateRender memformat angkanya. columnChooser menambah tombol Columns untuk menyembunyikan atau menampilkan kolom (column.hidden membuatnya tersembunyi sejak awal). exportable mengunduh semua baris yang sedang tersaring dan terurut sebagai CSV; exportValue memberi nilai polos untuk kolom yang dirender, dan separator ';' cocok untuk Excel berbahasa Indonesia. printable mencetak baris yang sama sebagai tabel polos.
 * description.en: groupBy puts the rows under group header rows that open and close (click the header); columns with aggregate ('sum', 'count', 'avg', 'min', 'max', or a function) get a subtotal row per group, and aggregateRender formats the number. columnChooser adds a Columns button to hide or show columns (column.hidden starts one hidden). exportable downloads every filtered, sorted row as CSV; exportValue gives the plain value of a rendered column, and separator ';' suits Excel set to Indonesian. printable prints the same rows as a plain table.
 * control: grouped = boolean on
 */
import { Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLOR = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor', hidden: true },
  { title: 'Item', dataIndex: 'item' },
  { title: 'Qty', dataIndex: 'qty', align: 'right', sorter: true, aggregate: 'sum' },
  {
    title: 'Amount',
    dataIndex: 'amount',
    align: 'right',
    sorter: true,
    render: formatRupiah,
    aggregate: 'sum',
    aggregateRender: formatRupiah,
  },
  { title: 'Date', dataIndex: 'date', render: formatDate },
  { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={STATUS_COLOR[s]}>{s}</Tag> },
];

export default function Demo({ grouped = true }) {
  return (
    <Table
      aria-label="Purchase orders by vendor"
      dataSource={orders}
      columns={columns}
      groupBy={grouped ? 'vendor' : undefined}
      columnChooser
      exportable={{ filename: 'purchase-orders', separator: ';' }}
      printable={{ title: 'Purchase orders' }}
      title={() => <span className="font-semibold">Purchase orders by vendor</span>}
      pagination={{ pageSize: 15 }}
      size="middle"
    />
  );
}
