/**
 * title: Kalimat jadi filter
 * title.en: A sentence becomes filters
 * description: Ketik kalimat biasa dalam Bahasa Indonesia atau Inggris. SmartFilter mengenali nilai uang (rb, jt, M), perbandingan (di atas, di bawah, antara … dan …, minimal), tanggal relatif (hari ini, minggu ini, bulan lalu), nama bulan, pilihan status/vendor beserta sinonimnya (menunggu = Pending, ditolak = Rejected), dan kata "bukan". Bagian yang dikenali disorot dan tampil sebagai chip yang bisa dihapus (lalu bisa diurungkan); kata sisanya menjadi pencarian teks. Enter atau Terapkan mengirim { filters, search } yang formatnya sama dengan FilterBar, jadi langsung bisa dipakai FilterBar dan applyFilters. Pembacaan bawaan berjalan di browser, tanpa layanan luar.
 * description.en: Type a plain sentence in Indonesian or English. SmartFilter recognizes money amounts (rb, jt, M), comparisons (above, below, between … and …, at least), relative dates (today, this week, last month), month names, status / vendor options with their synonyms (menunggu = Pending, ditolak = Rejected), and "not". Recognized pieces are marked and shown as removable chips (with Undo); the remaining words become a text search. Enter or Apply sends { filters, search } in FilterBar's format, ready for FilterBar and applyFilters. The built-in reading runs in the browser, with no outside service.
 */
import { useState } from 'react';
import { applyFilters, FilterBar, mergeFilters, SmartFilter, Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from '../table/_data.js';
import { DEMO_NOW, FIELDS, ID_TEXTS } from './_fields.js';

const STATUS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

const columns = [
  { title: 'Nomor PO', dataIndex: 'poNumber', width: 140 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Barang', dataIndex: 'item' },
  { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS[v]}>{v}</Tag> },
  { title: 'Nilai', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Tanggal', dataIndex: 'date', render: formatDate, width: 120 },
];

const EXAMPLES = ['PO di atas 50 juta bulan ini status menunggu', 'ditolak atau draft antara 10 dan 30 jt', 'vendor alfa bulan lalu', 'approved orders over 80m this year'];

export default function Demo() {
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const rows = applyFilters(orders, filters, FIELDS, search);

  return (
    <div className="space-y-3">
      <SmartFilter
        label="Cari pesanan"
        fields={FIELDS}
        now={DEMO_NOW}
        stopWords={['po', 'pesanan', 'orders', 'order']}
        examples={EXAMPLES}
        locale={ID_TEXTS}
        onApply={(r) => {
          setFilters((current) => mergeFilters(current, r.filters, 'replace'));
          setSearch(r.search);
        }}
      />
      <FilterBar fields={FIELDS} value={filters} onChange={setFilters} searchValue={search} onSearch={setSearch} extra={`${rows.length} dari ${orders.length}`} />
      <Table aria-label="Daftar PO" dataSource={rows} columns={columns} size="small" pagination={{ pageSize: 5 }} scroll={{ x: 'max-content' }} />
    </div>
  );
}
