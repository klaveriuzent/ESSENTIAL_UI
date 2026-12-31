/**
 * title: Baris filter
 * title.en: Filter row
 * description: filterRow menampilkan baris filter di bawah judul kolom. filterType tiap kolom menentukan inputnya: text (mengandung), number & date (dengan operator =, >, < ...), boolean (Yes/No), atau false untuk mematikan.
 * description.en: filterRow shows a filter row below the column titles. Each column's filterType decides the input: text (contains), number & date (with =, >, < ... operators), boolean (Yes/No), or false to turn it off.
 */
import { Table } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 160 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah, filterType: 'number', width: 200 },
  { title: 'Date', dataIndex: 'date', render: formatDate, filterType: 'date', width: 210 },
  { title: 'Urgent', dataIndex: 'urgent', align: 'center', render: (v) => (v ? 'Yes' : 'No'), filterType: 'boolean', width: 110 },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      filterRow
      size="middle"
      pagination={{ pageSize: 5 }}
      scroll={{ x: 'max-content' }}
    />
  );
}
