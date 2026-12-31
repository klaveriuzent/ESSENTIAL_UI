/**
 * title: Baris total
 * title.en: Summary row
 * description: summary menerima data halaman aktif dan mengembalikan baris di bagian bawah tabel, dibangun dengan Table.Summary.Row dan Table.Summary.Cell. Table.Summary fixed membuatnya tetap terlihat saat tabel di-scroll (scroll.y).
 * description.en: summary receives the current page data and returns rows at the bottom of the table, built with Table.Summary.Row and Table.Summary.Cell. Table.Summary fixed keeps them visible while the table scrolls (scroll.y).
 */
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Item', dataIndex: 'item' },
  { title: 'Qty', dataIndex: 'qty', align: 'right', width: 90 },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders.slice(0, 15)}
      columns={columns}
      pagination={false}
      scroll={{ y: 280 }}
      summary={(pageData) => {
        const qty = pageData.reduce((sum, r) => sum + r.qty, 0);
        const amount = pageData.reduce((sum, r) => sum + r.amount, 0);
        return (
          <Table.Summary fixed>
            <Table.Summary.Row>
              <Table.Summary.Cell colSpan={2}>Total ({pageData.length} PO)</Table.Summary.Cell>
              <Table.Summary.Cell align="right">{qty}</Table.Summary.Cell>
              <Table.Summary.Cell align="right">{formatRupiah(amount)}</Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        );
      }}
    />
  );
}
