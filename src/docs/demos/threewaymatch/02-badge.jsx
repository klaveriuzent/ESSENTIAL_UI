/**
 * title: Badge hasil match di tabel
 * title.en: Match result badge in a table
 * description: ThreeWayMatch.Badge menghitung hasil keseluruhan dari baris PO, GR, dan invoice yang sama, lalu menampilkannya sebagai satu badge kecil untuk sel tabel atau daftar, dengan ikon dan warna yang sama seperti di ThreeWayMatch. Arahkan kursor ke badge untuk ringkasannya; showCount menambah jumlah baris yang beres (mis. 2/3). Bila hasilnya sudah dihitung di server, berikan status saja.
 * description.en: ThreeWayMatch.Badge works out the overall result from the same PO, GR, and invoice lines and shows it as one small badge for a table cell or a list, with the same icon and colors as ThreeWayMatch. Hover the badge for its summary; showCount adds the lines that are clear (e.g. 2/3). When the result was worked out on the server, pass just the status.
 */
import { Table, ThreeWayMatch } from '@/components';

const TOLERANCE = { qtyPercent: 0, pricePercent: 2 };
const line = (key, qty, price, gr, invoice) => ({ key, item: `Material ${key}`, po: { qty, price }, gr: gr === null ? null : { qty: gr }, invoice });

const INVOICES = [
  { key: '1', number: 'INV-2026-0412', po: 'PO-2026-000781', lines: [line('A', 40, 185_000, 40, { qty: 40, price: 185_000 }), line('B', 10, 210_000, 10, { qty: 10, price: 210_000 })] },
  { key: '2', number: 'INV-2026-0415', po: 'PO-2026-000790', lines: [line('A', 20, 185_000, 20, { qty: 20, price: 187_000 }), line('C', 4, 980_000, 4, { qty: 4, price: 980_000 })] },
  {
    key: '3',
    number: 'INV-2026-0419',
    po: 'PO-2026-000802',
    lines: [line('D', 2, 3_800_000, 2, { qty: 2, price: 4_250_000 }), line('E', 6, 640_000, 6, { qty: 6, price: 640_000 }), line('F', 8, 120_000, 8, { qty: 8, price: 120_000 })],
  },
  { key: '4', number: 'INV-2026-0423', po: 'PO-2026-000811', lines: [line('G', 12, 1_450_000, null, { qty: 12, price: 1_450_000 })] },
  { key: '5', number: 'INV-2026-0427', po: 'PO-2026-000815', status: 'accepted' },
];

const columns = [
  { title: 'Invoice', dataIndex: 'number', render: (v) => <span className="font-medium">{v}</span> },
  { title: 'PO', dataIndex: 'po' },
  {
    title: '3-way match',
    key: 'match',
    render: (_, r) => <ThreeWayMatch.Badge lines={r.lines} status={r.status} tolerance={TOLERANCE} showCount />,
  },
];

export default function Demo() {
  return <Table aria-label="Invoices" size="small" rowKey="key" columns={columns} dataSource={INVOICES} pagination={false} scroll={{ x: 480 }} />;
}
