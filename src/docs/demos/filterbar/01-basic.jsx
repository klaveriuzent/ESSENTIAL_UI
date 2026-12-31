/**
 * title: Filter di atas tabel
 * title.en: Filters above a table
 * description: Klik "+ Filter", pilih field, lalu kondisinya: teks (mengandung, sama dengan, ...), angka (=, >, antara, ...), pilihan (salah satu dari), dan tanggal (rentang dengan preset seperti Bulan ini). Setiap filter tampil sebagai chip; klik chip untuk mengubahnya, × untuk menghapus. "Hapus semua" bisa diurungkan, dan jumlah filter aktif tampil di tombol "+ Filter". Kotak pencarian mencari di semua field. applyFilters(rows, filters, fields, search) menyaring data di browser; untuk data di server, kirim filters apa adanya.
 * description.en: Click "+ Filter", pick a field, then its condition: text (contains, is, ...), number (=, >, between, ...), options (is any of), and date (a range with presets such as This month). Each filter shows as a chip; click it to change it, × to remove it. "Clear all" can be undone, and the active filter count shows on the "+ Filter" button. The search box looks in every field. applyFilters(rows, filters, fields, search) filters data in the browser; for server data, send the filters as they are.
 */
import { useState } from 'react';
import { FilterBar, Table, Tag, applyFilters } from '@/components';
import { formatDate, formatRupiah, orders } from '../table/_data.js';

const option = (v) => ({ label: v, value: v });

const fields = [
  { key: 'poNumber', label: 'PO number', type: 'text' },
  { key: 'vendor', label: 'Vendor', type: 'select', options: [...new Set(orders.map((o) => o.vendor))].sort().map(option) },
  { key: 'status', label: 'Status', type: 'select', options: ['Draft', 'Pending', 'Approved', 'Rejected'].map(option) },
  { key: 'amount', label: 'Amount', type: 'number' },
  { key: 'date', label: 'Date', type: 'date' },
];

const STATUS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Item', dataIndex: 'item' },
  { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS[v]}>{v}</Tag> },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Date', dataIndex: 'date', render: formatDate, width: 130 },
];

export default function Demo() {
  const [filters, setFilters] = useState([
    { field: 'status', op: 'in', value: ['Pending', 'Approved'] },
    { field: 'amount', op: 'gte', value: 50000000 },
  ]);
  const [search, setSearch] = useState('');
  const rows = applyFilters(orders, filters, fields, search);

  return (
    <div className="space-y-3">
      <FilterBar fields={fields} value={filters} onChange={setFilters} searchValue={search} onSearch={setSearch} extra={`${rows.length} of ${orders.length}`} />
      <Table aria-label="Daftar PO" dataSource={rows} columns={columns} size="small" pagination={{ pageSize: 6 }} scroll={{ x: 'max-content' }} />
    </div>
  );
}
