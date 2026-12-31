/**
 * title: Baris filter dengan menu operator
 * title.en: Filter row with operator menu
 * description: filterRow="menu" menaruh tombol filter di kanan setiap input. Tombol itu membuka daftar operator sesuai filterType (mis. mengandung, diawali, sama dengan, lebih besar, kosong) dan pilihan Clear. Tombol berwarna saat filter kolom itu aktif.
 * description.en: filterRow="menu" puts a filter button to the right of every input. It opens the operators for the column's filterType (e.g. contains, starts with, is equal to, is greater than, is empty) plus Clear. The button is highlighted while that column's filter is active.
 */
import { Table } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 180 },
  { title: 'Vendor', dataIndex: 'vendor', width: 200 },
  { title: 'Item', dataIndex: 'item', width: 180 },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah, filterType: 'number', width: 180 },
  { title: 'Date', dataIndex: 'date', render: formatDate, filterType: 'date', width: 190 },
  { title: 'Status', dataIndex: 'status', filterType: false },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      filterRow="menu"
      size="middle"
      bordered
      pagination={{ pageSize: 5 }}
      scroll={{ x: 'max-content' }}
    />
  );
}
