// Sample sales data shared by the sales page templates (always the same).
// Money and date helpers come from the purchasing templates: rupiah, shortRupiah, formatDate, NOW.
import { NOW } from '../templates-shared/_data.js';

const DAY = 864e5;

/** Pipeline stages in order; prob = default win probability used for the weighted forecast. */
export const STAGES = [
  { key: 'prospek', title: 'Prospek', color: 'secondary', prob: 0.1 },
  { key: 'kualifikasi', title: 'Kualifikasi', color: 'info', prob: 0.25 },
  { key: 'penawaran', title: 'Penawaran', color: 'primary', prob: 0.5 },
  { key: 'negosiasi', title: 'Negosiasi', color: 'warning', prob: 0.75 },
  { key: 'menang', title: 'Menang', color: 'success', prob: 1 },
  { key: 'kalah', title: 'Kalah', color: 'danger', prob: 0 },
];
export const OPEN_STAGES = ['prospek', 'kualifikasi', 'penawaran', 'negosiasi'];

export const SALES_PEOPLE = [
  { name: 'Dimas Saputra', branch: 'Kantor Pusat' },
  { name: 'Lestari Wulan', branch: 'Cabang Jakarta' },
  { name: 'Fajar Nugroho', branch: 'Cabang Surabaya' },
  { name: 'Nadia Putri', branch: 'Cabang Jakarta' },
  { name: 'Yusuf Hidayat', branch: 'Cabang Bandung' },
];

export const CUSTOMERS = [
  { name: 'PT Alfa Komputer', segment: 'Korporat', city: 'Jakarta', contact: 'Bpk. Hendra Kusuma', terms: 30 },
  { name: 'PT Bravo Teknik', segment: 'Korporat', city: 'Surabaya', contact: 'Ibu Melati Sari', terms: 30 },
  { name: 'CV Charlie Mandiri', segment: 'UKM', city: 'Bandung', contact: 'Bpk. Irfan Maulana', terms: 14 },
  { name: 'PT Delta Sarana', segment: 'Distributor', city: 'Semarang', contact: 'Ibu Ratna Ayu', terms: 45 },
  { name: 'CV Echo Bersama', segment: 'UKM', city: 'Jakarta', contact: 'Bpk. Taufik Rahman', terms: 14 },
  { name: 'PT Foxtrot Niaga', segment: 'Distributor', city: 'Surabaya', contact: 'Ibu Wulan Sari', terms: 45 },
  { name: 'PT Golf Utama', segment: 'Korporat', city: 'Jakarta', contact: 'Bpk. Aditya Putra', terms: 30 },
  { name: 'PT Juliet Abadi', segment: 'UKM', city: 'Bandung', contact: 'Ibu Siska Amelia', terms: 14 },
  { name: 'PT Kilo Indah', segment: 'Korporat', city: 'Medan', contact: 'Bpk. Rizal Effendi', terms: 30 },
  { name: 'PT Oscar Prima', segment: 'Distributor', city: 'Makassar', contact: 'Ibu Dina Marlina', terms: 45 },
  { name: 'CV Romeo Karya', segment: 'UKM', city: 'Yogyakarta', contact: 'Bpk. Bayu Setiawan', terms: 14 },
  { name: 'PT Sierra Makmur', segment: 'Korporat', city: 'Surabaya', contact: 'Ibu Fitri Handayani', terms: 30 },
];

/** Generic products and services; price = list price per unit. */
export const PRODUCTS = [
  { name: 'Produk A', unit: 'Unit', price: 4_250_000 },
  { name: 'Produk B', unit: 'Unit', price: 1_850_000 },
  { name: 'Produk C', unit: 'Box', price: 640_000 },
  { name: 'Paket Layanan A', unit: 'Paket', price: 12_500_000 },
  { name: 'Paket Layanan B', unit: 'Paket', price: 7_800_000 },
  { name: 'Jasa Instalasi', unit: 'Lot', price: 3_500_000 },
  { name: 'Kontrak Perawatan Tahunan', unit: 'Tahun', price: 9_600_000 },
  { name: 'Pelatihan Pengguna', unit: 'Sesi', price: 2_750_000 },
];

/** Why deals are lost: the choices of the reason dialog. */
export const LOST_REASONS = ['Harga kurang bersaing', 'Memilih pemasok lain', 'Anggaran pelanggan ditunda', 'Kebutuhan berubah', 'Tidak ada respons'];

const DEAL_TITLES = ['Pengadaan Produk A', 'Paket Layanan B tahunan', 'Perluasan Produk B', 'Kontrak perawatan', 'Produk C untuk cabang', 'Paket Layanan A + instalasi', 'Pelatihan pengguna baru', 'Penggantian Produk A'];
const STAGE_ORDER = ['prospek', 'kualifikasi', 'penawaran', 'negosiasi', 'prospek', 'penawaran', 'kualifikasi', 'negosiasi', 'menang', 'penawaran', 'kalah', 'prospek'];

/** 24 deals spread over the stages, owners and the coming three months. */
export const DEALS = Array.from({ length: 24 }, (_, i) => {
  const stage = STAGE_ORDER[i % STAGE_ORDER.length];
  const customer = CUSTOMERS[(i * 5) % CUSTOMERS.length];
  // closed deals closed in the last weeks; open deals close from a week ago (late) to ~3 months ahead
  const closing = stage === 'menang' || stage === 'kalah' ? NOW - ((i % 4) + 1) * 6 * DAY : NOW + (((i * 13) % 100) - 8) * DAY;
  return {
    key: `DL-${String(310 + i).padStart(4, '0')}`,
    column: stage,
    title: DEAL_TITLES[(i * 3) % DEAL_TITLES.length],
    customer: customer.name,
    segment: customer.segment,
    owner: SALES_PEOPLE[(i * 3) % SALES_PEOPLE.length].name,
    value: (((i * 7919) % 46) + 4) * 5_000_000,
    close: new Date(closing).toISOString().slice(0, 10),
    ...(stage === 'kalah' ? { lostReason: LOST_REASONS[i % LOST_REASONS.length] } : {}),
  };
});

/** Today as YYYY-MM-DD (the sample clock). */
export const SALES_TODAY = new Date(NOW).toISOString().slice(0, 10);
/** An open deal whose expected close date has passed. */
export const isLateDeal = (d) => OPEN_STAGES.includes(d.column) && d.close < SALES_TODAY;
/** How many open deals are past their expected close date (menu badge and notification). */
export const lateCount = (deals = DEALS) => deals.filter(isLateDeal).length;

/** Discount approval: amount = discount in percent. Up to 10% needs nobody. */
export const DISCOUNT_MATRIX = {
  rules: [
    {
      key: 'disc',
      match: {},
      bands: [
        { key: 'd-1', from: 0, to: 10, steps: [] },
        { key: 'd-2', from: 10, to: 20, steps: [{ key: 'sm', title: 'Manajer Penjualan', approvers: ['Hendra Wijaya'] }] },
        {
          key: 'd-3',
          from: 20,
          to: null,
          steps: [
            { key: 'sm', title: 'Manajer Penjualan', approvers: ['Hendra Wijaya'] },
            { key: 'dir', title: 'Direktur Penjualan', approvers: ['Ratna Lestari', 'Budi Gunawan'], mode: 'any' },
          ],
        },
      ],
    },
  ],
};

/** The largest discount that needs no approval (percent), read from the matrix, and the largest one anybody may give. */
export const DISCOUNT_FREE = Math.max(0, ...DISCOUNT_MATRIX.rules[0].bands.filter((b) => !b.steps.length).map((b) => b.to));
export const DISCOUNT_MAX = 40;

/**
 * The address of the quotation page for a deal; the page reads `pelanggan` and `deal` from it. In your app use the
 * route of your quotation form, e.g. `/penawaran/baru?deal=DL-0310`.
 */
export const quotationHref = (deal) => `?${new URLSearchParams({ demo: 'templates-sales-quotation/01-quotation', pelanggan: deal.customer, deal: deal.key })}`;

// ---- dashboard numbers (December runs until the 4th) ----
export const MONTHS_12 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const REVENUE = [1.82, 1.74, 2.05, 2.21, 2.12, 2.46, 2.38, 2.61, 2.52, 2.84, 2.97, 0.41];
const TARGET = [1.9, 1.9, 2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.0];
const ORDERS = [96, 91, 104, 112, 108, 121, 117, 126, 122, 135, 141, 19];
/** Revenue (Rp) and orders per month, for DualAxes. */
export const REVENUE_BY_MONTH = MONTHS_12.map((bulan, i) => ({ bulan, omzet: REVENUE[i] * 1e9, pesanan: ORDERS[i] }));
export const YEAR_TARGET = TARGET.reduce((s, v) => s + v, 0) * 1e9;
/** Revenue target per month (Rp); they add up to YEAR_TARGET. */
export const MONTH_TARGET = TARGET.map((v) => v * 1e9);
/** Deals won per month (December until the 4th); they add up to the deals won on LEADERBOARD (146). */
export const WON_BY_MONTH = [10, 10, 12, 12, 12, 13, 13, 14, 14, 16, 18, 2];
export const YEAR_REVENUE = REVENUE.reduce((s, v) => s + v, 0) * 1e9;

export const TOP_CUSTOMERS = [
  { key: 1, customer: 'PT Alfa Komputer', segment: 'Korporat', orders: 42, revenue: 2_410_000_000, growth: 18 },
  { key: 2, customer: 'PT Sierra Makmur', segment: 'Korporat', orders: 35, revenue: 1_965_000_000, growth: 9 },
  { key: 3, customer: 'PT Foxtrot Niaga', segment: 'Distributor', orders: 58, revenue: 1_720_000_000, growth: -4 },
  { key: 4, customer: 'PT Kilo Indah', segment: 'Korporat', orders: 27, revenue: 1_388_000_000, growth: 22 },
  { key: 5, customer: 'PT Delta Sarana', segment: 'Distributor', orders: 46, revenue: 1_154_000_000, growth: 3 },
  { key: 6, customer: 'CV Echo Bersama', segment: 'UKM', orders: 31, revenue: 642_000_000, growth: -11 },
];

/** Year to date per sales person: revenue, target, deals won. */
export const LEADERBOARD = [
  { name: 'Lestari Wulan', branch: 'Cabang Jakarta', revenue: 6_840_000_000, target: 6_500_000_000, won: 38 },
  { name: 'Dimas Saputra', branch: 'Kantor Pusat', revenue: 6_120_000_000, target: 6_500_000_000, won: 34 },
  { name: 'Fajar Nugroho', branch: 'Cabang Surabaya', revenue: 5_310_000_000, target: 5_500_000_000, won: 29 },
  { name: 'Nadia Putri', branch: 'Cabang Jakarta', revenue: 4_480_000_000, target: 5_000_000_000, won: 26 },
  { name: 'Yusuf Hidayat', branch: 'Cabang Bandung', revenue: 3_380_000_000, target: 4_500_000_000, won: 19 },
];

/** The part of the year target that is not given to a sales person yet (Rp). */
export const UNASSIGNED_TARGET = YEAR_TARGET - LEADERBOARD.reduce((s, p) => s + p.target, 0);

export const WEEKLY_REVENUE = [0.58, 0.62, 0.55, 0.71, 0.66, 0.69, 0.74, 0.7, 0.78, 0.81, 0.76, 0.84];

/** Sent quotations with their validity end (ms); status Terkirim = waiting for the customer's answer. */
export const QUOTATIONS = [
  { key: 'QUO-2026-0071', customer: CUSTOMERS[1].name, value: 212_000_000, status: 'Diterima', validUntil: NOW - 3 * DAY },
  { key: 'QUO-2026-0076', customer: CUSTOMERS[6].name, value: 64_000_000, status: 'Kedaluwarsa', validUntil: NOW - 1 * DAY },
  { key: 'QUO-2026-0079', customer: CUSTOMERS[3].name, value: 148_000_000, status: 'Terkirim', validUntil: NOW + 2 * DAY },
  { key: 'QUO-2026-0083', customer: CUSTOMERS[8].name, value: 96_500_000, status: 'Terkirim', validUntil: NOW + 5 * DAY },
  { key: 'QUO-2026-0085', customer: CUSTOMERS[10].name, value: 38_750_000, status: 'Terkirim', validUntil: NOW + 12 * DAY },
  { key: 'QUO-2026-0086', customer: CUSTOMERS[0].name, value: 175_000_000, status: 'Terkirim', validUntil: NOW + 21 * DAY },
];
/** Sent quotations whose validity ends within `days` days from now, soonest first. */
export const expiringQuotations = (days = 7, list = QUOTATIONS) =>
  list.filter((q) => q.status === 'Terkirim' && q.validUntil >= NOW && q.validUntil - NOW <= days * DAY).sort((a, b) => a.validUntil - b.validUntil);
