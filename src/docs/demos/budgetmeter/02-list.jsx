/**
 * title: Banyak cost center
 * title.en: Several cost centers
 * description: BudgetMeter.List menampilkan beberapa cost center sebagai kartu dalam grid (columns), dengan showTotal untuk ringkasan semuanya di atas. size="small" membuat versi tipis satu baris untuk sel tabel: lewat dan hampir habis ditandai ikon dan kata ("Lewat", "Hampir habis"), dan title memberi setiap bar nama sendiri untuk pembaca layar ("Budget CC-101-20 · Operasional").
 * description.en: BudgetMeter.List shows several cost centers as cards in a grid (columns), with showTotal for a summary of all of them on top. size="small" makes a thin one-line version for table cells: over and nearly used up are marked with an icon and a word, and title gives every bar its own name for screen readers ("Budget CC-101-20 · Operasional").
 */
import { BudgetMeter, Table } from '@/components';

const juta = (v) => `Rp ${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;

const CENTERS = [
  { key: 'it', title: 'CC-100-10 · IT', description: 'Lisensi & perangkat', budget: 850_000_000, actual: 512_000_000, committed: 143_000_000, request: 0 },
  { key: 'hse', title: 'CC-102-40 · HSE', description: 'APD & pelatihan', budget: 240_000_000, actual: 166_000_000, committed: 41_000_000, request: 12_400_000 },
  { key: 'ws', title: 'CC-101-20 · Operasional', description: 'Peralatan operasional', budget: 500_000_000, actual: 342_000_000, committed: 126_000_000, request: 64_750_000 },
  { key: 'ga', title: 'CC-103-10 · General Affairs', description: 'ATK & kebersihan', budget: 120_000_000, actual: 38_500_000, committed: 9_200_000, request: 4_500_000 },
];

const LOCALE = { actual: 'Terpakai', committed: 'Komitmen PO', request: 'PR diajukan', remaining: 'Sisa', over: 'Lewat budget', overBy: (a) => `Lewat ${a}`, nearLimit: 'Hampir habis', total: 'Semua cost center' };

const columns = [
  { title: 'Cost center', dataIndex: 'title' },
  { title: 'Budget', dataIndex: 'budget', align: 'right', render: juta, width: 120 },
  {
    title: 'Pemakaian',
    dataIndex: 'key',
    width: 260,
    render: (_, { title, budget, actual, committed, request }) => <BudgetMeter size="small" title={title} budget={budget} actual={actual} committed={committed} request={request} formatter={juta} />,
  },
];

export default function Demo() {
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <BudgetMeter.List items={CENTERS} columns={2} showTotal formatter={juta} locale={LOCALE} />
      <Table aria-label="Budgets by cost center" dataSource={CENTERS} columns={columns} pagination={false} size="small" />
    </div>
  );
}
