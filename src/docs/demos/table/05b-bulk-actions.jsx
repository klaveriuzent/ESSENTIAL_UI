/**
 * title: Aksi massal
 * title.en: Bulk actions
 * description: rowSelection.actions menampilkan bilah aksi selama ada baris terpilih: jumlah yang dipilih, "Pilih semua 57" untuk memilih semua halaman, dan "Batalkan pilihan" (atau Esc di dalam bilah). onClick tiap aksi menerima kunci dan baris terpilih; bila mengembalikan Promise, tombolnya berputar sampai selesai. confirm meminta konfirmasi dulu. barExtra menambah isi seperti total nominal, barPlacement="bottom" membuat bilah melayang di bawah layar.
 * description.en: rowSelection.actions shows an action bar while rows are selected: the selected count, "Select all 57" to pick every page, and "Clear" (or Esc inside the bar). Each action's onClick gets the selected keys and rows; when it returns a Promise its button spins until it settles. confirm asks first. barExtra adds content such as the total amount, barPlacement="bottom" floats the bar at the bottom of the screen.
 * control: barPlacement = top* | bottom
 */
import { useState } from 'react';
import { CheckIcon, DownloadIcon, Table, Trash2Icon, message } from '@/components';
import { formatRupiah, orders } from './_data.js';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: formatRupiah },
  { title: 'Status', dataIndex: 'status', width: 110 },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo({ barPlacement = 'top' }) {
  const [selectedRowKeys, setSelectedRowKeys] = useState([3, 5]);

  return (
    <Table
      dataSource={orders}
      columns={columns}
      pagination={{ pageSize: 5 }}
      scroll={{ x: 'max-content' }}
      aria-label="Purchase orders"
      rowSelection={{
        selectedRowKeys,
        onChange: setSelectedRowKeys,
        getCheckboxProps: (record) => ({ disabled: record.status === 'Rejected' }),
        barPlacement,
        barExtra: (rows) => <span className="text-ink/65 dark:text-ink-dark/65">Total {formatRupiah(rows.reduce((s, r) => s + r.amount, 0))}</span>,
        actions: [
          {
            key: 'approve',
            label: 'Approve',
            icon: <CheckIcon />,
            type: barPlacement === 'top' ? 'primary' : undefined,
            onClick: async (keys) => {
              await wait(800);
              message.success(`${keys.length} PO approved`);
              setSelectedRowKeys([]);
            },
          },
          { key: 'export', label: 'Export', icon: <DownloadIcon />, onClick: (keys) => message.info(`Exporting ${keys.length} PO`) },
          {
            key: 'delete',
            label: 'Delete',
            icon: <Trash2Icon />,
            danger: true,
            confirm: { title: 'Delete the selected POs?', okText: 'Delete' },
            onClick: (keys) => {
              message.success(`${keys.length} PO deleted`);
              setSelectedRowKeys([]);
            },
          },
        ],
      }}
    />
  );
}
