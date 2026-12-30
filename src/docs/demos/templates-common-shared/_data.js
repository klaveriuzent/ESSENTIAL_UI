// Sample data shared by the common page templates (always the same, no random values).
export const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
export const HOUR = 36e5;
export const DAY = 864e5;

export const COMPANY = {
  name: 'PT Contoh Sejahtera',
  address: 'Jl. Contoh Raya No. 1, Jakarta 10110',
  contact: 'Telp. (021) 555 0100 · admin@contoh.example',
};

export const DEPARTMENTS = ['Produksi', 'Gudang', 'IT', 'Keuangan', 'HRD', 'Pemeliharaan'];
export const PEOPLE = ['Hana Puspita', 'Fajar Nugroho', 'Indah Permata', 'Galih Saputro', 'Nadia Rahmawati', 'Teguh Wibowo', 'Lestari Ayu', 'Rizky Maulana', 'Putri Anggraini', 'Arief Kurniawan'];
/** Fictional suppliers (clearly made-up names). */
export const VENDORS = ['CV Mitra Contoh Jaya', 'PT Sumber Contoh Makmur', 'PT Anugerah Contoh Teknik', 'CV Sentosa Contoh Abadi', 'PT Cahaya Contoh Elektrik', 'CV Berkah Contoh Mandiri'];

// ---------- formats ----------
export const rupiah = (v) => `${v < 0 ? '-' : ''}Rp ${Math.abs(Math.round(v ?? 0)).toLocaleString('id-ID')}`;
export const shortRupiah = (v) => (Math.abs(v) >= 1e9 ? `Rp ${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} miliar` : `Rp ${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`);
export const qty = (v) => (v == null || v === '' ? '-' : Number(v).toLocaleString('id-ID'));
// fixed time zone, so the sample times read the same on every machine
const TZ = 'Asia/Jakarta';
export const formatDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TZ });
export const formatTime = (v) => new Date(v).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
export const formatDateTime = (v) => `${formatDate(v)} ${formatTime(v)}`;
export const formatDay = (v) => new Date(v).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
/** 'YYYY-MM-DD' of a time in the fixed zone (for date filters). */
export const isoDay = (v) => new Date(v + 7 * HOUR).toISOString().slice(0, 10);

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

// ---------- master data: items ----------
export const CATEGORIES = ['ATK', 'Perlengkapan kantor', 'Suku cadang', 'Bahan habis pakai', 'Alat keselamatan', 'Elektronik'];
export const UNITS = ['Pcs', 'Box', 'Rim', 'Set', 'Unit', 'Liter', 'Meter', 'Kg', 'Pasang'];
const ITEM_BASE = [
  ['Kertas HVS A4 80 g', 'ATK', 'Rim', 52000],
  ['Pulpen gel hitam', 'ATK', 'Box', 38000],
  ['Map plastik kancing', 'ATK', 'Pcs', 3500],
  ['Stapler sedang', 'ATK', 'Pcs', 27500],
  ['Kursi kerja beroda', 'Perlengkapan kantor', 'Unit', 1150000],
  ['Meja lipat', 'Perlengkapan kantor', 'Unit', 780000],
  ['Lemari arsip 4 laci', 'Perlengkapan kantor', 'Unit', 2350000],
  ['Papan tulis putih', 'Perlengkapan kantor', 'Unit', 410000],
  ['Bantalan rem', 'Suku cadang', 'Set', 425000],
  ['Filter oli', 'Suku cadang', 'Pcs', 85000],
  ['Bearing 6205', 'Suku cadang', 'Pcs', 64000],
  ['V-belt A-42', 'Suku cadang', 'Pcs', 57000],
  ['Oli mesin 10W-40', 'Bahan habis pakai', 'Liter', 68000],
  ['Cairan pembersih lantai', 'Bahan habis pakai', 'Liter', 24000],
  ['Kain majun', 'Bahan habis pakai', 'Kg', 18000],
  ['Lakban cokelat', 'Bahan habis pakai', 'Pcs', 12500],
  ['Helm keselamatan', 'Alat keselamatan', 'Pcs', 95000],
  ['Sarung tangan kerja', 'Alat keselamatan', 'Pasang', 22000],
  ['Sepatu keselamatan', 'Alat keselamatan', 'Pasang', 465000],
  ['Rompi reflektif', 'Alat keselamatan', 'Pcs', 55000],
  ['Kabel listrik 2,5 mm', 'Elektronik', 'Meter', 9500],
  ['Lampu LED 18 W', 'Elektronik', 'Pcs', 42000],
  ['Toner printer laser', 'Elektronik', 'Pcs', 685000],
  ['Mouse nirkabel', 'Elektronik', 'Pcs', 135000],
  ['Baterai AA', 'Elektronik', 'Box', 48000],
  ['Stop kontak 4 lubang', 'Elektronik', 'Pcs', 76000],
];

/** Item master: 26 items, every seventh one inactive, the newest not used on a document yet. */
export const ITEMS = ITEM_BASE.map(([name, category, unit, price], i) => ({
  key: `BRG-${1001 + i}`,
  code: `BRG-${1001 + i}`,
  name,
  category,
  unit,
  price,
  minStock: [10, 20, 50, 5, 25, 100][i % 6],
  description: '',
  active: i % 7 !== 5,
  // on at least one document; an item that never was may be deleted
  used: i !== ITEM_BASE.length - 1,
  updatedAt: NOW - ((i * 17) % 60) * DAY - ((i * 5) % 9) * HOUR,
  updatedBy: PEOPLE[(i * 3) % 4],
}));

// ---------- approval inbox ----------
export const DOC_TYPES = {
  PR: { label: 'Permintaan pembelian (PR)', color: 'processing' },
  PO: { label: 'Pesanan pembelian (PO)', color: 'purple' },
  Cuti: { label: 'Cuti', color: 'success' },
  'Penggantian biaya': { label: 'Penggantian biaya', color: 'warning' },
};

const doc = (i, d) => ({ key: d.number, submittedAt: new Date(NOW - d.age * HOUR).toISOString(), deadline: new Date(NOW + d.left * HOUR).toISOString(), ...d, order: i });

/** Documents waiting for the signed-in approver: four kinds in one queue. */
export const APPROVALS = [
  doc(1, {
    type: 'PR', number: 'PR-2026-0418', title: 'Kertas dan alat tulis kuartal 1', requester: 'Fajar Nugroho', department: 'Keuangan', amount: 6_850_000, age: 30, left: 5,
    lines: [
      { name: 'Kertas HVS A4 80 g', qty: 60, unit: 'Rim', price: 52000 },
      { name: 'Pulpen gel hitam', qty: 20, unit: 'Box', price: 38000 },
      { name: 'Map plastik kancing', qty: 200, unit: 'Pcs', price: 3500 },
    ],
    note: 'Stok kertas tinggal untuk dua minggu.',
  }),
  doc(2, {
    type: 'Cuti', number: 'CT-2026-0311', title: 'Cuti tahunan 3 hari', requester: 'Indah Permata', department: 'HRD', age: 20, left: 16,
    leave: { kind: 'Cuti tahunan', from: '2026-12-21', to: '2026-12-23', days: 3, balance: 9, delegate: 'Lestari Ayu' },
    note: 'Acara keluarga di luar kota.',
  }),
  doc(3, {
    type: 'PO', number: 'PO-2026-000781', title: 'Suku cadang mesin potong', requester: 'Galih Saputro', department: 'Pemeliharaan', amount: 18_430_000, age: 52, left: -4, vendor: 'PT Anugerah Contoh Teknik',
    lines: [
      { name: 'Bearing 6205', qty: 40, unit: 'Pcs', price: 64000 },
      { name: 'V-belt A-42', qty: 30, unit: 'Pcs', price: 57000 },
      { name: 'Bantalan rem', qty: 32, unit: 'Set', price: 425000 },
    ],
    note: 'Mesin potong 2 berhenti sejak Senin.',
  }),
  doc(4, {
    type: 'Penggantian biaya', number: 'RB-2026-0207', title: 'Perjalanan dinas Surabaya', requester: 'Nadia Rahmawati', department: 'Produksi', amount: 3_275_000, age: 18, left: 30,
    claims: [
      { date: '2026-11-24', category: 'Transportasi', amount: 1_850_000 },
      { date: '2026-11-24', category: 'Hotel', amount: 1_100_000 },
      { date: '2026-11-25', category: 'Makan', amount: 325_000 },
    ],
  }),
  doc(5, {
    type: 'PR', number: 'PR-2026-0422', title: 'Alat keselamatan untuk lini 3', requester: 'Teguh Wibowo', department: 'Produksi', amount: 14_960_000, age: 8, left: 40, urgent: true,
    lines: [
      { name: 'Helm keselamatan', qty: 40, unit: 'Pcs', price: 95000 },
      { name: 'Sepatu keselamatan', qty: 20, unit: 'Pasang', price: 465000 },
      { name: 'Rompi reflektif', qty: 36, unit: 'Pcs', price: 55000 },
    ],
    note: 'Audit keselamatan kerja minggu depan.',
  }),
  doc(6, {
    type: 'PO', number: 'PO-2026-000790', title: 'Toner dan perlengkapan cetak', requester: 'Rizky Maulana', department: 'IT', amount: 7_890_000, age: 6, left: 64, vendor: 'PT Cahaya Contoh Elektrik', delegatedFrom: 'Arief Kurniawan',
    lines: [
      { name: 'Toner printer laser', qty: 10, unit: 'Pcs', price: 685000 },
      { name: 'Kertas HVS A4 80 g', qty: 20, unit: 'Rim', price: 52000 },
    ],
  }),
  doc(7, {
    type: 'Cuti', number: 'CT-2026-0315', title: 'Cuti sakit 2 hari', requester: 'Putri Anggraini', department: 'Gudang', age: 4, left: 20,
    leave: { kind: 'Cuti sakit', from: '2026-12-03', to: '2026-12-04', days: 2, balance: null, delegate: 'Teguh Wibowo' },
    note: 'Surat dokter terlampir.',
  }),
  doc(8, {
    type: 'Penggantian biaya', number: 'RB-2026-0211', title: 'Biaya pelatihan K3', requester: 'Lestari Ayu', department: 'HRD', amount: 2_500_000, age: 12, left: 84, delegatedFrom: 'Arief Kurniawan',
    claims: [{ date: '2026-11-28', category: 'Pelatihan', amount: 2_500_000 }],
  }),
  doc(9, {
    type: 'PR', number: 'PR-2026-0425', title: 'Lampu dan kabel gudang baru', requester: 'Putri Anggraini', department: 'Gudang', amount: 4_655_000, age: 3, left: 110,
    lines: [
      { name: 'Lampu LED 18 W', qty: 60, unit: 'Pcs', price: 42000 },
      { name: 'Kabel listrik 2,5 mm', qty: 200, unit: 'Meter', price: 9500 },
      { name: 'Stop kontak 4 lubang', qty: 3, unit: 'Pcs', price: 76000 },
    ],
  }),
  doc(10, {
    type: 'PO', number: 'PO-2026-000794', title: 'Kursi kerja ruang IT', requester: 'Rizky Maulana', department: 'IT', amount: 13_800_000, age: 2, left: 130, vendor: 'CV Sentosa Contoh Abadi',
    lines: [{ name: 'Kursi kerja beroda', qty: 12, unit: 'Unit', price: 1150000 }],
  }),
];

// ---------- report: purchases per month, department and category ----------
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const CAT_BASE = [9, 14, 22, 11, 8, 18]; // million rupiah per month, per category
const DEPT_FACTOR = [1.6, 0.9, 1.1, 0.5, 0.4, 1.3];
const SEASON = [0.8, 0.85, 1, 0.95, 1.05, 1.1, 0.9, 1, 1.05, 1.1, 1.2, 1.35];

/** One row per month × department × category with purchases; some combinations have none. */
export const PURCHASES = [];
MONTHS.forEach((_, m) => {
  DEPARTMENTS.forEach((department, d) => {
    CATEGORIES.forEach((category, c) => {
      if ((d + c * 2 + m) % 5 === 0) return;
      const wobble = 0.6 + ((d * 7 + c * 13 + m * 5) % 11) / 10;
      const amount = Math.round(CAT_BASE[c] * DEPT_FACTOR[d] * SEASON[m] * wobble * 10) * 100_000;
      PURCHASES.push({
        key: `${m}-${d}-${c}`,
        month: m,
        department,
        category,
        vendor: VENDORS[(c + (d % 3 === 0 ? 1 : 0)) % VENDORS.length],
        poCount: 1 + ((d * 3 + c + m * 2) % 4),
        amount,
      });
    });
  });
});

// ---------- users & permissions ----------
export const ACTIONS = [
  { key: 'view', label: 'Lihat' },
  { key: 'create', label: 'Buat' },
  { key: 'edit', label: 'Ubah' },
  { key: 'delete', label: 'Hapus' },
  { key: 'approve', label: 'Setujui' },
];
/** Modules and the actions that make sense for each. */
export const MODULES = [
  { key: 'pr', label: 'Permintaan pembelian', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { key: 'po', label: 'Pesanan pembelian', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { key: 'gr', label: 'Penerimaan barang', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'master', label: 'Master data', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'ap', label: 'Hutang usaha', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { key: 'hr', label: 'Cuti & penggantian biaya', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { key: 'report', label: 'Laporan', actions: ['view'] },
  { key: 'users', label: 'Pengguna & hak akses', actions: ['view', 'create', 'edit', 'delete'] },
];
export const ROLES = [
  { key: 'admin', label: 'Administrator', description: 'Semua akses, termasuk pengguna dan hak akses. Tidak bisa diubah.', locked: true, color: 'error' },
  { key: 'manager', label: 'Manajer', description: 'Menyetujui dokumen departemennya dan melihat laporan.', color: 'purple' },
  { key: 'purchasing', label: 'Staf Pembelian', description: 'Membuat PR dan PO, mengelola master barang.', color: 'processing' },
  { key: 'warehouse', label: 'Staf Gudang', description: 'Mencatat penerimaan barang dan melihat PO.', color: 'cyan' },
  { key: 'finance', label: 'Staf Keuangan', description: 'Memproses hutang usaha dan penggantian biaya.', color: 'warning' },
  { key: 'auditor', label: 'Auditor', description: 'Hanya melihat semua data, tanpa mengubah.', color: 'default' },
];
const all = (mod) => mod.actions;
export const PERMISSIONS = Object.fromEntries(
  ROLES.map((r) => [
    r.key,
    Object.fromEntries(
      MODULES.map((m) => {
        const pick = {
          admin: all(m),
          manager: m.key === 'users' ? [] : m.actions.filter((a) => a === 'view' || a === 'approve'),
          purchasing: ['pr', 'po', 'master'].includes(m.key) ? m.actions.filter((a) => a !== 'approve') : ['gr', 'report'].includes(m.key) ? ['view'] : m.key === 'hr' ? ['view', 'create'] : [],
          warehouse: m.key === 'gr' ? m.actions : ['po', 'master'].includes(m.key) ? ['view'] : m.key === 'hr' ? ['view', 'create'] : [],
          finance: m.key === 'ap' ? m.actions.filter((a) => a !== 'delete') : ['po', 'gr', 'report'].includes(m.key) ? ['view'] : m.key === 'hr' ? ['view', 'create', 'edit'] : [],
          auditor: ['view'],
        }[r.key];
        return [m.key, pick];
      })
    ),
  ])
);

export const USER_STATUSES = {
  active: { label: 'Aktif', color: 'success' },
  invited: { label: 'Diundang', color: 'processing' },
  inactive: { label: 'Nonaktif', color: 'default' },
};
const USER_BASE = [
  ['Hana Puspita', 'admin', 'IT'],
  ['Arief Kurniawan', 'manager', 'Produksi'],
  ['Fajar Nugroho', 'finance', 'Keuangan'],
  ['Indah Permata', 'manager', 'HRD'],
  ['Galih Saputro', 'purchasing', 'Pemeliharaan'],
  ['Nadia Rahmawati', 'purchasing', 'Produksi'],
  ['Teguh Wibowo', 'warehouse', 'Gudang'],
  ['Lestari Ayu', 'finance', 'Keuangan'],
  ['Rizky Maulana', 'admin', 'IT'],
  ['Putri Anggraini', 'warehouse', 'Gudang'],
  ['Bagas Pratama', 'purchasing', 'Produksi'],
  ['Citra Melati', 'auditor', 'Keuangan'],
  ['Dodi Firmansyah', 'warehouse', 'Gudang'],
  ['Eka Wulandari', 'manager', 'Keuangan'],
  ['Yoga Ramadhan', 'purchasing', 'IT'],
  ['Sinta Maharani', 'finance', 'Keuangan'],
];
export const USERS = USER_BASE.map(([name, role, department], i) => {
  const status = i === 13 || i === 14 ? 'invited' : i === 12 ? 'inactive' : 'active';
  return {
    key: `U-${String(i + 1).padStart(3, '0')}`,
    name,
    email: `${name.toLowerCase().split(' ').join('.')}@contoh.example`,
    role,
    department,
    status,
    lastLogin: status === 'active' ? NOW - ((i * 7) % 30) * HOUR - (i % 4) * DAY : status === 'inactive' ? NOW - 64 * DAY : null,
  };
});

// ---------- audit log ----------
export const AUDIT_ACTIONS = {
  create: { label: 'Tambah', color: 'success' },
  update: { label: 'Ubah', color: 'processing' },
  delete: { label: 'Hapus', color: 'error' },
  approve: { label: 'Setujui', color: 'success' },
  reject: { label: 'Tolak', color: 'error' },
  permission: { label: 'Hak akses', color: 'warning' },
  login: { label: 'Masuk', color: 'default' },
  export: { label: 'Ekspor', color: 'default' },
};
export const AUDIT_MODULES = ['Master data', 'Permintaan pembelian', 'Pesanan pembelian', 'Hutang usaha', 'Pengguna & hak akses', 'Laporan', 'Sistem'];
/** Labels and formats of the fields that appear in before / after records. */
export const AUDIT_FIELDS = {
  name: { label: 'Nama' },
  category: { label: 'Kategori' },
  unit: { label: 'Satuan' },
  price: { label: 'Harga standar', money: true },
  minStock: { label: 'Stok minimum' },
  active: { label: 'Status', render: (v) => (v ? 'Aktif' : 'Nonaktif') },
  status: { label: 'Status' },
  amount: { label: 'Nilai', money: true },
  vendor: { label: 'Vendor' },
  due: { label: 'Jatuh tempo' },
  note: { label: 'Catatan' },
  role: { label: 'Peran' },
  department: { label: 'Departemen' },
  email: { label: 'Email' },
  permissions: { label: 'Hak akses' },
  title: { label: 'Judul' },
  delivery: { label: 'Tanggal kirim' },
};

const IPS = ['10.20.1.14', '10.20.1.27', '10.20.3.8', '10.20.2.41', '10.20.1.33'];
const DEVICES = ['Laptop · Windows', 'Laptop · macOS', 'Ponsel · Android', 'Laptop · Linux'];
const ev = (i, minutesAgo, user, action, module, record, before = null, after = null, note) => ({
  key: `LOG-${String(5000 - i).padStart(5, '0')}`,
  time: NOW - minutesAgo * 6e4,
  user,
  action,
  module,
  record,
  before,
  after,
  note,
  ip: IPS[(i * 3) % IPS.length],
  device: DEVICES[(i * 5) % DEVICES.length],
});

const TONER = { id: 'BRG-1023', label: 'Toner printer laser' };
const HELM = { id: 'BRG-1017', label: 'Helm keselamatan' };
const MOP = { id: 'BRG-1014', label: 'Cairan pembersih lantai' };

/** Newest first: a few days of changes across modules. Some records have several entries (their history). */
export const AUDIT_LOG = [
  ev(1, 12, 'Galih Saputro', 'update', 'Master data', TONER, { name: 'Toner printer laser', category: 'Elektronik', unit: 'Pcs', price: 655000, minStock: 5, active: true }, { name: 'Toner printer laser', category: 'Elektronik', unit: 'Pcs', price: 685000, minStock: 8, active: true }, 'Harga baru dari penawaran vendor Desember'),
  ev(2, 25, 'Arief Kurniawan', 'approve', 'Permintaan pembelian', { id: 'PR-2026-0416', label: 'Oli dan filter mesin' }, { status: 'Diajukan' }, { status: 'Disetujui', note: 'Silakan lanjut ke PO' }),
  ev(3, 48, 'Hana Puspita', 'permission', 'Pengguna & hak akses', { id: 'Staf Gudang', label: 'Peran Staf Gudang' }, { permissions: 'Penerimaan barang: lihat, buat, ubah\nPesanan pembelian: lihat' }, { permissions: 'Penerimaan barang: lihat, buat, ubah, hapus\nPesanan pembelian: lihat\nMaster data: lihat' }),
  ev(4, 70, 'Fajar Nugroho', 'export', 'Laporan', { id: 'LAP-PEMBELIAN', label: 'Laporan pembelian Nov 2026' }, null, null, 'Diekspor ke Excel (.xlsx)'),
  ev(5, 95, 'Nadia Rahmawati', 'create', 'Permintaan pembelian', { id: 'PR-2026-0422', label: 'Alat keselamatan untuk lini 3' }, null, { title: 'Alat keselamatan untuk lini 3', department: 'Produksi', amount: 14960000, status: 'Diajukan' }),
  ev(6, 130, 'Hana Puspita', 'update', 'Pengguna & hak akses', { id: 'U-011', label: 'Bagas Pratama' }, { role: 'Staf Gudang', department: 'Gudang', email: 'bagas.pratama@contoh.example' }, { role: 'Staf Pembelian', department: 'Produksi', email: 'bagas.pratama@contoh.example' }, 'Pindah ke tim pembelian'),
  ev(7, 180, 'Galih Saputro', 'update', 'Master data', MOP, { name: 'Cairan pembersih lantai', price: 24000, active: true }, { name: 'Cairan pembersih lantai', price: 24000, active: false }, 'Diganti barang dengan kemasan 5 liter'),
  ev(8, 240, 'Lestari Ayu', 'update', 'Hutang usaha', { id: 'INV-2026-1187', label: 'Tagihan CV Mitra Contoh Jaya' }, { status: 'Perlu verifikasi', due: '15 Des 2026', amount: 12450000 }, { status: 'Siap bayar', due: '15 Des 2026', amount: 12450000 }),
  ev(9, 300, 'Hana Puspita', 'login', 'Sistem', { id: 'Sesi', label: 'Masuk ke aplikasi' }, null, null, 'Berhasil, dengan kode OTP'),
  ev(10, 22 * 60, 'Arief Kurniawan', 'reject', 'Pesanan pembelian', { id: 'PO-2026-000776', label: 'Meja lipat ruang rapat' }, { status: 'Diajukan' }, { status: 'Ditolak', note: 'Minta penawaran pembanding dari vendor lain' }),
  ev(11, 23 * 60, 'Galih Saputro', 'update', 'Master data', HELM, { name: 'Helm pengaman', category: 'Alat keselamatan', unit: 'Pcs', price: 89000, minStock: 20 }, { name: 'Helm keselamatan', category: 'Alat keselamatan', unit: 'Pcs', price: 95000, minStock: 25 }),
  ev(12, 24 * 60 + 40, 'Rizky Maulana', 'update', 'Pesanan pembelian', { id: 'PO-2026-000790', label: 'Toner dan perlengkapan cetak' }, { vendor: 'PT Sumber Contoh Makmur', delivery: '10 Des 2026', amount: 8120000 }, { vendor: 'PT Cahaya Contoh Elektrik', delivery: '12 Des 2026', amount: 7890000 }, 'Vendor lain memberi harga lebih rendah'),
  ev(13, 26 * 60, 'Fajar Nugroho', 'login', 'Sistem', { id: 'Sesi', label: 'Gagal masuk' }, null, null, 'Kata sandi salah (percobaan ke-2)'),
  ev(14, 27 * 60, 'Hana Puspita', 'create', 'Pengguna & hak akses', { id: 'U-015', label: 'Yoga Ramadhan' }, null, { role: 'Staf Pembelian', department: 'IT', email: 'yoga.ramadhan@contoh.example' }, 'Undangan dikirim lewat email'),
  ev(15, 29 * 60, 'Galih Saputro', 'update', 'Master data', TONER, { name: 'Toner printer laser', category: 'Elektronik', unit: 'Pcs', price: 640000, minStock: 5, active: true }, { name: 'Toner printer laser', category: 'Elektronik', unit: 'Pcs', price: 655000, minStock: 5, active: true }),
  ev(16, 46 * 60, 'Teguh Wibowo', 'delete', 'Master data', { id: 'BRG-0998', label: 'Barang contoh salah input' }, { name: 'Barang contoh salah input', category: 'ATK', unit: 'Pcs', price: 1000 }, null, 'Terdaftar dobel'),
  ev(17, 48 * 60, 'Arief Kurniawan', 'approve', 'Pesanan pembelian', { id: 'PO-2026-000781', label: 'Suku cadang mesin potong' }, { status: 'Diajukan' }, { status: 'Disetujui' }),
  ev(18, 50 * 60, 'Nadia Rahmawati', 'update', 'Permintaan pembelian', { id: 'PR-2026-0419', label: 'Kain majun dan lakban' }, { title: 'Kain majun', amount: 900000, note: '' }, { title: 'Kain majun dan lakban', amount: 1275000, note: 'Ditambah lakban 30 pcs' }),
  ev(19, 52 * 60, 'Galih Saputro', 'create', 'Master data', { id: 'BRG-1026', label: 'Stop kontak 4 lubang' }, null, { name: 'Stop kontak 4 lubang', category: 'Elektronik', unit: 'Pcs', price: 76000, minStock: 10, active: true }),
  ev(20, 70 * 60, 'Galih Saputro', 'create', 'Master data', TONER, null, { name: 'Toner printer laser', category: 'Elektronik', unit: 'Pcs', price: 640000, minStock: 5, active: true }),
  ev(21, 72 * 60, 'Lestari Ayu', 'export', 'Hutang usaha', { id: 'AP-AGING', label: 'Umur hutang per vendor' }, null, null, 'Diekspor ke Excel (.xlsx)'),
  ev(22, 74 * 60, 'Hana Puspita', 'permission', 'Pengguna & hak akses', { id: 'Manajer', label: 'Peran Manajer' }, { permissions: 'Laporan: lihat' }, { permissions: 'Laporan: lihat\nHutang usaha: lihat, setujui' }),
];
