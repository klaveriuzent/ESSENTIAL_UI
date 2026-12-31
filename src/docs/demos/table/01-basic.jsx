/**
 * title: Dasar
 * title.en: Basic
 * description: dataSource berisi data, columns mengatur kolom. dataIndex menunjuk field data, render mengubah tampilan nilai. Paging aktif secara default (10 baris per halaman).
 * description.en: dataSource holds the data and columns defines the columns. dataIndex points to a data field, render changes how a value is shown. Paging is on by default (10 rows per page).
 */
import { Table } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Item', dataIndex: 'item' },
  { title: 'Qty', dataIndex: 'qty', align: 'right', width: 80 },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Date', dataIndex: 'date', render: formatDate, width: 130 },
];

export default function Demo() {
  return <Table aria-label="Purchase orders" dataSource={orders} columns={columns} scroll={{ x: 'max-content' }} />;
}
