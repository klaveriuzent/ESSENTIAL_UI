/**
 * title: Belang dan header bersih
 * title.en: Striped rows and clean header
 * description: striped memberi warna selang-seling pada baris agar tabel panjang mudah diikuti dengan mata. variant="filled" (bawaan) memberi header berlatar abu lembut; variant="clean" membuat header tanpa latar. Keduanya memakai judul kolom kecil kapital yang redup dengan garis bawah yang lebih tegas. Keduanya bisa digabung dengan size, bordered, atau kolom fixed.
 * description.en: striped shades every other row so long tables are easier to follow. variant="filled" (the default) gives the header a soft grey band; variant="clean" gives it no fill. Both use small muted uppercase titles with a firmer line under them. Both combine with size, bordered, or fixed columns.
 * control: striped = boolean on
 * control: variant = filled | clean*
 * control: size = large | middle* | small
 */
import { Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber' },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Date', dataIndex: 'date', render: formatDate },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Status', dataIndex: 'status', render: (s) => <Tag variant="dot" color={STATUS_COLORS[s]}>{s}</Tag> },
];

export default function Demo({ striped = true, variant = 'clean', size = 'middle' }) {
  return <Table aria-label="Purchase orders" dataSource={orders} columns={columns} striped={striped} variant={variant} size={size} pagination={{ pageSize: 6 }} scroll={{ x: 'max-content' }} />;
}
