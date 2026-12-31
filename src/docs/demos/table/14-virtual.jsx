/**
 * title: 50.000 baris (virtual) dan ekspor Excel
 * title.en: 50,000 rows (virtual) and Excel export
 * description: virtual menggambar hanya baris yang terlihat (ditambah beberapa di atas dan bawahnya), jadi puluhan ribu baris tetap ringan saat digulir; scroll.y menentukan tinggi tabel. Header tetap menempel, dan seleksi, urutan, filter, serta kolom fixed tetap bekerja. Tinggi baris diukur saat baris pertama kali tampil, jadi baris yang dibuka (expandable) atau judul grup boleh lebih tinggi. Klik baris untuk memilihnya; dengan keyboard, panah, Home, dan End berpindah ke baris mana pun, juga yang belum terlihat. exportable dengan formats ['xlsx', 'csv'] memberi menu unduh; Excel menyimpan angka dan tanggal sebagai angka dan tanggal sungguhan, dan exportNumFmt mengatur formatnya.
 * description.en: virtual draws only the rows in view (plus a few above and below), so tens of thousands of rows stay light while scrolling; scroll.y sets the table's height. The header stays stuck, and selection, sorting, filters, and fixed columns keep working. Row heights are measured when a row first shows, so expanded rows or group headers may be taller. Click a row to select it; with the keyboard, the arrows, Home and End move to any row, also one out of view. exportable with formats ['xlsx', 'csv'] gives a download menu; Excel keeps numbers and dates as real numbers and dates, and exportNumFmt sets their format.
 * control: rows = 50000* | 10000 | 1000
 */
import { useMemo, useState } from 'react';
import { Table, Tag } from '@/components';
import { formatRupiah } from './_data.js';

const VENDORS = ['PT Alfa Komputer', 'CV Foxtrot Safety', 'PT Charlie Stationery', 'PT Bravo Teknik', 'PT Delta Supply', 'CV Mike Mandiri', 'PT Kilo Indah'];
const ITEMS = ['Laptop kerja 14"', 'Helm safety kelas E', 'Kertas A4 80 gsm', 'Cairan pembersih 20 L', 'Toner printer', 'Pipa baja 2"', 'Sarung tangan kerja', 'Kabel tray 100 mm'];
const PLANTS = ['Jakarta', 'Bekasi', 'Surabaya', 'Medan', 'Balikpapan'];
const STATUSES = ['Approved', 'Pending', 'Rejected', 'Draft'];
const STATUS_COLOR = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };

/** Deterministic rows, so every visit shows the same data. */
function makeRows(count) {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return {
      key: n,
      poNumber: `PO-2026-${String(n).padStart(6, '0')}`,
      vendor: VENDORS[(n * 3) % VENDORS.length],
      item: ITEMS[(n * 3) % ITEMS.length],
      plant: PLANTS[(n * 2) % PLANTS.length],
      qty: ((n * 13) % 40) + 1,
      amount: (((n * 7919) % 900) + 50) * 100000,
      date: new Date(2026, 0, 1 + ((n * 5) % 330)),
      status: STATUSES[(n * 5) % STATUSES.length],
    };
  });
}

const columns = [
  { title: 'PO Number', dataIndex: 'poNumber', width: 170, fixed: 'left', sorter: true },
  { title: 'Vendor', dataIndex: 'vendor', width: 200, sorter: true, filterType: 'text' },
  { title: 'Item', dataIndex: 'item', width: 190 },
  { title: 'Plant', dataIndex: 'plant', width: 120 },
  { title: 'Qty', dataIndex: 'qty', align: 'right', width: 80, sorter: true },
  { title: 'Amount', dataIndex: 'amount', align: 'right', width: 160, sorter: true, render: formatRupiah, exportNumFmt: '#,##0' },
  {
    title: 'Date',
    dataIndex: 'date',
    width: 130,
    sorter: (a, b) => a.date - b.date,
    render: (d) => d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
  },
  { title: 'Status', dataIndex: 'status', width: 120, fixed: 'right', render: (s) => <Tag color={STATUS_COLOR[s]}>{s}</Tag> },
];

export default function Demo({ rows = '50000' }) {
  const data = useMemo(() => makeRows(Number(rows)), [rows]);
  const [selected, setSelected] = useState([]);

  return (
    <Table
      aria-label="Purchase orders"
      dataSource={data}
      columns={columns}
      virtual
      scroll={{ x: 1150, y: 420 }}
      size="middle"
      pagination={false}
      rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
      onRow={(r) => ({ onClick: () => setSelected((keys) => (keys.includes(r.key) ? keys.filter((k) => k !== r.key) : [...keys, r.key])) })}
      exportable={{ filename: 'purchase-orders', formats: ['xlsx', 'csv'], sheetName: 'PO 2026' }}
      title={() => (
        <span className="text-sm">
          <span className="font-semibold">{data.length.toLocaleString('id-ID')} PO</span>
          <span className="text-ink/65 dark:text-ink-dark/65"> · {selected.length.toLocaleString('id-ID')} dipilih</span>
        </span>
      )}
    />
  );
}
