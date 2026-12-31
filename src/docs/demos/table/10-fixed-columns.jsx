/**
 * title: Kolom tetap
 * title.en: Fixed columns
 * description: Untuk tabel lebar, column.fixed 'left' atau 'right' membuat kolom tetap terlihat saat tabel di-scroll ke samping (atur juga scroll.x). Kolom pilih baris ikut tetap di kiri; bayangan muncul di tepi kolom tetap selama ada isi yang tersembunyi.
 * description.en: For wide tables, column.fixed 'left' or 'right' keeps a column visible while the table scrolls sideways (set scroll.x too). The row selection column sticks to the left as well; a shadow appears at the edge of fixed columns while content is hidden.
 */
import { Button, EyeIcon, Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150, fixed: 'left' },
  { title: 'Vendor', dataIndex: 'vendor', width: 170 },
  { title: 'Item', dataIndex: 'item', width: 160 },
  { title: 'Qty', dataIndex: 'qty', width: 80, align: 'right' },
  { title: 'Amount', dataIndex: 'amount', width: 160, align: 'right', render: formatRupiah },
  { title: 'Delivery Date', dataIndex: 'date', width: 140, render: formatDate },
  { title: 'Urgent', dataIndex: 'urgent', width: 90, align: 'center', render: (v) => (v ? 'Yes' : 'No') },
  { title: 'Status', dataIndex: 'status', width: 110, fixed: 'right', render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
  {
    title: 'Action',
    key: 'action',
    width: 90,
    fixed: 'right',
    align: 'center',
    render: () => <Button type="link" size="small" icon={<EyeIcon />} aria-label="View" />,
  },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      rowSelection={{ defaultSelectedRowKeys: [2] }}
      pagination={{ pageSize: 5 }}
      scroll={{ x: 1300 }}
      size="middle"
    />
  );
}
