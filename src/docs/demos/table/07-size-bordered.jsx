/**
 * title: Ukuran, garis, loading, dan teks
 * title.en: Size, borders, loading, and texts
 * description: size mengatur kerapatan baris (large, middle, small), bordered menambah garis antar kolom, loading menampilkan indikator muat. locale mengganti teks bawaan, misalnya ke Bahasa Indonesia, dan pagination.showTotal menampilkan jumlah data.
 * description.en: size sets the row density (large, middle, small), bordered adds lines between columns, loading shows a loading indicator. locale overrides the built-in texts, e.g. in Indonesian, and pagination.showTotal shows the item count.
 * control: size = large | middle* | small
 * control: bordered = boolean on
 * control: loading = boolean
 */
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
];

// Built-in texts can be translated.
const locale = { emptyText: 'Tidak ada data', itemsPerPage: '/ halaman', prevPage: 'Sebelumnya', nextPage: 'Berikutnya' };

export default function Demo({ size = 'middle', bordered = true, loading = false }) {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      size={size}
      bordered={bordered}
      loading={loading}
      locale={locale}
      scroll={{ x: 'max-content' }}
      pagination={{ pageSize: 5, showSizeChanger: true, pageSizeOptions: [5, 10, 20], showTotal: (total, [from, to]) => `${from}-${to} dari ${total} data` }}
      footer={() => `Total amount: ${formatRupiah(orders.reduce((sum, o) => sum + o.amount, 0))}`}
    />
  );
}
