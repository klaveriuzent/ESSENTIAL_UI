/**
 * title: Baris yang bisa dibuka
 * title.en: Expandable rows
 * description: expandable.expandedRowRender menampilkan detail di bawah baris, misalnya item-item sebuah PO. rowExpandable menentukan baris mana yang bisa dibuka; expandRowByClick membuka baris dengan klik di mana saja.
 * description.en: expandable.expandedRowRender shows details below a row, such as the items of a PO. rowExpandable decides which rows can be expanded; expandRowByClick expands a row by clicking anywhere on it.
 */
import { Descriptions, Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders.slice(0, 6)}
      columns={columns}
      pagination={false}
      expandable={{
        defaultExpandedRowKeys: [1],
        rowExpandable: (record) => record.status !== 'Draft',
        expandRowByClick: true,
        expandedRowRender: (record) => (
          <Descriptions
            size="small"
            column={3}
            items={[
              { key: 'item', label: 'Item', children: record.item },
              { key: 'qty', label: 'Qty', children: `${record.qty} pcs` },
              { key: 'date', label: 'Delivery date', children: formatDate(record.date) },
            ]}
          />
        ),
      }}
    />
  );
}
