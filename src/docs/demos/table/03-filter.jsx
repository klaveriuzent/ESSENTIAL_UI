/**
 * title: Filter
 * title.en: Filters
 * description: filters menampilkan ikon filter di judul kolom berisi pilihan centang; Terapkan memakai pilihannya. onFilter menentukan baris mana yang lolos; tanpa onFilter, nilai dibandingkan langsung dengan dataIndex. Filter yang aktif tampil sebagai tag di atas tabel: × menghapus satu filter, Hapus semua filter menghapus semuanya (filterTags={false} menyembunyikan tag ini). Pembaca layar mendengar jumlah hasil setiap kali filter berubah, dan paging menampilkan "1–10 dari 57".
 * description.en: filters adds a filter icon to the column title with a checkbox list; Apply uses the choice. onFilter decides which rows pass; without onFilter the value is compared directly with dataIndex. Active filters show as tags above the table: × removes one, Clear all filters removes them all (filterTags={false} hides these tags). Screen readers hear the result count after every filter change, and the pager shows "1–10 of 57".
 */
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  {
    title: 'Vendor',
    dataIndex: 'vendor',
    filters: [...new Set(orders.map((o) => o.vendor))].sort().map((v) => ({ text: v, value: v })),
  },
  {
    title: 'Amount',
    dataIndex: 'amount',
    align: 'right',
    render: formatRupiah,
    filters: [
      { text: '< Rp 30 jt', value: 'small' },
      { text: 'Rp 30 – 70 jt', value: 'medium' },
      { text: '> Rp 70 jt', value: 'large' },
    ],
    onFilter: (value, record) =>
      value === 'small' ? record.amount < 30e6 : value === 'medium' ? record.amount <= 70e6 && record.amount >= 30e6 : record.amount > 70e6,
  },
  {
    title: 'Status',
    dataIndex: 'status',
    width: 120,
    filters: ['Approved', 'Pending', 'Rejected', 'Draft'].map((s) => ({ text: s, value: s })),
    defaultFilteredValue: ['Pending'],
  },
];

export default function Demo() {
  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      pagination={{ pageSize: 5 }}
      scroll={{ x: 'max-content' }}
      onChange={(pagination, filters, sorter) => console.log('onChange', { pagination, filters, sorter })}
    />
  );
}
