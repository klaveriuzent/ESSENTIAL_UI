// Sample finance data shared by the finance page templates (always the same).
// Money helpers, NOW and the SLA texts come from the purchasing templates' data.
import { NOW } from '../templates-shared/_data.js';

const DAY = 864e5;
export const isoDate = (t) => new Date(t).toISOString().slice(0, 10);
export const TODAY = isoDate(NOW);

export const FIN_DEPARTMENTS = ['Operasional', 'Penjualan', 'Pemasaran', 'IT', 'SDM', 'Keuangan', 'Gudang'];
export const LOCATIONS = ['Kantor Pusat', 'Cabang Jakarta', 'Cabang Surabaya'];

export const COST_CENTERS = [
  { value: 'CC-110', label: 'CC-110 · Operasional Kantor Pusat' },
  { value: 'CC-120', label: 'CC-120 · Penjualan Cabang Jakarta' },
  { value: 'CC-130', label: 'CC-130 · Penjualan Cabang Surabaya' },
  { value: 'CC-210', label: 'CC-210 · Pemasaran' },
  { value: 'CC-310', label: 'CC-310 · IT' },
  { value: 'CC-410', label: 'CC-410 · SDM' },
  { value: 'CC-510', label: 'CC-510 · Keuangan' },
];

/* ------------------------------------------------------------------ reimbursement */

/** Claim categories with the policy limit per receipt (0 = no limit); `per: 'malam'` = the limit is per night. */
export const CLAIM_CATEGORIES = [
  { value: 'Transport', label: 'Transport', limit: 0 },
  { value: 'Makan', label: 'Makan', limit: 150_000 },
  { value: 'Hotel', label: 'Hotel', limit: 900_000, per: 'malam' },
  { value: 'Parkir & tol', label: 'Parkir & tol', limit: 0 },
  { value: 'Perlengkapan kantor', label: 'Perlengkapan kantor', limit: 500_000 },
  { value: 'Lainnya', label: 'Lainnya', limit: 300_000 },
];

/** A cost is claimed at the latest this many days after its date. */
export const CLAIM_MAX_AGE_DAYS = 30;
/** Largest receipt photo or PDF, in MB. */
export const RECEIPT_MAX_MB = 5;

export const CLAIM_LINES = [
  { key: 1, date: isoDate(NOW - 9 * DAY), category: 'Transport', description: 'Tiket kereta Jakarta–Bandung pp', amount: 460_000, receipt: [{ uid: 'r1', name: 'tiket-kereta.pdf', status: 'done' }] },
  { key: 2, date: isoDate(NOW - 9 * DAY), category: 'Hotel', nights: 1, description: 'Hotel 1 malam, kunjungan pelanggan', amount: 850_000, receipt: [{ uid: 'r2', name: 'invoice-hotel.jpg', status: 'done' }] },
  { key: 3, date: isoDate(NOW - 8 * DAY), category: 'Makan', description: 'Makan malam dengan pelanggan', amount: 185_000, receipt: [] },
];

/** Cash advance already taken for this trip, deducted from the claim. */
export const CASH_ADVANCE = 500_000;

/** Claim statuses as words (the color only supports the word). */
export const CLAIM_STATUSES = {
  draft: { label: 'Draf', color: 'default' },
  submitted: { label: 'Menunggu persetujuan', color: 'processing' },
  revision: { label: 'Perlu revisi', color: 'warning' },
  rejected: { label: 'Ditolak', color: 'error' },
  approved: { label: 'Disetujui, menunggu transfer', color: 'processing' },
  paid: { label: 'Dibayar', color: 'success' },
};

const claimLine = (key, daysAgo, category, description, amount, file, extra = {}) => ({
  key,
  date: isoDate(NOW - daysAgo * DAY),
  category,
  description,
  amount,
  receipt: file ? [{ uid: `${file}-${key}`, name: file, status: 'done' }] : [],
  ...extra,
});

/**
 * The employee's own claims, newest first. `submitted` / `paidAt` are ISO dates (sort and filter them as dates);
 * `reason` / `reasonBy` explain a revision request or a rejection.
 */
export const MY_CLAIMS = [
  {
    number: 'RB-2026-0324',
    title: '',
    purpose: 'Perjalanan dinas',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: CASH_ADVANCE,
    status: 'draft',
    submitted: null,
    lines: CLAIM_LINES,
  },
  {
    number: 'RB-2026-0318',
    title: 'Kunjungan pelanggan Semarang',
    purpose: 'Perjalanan dinas',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: 0,
    status: 'approved',
    submitted: isoDate(NOW - 6 * DAY),
    approvedBy: 'Sari Dewi',
    lines: [claimLine(1, 12, 'Transport', 'Tiket kereta Jakarta–Semarang pp', 620_000, 'tiket-semarang.pdf'), claimLine(2, 12, 'Makan', 'Makan siang dengan pelanggan', 140_000, 'struk-makan.jpg')],
  },
  {
    number: 'RB-2026-0311',
    title: 'Jamuan pelanggan Cabang Surabaya',
    purpose: 'Jamuan pelanggan',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: 0,
    status: 'revision',
    submitted: isoDate(NOW - 15 * DAY),
    reason: 'Foto struk makan malam buram, nominalnya tidak terbaca. Unggah ulang foto struk yang jelas.',
    reasonBy: 'Lestari Wulandari, Staf Keuangan',
    reasonAt: isoDate(NOW - 2 * DAY),
    lines: [claimLine(1, 18, 'Makan', 'Makan malam dengan pelanggan', 145_000, null), claimLine(2, 18, 'Transport', 'Taksi ke kantor pelanggan', 95_000, 'struk-taksi.jpg')],
  },
  {
    number: 'RB-2026-0297',
    title: 'Perlengkapan pameran',
    purpose: 'Operasional',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: 0,
    status: 'rejected',
    submitted: isoDate(NOW - 24 * DAY),
    reason: 'Perlengkapan pameran dibeli lewat permintaan pembelian (PR), bukan klaim biaya. Ajukan PR ke bagian pembelian.',
    reasonBy: 'Sari Dewi, Manajer Penjualan',
    reasonAt: isoDate(NOW - 22 * DAY),
    lines: [claimLine(1, 26, 'Perlengkapan kantor', 'Banner dan rak brosur', 1_250_000, 'nota-perlengkapan.jpg')],
  },
  {
    number: 'RB-2026-0284',
    title: 'Perjalanan dinas Surabaya',
    purpose: 'Perjalanan dinas',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: 1_000_000,
    status: 'paid',
    submitted: isoDate(NOW - 33 * DAY),
    paidAt: isoDate(NOW - 25 * DAY),
    lines: [
      claimLine(1, 38, 'Transport', 'Tiket pesawat Jakarta–Surabaya pp', 1_840_000, 'tiket-pesawat.pdf'),
      claimLine(2, 37, 'Hotel', 'Hotel 2 malam', 1_620_000, 'invoice-hotel.pdf', { nights: 2 }),
      claimLine(3, 36, 'Makan', 'Makan malam tim', 150_000, 'struk-makan.jpg'),
    ],
  },
  {
    number: 'RB-2026-0262',
    title: 'Operasional cabang Oktober',
    purpose: 'Operasional',
    costCenter: 'CC-120',
    location: 'Cabang Jakarta',
    advance: 0,
    status: 'paid',
    submitted: isoDate(NOW - 52 * DAY),
    paidAt: isoDate(NOW - 44 * DAY),
    lines: [claimLine(1, 55, 'Parkir & tol', 'Tol dan parkir kunjungan pelanggan', 210_000, 'struk-tol.jpg'), claimLine(2, 54, 'Lainnya', 'Fotokopi dokumen tender', 85_000, 'nota-fotokopi.jpg')],
  },
];

// A shop receipt drawn as an SVG page (360 x 560), and what a receipt reader might return for it.
const RW = 360;
const RH = 560;
const RBOX = {
  merchant: [24, 24, 312, 30],
  date: [24, 92, 200, 20],
  item1: [24, 150, 312, 20],
  item2: [24, 174, 312, 20],
  total: [180, 262, 156, 26],
  method: [24, 304, 240, 20],
};
const rpct = ([x, y, w, h]) => ({ x: (x / RW) * 100, y: (y / RH) * 100, w: (w / RW) * 100, h: (h / RH) * 100 });
const t = (x, y, s, size = 12, weight = 400, fill = '#1f2937', anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="Courier New, monospace">${s.replace(/&/g, '&amp;')}</text>`;
const receipt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${RW} ${RH}" width="${RW}" height="${RH}">
<rect width="${RW}" height="${RH}" fill="#fffdf7"/>
${t(180, 46, 'RUMAH MAKAN SIERRA', 17, 700, '#111827', 'middle')}
${t(180, 68, 'Jl. Melati No. 8, Bandung', 11, 400, '#6b7280', 'middle')}
${t(24, 106, 'Tgl 26/11/2026  19:42', 12)}${t(336, 106, 'Meja 07', 12, 400, '#1f2937', 'end')}
<line x1="24" y1="126" x2="336" y2="126" stroke="#9ca3af" stroke-dasharray="4 3"/>
${t(24, 164, '2 x Paket makan A', 12)}${t(336, 164, '130.000', 12, 400, '#1f2937', 'end')}
${t(24, 188, '3 x Minuman B', 12)}${t(336, 188, '45.000', 12, 400, '#1f2937', 'end')}
<line x1="24" y1="206" x2="336" y2="206" stroke="#9ca3af" stroke-dasharray="4 3"/>
${t(24, 228, 'Subtotal', 12)}${t(336, 228, '175.000', 12, 400, '#1f2937', 'end')}
${t(24, 248, 'Layanan', 12)}${t(336, 248, '10.000', 12, 400, '#1f2937', 'end')}
${t(190, 282, 'TOTAL', 14, 700)}${t(336, 282, '185.000', 15, 700, '#111827', 'end')}
${t(24, 318, 'Bayar: Kartu debit', 12)}
${t(180, 380, '-- Terima kasih --', 12, 400, '#6b7280', 'middle')}
</svg>`;
export const RECEIPT_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(receipt)}`;

export const RECEIPT_FIELDS = [
  { key: 'description', label: 'Penjual', value: 'Rumah Makan Sierra', confidence: 0.97, bbox: rpct(RBOX.merchant) },
  { key: 'date', label: 'Tanggal', value: '2026-11-26', confidence: 0.93, bbox: rpct(RBOX.date), render: (v) => new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) },
  { key: 'category', label: 'Kategori', value: 'Makan', confidence: 0.81 },
  { key: 'items', label: 'Rincian', value: '2 × Paket makan A, 3 × Minuman B', confidence: 0.88, bbox: { ...rpct(RBOX.item1), h: rpct(RBOX.item1).h * 2.2 } },
  { key: 'amount', label: 'Total', value: 185_000, type: 'money', confidence: 0.9, bbox: rpct(RBOX.total), render: (v) => `Rp ${Number(v).toLocaleString('id-ID')}` },
  { key: 'method', label: 'Cara bayar', value: 'Kartu debit', confidence: 0.64, bbox: rpct(RBOX.method) },
];

export const EXTRACT_ID = {
  title: 'Hasil baca struk',
  document: 'Foto struk',
  reviewed: (done, total) => `${done} dari ${total} diperiksa`,
  acceptAbove: (n, pct) => `Terima ${n} isian ≥ ${pct}%`,
  accept: 'Terima',
  edit: 'Ubah',
  reject: 'Tolak',
  undo: 'Batalkan',
  save: 'Simpan',
  cancel: 'Batal',
  submit: (n) => `Pakai ${n} isian`,
  status: { accepted: 'Diterima', edited: 'Diubah', rejected: 'Ditolak', pending: 'Belum diperiksa' },
  level: { high: 'keyakinan tinggi', medium: 'keyakinan sedang', low: 'keyakinan rendah' },
  was: 'semula',
  empty: 'kosong',
  noSource: 'tanpa sumber',
};

/* ------------------------------------------------------------------ accounts payable */

export const AP_STATUSES = {
  verify: { label: 'Perlu verifikasi', color: 'processing' },
  ready: { label: 'Siap bayar', color: 'warning' },
  paid: { label: 'Dibayar', color: 'success' },
  hold: { label: 'Ditahan', color: 'error' },
};

export const MATCH_STATUSES = {
  match: { label: 'Cocok', color: 'success' },
  tolerance: { label: 'Dalam toleransi', color: 'warning' },
  mismatch: { label: 'Tidak cocok', color: 'error' },
  'missing-gr': { label: 'Barang belum diterima', color: 'default' },
};

const VENDORS = [
  { name: 'PT Alfa Komputer', npwp: '01.234.567.8-071.000', bank: 'Bank A · 123-456-7890' },
  { name: 'PT Bravo Teknik', npwp: '02.345.678.9-072.000', bank: 'Bank B · 234-567-8901' },
  { name: 'CV Charlie Mandiri', npwp: '03.456.789.0-073.000', bank: 'Bank A · 345-678-9012' },
  { name: 'PT Delta Logistik', npwp: '04.567.890.1-074.000', bank: 'Bank C · 456-789-0123' },
  { name: 'CV Echo Kreasi', npwp: '05.678.901.2-075.000', bank: 'Bank B · 567-890-1234' },
  { name: 'CV Foxtrot Safety', npwp: '06.789.012.3-076.000', bank: 'Bank A · 678-901-2345' },
  { name: 'PT Golf Sarana', npwp: '07.890.123.4-077.000', bank: 'Bank C · 789-012-3456' },
  { name: 'PT Juliet Media', npwp: '08.901.234.5-078.000', bank: 'Bank B · 890-123-4567' },
];

// [item, unit, price]; an invoice holds either goods or services (services get PPh 23 withheld)
const GOODS = [
  ['Material A', 'Pcs', 185_000],
  ['Material B', 'Box', 640_000],
  ['Perangkat C', 'Unit', 4_250_000],
  ['ATK kantor', 'Paket', 960_000],
  ['Material D', 'Pcs', 72_500],
];
const SERVICES = [
  ['Jasa B', 'Lot', 3_500_000],
  ['Jasa kebersihan', 'Bulan', 12_000_000],
  ['Biaya pengiriman', 'Trip', 1_250_000],
  ['Sewa ruang rapat', 'Hari', 2_750_000],
];

const STATUS_PLAN = ['verify', 'ready', 'verify', 'paid', 'ready', 'hold', 'verify', 'paid', 'ready', 'verify', 'paid', 'ready', 'hold', 'verify', 'paid', 'ready', 'verify', 'paid', 'ready', 'verify', 'hold', 'paid', 'ready', 'verify', 'paid', 'ready'];
const MATCH_BY_STATUS = {
  verify: ['match', 'tolerance', 'mismatch', 'missing-gr', 'match', 'tolerance'],
  ready: ['match', 'match', 'tolerance'],
  paid: ['match'],
  hold: ['mismatch', 'missing-gr'],
};
const HOLD_REASONS = ['Harga invoice di atas PO', 'Barang belum diterima gudang', 'Faktur pajak belum diterima'];

/** Two or three lines per invoice, made to give the planned match result. */
function linesFor(i, match) {
  const n = 2 + (i % 2);
  return Array.from({ length: n }, (_, j) => {
    const service = i % 3 === 0;
    const list = service ? SERVICES : GOODS;
    const [item, uom, price] = list[(i + j) % list.length];
    const qty = service ? 1 + (j % 2) : 4 + ((i + j * 5) % 9);
    const line = { key: String((j + 1) * 10), item, uom, code: `${service ? 'SRV' : 'MAT'}-${500100 + ((i * 7 + j) % 90)}`, po: { qty, price }, gr: { qty }, invoice: { qty, price } };
    if (j === 0 && match === 'tolerance') line.invoice = { qty, price: Math.round(price * 1.012) };
    if (j === 0 && match === 'mismatch') line.invoice = { qty, price: Math.round(price * 1.08) };
    if (j === n - 1 && match === 'missing-gr') line.gr = undefined;
    return line;
  });
}

export const INVOICES = STATUS_PLAN.map((status, i) => {
  const vendor = VENDORS[(i * 5) % VENDORS.length];
  const match = MATCH_BY_STATUS[status][i % MATCH_BY_STATUS[status].length];
  const lines = linesFor(i, match);
  const subtotal = lines.reduce((s, l) => s + l.invoice.qty * l.invoice.price, 0);
  const service = i % 3 === 0;
  const ppn = Math.round(subtotal * 0.11);
  const pph = service ? Math.round(subtotal * 0.02) : 0;
  // due dates from a week overdue to three weeks ahead; paid ones in the last weeks
  const due = NOW + ((((i * 13) % 30) - 8) * DAY) - (status === 'paid' ? 14 * DAY : 0);
  const received = due - 30 * DAY;
  return {
    key: `INV-${2026}-${String(612 - i).padStart(4, '0')}`,
    number: `INV-2026-${String(612 - i).padStart(4, '0')}`,
    vendorInvoice: `${vendor.name.split(' ')[1].slice(0, 3).toUpperCase()}/${String(1180 + i * 7)}/XI/2026`,
    po: `PO-2026-${String(780 - i * 3).padStart(5, '0')}`,
    vendor: vendor.name,
    npwp: vendor.npwp,
    bank: vendor.bank,
    department: FIN_DEPARTMENTS[(i * 3) % FIN_DEPARTMENTS.length],
    location: LOCATIONS[i % LOCATIONS.length],
    lines,
    service,
    subtotal,
    ppn,
    pph,
    payable: subtotal + ppn - pph,
    received,
    due,
    status,
    match,
    holdReason: status === 'hold' ? HOLD_REASONS[i % HOLD_REASONS.length] : null,
    paidAt: status === 'paid' ? due - ((i % 3) - 1) * DAY : null,
    scheduled: status === 'ready' && i % 3 === 0 ? isoDate(NOW + (2 + (i % 4)) * DAY) : null,
  };
});

export const BANK_ACCOUNTS = [
  { value: 'opr-a', label: 'Rekening operasional · Bank A ···4021' },
  { value: 'opr-b', label: 'Rekening operasional · Bank B ···7710' },
];

export const THREE_WAY_ID = {
  item: 'Barang',
  po: 'Pesanan pembelian (PO)',
  gr: 'Penerimaan barang',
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
  statuses: { match: 'Cocok', tolerance: 'Dalam toleransi', mismatch: 'Tidak cocok', 'missing-gr': 'Barang belum diterima', 'missing-invoice': 'Belum ditagih', accepted: 'Selisih diterima' },
  summary: (c, n) => `${c.match + c.accepted} dari ${n} baris beres`,
  caption: 'Kecocokan pesanan, penerimaan barang, dan invoice',
  toleranceNote: (tol) => `Toleransi: jumlah ${tol.qtyPercent}%, harga ${tol.pricePercent}%`,
};

export const TAX_ID = { subtotal: 'Subtotal', discount: 'Diskon', net: 'Harga sebelum PPN', dpp: 'DPP', ppn: 'PPN', total: 'Total invoice', pph: 'PPh', payable: 'Jumlah dibayar', inWords: 'Terbilang', inclusiveNote: 'Harga sudah termasuk PPN' };

/* ------------------------------------------------------------------ budget */

/** Budget per department for 2026: actual spend, open PO commitments and requests waiting for approval. */
export const DEPT_BUDGETS = [
  { key: 'opr', department: 'Operasional', cc: 'CC-110', budget: 4.2e9, actual: 3.31e9, committed: 0.42e9, request: 0.06e9 },
  { key: 'sal', department: 'Penjualan', cc: 'CC-120/130', budget: 3.1e9, actual: 2.64e9, committed: 0.31e9, request: 0.12e9 },
  { key: 'mkt', department: 'Pemasaran', cc: 'CC-210', budget: 2.4e9, actual: 2.38e9, committed: 0.19e9, request: 0.05e9 },
  { key: 'it', department: 'IT', cc: 'CC-310', budget: 1.8e9, actual: 1.12e9, committed: 0.28e9, request: 0.09e9 },
  { key: 'hr', department: 'SDM', cc: 'CC-410', budget: 1.2e9, actual: 0.86e9, committed: 0.08e9, request: 0.02e9 },
  { key: 'gdg', department: 'Gudang', cc: 'CC-610', budget: 0.9e9, actual: 0.71e9, committed: 0.11e9, request: 0.04e9 },
  { key: 'fin', department: 'Keuangan', cc: 'CC-510', budget: 0.6e9, actual: 0.41e9, committed: 0.03e9, request: 0 },
];

export const FIN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
/** Actual spend per month in millions of rupiah (December up to the 4th). */
export const MONTHLY_ACTUAL = [820, 860, 940, 910, 980, 1010, 950, 1040, 990, 1080, 1150, 700];

/** Spend per cost category in millions of rupiah, adding up to the actual total. */
export const SPEND_CATEGORIES = [
  { category: 'Pemasaran & promosi', value: 2380 },
  { category: 'Sewa & utilitas', value: 2150 },
  { category: 'Transport & logistik', value: 1610 },
  { category: 'Perjalanan dinas', value: 1420 },
  { category: 'Jasa profesional', value: 1360 },
  { category: 'Lisensi perangkat lunak', value: 1120 },
  { category: 'ATK & perlengkapan', value: 720 },
  { category: 'Lain-lain', value: 670 },
];

/** Hours an approver has to decide. */
export const APPROVAL_HOURS = 48;
/** Waiting approvals that spend budget, largest first. */
export const PENDING_APPROVALS = [
  { key: 'p1', type: 'Permintaan pembelian', number: 'PR-2026-0161', title: 'Perangkat C untuk staf baru', department: 'IT', amount: 86_500_000, submitted: NOW - 30 * 36e5, deadline: NOW + 18 * 36e5 },
  { key: 'p2', type: 'Invoice', number: 'INV-2026-0607', title: 'PT Juliet Media · Sewa ruang rapat', department: 'Penjualan', amount: 61_050_000, submitted: NOW - 52 * 36e5, deadline: NOW - 4 * 36e5 },
  { key: 'p3', type: 'Pindah anggaran', number: 'BT-2026-0019', title: 'IT → Pemasaran, kampanye akhir tahun', department: 'Pemasaran', amount: 50_000_000, submitted: NOW - 20 * 36e5, deadline: NOW + 28 * 36e5 },
  { key: 'p4', type: 'Permintaan pembelian', number: 'PR-2026-0159', title: 'Jasa kebersihan Cabang Surabaya', department: 'Operasional', amount: 36_000_000, submitted: NOW - 10 * 36e5, deadline: NOW + 38 * 36e5 },
  { key: 'p5', type: 'Penggantian biaya', number: 'RB-2026-0321', title: 'Perjalanan dinas Surabaya', department: 'Penjualan', amount: 7_840_000, submitted: NOW - 44 * 36e5, deadline: NOW + 4 * 36e5 },
  { key: 'p6', type: 'Penggantian biaya', number: 'RB-2026-0322', title: 'Perlengkapan pelatihan', department: 'SDM', amount: 2_150_000, submitted: NOW - 6 * 36e5, deadline: NOW + 42 * 36e5 },
];

/** Location share of the company-wide numbers, for the location filter. */
export const LOCATION_SHARE = { Semua: 1, 'Kantor Pusat': 0.48, 'Cabang Jakarta': 0.31, 'Cabang Surabaya': 0.21 };
