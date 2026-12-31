/**
 * title: Keadaan tabel: memuat, gagal, kosong, tidak ada hasil
 * title.en: Table states: loading, failed, empty, no results
 * description: Setiap keadaan tampil berbeda supaya pengguna tahu apa yang terjadi. Saat data pertama dimuat (loading tanpa data) tabel menampilkan baris kerangka. error (true atau alasannya) menampilkan pesan dengan tombol Muat ulang dari onRetry; filter dan urutan tetap. Bila ada data tetapi filter menyembunyikan semuanya, tabel menampilkan "Tidak ada data yang cocok dengan filter" dengan tombol Hapus filter, berbeda dari "Tidak ada data" saat data memang kosong.
 * description.en: Every state looks different so people know what happened. While the first data loads (loading with no rows) the table shows placeholder rows. error (true or the reason) shows a message with a Reload button from onRetry; filters and sorting stay. When there are rows but the filters hide them all, the table says "No rows match the filters" with a Clear filters button, unlike "No data" when there really is nothing.
 * control: state = loading* | error | empty | noResults
 */
import { useEffect, useState } from 'react';
import { Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const statusFilters = ['Approved', 'Pending', 'Rejected', 'Draft', 'Cancelled'].map((s) => ({ text: s, value: s }));

export default function Demo({ state = 'loading' }) {
  // the Reload button runs a new load: placeholders first, then the rows
  const [retried, setRetried] = useState(false);
  useEffect(() => setRetried(false), [state]);
  const retry = () => {
    setRetried('loading');
    setTimeout(() => setRetried('done'), 1200);
  };
  const failed = state === 'error' && !retried;
  const loading = state === 'loading' || retried === 'loading';
  const rows = state === 'noResults' || retried === 'done' ? orders : [];

  const columns = [
    { title: 'PO Number', dataIndex: 'poNumber', width: 160 },
    { title: 'Vendor', dataIndex: 'vendor' },
    { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
    // "Cancelled" matches no order: the table opens with every row filtered out
    { title: 'Status', dataIndex: 'status', filters: statusFilters, defaultFilteredValue: state === 'noResults' ? ['Cancelled'] : undefined },
  ];

  return (
    <Table
      aria-label="Purchase orders"
      key={state}
      dataSource={rows}
      columns={columns}
      loading={loading}
      error={failed && 'The server did not answer in time. Check the connection, then reload.'}
      onRetry={retry}
      size="middle"
      pagination={{ pageSize: 5 }}
    />
  );
}
