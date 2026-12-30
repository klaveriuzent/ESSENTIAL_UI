// Sample HR data shared by the HR page templates (always the same; "today" is NOW below).
export { NOW, SLA_ID, formatDate } from '../templates-shared/_data.js';
export { formatDateTime } from '../templates-common-shared/_data.js';
import { NOW } from '../templates-shared/_data.js';

const DAY = 864e5;
const HOUR = 36e5;

/** Today as 'YYYY-MM-DD'. */
export const TODAY = new Date(NOW).toISOString().slice(0, 10);

export const DEPARTMENTS = ['Operasional', 'Keuangan', 'SDM', 'IT', 'Pemasaran', 'Penjualan', 'Gudang'];
export const LOCATIONS = ['Kantor Pusat', 'Cabang Jakarta', 'Cabang Surabaya'];

/** National holidays and collective leave ("cuti bersama") in the sample period: not counted as leave days. */
export const HOLIDAYS = { '2026-12-24': 'Cuti bersama Natal', '2026-12-25': 'Hari Raya Natal', '2027-01-01': 'Tahun Baru' };

/** Collective leave: the company closes for everyone. Company policy, said wherever such a day is shown. */
export const COLLECTIVE_LEAVE = ['2026-12-24'];
export const COLLECTIVE_LEAVE_NOTE = 'Cuti bersama tidak memotong saldo cuti tahunan.';

/** Leave types: color (Tag and Calendar; unpaid leave is purple so it never looks like an undecided grey request; sick leave is teal, as a warning color would read as a problem), whether the annual balance is used, whether a doctor's note is needed, and noticeDays (filed at least that many days ahead). */
export const LEAVE_TYPES = {
  Tahunan: { color: 'primary', balance: true, note: 'Memotong saldo cuti tahunan (12 hari per tahun).' },
  Sakit: { color: '#0f766e', balance: false, attachment: true, note: 'Wajib surat dokter bila lebih dari 1 hari kerja.' },
  'Alasan penting': { color: 'info', balance: false, max: 3, note: 'Pernikahan, kelahiran anak, atau keluarga berduka; maks. 3 hari.' },
  Melahirkan: { color: 'success', balance: false, max: 65, noticeDays: 30, note: 'Hingga 3 bulan sesuai ketentuan; ajukan paling lambat 30 hari sebelumnya.' },
  'Tanpa upah': { color: '#7c3aed', balance: false, note: 'Gaji dipotong sesuai jumlah hari kerja.' },
};
export const LEAVE_TYPE_OPTIONS = Object.keys(LEAVE_TYPES).map((t) => ({ label: `Cuti ${t.toLowerCase()}`, value: t }));
export const ANNUAL_QUOTA = 12;

export const STATUSES = { Menunggu: 'processing', Disetujui: 'success', Ditolak: 'error', Dibatalkan: 'default' };

export const EMPLOYEES = [
  { id: 'K-0112', name: 'Rina Kartika', department: 'Keuangan', position: 'Staf Akuntansi', location: 'Kantor Pusat', used: 4 },
  { id: 'K-0087', name: 'Bayu Saputra', department: 'Operasional', position: 'Koordinator Operasional', location: 'Cabang Jakarta', used: 5 },
  { id: 'K-0143', name: 'Nadia Putri', department: 'Pemasaran', position: 'Staf Pemasaran Digital', location: 'Kantor Pusat', used: 6 },
  { id: 'K-0056', name: 'Fajar Nugroho', department: 'IT', position: 'Pengembang Aplikasi', location: 'Kantor Pusat', used: 10 },
  { id: 'K-0171', name: 'Dewi Anggraini', department: 'Penjualan', position: 'Account Executive', location: 'Cabang Surabaya', used: 3 },
  { id: 'K-0034', name: 'Hendra Wijaya', department: 'Gudang', position: 'Kepala Gudang', location: 'Cabang Surabaya', used: 7 },
  { id: 'K-0129', name: 'Siti Rahmawati', department: 'SDM', position: 'Staf Rekrutmen', location: 'Kantor Pusat', used: 2 },
  { id: 'K-0098', name: 'Yoga Pratama', department: 'Penjualan', position: 'Sales Supervisor', location: 'Cabang Jakarta', used: 11 },
  { id: 'K-0152', name: 'Lestari Handayani', department: 'Keuangan', position: 'Staf Pajak', location: 'Kantor Pusat', used: 5 },
  { id: 'K-0064', name: 'Arif Setiawan', department: 'Operasional', position: 'Staf Layanan Pelanggan', location: 'Cabang Surabaya', used: 8 },
  { id: 'K-0187', name: 'Putri Maharani', department: 'Pemasaran', position: 'Desainer Grafis', location: 'Kantor Pusat', used: 1 },
  { id: 'K-0045', name: 'Galih Ramadhan', department: 'IT', position: 'Administrator Jaringan', location: 'Cabang Jakarta', used: 6 },
  { id: 'K-0136', name: 'Indah Permata', department: 'Gudang', position: 'Staf Persediaan', location: 'Cabang Jakarta', used: 4 },
  { id: 'K-0078', name: 'Rizky Hidayat', department: 'SDM', position: 'Staf Penggajian', location: 'Kantor Pusat', used: 9 },
];
export const employeeOf = (name) => EMPLOYEES.find((e) => e.name === name);
/** Days left this year, counting only leave already taken (see annualBalance for the days that can still be asked for). */
export const balanceOf = (name) => ANNUAL_QUOTA - (employeeOf(name)?.used ?? 0);

// ---- dates ('YYYY-MM-DD', computed in UTC so the time zone never shifts a day) ----

const parse = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const iso = (t) => new Date(t).toISOString().slice(0, 10);
/** The date `n` days after `date`. */
export const addDays = (date, n) => iso(parse(date) + n * DAY);
/** True for a working day: Monday to Friday and not a holiday. */
export const isWorkingDay = (date) => {
  const wd = new Date(parse(date)).getUTCDay();
  return wd !== 0 && wd !== 6 && !HOLIDAYS[date];
};
/** Every date from start to end, both included. */
export const datesBetween = (start, end) => {
  const out = [];
  for (let t = parse(start); t <= parse(end); t += DAY) out.push(iso(t));
  return out;
};
/** Working days between start and end, both included. */
export const workingDays = (start, end) => (start && end ? datesBetween(start, end).filter(isWorkingDay).length : 0);

/** Working days per year, as every year has its own annual leave: { 2026: 4, 2027: 1 }. */
export const daysByYear = (start, end) => {
  const out = {};
  for (const d of datesBetween(start, end)) out[d.slice(0, 4)] = (out[d.slice(0, 4)] ?? 0) + (isWorkingDay(d) ? 1 : 0);
  return out;
};

/** Working days an approver has to decide. */
export const DECISION_DAYS = 2;
/** The same time of day `n` working days after the time `t`: weekends and holidays do not count. */
const afterWorkingDays = (t, n) => {
  const first = iso(t + 7 * HOUR); // the date in WIB
  let calendarDays = 0;
  for (let left = n; left > 0; ) {
    calendarDays += 1;
    if (isWorkingDay(addDays(first, calendarDays))) left -= 1;
  }
  return t + calendarDays * DAY;
};

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const dm = (date) => `${+date.slice(8, 10)} ${MONTHS_SHORT[+date.slice(5, 7) - 1]}`;
/** "7–9 Des 2026", or "30 Des 2026 – 2 Jan 2027" across years. */
export const formatRange = (start, end) => {
  if (start === end) return `${dm(start)} ${start.slice(0, 4)}`;
  if (start.slice(0, 4) !== end.slice(0, 4)) return `${dm(start)} ${start.slice(0, 4)} – ${dm(end)} ${end.slice(0, 4)}`;
  if (start.slice(0, 7) === end.slice(0, 7)) return `${+start.slice(8, 10)}–${dm(end)} ${end.slice(0, 4)}`;
  return `${dm(start)} – ${dm(end)} ${end.slice(0, 4)}`;
};

// ---- leave requests ----

const REASONS = {
  Tahunan: ['Liburan keluarga akhir tahun', 'Acara keluarga di luar kota', 'Mengurus dokumen pribadi', 'Istirahat setelah tutup buku'],
  Sakit: ['Demam dan flu, istirahat sesuai saran dokter', 'Kontrol pascaoperasi kecil'],
  'Alasan penting': ['Pernikahan adik kandung', 'Keluarga berduka'],
  Melahirkan: ['Persiapan dan pemulihan persalinan'],
  'Tanpa upah': ['Urusan keluarga yang mendesak'],
};
// [employee index, type, start offset from today (days), calendar length, status]
const PLAN = [
  [1, 'Tahunan', 3, 5, 'Menunggu'],
  [2, 'Sakit', 0, 2, 'Menunggu'],
  [3, 'Tahunan', 17, 9, 'Menunggu'],
  [4, 'Alasan penting', 6, 2, 'Menunggu'],
  [5, 'Tahunan', 10, 3, 'Menunggu'],
  [7, 'Tahunan', 21, 14, 'Menunggu'],
  [9, 'Tanpa upah', 11, 1, 'Menunggu'],
  [11, 'Sakit', 0, 1, 'Menunggu'],
  [12, 'Tahunan', 4, 1, 'Menunggu'],
  [0, 'Tahunan', 18, 5, 'Disetujui'],
  [6, 'Tahunan', -1, 3, 'Disetujui'],
  [8, 'Melahirkan', -20, 90, 'Disetujui'],
  [10, 'Sakit', -1, 2, 'Disetujui'],
  [13, 'Tahunan', 7, 4, 'Disetujui'],
  [2, 'Tahunan', 17, 3, 'Disetujui'],
  [4, 'Tahunan', 20, 7, 'Disetujui'],
  [1, 'Alasan penting', -9, 2, 'Disetujui'],
  [3, 'Sakit', -15, 1, 'Disetujui'],
  [9, 'Tahunan', 0, 1, 'Disetujui'],
  [5, 'Tahunan', 24, 5, 'Ditolak'],
  [7, 'Tahunan', 3, 2, 'Ditolak'],
  [11, 'Tahunan', 13, 4, 'Dibatalkan'],
  [12, 'Tahunan', -8, 2, 'Disetujui'],
  [0, 'Sakit', -30, 1, 'Disetujui'],
  [2, 'Tahunan', 31, 3, 'Menunggu'],
];

const leaveOf = (emp, type, offset, length, status, i, delegate) => {
  const start = addDays(TODAY, offset);
  const end = addDays(start, length - 1);
  const submitted = NOW - (((i * 7) % 5) + 1) * 11 * HOUR;
  const number = `CT-2026-${String(318 - i).padStart(4, '0')}`;
  return {
    key: number,
    number,
    employee: emp.name,
    department: emp.department,
    position: emp.position,
    type,
    start,
    end,
    days: workingDays(start, end),
    balance: ANNUAL_QUOTA - emp.used,
    delegate,
    reason: REASONS[type][i % REASONS[type].length],
    submitted,
    deadline: afterWorkingDays(submitted, DECISION_DAYS),
    status,
  };
};

export const LEAVES = PLAN.map(([e, type, offset, length, status], i) => leaveOf(EMPLOYEES[e], type, offset, length, status, i, EMPLOYEES[(e + 5) % EMPLOYEES.length].name));

/** The signed-in HR manager who decides the requests on the leave list (not one of EMPLOYEES, so never in LEAVES). */
export const HR_SELF = { name: 'Ratna Susanti', department: 'SDM', position: 'Manajer SDM', used: 3 };
/** The HR manager's own requests ("Pengajuan saya"); someone else decides them. */
export const MY_LEAVES = [
  leaveOf(HR_SELF, 'Tahunan', 10, 3, 'Menunggu', 30, 'Siti Rahmawati'),
  leaveOf(HR_SELF, 'Tahunan', 38, 5, 'Disetujui', 31, 'Rizky Hidayat'),
  leaveOf(HR_SELF, 'Sakit', -25, 1, 'Disetujui', 32, 'Siti Rahmawati'),
];

/** Number of requests still waiting for a decision. */
export const pendingCount = (leaves = LEAVES) => leaves.filter((l) => l.status === 'Menunggu').length;

/** True when the leave covers at least one day from `from` to `to` ('YYYY-MM-DD', both included). */
export const overlapsPeriod = (leave, from, to) => leave.start <= to && leave.end >= from;

/** Other people of the same department on approved or waiting leave on one of this leave's working days. */
export const teamOverlap = (leaves, leave) => {
  const days = datesBetween(leave.start, leave.end).filter(isWorkingDay);
  return leaves.filter(
    (o) =>
      o.key !== leave.key &&
      o.employee !== leave.employee &&
      o.department === leave.department &&
      (o.status === 'Disetujui' || o.status === 'Menunggu') &&
      days.some((d) => o.start <= d && o.end >= d)
  );
};

/** The approved or waiting leave of this person on one of the working days from start to end, if any. */
export const leaveDuring = (leaves, name, start, end) => {
  const days = datesBetween(start, end).filter(isWorkingDay);
  return leaves.find((o) => o.employee === name && (o.status === 'Disetujui' || o.status === 'Menunggu') && days.some((d) => o.start <= d && o.end >= d));
};

/**
 * One person's annual leave in one year: the quota, the days taken, the days other requests hold (waiting, or approved
 * but not taken yet), and what is left. `except` leaves one request out, to see the balance without it.
 */
export const annualBalance = (name, year = TODAY.slice(0, 4), leaves = LEAVES, except) => {
  const used = String(year) === TODAY.slice(0, 4) ? (employeeOf(name)?.used ?? 0) : 0;
  const booked = leaves
    .filter((o) => o.key !== except && o.employee === name && LEAVE_TYPES[o.type].balance && (o.status === 'Menunggu' || o.status === 'Disetujui') && o.start >= TODAY)
    .reduce((sum, o) => sum + (daysByYear(o.start, o.end)[year] ?? 0), 0);
  return { year: String(year), quota: ANNUAL_QUOTA, used, booked, left: ANNUAL_QUOTA - used - booked };
};

/** What a request does to the balance, per year it takes days from: [{ year, booked, left, after }]; [] for other leave types. */
export const balanceEffect = (leaves, leave) =>
  LEAVE_TYPES[leave.type].balance
    ? Object.entries(daysByYear(leave.start, leave.end))
        .filter(([, days]) => days > 0)
        .map(([year, days]) => {
          const { booked, left } = annualBalance(leave.employee, year, leaves, leave.key);
          return { year, booked, left, after: left - days };
        })
    : [];
/** Annual leave that would take the balance of a year below zero cannot be approved. */
export const isShort = (leaves, leave) => balanceEffect(leaves, leave).some((b) => b.after < 0);

/** Approval chains for leave: by leave type (type) and number of working days (amount). */
export const LEAVE_MATRIX = {
  rules: [
    {
      key: 'default',
      label: 'Cuti umum',
      match: {},
      bands: [
        { key: 'short', from: 0, to: 3, steps: [{ title: 'Atasan langsung', approvers: [{ name: 'Dimas Aditya', description: 'Supervisor Akuntansi' }] }] },
        {
          key: 'mid',
          from: 3,
          to: 10,
          steps: [
            { title: 'Atasan langsung', approvers: [{ name: 'Dimas Aditya', description: 'Supervisor Akuntansi' }] },
            { title: 'Kepala departemen', approvers: [{ name: 'Wulan Sari', description: 'Kepala Departemen Keuangan' }] },
          ],
        },
        {
          key: 'long',
          from: 10,
          to: null,
          steps: [
            { title: 'Atasan langsung', approvers: [{ name: 'Dimas Aditya', description: 'Supervisor Akuntansi' }] },
            { title: 'Kepala departemen', approvers: [{ name: 'Wulan Sari', description: 'Kepala Departemen Keuangan' }] },
            { title: 'SDM', approvers: [{ name: 'Siti Rahmawati' }, { name: 'Rizky Hidayat' }], mode: 'any' },
          ],
        },
      ],
    },
    {
      key: 'special',
      label: 'Cuti khusus',
      match: { type: ['Melahirkan', 'Tanpa upah'] },
      bands: [
        {
          key: 'all',
          from: 0,
          to: null,
          steps: [
            { title: 'Atasan langsung', approvers: [{ name: 'Dimas Aditya', description: 'Supervisor Akuntansi' }] },
            { title: 'SDM', approvers: [{ name: 'Siti Rahmawati' }, { name: 'Rizky Hidayat' }], mode: 'any' },
          ],
        },
      ],
    },
  ],
};

// ---- dashboard ----

export const HEADCOUNT_BY_DEPT = [
  { department: 'Operasional', count: 46 },
  { department: 'Penjualan', count: 38 },
  { department: 'Gudang', count: 27 },
  { department: 'Pemasaran', count: 18 },
  { department: 'Keuangan', count: 16 },
  { department: 'IT', count: 14 },
  { department: 'SDM', count: 9 },
];
export const HEADCOUNT = HEADCOUNT_BY_DEPT.reduce((s, d) => s + d.count, 0);
/** The headcount a month earlier (4 Nov 2026). */
export const HEADCOUNT_LAST_MONTH = 165;

/** "5–9 Okt" or "30 Nov–4 Des": Monday to Friday of the week that starts on `monday`. */
const weekLabel = (monday) => {
  const friday = addDays(monday, 4);
  return monday.slice(5, 7) === friday.slice(5, 7) ? `${+monday.slice(8, 10)}–${dm(friday)}` : `${dm(monday)}–${dm(friday)}`;
};
const THIS_MONDAY = addDays(TODAY, -((new Date(parse(TODAY)).getUTCDay() + 6) % 7));
/** The week that is still running, without the mark it has in the charts. */
export const RUNNING_WEEK = weekLabel(THIS_MONDAY);
// nine weeks up to this one; the running week has a * (the chart says what it means)
const WEEKS = Array.from({ length: 9 }, (_, i) => (i === 8 ? `${RUNNING_WEEK}*` : weekLabel(addDays(THIS_MONDAY, (i - 8) * 7))));
const RATES = {
  'Kantor Pusat': [96.2, 95.8, 96.9, 95.1, 96.4, 97.0, 96.6, 95.9, 96.8],
  'Cabang Jakarta': [94.1, 93.6, 95.0, 94.4, 93.2, 94.8, 95.3, 94.0, 95.6],
  'Cabang Surabaya': [92.8, 93.9, 92.5, 94.2, 93.7, 92.9, 94.6, 93.3, 94.1],
};
/** Attendance rate (%) per week and location, with the absence rate (100 - rate) for the chart. */
export const ATTENDANCE_BY_WEEK = WEEKS.flatMap((week, i) =>
  LOCATIONS.map((location) => ({ week, location, rate: RATES[location][i], absence: Math.round((100 - RATES[location][i]) * 10) / 10 }))
);
/** Today's check-ins: present on time, late, on leave, absent without notice, remote. */
export const ATTENDANCE_TODAY = { onTime: 133, late: 9, leave: 4, absent: 2, remote: 20 };
// the last day is today: equals ATTENDANCE_TODAY's rate (present / HEADCOUNT)
export const DAILY_ATTENDANCE = [95.2, 96.1, 94.8, 95.7, 96.3, 95.9, 96.8, 96.2, 95.4, 96.5, 96.9, 96.4];
