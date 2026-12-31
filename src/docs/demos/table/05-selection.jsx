/**
 * title: Pilih baris
 * title.en: Row selection
 * description: rowSelection menambahkan kolom checkbox (atau radio dengan type: 'radio'). getCheckboxProps bisa menonaktifkan baris tertentu, di sini PO berstatus Rejected. title menampilkan isi di atas tabel, cocok untuk tombol aksi.
 * description.en: rowSelection adds a checkbox column (or radio with type: 'radio'). getCheckboxProps can disable some rows, here the Rejected POs. title renders content above the table, handy for action buttons.
 */
import { useState } from 'react';
import { Button, Table } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Status', dataIndex: 'status', width: 110 },
];

export default function Demo() {
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  return (
    <Table
      aria-label="Purchase orders"
      dataSource={orders}
      columns={columns}
      pagination={{ pageSize: 5 }}
      scroll={{ x: 'max-content' }}
      rowSelection={{
        selectedRowKeys,
        onChange: (keys) => setSelectedRowKeys(keys),
        getCheckboxProps: (record) => ({ disabled: record.status === 'Rejected' }),
      }}
      title={() => (
        <>
          <Button type="primary" size="small" disabled={!selectedRowKeys.length} onClick={() => alert(`Approve: ${selectedRowKeys.join(', ')}`)}>
            Approve
          </Button>
          <Button size="small" disabled={!selectedRowKeys.length} onClick={() => setSelectedRowKeys([])}>
            Clear
          </Button>
          <span className="ml-auto text-ink/65 dark:text-ink-dark/65">{selectedRowKeys.length} selected</span>
        </>
      )}
    />
  );
}
