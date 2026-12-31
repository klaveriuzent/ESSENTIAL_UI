/**
 * title: Pengaturan kolom yang disimpan, layar sempit, dan baris yang bisa diklik
 * title.en: Saved column settings, narrow screens and clickable rows
 * description: hiddenColumns dan columnWidths (controlled) mengembalikan kolom yang disembunyikan dan lebar kolom yang diatur pengguna; simpan nilai dari onHiddenColumnsChange dan onColumnWidthsChange, di sini ke localStorage sehingga tetap ada setelah halaman dimuat ulang. column.responsive menyembunyikan kolom sekunder di layar sempit: Item hanya tampil mulai 992 px (['lg']), Tanggal mulai 768 px (['md']); kolom itu tetap ikut filter, urutan, dan ekspor. Baris dengan onRow onClick bisa dipakai dengan keyboard: Tab masuk ke satu baris, panah atas/bawah pindah baris, Enter membuka. Checkbox tiap baris bernama sesuai nomor PO (getRowLabel), dan checkbox yang nonaktif memberi alasan lewat disabledReason.
 * description.en: hiddenColumns and columnWidths (controlled) give back the columns a user hid and the widths they set; save what onHiddenColumnsChange and onColumnWidthsChange report, here to localStorage so they stay after a reload. column.responsive hides secondary columns on narrow screens: Item shows only from 992 px (['lg']), Date from 768 px (['md']); those columns still filter, sort and export. Rows with onRow onClick work from the keyboard: Tab lands on one row, up/down arrows move, Enter opens. Each row checkbox is named after its PO number (getRowLabel), and a disabled checkbox gives its reason through disabledReason.
 */
import { useState } from 'react';
import { Button, Table, Tag } from '@/components';
import { formatDate, formatRupiah, orders } from './_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };
const STORE = 'demo-table-columns';

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 150 },
  { title: 'Vendor', dataIndex: 'vendor', width: 180 },
  { title: 'Item', dataIndex: 'item', responsive: ['lg'] },
  { title: 'Date', dataIndex: 'date', width: 130, render: formatDate, responsive: ['md'] },
  { title: 'Amount', dataIndex: 'amount', align: 'right', width: 150, sorter: (a, b) => a.amount - b.amount, render: formatRupiah },
  { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag color={STATUS_COLORS[s]}>{s}</Tag> },
];

/** Settings saved earlier, or empty ones (also when the browser blocks localStorage). */
function loadSettings() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(STORE) ?? 'null');
    if (saved && Array.isArray(saved.hidden) && saved.widths && typeof saved.widths === 'object') return saved;
  } catch {
    // unreadable or blocked: start empty
  }
  return { hidden: [], widths: {} };
}

function saveSettings(settings) {
  try {
    globalThis.localStorage?.setItem(STORE, JSON.stringify(settings));
  } catch {
    // blocked (private mode): the settings last until the page closes
  }
}

export default function Demo() {
  const [settings, setSettings] = useState(loadSettings);
  const [opened, setOpened] = useState('-');
  const update = (patch) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });

  return (
    <>
      <Table
        aria-label="Purchase orders"
        dataSource={orders}
        columns={columns}
        columnChooser
        resizable
        hiddenColumns={settings.hidden}
        onHiddenColumnsChange={(hidden) => update({ hidden })}
        columnWidths={settings.widths}
        onColumnWidthsChange={(widths) => update({ widths })}
        rowSelection={{
          getRowLabel: (r) => r.poNumber,
          getCheckboxProps: (r) => ({ disabled: r.status === 'Rejected', disabledReason: 'PO yang ditolak tidak bisa dipilih' }),
        }}
        onRow={(r) => ({ onClick: () => setOpened(r.poNumber) })}
        pagination={{ pageSize: 5 }}
        scroll={{ x: 'max-content' }}
        title={() => (
          <Button size="small" onClick={() => update({ hidden: [], widths: {} })}>
            Kembalikan kolom
          </Button>
        )}
      />
      <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/65">PO yang dibuka: {opened}</p>
    </>
  );
}
