/** Indonesian texts and sample schedule events for the Calendar demos (dates in the current month). */
export const ID_LOCALE = {
  today: 'Hari ini',
  month: 'Bulan',
  year: 'Tahun',
  prevMonth: 'Bulan sebelumnya',
  nextMonth: 'Bulan berikutnya',
  prevYear: 'Tahun sebelumnya',
  nextYear: 'Tahun berikutnya',
  months: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  weekdays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
  weekdaysNarrow: ['M', 'S', 'S', 'R', 'K', 'J', 'S'],
  weekdaysLong: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  weekStart: 1,
  more: (n) => `+${n} lainnya`,
  events: (n) => `${n} agenda`,
  dayEvents: (date) => `Agenda ${date}`,
  loading: 'Memuat agenda…',
  noEvents: 'Tidak ada agenda bulan ini.',
};

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD' for a day of the current month. */
export const day = (d) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(d)}`;

export const EVENTS = [
  { date: day(2), title: 'Kirim: PO-2412-018 Laptop', color: 'primary' },
  { date: day(3), title: 'Cuti: Budi (approver)', color: 'default' },
  { date: day(5), title: 'Jatuh tempo INV-7781', color: 'danger' },
  { date: day(9), title: 'Kirim: PO-2412-021 Helm safety', color: 'primary' },
  { date: day(9), title: 'GR gudang Bekasi', color: 'success' },
  { date: day(12), title: 'Rapat evaluasi vendor', color: 'info' },
  { date: day(15), title: 'Kirim: PO-2412-030 Printer', color: 'primary' },
  { date: day(15), title: 'Jatuh tempo INV-7802', color: 'danger' },
  { date: day(15), title: 'Cuti: Sari (approver)', color: 'default' },
  { date: day(15), title: 'Batas PR bulan ini', color: 'warning' },
  { date: day(15), title: 'GR gudang Jakarta', color: 'success' },
  { date: day(20), title: 'Kirim: PO-2412-044 ATK', color: 'primary' },
  { date: day(25), title: 'Tutup buku', color: 'warning' },
  { date: day(28), title: 'Jatuh tempo INV-7850', color: 'danger' },
];
