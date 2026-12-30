// Sample IT helpdesk and room booking data shared by the IT & GA page templates (always the same).
export { NOW, SLA_ID, formatDate } from '../templates-shared/_data.js';
import { NOW } from '../templates-shared/_data.js';

export const HOUR = 36e5;
const MIN = 6e4;
/** 'YYYY-MM-DD' of a moment, on the calendar of the office (WIB). */
export const dayOf = (t) => new Date(t + 7 * HOUR).toISOString().slice(0, 10);

export const ME = 'Dimas Prakoso';
export const DEPARTMENTS = ['Operasional', 'Keuangan', 'SDM', 'IT', 'Pemasaran', 'Penjualan'];
export const LOCATIONS = ['Kantor Pusat', 'Cabang Jakarta', 'Cabang Surabaya'];
export const CATEGORIES = ['Perangkat keras', 'Jaringan', 'Akun & akses', 'Aplikasi', 'Printer', 'Fasilitas'];

/** Priority → Tag color, time to resolve in hours (the SLA), and what it means for the person reporting. */
export const PRIORITIES = {
  Kritis: { color: 'error', hours: 4, meaning: 'Pekerjaan banyak orang berhenti, mis. jaringan kantor mati' },
  Tinggi: { color: 'warning', hours: 8, meaning: 'Pekerjaan Anda berhenti dan tidak ada cara lain' },
  Sedang: { color: 'processing', hours: 24, meaning: 'Pekerjaan terganggu, tetapi masih bisa jalan' },
  Rendah: { color: 'default', hours: 72, meaning: 'Permintaan atau gangguan kecil' },
};
/** One line that explains the SLA in plain words. */
export const SLA_HINT = `Batas waktu selesai (SLA) dihitung sejak tiket dibuat: ${Object.entries(PRIORITIES)
  .map(([name, p]) => `${name} ${p.hours} jam`)
  .join(', ')}.`;
// Ditutup: resolved and confirmed by the requester (the detail page closes a ticket after the rating)
export const TICKET_STATUSES = { Baru: 'processing', Dikerjakan: 'warning', 'Menunggu pengguna': 'default', Selesai: 'success', Ditutup: 'default' };
/** Statuses that need no more work. */
export const DONE_STATUSES = ['Selesai', 'Ditutup'];

export const TECHNICIANS = ['Dimas Prakoso', 'Yusuf Hidayat', 'Lina Marlina', 'Fajar Nugroho'];
const REQUESTERS = [
  ['Budi Santoso', 'Operasional'],
  ['Sari Dewi', 'Keuangan'],
  ['Andi Pratama', 'Penjualan'],
  ['Dewi Lestari', 'SDM'],
  ['Rudi Hartono', 'Pemasaran'],
  ['Maya Sari', 'Keuangan'],
  ['Agus Salim', 'Operasional'],
  ['Nina Kusuma', 'Penjualan'],
  ['Hendra Wijaya', 'Pemasaran'],
];
const SUBJECTS = [
  ['Tidak bisa login ke aplikasi email', 'Akun & akses'],
  ['VPN kantor putus-putus saat kerja dari rumah', 'Jaringan'],
  ['Printer lantai 2 macet kertas', 'Printer'],
  ['Laptop kantor #024 lambat saat dinyalakan', 'Perangkat keras'],
  ['Minta akses folder bersama tim Keuangan', 'Akun & akses'],
  ['Wi-Fi ruang rapat B tidak terdeteksi', 'Jaringan'],
  ['Aplikasi absensi error saat simpan data', 'Aplikasi'],
  ['AC ruang server berbunyi keras', 'Fasilitas'],
  ['Monitor kedua tidak tampil', 'Perangkat keras'],
  ['Reset kata sandi akun karyawan baru', 'Akun & akses'],
  ['Hasil cetak printer lantai 3 bergaris', 'Printer'],
  ['Pasang aplikasi pengolah dokumen di PC kasir', 'Aplikasi'],
  ['Proyektor 2 tidak menampilkan gambar', 'Perangkat keras'],
  ['Lampu ruang arsip berkedip', 'Fasilitas'],
];
// the sample tickets use the first four statuses only
const STATUS_LIST = ['Baru', 'Dikerjakan', 'Menunggu pengguna', 'Selesai'];
const PRIORITY_LIST = Object.keys(PRIORITIES);

// TK-2612-0507 is the ticket shown on the ticket detail page; keep both the same
const DETAIL_TICKET = {
  title: 'Laptop kantor #024 lambat dan sering mati sendiri',
  category: 'Perangkat keras',
  requester: 'Sari Dewi',
  department: 'Keuangan',
  location: 'Kantor Pusat',
  priority: 'Tinggi',
  status: 'Dikerjakan',
  assignee: 'Dimas Prakoso',
  created: NOW - 110 * MIN,
};

const GENERATED = Array.from({ length: 34 }, (_, i) => {
  const n = 512 - i;
  const [title, category] = SUBJECTS[i % SUBJECTS.length];
  const [requester, department] = REQUESTERS[(i * 4) % REQUESTERS.length];
  const priority = PRIORITY_LIST[(i * 3 + (i > 6 ? 2 : 0)) % PRIORITY_LIST.length];
  const status = i < 5 ? 'Baru' : STATUS_LIST[(i * 7) % STATUS_LIST.length];
  const sla = PRIORITIES[priority].hours * HOUR;
  // created between a few minutes and about four days ago; the share of SLA used varies per ticket
  const created = NOW - ((i * 37) % 23) * (sla / 18) - (i % 5) * 7 * MIN - 12 * MIN;
  const deadline = created + sla;
  const assignee = status === 'Baru' ? (i % 3 === 0 ? TECHNICIANS[i % TECHNICIANS.length] : null) : TECHNICIANS[(i * 5) % TECHNICIANS.length];
  return {
    key: `TK-2612-${String(n).padStart(4, '0')}`,
    number: `TK-2612-${String(n).padStart(4, '0')}`,
    title,
    category,
    requester,
    department,
    location: LOCATIONS[(i * 2) % LOCATIONS.length],
    priority,
    status,
    assignee,
    created,
    date: dayOf(created),
    deadline,
    doneAt: status === 'Selesai' ? Math.min(created + sla * (0.35 + ((i * 13) % 9) / 10), NOW - (i % 4) * 10 * MIN - 5 * MIN) : undefined,
  };
});

export const TICKETS = GENERATED.map((t) =>
  t.key === 'TK-2612-0507'
    ? { ...t, ...DETAIL_TICKET, date: dayOf(DETAIL_TICKET.created), deadline: DETAIL_TICKET.created + PRIORITIES[DETAIL_TICKET.priority].hours * HOUR, doneAt: undefined }
    : t
);

/** How many tickets are new (the menu badge). */
export const NEW_TICKETS = TICKETS.filter((t) => t.status === 'Baru').length;
/** The open ticket that is most urgent and already past its SLA (for the notification). */
export const OVERDUE_TICKET = TICKETS.filter((t) => !DONE_STATUSES.includes(t.status) && t.deadline < NOW).sort(
  (a, b) => PRIORITY_LIST.indexOf(a.priority) - PRIORITY_LIST.indexOf(b.priority) || a.deadline - b.deadline
)[0];
/** URL hash of a ticket, e.g. #tiket/TK-2612-0507 (the ticket list page opens it). */
export const TICKET_HASH = '#tiket/';

/** "09:00" (stored, compared) → "09.00" (written, as Indonesian writes the time). */
export const clockText = (hhmm) => hhmm.replace(':', '.');

/* ---------- meeting rooms and equipment (GA) ---------- */

export const RESOURCES = [
  { key: 'r-a', type: 'room', name: 'Ruang Rapat A', where: 'Kantor Pusat · Lt. 3', capacity: 8, facilities: ['Layar TV', 'Papan tulis'] },
  { key: 'r-b', type: 'room', name: 'Ruang Rapat B', where: 'Kantor Pusat · Lt. 3', capacity: 12, facilities: ['Proyektor', 'Video conference'] },
  { key: 'r-c', type: 'room', name: 'Ruang Rapat Besar', where: 'Kantor Pusat · Lt. 5', capacity: 30, facilities: ['Proyektor', 'Sound system', 'Video conference'] },
  { key: 'r-d', type: 'room', name: 'Ruang Diskusi Kecil', where: 'Kantor Pusat · Lt. 2', capacity: 4, facilities: ['Layar TV'] },
  { key: 'r-e', type: 'room', name: 'Ruang Rapat Jakarta', where: 'Cabang Jakarta · Lt. 1', capacity: 10, facilities: ['Proyektor', 'Papan tulis'] },
  { key: 'e-1', type: 'equipment', name: 'Proyektor 2', where: 'Lemari Bagian Umum · Lt. 3', capacity: null, facilities: ['Kabel HDMI'] },
  { key: 'e-2', type: 'equipment', name: 'Laptop pinjam #03', where: 'Meja IT · Lt. 2', capacity: null, facilities: ['Charger'] },
  { key: 'e-3', type: 'equipment', name: 'Kamera konferensi', where: 'Lemari Bagian Umum · Lt. 3', capacity: null, facilities: ['Tripod'] },
];

/** Monday of the week of NOW (Friday 4 Dec 2026), as 'YYYY-MM-DD'. */
export const WEEK_START = '2026-11-30';
export const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const TODAY = '2026-12-04';

// [resource, day offset from WEEK_START, start, end, title, organizer, attendees]
const RAW_BOOKINGS = [
  ['r-a', 0, '09:00', '10:30', 'Rapat mingguan Operasional', 'Budi Santoso', 6],
  ['r-b', 0, '13:00', '15:00', 'Review anggaran 2027', 'Sari Dewi', 10],
  ['r-c', 1, '08:30', '12:00', 'Pelatihan karyawan baru', 'Dewi Lestari', 24],
  ['r-a', 1, '14:00', '15:00', 'Wawancara kandidat', 'Dewi Lestari', 3],
  ['r-d', 2, '10:00', '11:00', 'Sinkronisasi tim IT', 'Dimas Prakoso', 4],
  ['r-b', 2, '09:00', '11:30', 'Presentasi kampanye Q1', 'Rudi Hartono', 9],
  ['e-1', 2, '09:00', '11:30', 'Presentasi kampanye Q1', 'Rudi Hartono', 0],
  ['r-e', 3, '13:00', '16:00', 'Kunjungan pelanggan', 'Andi Pratama', 7],
  ['r-a', 4, '09:00', '10:00', 'Stand-up Penjualan', 'Nina Kusuma', 6],
  ['r-b', 4, '10:00', '12:00', 'Rapat vendor kebersihan', 'Agus Salim', 5],
  ['r-c', 4, '13:00', '17:00', 'Town hall Desember', 'Hendra Wijaya', 28],
  ['e-3', 4, '13:00', '17:00', 'Town hall Desember', 'Hendra Wijaya', 0],
  ['r-d', 4, '15:00', '16:00', 'Evaluasi helpdesk', 'Dimas Prakoso', 3],
  ['e-2', 4, '08:00', '17:00', 'Laptop cadangan untuk tamu', 'Maya Sari', 0],
  ['r-a', 7, '09:00', '10:30', 'Rapat mingguan Operasional', 'Budi Santoso', 6],
  ['r-b', 7, '13:00', '14:30', 'Tutup buku November', 'Maya Sari', 8],
  ['r-c', 8, '09:00', '12:00', 'Workshop keamanan informasi', 'Dimas Prakoso', 20],
  ['e-1', 8, '09:00', '12:00', 'Workshop keamanan informasi', 'Dimas Prakoso', 0],
  ['r-a', 9, '10:00', '11:00', 'Penilaian kinerja tim', 'Dewi Lestari', 4],
  ['r-e', 9, '13:30', '15:00', 'Rapat cabang Jakarta', 'Andi Pratama', 9],
  ['r-d', 10, '14:00', '15:00', 'Uji coba VPN baru', 'Dimas Prakoso', 3],
  ['r-b', 11, '09:00', '10:00', 'Briefing promo akhir tahun', 'Rudi Hartono', 11],
];
export const BOOKINGS = RAW_BOOKINGS.map(([resource, day, start, end, title, organizer, attendees], i) => ({
  key: `BK-${String(301 + i)}`,
  resource,
  date: addDays(WEEK_START, day),
  start,
  end,
  title,
  organizer,
  attendees,
  needs: i % 3 === 0 ? ['Konsumsi'] : [],
}));

export const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
/** Bookings of the same resource and day whose time overlaps [start, end). */
export const conflictsOf = (list, { resource, date, start, end, key }) =>
  list.filter((b) => b.key !== key && b.resource === resource && b.date === date && toMinutes(b.start) < toMinutes(end) && toMinutes(start) < toMinutes(b.end));

export const dayLabel = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { ...opts, timeZone: 'UTC' });
