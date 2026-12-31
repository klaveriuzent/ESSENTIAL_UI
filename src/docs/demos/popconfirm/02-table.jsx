/**
 * title: Di dalam tabel
 * title.en: Inside a table
 * description: Pola yang sering dipakai: tombol hapus di setiap baris dengan Popconfirm, dan Tooltip untuk tombol ikon. placement="left" supaya tidak menutupi baris lain. Setelah baris terhapus, fokus pindah ke tombol berikutnya (baris di bawahnya), bukan hilang; returnFocus bisa menentukan tujuan lain.
 * description.en: A common pattern: a delete button on every row with a Popconfirm, and Tooltips for the icon buttons. placement="left" keeps it from covering other rows. After the row is deleted, focus moves to the next button (the row below) instead of getting lost; returnFocus can pick another target.
 */
import { useState } from 'react';
import { Button, PencilIcon, Popconfirm, Table, Tooltip, Trash2Icon } from '@/components';

const initial = [
  { key: 1, po: 'PO-2026-0001', vendor: 'CV Echo Bersama' },
  { key: 2, po: 'PO-2026-0002', vendor: 'PT Bravo Teknik' },
  { key: 3, po: 'PO-2026-0003', vendor: 'PT Delta Supply' },
];

export default function Demo() {
  const [rows, setRows] = useState(initial);

  const columns = [
    { title: 'No. PO', dataIndex: 'po' },
    { title: 'Vendor', dataIndex: 'vendor' },
    {
      title: 'Aksi',
      key: 'actions',
      align: 'right',
      width: 120,
      render: (_, record) => (
        <div className="flex justify-end gap-1">
          <Tooltip title="Ubah">
            <Button type="text" size="small" icon={<PencilIcon />} aria-label={`Ubah ${record.po}`} />
          </Tooltip>
          <Popconfirm
            title={`Hapus ${record.po}?`}
            okText="Hapus"
            okButtonProps={{ danger: true }}
            placement="left"
            onConfirm={() => setRows((list) => list.filter((r) => r.key !== record.key))}
          >
            <Tooltip title="Hapus">
              <Button type="text" size="small" danger icon={<Trash2Icon />} aria-label={`Hapus ${record.po}`} />
            </Tooltip>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table aria-label="Daftar PO" dataSource={rows} columns={columns} pagination={false} size="middle" />
      {rows.length < initial.length && (
        <Button type="link" size="small" className="mt-2" onClick={() => setRows(initial)}>
          Kembalikan baris
        </Button>
      )}
    </>
  );
}
