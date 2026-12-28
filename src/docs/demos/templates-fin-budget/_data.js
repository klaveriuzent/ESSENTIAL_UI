// Budget numbers per location for the budget page. Every location has its own numbers (a branch has no finance
// department, head office has no warehouse), and they add up to the company-wide numbers in templates-fin-shared.

export const BUDGET_LOCATIONS = ['Kantor Pusat', 'Cabang Jakarta', 'Cabang Surabaya'];

/** Budget, actual and open PO commitments per department and location, in millions of rupiah. */
export const DEPT_BY_LOCATION = {
  opr: { 'Kantor Pusat': [1200, 950, 120], 'Cabang Jakarta': [1600, 1250, 160], 'Cabang Surabaya': [1400, 1110, 140] },
  sal: { 'Kantor Pusat': [600, 520, 50], 'Cabang Jakarta': [1500, 1290, 160], 'Cabang Surabaya': [1000, 830, 100] },
  mkt: { 'Kantor Pusat': [1500, 1560, 130], 'Cabang Jakarta': [600, 540, 40], 'Cabang Surabaya': [300, 280, 20] },
  it: { 'Kantor Pusat': [1500, 940, 240], 'Cabang Jakarta': [200, 120, 25], 'Cabang Surabaya': [100, 60, 15] },
  hr: { 'Kantor Pusat': [800, 580, 50], 'Cabang Jakarta': [250, 170, 20], 'Cabang Surabaya': [150, 110, 10] },
  gdg: { 'Kantor Pusat': [0, 0, 0], 'Cabang Jakarta': [350, 270, 40], 'Cabang Surabaya': [550, 440, 70] },
  fin: { 'Kantor Pusat': [600, 410, 30], 'Cabang Jakarta': [0, 0, 0], 'Cabang Surabaya': [0, 0, 0] },
};

/** Mid-year budget revision per location (millions), part of the budget above. */
export const REVISION_BY_LOCATION = { 'Kantor Pusat': 300, 'Cabang Jakarta': 200, 'Cabang Surabaya': 100 };

/** Actual spend per month and location (millions); the months add up to MONTHLY_ACTUAL. December runs to the 4th. */
export const MONTHLY_BY_LOCATION = {
  'Kantor Pusat': [361, 365, 418, 391, 431, 435, 400, 459, 424, 473, 508, 295],
  'Cabang Jakarta': [251, 280, 294, 298, 305, 331, 307, 325, 322, 336, 363, 228],
  'Cabang Surabaya': [208, 215, 228, 221, 244, 244, 243, 256, 244, 271, 279, 177],
};

/** Spend per cost category and location for the year (millions); adds up to SPEND_CATEGORIES. */
export const CATEGORY_BY_LOCATION = {
  'Pemasaran & promosi': { 'Kantor Pusat': 1560, 'Cabang Jakarta': 540, 'Cabang Surabaya': 280 },
  'Sewa & utilitas': { 'Kantor Pusat': 900, 'Cabang Jakarta': 700, 'Cabang Surabaya': 550 },
  'Transport & logistik': { 'Kantor Pusat': 300, 'Cabang Jakarta': 600, 'Cabang Surabaya': 710 },
  'Perjalanan dinas': { 'Kantor Pusat': 500, 'Cabang Jakarta': 550, 'Cabang Surabaya': 370 },
  'Jasa profesional': { 'Kantor Pusat': 700, 'Cabang Jakarta': 400, 'Cabang Surabaya': 260 },
  'Lisensi perangkat lunak': { 'Kantor Pusat': 600, 'Cabang Jakarta': 300, 'Cabang Surabaya': 220 },
  'ATK & perlengkapan': { 'Kantor Pusat': 200, 'Cabang Jakarta': 300, 'Cabang Surabaya': 220 },
  'Lain-lain': { 'Kantor Pusat': 200, 'Cabang Jakarta': 250, 'Cabang Surabaya': 220 },
};

/** Location of each waiting approval (PENDING_APPROVALS keys). */
export const PENDING_LOCATION = { p1: 'Kantor Pusat', p2: 'Cabang Jakarta', p3: 'Kantor Pusat', p4: 'Cabang Surabaya', p5: 'Cabang Jakarta', p6: 'Kantor Pusat' };

/**
 * The periods the page can show. A quarter gets a quarter of the year's budget; open PO commitments only count in a
 * period that is still running. compare: the last full month and the one before it, for the KPI trend.
 */
export const BUDGET_PERIODS = {
  year: { label: 'Tahun 2026', range: '1 Jan–4 Des 2026', months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], share: 1, open: true, compare: [10, 9] },
  q4: { label: 'Kuartal IV', range: '1 Okt–4 Des 2026', months: [9, 10, 11], share: 0.25, open: true, compare: [10, 9] },
  q3: { label: 'Kuartal III', range: 'Jul–Sep 2026', months: [6, 7, 8], share: 0.25, open: false, compare: [8, 7] },
};

/** Who approves a budget transfer or a budget increase, in order. */
export const TRANSFER_FLOW = ['Kepala departemen asal', 'Kepala Keuangan', 'Direktur Keuangan'];
export const REVISION_FLOW = ['Kepala Keuangan', 'Direktur Keuangan', 'Direktur Utama'];
