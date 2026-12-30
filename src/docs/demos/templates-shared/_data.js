// Sample purchase request data shared by the page templates (always the same).
export const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
const HOUR = 36e5;

export const DEPARTMENTS = ['Produksi', 'Gudang', 'IT', 'Keuangan', 'HRD', 'Pemeliharaan'];
export const STATUSES = { Draft: 'default', Diajukan: 'processing', Disetujui: 'success', Ditolak: 'error', Revisi: 'warning' };
const PEOPLE = ['Budi Santoso', 'Sari Dewi', 'Andi Pratama', 'Dewi Lestari', 'Rudi Hartono', 'Maya Sari', 'Agus Salim'];
const TITLES = ['ATK kantor kuartal 1', 'Perawatan AC kantor', 'Laptop staf baru', 'Seragam kerja', 'Perlengkapan renovasi', 'Helm & sepatu safety', 'Toner printer', 'Kabel dan tray', 'Kursi ruang rapat'];
const STATUS_LIST = Object.keys(STATUSES);

export const REQUESTS = Array.from({ length: 36 }, (_, i) => {
  const n = 160 - i;
  const status = STATUS_LIST[(i * 3 + 1) % STATUS_LIST.length];
  // deadlines spread from a few hours overdue to almost two days left
  const deadline = NOW + (((i * 11) % 44) - 8) * HOUR;
  const submitted = deadline - 48 * HOUR - (i % 3) * 24 * HOUR;
  return {
    key: `PR-2026-${String(n).padStart(4, '0')}`,
    number: `PR-2026-${String(n).padStart(4, '0')}`,
    title: TITLES[i % TITLES.length],
    requester: PEOPLE[(i * 5) % PEOPLE.length],
    department: DEPARTMENTS[(i * 7) % DEPARTMENTS.length],
    amount: (((i * 7919) % 480) + 12) * 250000,
    date: new Date(submitted).toISOString().slice(0, 10),
    submitted,
    deadline,
    status,
    // who decides next, for requests that wait for a decision
    waitingFor: status !== 'Diajukan' ? null : i % 10 === 0 ? { name: 'Hendra Wijaya', role: 'Kepala departemen' } : { name: 'Sari Dewi', role: 'Manajer purchasing' },
  };
});

/** Indonesian texts for SlaBadge. */
export const SLA_ID = {
  left: (d) => `sisa ${d}`,
  overdue: (d) => `terlambat ${d}`,
  doneEarly: (d) => `selesai ${d} lebih cepat`,
  doneOnTime: 'selesai tepat waktu',
  doneLate: (d) => `selesai terlambat ${d}`,
  due: 'Batas',
  units: { d: ' hari', h: ' jam', m: ' mnt', s: ' dtk' },
  lang: 'id',
};

export const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
export const shortRupiah = (v) => (v >= 1e9 ? `Rp ${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} miliar` : `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`);
export const formatDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
/** When the sample data was taken, as shown on the pages: "Data per 4 Des 2026, 09.00 WIB". */
export const DATA_TIME = `Data per ${new Date(NOW).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })}, ${new Date(NOW).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;

export const MONTHS = ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const SPEND_BY_MONTH = MONTHS.flatMap((month, i) => [
  { month, type: 'PR diajukan', value: [612, 580, 701, 688, 745, 512][i] * 1e6 },
  { month, type: 'PO terbit', value: [540, 522, 650, 610, 702, 430][i] * 1e6 },
]);
// requests of 1-4 December: about 7 a day, the same pace as WEEKLY_PR and the quarter on the dashboard
export const PR_BY_STATUS = [
  { status: 'Disetujui', count: 18 },
  { status: 'Diajukan', count: 7 },
  { status: 'Revisi', count: 3 },
  { status: 'Ditolak', count: 1 },
];
export const BUDGETS = [
  { department: 'Produksi', used: 1.42e9, total: 1.8e9 },
  { department: 'Pemeliharaan', used: 0.91e9, total: 1.0e9 },
  { department: 'IT', used: 0.38e9, total: 0.6e9 },
  { department: 'Gudang', used: 0.22e9, total: 0.4e9 },
];
export const WEEKLY_PR = [31, 28, 35, 33, 40, 38, 36, 44, 41, 47, 45, 52];
export const WEEKLY_APPROVAL_HOURS = [30, 28, 31, 26, 24, 25, 22, 21, 23, 19, 18, 17];

/* ------------------------------------------------------------------ vendors, orders, receipts */
// Used by the purchase order, goods receipt, quotation comparison and vendor pages.

export const DAY = 24 * HOUR;
export const isoDate = (t) => new Date(t).toISOString().slice(0, 10);

/** Vendor evaluation criteria (scores 1–5) for VendorScorecard. */
export const VENDOR_CRITERIA = [
  { key: 'quality', label: 'Kualitas barang', weight: 35 },
  { key: 'delivery', label: 'Ketepatan kirim', weight: 30 },
  { key: 'price', label: 'Harga', weight: 20 },
  { key: 'service', label: 'Respons & layanan', weight: 15 },
];

/** Indonesian texts for VendorScorecard. */
export const SCORECARD_ID = {
  score: 'Skor',
  grade: 'Nilai',
  weight: 'Bobot',
  trend: 'Tren',
  vendor: 'Vendor',
  rank: 'Peringkat',
  overall: 'Total',
  notScored: 'Belum dinilai',
  best: 'Terbaik di kriteria ini',
  change: (d, text) => `${d > 0 ? '+' : ''}${text} dari kuartal lalu`,
  of: (max) => `dari ${max}`,
};

/** Indonesian texts for ThreeWayMatch. */
export const MATCH_ID = {
  item: 'Barang',
  po: 'PO',
  gr: 'Penerimaan',
  invoice: 'Invoice',
  qty: 'Jumlah',
  price: 'Harga',
  amount: 'Nilai',
  variance: 'Selisih',
  status: 'Status',
  ordered: 'Pesan',
  received: 'Terima',
  billed: 'Tagih',
  total: 'Total',
  partial: 'diterima sebagian',
  accept: 'Terima selisih',
  statuses: { match: 'Cocok', tolerance: 'Dalam toleransi', mismatch: 'Tidak cocok', 'missing-gr': 'Belum diterima', 'missing-invoice': 'Belum ditagih', accepted: 'Selisih diterima' },
  summary: (c, n) => `${c.match + c.accepted} dari ${n} baris beres`,
  toleranceNote: (tol) => `Toleransi: jumlah ${tol.qtyPercent ?? 0}%, harga ${tol.pricePercent ?? 0}%`,
};

/** Indonesian texts for TaxSummary on purchase documents. */
export const TAX_PO_ID = { subtotal: 'Subtotal', discount: 'Diskon', net: 'Harga sebelum PPN', dpp: 'DPP', ppn: 'PPN', total: 'Total PO', pph: 'PPh', payable: 'Jumlah dibayar', inWords: 'Terbilang', inclusiveNote: 'Harga sudah termasuk PPN' };

/** Weighted score 0–100 from 1–5 scores, the same way VendorScorecard works it out. */
export const vendorScore = (scores) => {
  let sum = 0;
  let weights = 0;
  for (const c of VENDOR_CRITERIA) {
    if (!Number.isFinite(scores?.[c.key])) continue;
    sum += (scores[c.key] / 5) * c.weight;
    weights += c.weight;
  }
  return weights ? Math.round((sum / weights) * 1000) / 10 : null;
};
export const gradeOf = (score) => (score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D');

/** Item catalog with the last price paid. */
export const CATALOG = [
  { code: 'ATK-001', name: 'Kertas A4 80 gsm', unit: 'Rim', price: 52_000, category: 'ATK' },
  { code: 'ATK-014', name: 'Toner printer', unit: 'Pcs', price: 1_150_000, category: 'ATK' },
  { code: 'ATK-020', name: 'Map plastik', unit: 'Pak', price: 38_000, category: 'ATK' },
  { code: 'ATK-031', name: 'Pulpen gel hitam', unit: 'Box', price: 64_000, category: 'ATK' },
  { code: 'IT-004', name: 'Laptop 14 inci', unit: 'Unit', price: 11_500_000, category: 'IT' },
  { code: 'IT-009', name: 'Tas laptop', unit: 'Pcs', price: 275_000, category: 'IT' },
  { code: 'IT-012', name: 'Mouse nirkabel', unit: 'Pcs', price: 145_000, category: 'IT' },
  { code: 'ELK-005', name: 'Kabel NYM 3x2,5 mm', unit: 'Roll', price: 1_250_000, category: 'Kelistrikan' },
  { code: 'ELK-011', name: 'Kabel tray 2 m', unit: 'Batang', price: 310_000, category: 'Kelistrikan' },
  { code: 'ELK-018', name: 'Stop kontak 6 lubang', unit: 'Pcs', price: 96_000, category: 'Kelistrikan' },
  { code: 'ELK-023', name: 'Klem kabel 20 mm', unit: 'Pak', price: 42_000, category: 'Kelistrikan' },
  { code: 'FUR-002', name: 'Kursi rapat tanpa roda', unit: 'Pcs', price: 1_450_000, category: 'Furnitur' },
  { code: 'FUR-007', name: 'Meja rapat 240 cm', unit: 'Unit', price: 6_800_000, category: 'Furnitur' },
  { code: 'FUR-010', name: 'Papan tulis kaca', unit: 'Unit', price: 2_350_000, category: 'Furnitur' },
  { code: 'BGN-003', name: 'Cat dinding 20 L', unit: 'Pail', price: 1_350_000, category: 'Bangunan' },
  { code: 'BGN-008', name: 'Kuas dan rol cat', unit: 'Set', price: 185_000, category: 'Bangunan' },
  { code: 'APD-003', name: 'Helm safety', unit: 'Pcs', price: 85_000, category: 'APD' },
  { code: 'APD-008', name: 'Sepatu safety', unit: 'Pasang', price: 425_000, category: 'APD' },
  { code: 'APD-015', name: 'Seragam kerja', unit: 'Stel', price: 235_000, category: 'APD' },
  { code: 'APD-016', name: 'Topi kerja', unit: 'Pcs', price: 45_000, category: 'APD' },
];
export const ITEM = Object.fromEntries(CATALOG.map((c) => [c.code, c]));

export const VENDORS = [
  {
    key: 'V-0012',
    name: 'PT Kilo Sarana Kantor',
    categories: ['ATK', 'IT'],
    city: 'Jakarta Barat',
    address: 'Jl. Contoh Niaga No. 12, Jakarta Barat 11470',
    contact: 'Yudi Prasetyo',
    role: 'Account Manager',
    phone: '(021) 555 0112',
    email: 'penjualan@kilo-sarana.example',
    npwp: '09.112.334.5-031.000',
    bank: 'Bank A · 112-334-5566',
    terms: 30,
    since: 2019,
    scores: { quality: 4.3, delivery: 4.5, price: 3.8, service: 4.2 },
    history: [79, 81, 83, 85.4],
  },
  {
    key: 'V-0027',
    name: 'CV Lima Teknik',
    categories: ['Kelistrikan', 'Bangunan'],
    city: 'Bekasi',
    address: 'Jl. Contoh Industri Blok C No. 7, Bekasi 17530',
    contact: 'Taufik Hidayat',
    role: 'Pemilik',
    phone: '(021) 555 0227',
    email: 'order@lima-teknik.example',
    npwp: '09.227.445.6-432.000',
    bank: 'Bank B · 227-445-6677',
    terms: 30,
    since: 2021,
    scores: { quality: 4.1, delivery: 3.4, price: 4.3, service: 3.9 },
    history: [76, 74, 71, 76.4],
  },
  {
    key: 'V-0031',
    name: 'PT Mike Mebel Nusantara',
    categories: ['Furnitur'],
    city: 'Tangerang',
    address: 'Jl. Contoh Raya Serpong No. 31, Tangerang 15310',
    contact: 'Lina Marlina',
    role: 'Sales Supervisor',
    phone: '(021) 555 0331',
    email: 'sales@mike-mebel.example',
    npwp: '09.331.556.7-411.000',
    bank: 'Bank A · 331-556-7788',
    terms: 30,
    since: 2020,
    scores: { quality: 4.2, delivery: 3.9, price: 3.7, service: 4.0 },
    history: [77, 78, 80, 79.8],
  },
  {
    key: 'V-0045',
    name: 'CV November Jaya',
    categories: ['Furnitur', 'Bangunan'],
    city: 'Bogor',
    address: 'Jl. Contoh Pajajaran No. 45, Bogor 16143',
    contact: 'Wati Susanti',
    role: 'Admin Penjualan',
    phone: '(0251) 555 045',
    email: 'cv.november@contoh.example',
    npwp: '09.445.667.8-404.000',
    bank: 'Bank C · 445-667-8899',
    terms: 14,
    since: 2023,
    scores: { quality: 3.3, delivery: 2.9, price: 4.6, service: 3.4 },
    history: [70, 66, 64, 67.4],
  },
  {
    key: 'V-0052',
    name: 'PT Oscar Perkasa Abadi',
    categories: ['Furnitur', 'ATK'],
    city: 'Jakarta Selatan',
    address: 'Jl. Contoh Kebayoran No. 52, Jakarta Selatan 12160',
    contact: 'Fajar Nugroho',
    role: 'Key Account',
    phone: '(021) 555 0552',
    email: 'korporat@oscar-perkasa.example',
    npwp: '09.552.778.9-013.000',
    bank: 'Bank B · 552-778-9900',
    terms: 45,
    since: 2018,
    scores: { quality: 4.7, delivery: 4.6, price: 3.5, service: 4.5 },
    history: [84, 86, 87, 88.6],
  },
  {
    key: 'V-0060',
    name: 'CV Papa Safety',
    categories: ['APD'],
    city: 'Karawang',
    address: 'Jl. Contoh Interchange No. 60, Karawang 41361',
    contact: 'Ratna Sari',
    role: 'Account Manager',
    phone: '(0267) 555 060',
    email: 'halo@papa-safety.example',
    npwp: '09.660.889.0-433.000',
    bank: 'Bank A · 660-889-0011',
    terms: 30,
    since: 2022,
    scores: { quality: 3.9, delivery: 4.2, price: 4.1, service: 3.8 },
    history: [74, 77, 79, 80.4],
  },
].map((v) => ({ ...v, score: vendorScore(v.scores), history: v.history.map((score, i) => ({ period: `Q${i + 1}`, score })) }));
export const VENDOR = Object.fromEntries(VENDORS.map((v) => [v.key, v]));

/** Item lines per approved request title (code, qty); prices come from the catalog. */
const PR_ITEMS = {
  'Laptop staf baru': [['IT-004', 3], ['IT-009', 3], ['IT-012', 3]],
  'Kabel dan tray': [['ELK-005', 6], ['ELK-011', 24], ['ELK-018', 10]],
  'Seragam kerja': [['APD-015', 60], ['APD-016', 60]],
  'Kursi ruang rapat': [['FUR-002', 24], ['FUR-007', 2], ['FUR-010', 1]],
  'Perlengkapan renovasi': [['BGN-003', 6], ['BGN-008', 2], ['ELK-018', 8]],
  'ATK kantor kuartal 1': [['ATK-001', 40], ['ATK-031', 12], ['ATK-020', 20], ['ATK-014', 4]],
  'Helm & sepatu safety': [['APD-003', 40], ['APD-008', 40]],
};

/** Approved requests not yet in a purchase order, with their item lines (amount = sum of the lines). */
export const APPROVED_PRS = REQUESTS.filter((r) => r.status === 'Disetujui' && PR_ITEMS[r.title]).map((r) => {
  const lines = PR_ITEMS[r.title].map(([code, qty]) => ({ key: `${r.number}/${code}`, code, item: ITEM[code].name, qty, unit: ITEM[code].unit, price: ITEM[code].price, pr: r.number }));
  return { ...r, category: ITEM[PR_ITEMS[r.title][0][0]].category, lines, amount: lines.reduce((s, l) => s + l.qty * l.price, 0) };
});

export const PO_STATUSES = {
  Terbit: 'processing',
  'Diterima sebagian': 'warning',
  Selesai: 'success',
  Dibatalkan: 'error',
};

/** Purchase orders of CV Lima Teknik this year, newest first (used on the vendor page). */
const PO_ITEMS = ['Kabel NYM 3x2,5 mm', 'Kabel tray 2 m', 'Stop kontak 6 lubang', 'Klem kabel 20 mm', 'Cat dinding 20 L', 'Panel listrik kecil', 'Lampu panel LED 60x60', 'Pipa conduit 20 mm'];
export const VENDOR_POS = Array.from({ length: 16 }, (_, i) => {
  const number = `PO-2026-${String(224 - i * 13).padStart(4, '0')}`;
  const status = i === 0 ? 'Diterima sebagian' : i === 1 ? 'Terbit' : i === 7 ? 'Dibatalkan' : 'Selesai';
  return {
    key: number,
    number,
    date: NOW - (12 + i * 21 + ((i * 7) % 9)) * DAY,
    title: i === 0 ? 'Kabel, tray, dan stop kontak' : `${PO_ITEMS[i % PO_ITEMS.length]}${i % 3 === 0 ? ' dan lainnya' : ''}`,
    lines: i === 0 ? 4 : 1 + ((i * 5) % 4),
    amount: i === 0 ? 16_530_000 : (((i * 3571) % 90) + 8) * 1_250_000,
    status,
    // days late on delivery (finished orders only)
    late: status === 'Selesai' && [3, 5, 9, 12].includes(i) ? 1 + (i % 4) : 0,
  };
});

export const YEAR_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
/** Spend per month with CV Lima Teknik in 2026, from the orders above. */
export const VENDOR_SPEND = YEAR_MONTHS.map((month, i) => ({
  month,
  value: VENDOR_POS.filter((p) => p.status !== 'Dibatalkan' && new Date(p.date).getUTCMonth() === i).reduce((s, p) => s + p.amount, 0),
}));

/** The order being received on the goods receipt page: earlier receipts are in `received`. */
export const RECEIVING_PO = {
  number: 'PO-2026-0224',
  vendor: 'V-0027',
  pr: 'PR-2026-0109',
  date: NOW - 12 * DAY,
  due: NOW - 1 * DAY,
  warehouse: 'Gudang Pusat',
  lines: [
    { key: 'ELK-005', code: 'ELK-005', item: 'Kabel NYM 3x2,5 mm', unit: 'Roll', ordered: 6, price: 1_250_000, received: 2, billed: null },
    { key: 'ELK-011', code: 'ELK-011', item: 'Kabel tray 2 m', unit: 'Batang', ordered: 24, price: 310_000, received: 10, billed: null },
    { key: 'ELK-018', code: 'ELK-018', item: 'Stop kontak 6 lubang', unit: 'Pcs', ordered: 10, price: 96_000, received: 10, billed: { qty: 10, price: 96_000 } },
    { key: 'ELK-023', code: 'ELK-023', item: 'Klem kabel 20 mm', unit: 'Pak', ordered: 15, price: 42_000, received: 0, billed: null },
  ],
};

/** Every order that still waits for goods: the two open ones of VENDOR_POS. */
export const RECEIVING_POS = [
  RECEIVING_PO,
  {
    number: 'PO-2026-0211',
    vendor: 'V-0027',
    pr: 'PR-2026-0098',
    date: VENDOR_POS[1].date,
    due: NOW + 3 * DAY,
    warehouse: 'Gudang Pusat',
    lines: [
      { key: 'ELK-011', code: 'ELK-011', item: 'Kabel tray 2 m', unit: 'Batang', ordered: 250, price: 310_000, received: 0, billed: null },
      { key: 'ELK-005', code: 'ELK-005', item: 'Kabel NYM 3x2,5 mm', unit: 'Roll', ordered: 7, price: 1_250_000, received: 0, billed: null },
    ],
  },
];
/** Delivery notes the vendor announced for these orders: scanning one finds its order. */
export const EXPECTED_NOTES = { 'SJ/LT/1213': 'PO-2026-0224', 'SJ/LT/1220': 'PO-2026-0211' };

/** Earlier partial receipts of RECEIVING_PO, oldest first. */
export const RECEIPTS = [
  { number: 'GR-2026-0391', date: NOW - 6 * DAY, note: 'SJ/LT/1187', by: 'Bayu Saputra', lines: [['Stop kontak 6 lubang', 10, 'Pcs'], ['Kabel tray 2 m', 6, 'Batang']], rejected: [] },
  { number: 'GR-2026-0402', date: NOW - 3 * DAY, note: 'SJ/LT/1199', by: 'Wulan Sari', lines: [['Kabel NYM 3x2,5 mm', 2, 'Roll'], ['Kabel tray 2 m', 4, 'Batang']], rejected: [['Kabel tray 2 m', 1, 'Batang', 'Penyok saat dikirim']] },
];

/** Request for quotation for PR-2026-0143 and the vendors' answers. */
export const RFQ = {
  number: 'RFQ-2026-0057',
  pr: 'PR-2026-0143',
  title: 'Kursi ruang rapat',
  department: 'Pemeliharaan',
  requester: 'Sari Dewi',
  sent: NOW - 3 * DAY,
  closes: NOW + 4 * HOUR,
  items: [
    { key: 'FUR-002', item: 'Kursi rapat tanpa roda', qty: 24, unit: 'Pcs' },
    { key: 'FUR-007', item: 'Meja rapat 240 cm', qty: 2, unit: 'Unit' },
    { key: 'FUR-010', item: 'Papan tulis kaca', qty: 1, unit: 'Unit' },
    { key: 'SRV-001', item: 'Jasa kirim dan rakit', qty: 1, unit: 'Lot' },
  ],
};
export const QUOTATIONS = [
  { vendor: 'V-0031', number: 'Q/MMN/2026/118', received: NOW - 2 * DAY, validUntil: NOW + 28 * DAY, leadDays: 14, terms: 30, warranty: 12, prices: { 'FUR-002': 1_420_000, 'FUR-007': 6_950_000, 'FUR-010': 2_300_000, 'SRV-001': 1_500_000 } },
  { vendor: 'V-0045', number: 'PH-0412/NJ/XII', received: NOW - 1 * DAY, validUntil: NOW + 10 * DAY, leadDays: 21, terms: 14, warranty: 6, prices: { 'FUR-002': 1_365_000, 'FUR-007': 7_200_000, 'FUR-010': 2_450_000, 'SRV-001': 0 } },
  { vendor: 'V-0052', number: 'OPA/QT/26/0931', received: NOW - 20 * HOUR, validUntil: NOW + 30 * DAY, leadDays: 10, terms: 45, warranty: 24, prices: { 'FUR-002': 1_480_000, 'FUR-007': 6_600_000, 'FUR-010': 2_190_000, 'SRV-001': 1_250_000 } },
];

/** Legal documents of CV Lima Teknik with their expiry (null = no expiry). */
export const VENDOR_DOCUMENTS = [
  { key: 'nib', name: 'Nomor Induk Berusaha (NIB)', number: '9120001234567', issued: NOW - 900 * DAY, expires: null, file: 'nib-lima-teknik.pdf' },
  { key: 'npwp', name: 'NPWP perusahaan', number: '09.227.445.6-432.000', issued: NOW - 1400 * DAY, expires: null, file: 'npwp-lima-teknik.pdf' },
  { key: 'akta', name: 'Akta pendirian dan perubahan', number: 'No. 14 / 2021', issued: NOW - 1300 * DAY, expires: null, file: 'akta-lima-teknik.pdf' },
  { key: 'k3', name: 'Sertifikat kompetensi kelistrikan', number: 'SK-KL/2024/0871', issued: NOW - 700 * DAY, expires: NOW + 24 * DAY, file: 'sertifikat-kelistrikan.pdf' },
  { key: 'pkp', name: 'Surat pengukuhan PKP', number: 'S-1187PKP/2023', issued: NOW - 1000 * DAY, expires: NOW + 400 * DAY, file: 'pkp-lima-teknik.pdf' },
  { key: 'domisili', name: 'Surat keterangan domisili', number: '471/0932/KEL/2025', issued: NOW - 380 * DAY, expires: NOW - 15 * DAY, file: 'domisili-lima-teknik.pdf' },
];
