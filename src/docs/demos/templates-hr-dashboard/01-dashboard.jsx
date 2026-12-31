/**
 * title: Dashboard SDM
 * title.en: HR dashboard
 * description: Halaman dashboard SDM siap salin: waktu data dengan tombol muat ulang, empat kotak KPI (jumlah karyawan, kehadiran hari ini dengan pembanding yang dihitung dari garis kecilnya, karyawan cuti hari ini, pengajuan yang menunggu keputusan) yang masing-masing membuka daftarnya, antrean pengajuan cuti yang paling dekat batas waktu tepat di bawahnya (setujui, tolak dengan alasan, atau buka per baris), Calendar berisi jadwal cuti tim (nama dan jenis tertulis di setiap baris, di HP menjadi daftar per tanggal), siapa yang cuti hari ini, rincian kehadiran hari ini, tingkat kehadiran per lokasi (Line dengan pilihan periode), dan jumlah karyawan per departemen (Bar). Jenis cuti seperti sakit dan melahirkan hanya terlihat oleh tim SDM; atasan cukup melihat "Cuti". Keadaan memuat, gagal per kartu, dan kosong serta peran pengguna bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy HR dashboard: the data time with a reload button, four KPI tiles (headcount, attendance today with a comparison computed from its sparkline, employees on leave today, requests waiting for a decision) that each open their list, the leave queue closest to its deadline right below them (approve, reject with a reason, or open per row), a Calendar with the team's leave (name and type written on every line, a list per date on phones), who is on leave today, today's attendance breakdown, the attendance rate per location (Line with a period choice), and headcount per department (Bar). Leave types such as sick and maternity leave are only shown to the HR team; managers just see "Leave". The loading, per-card failure and empty states and the user role can be tried from the preview bar.
 * iframe: 1400
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Bar,
  Button,
  Calendar,
  CalendarClockIcon,
  CalendarOffIcon,
  Card,
  CheckIcon,
  Col,
  Line,
  Progress,
  ReasonModal,
  RotateCcwIcon,
  Row,
  Segmented,
  SlaBadge,
  Statistic,
  Table,
  Tag,
  Tiny,
  UserCheckIcon,
  UsersIcon,
  XIcon,
  initialsOf,
  message,
} from '@/components';
import { HrShell } from '../templates-hr-shared/_menu.jsx';
import {
  ATTENDANCE_BY_WEEK,
  ATTENDANCE_TODAY,
  DAILY_ATTENDANCE,
  DECISION_DAYS,
  HEADCOUNT,
  HEADCOUNT_BY_DEPT,
  HEADCOUNT_LAST_MONTH,
  HOLIDAYS,
  LEAVES,
  LEAVE_TYPES,
  LOCATIONS,
  NOW,
  RUNNING_WEEK,
  SLA_ID,
  TODAY,
  addDays,
  datesBetween,
  formatRange,
  isShort,
  isWorkingDay,
} from '../templates-hr-shared/_data.js';

const CAL_LOCALE = {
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
  more: (n) => `+${n} lainnya`,
  events: (n) => `${n} jadwal`,
  loading: 'Memuat jadwal cuti…',
  noEvents: 'Tidak ada cuti bulan ini.',
};

const TYPE_COLOR = Object.fromEntries(Object.entries(LEAVE_TYPES).map(([t, v]) => [t, v.color]));

const firstName = (name) => name.split(' ')[0];
const round1 = (v) => Math.round(v * 10) / 10;
const fmt1 = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 });
const avg = (list) => list.reduce((s, v) => s + v, 0) / list.length;

// ---- attendance: the KPI, its sparkline and its comparison come from the same numbers ----
const present = ATTENDANCE_TODAY.onTime + ATTENDANCE_TODAY.late + ATTENDANCE_TODAY.remote;
const rate = round1((present / HEADCOUNT) * 100);
// the last point of the sparkline is today: the sample data keeps it equal to the KPI
const DAILY = DAILY_ATTENDANCE;
const PREV_DAYS = DAILY.length - 1;
const prevAvg = avg(DAILY.slice(0, -1));
const rateTrend = round1(rate - prevAvg);

// ---- attendance per location: the period choice of the line chart ----
const WEEK_LABELS = [...new Set(ATTENDANCE_BY_WEEK.map((r) => r.week))];
const CHART_PERIODS = {
  all: { label: `${WEEK_LABELS.length} minggu`, weeks: WEEK_LABELS, range: 'Okt–Des 2026' },
  recent: { label: '4 minggu', weeks: WEEK_LABELS.slice(-4), range: 'Nov–Des 2026' },
};
const CHART_PERIOD_OPTIONS = Object.entries(CHART_PERIODS).map(([value, p]) => ({ value, label: p.label }));
function attendanceSummary(rows) {
  if (!rows.length) return undefined;
  const lastWeek = rows[rows.length - 1].week;
  const latest = LOCATIONS.map((loc) => `${loc} ${fmt1(rows.find((r) => r.week === lastWeek && r.location === loc).rate)}%`).join(', ');
  const low = rows.reduce((a, b) => (b.rate < a.rate ? b : a));
  const plain = (week) => week.replace('*', '');
  return `Minggu ini (${plain(lastWeek)}, masih berjalan): ${latest}. Terendah di periode ini: ${low.location} ${fmt1(low.rate)}% (${plain(low.week)}).`;
}
const deptSorted = [...HEADCOUNT_BY_DEPT].sort((a, b) => b.count - a.count);
const DEPT_SUMMARY = `${HEADCOUNT} karyawan di ${HEADCOUNT_BY_DEPT.length} departemen. Terbanyak ${deptSorted[0].department} (${deptSorted[0].count}), paling sedikit ${deptSorted[deptSorted.length - 1].department} (${deptSorted[deptSorted.length - 1].count}).`;

// Preview only: lets you try the page states and roles. Remove it in your app and use your own flags and the signed-in user's role.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal sebagian', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];
const ROLES = [
  { label: 'Atasan', value: 'manager' },
  { label: 'Staf SDM', value: 'hr' },
];
const REJECT_REASONS = ['Bentrok dengan jadwal tim', 'Saldo cuti tidak cukup', 'Pengganti belum ditentukan', 'Lampiran belum lengkap', 'Periode tutup buku'];

const LINK = 'font-medium text-primary hover:underline dark:text-primary-light';
const MUTED = 'text-ink/65 dark:text-ink-dark/65';

/** A link to another page. In your app use your router link with the same address; here a click only says where it goes. */
function Go({ to, what, className = LINK, children, ...rest }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        message.info(`Di aplikasi Anda, tautan ini membuka ${what}`);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/** A card whose data could not be loaded: what failed and a retry button; the rest of the page keeps working. */
function CardError({ text, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 py-4 text-sm">
      <p>{text}</p>
      <Button size="small" icon={<RotateCcwIcon />} onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}

export default function Demo() {
  const [date, setDate] = useState(TODAY);
  // in the month view only that month's leave is passed, so the dimmed days of the months around it stay empty
  const [panel, setPanel] = useState({ month: TODAY.slice(0, 7), mode: 'month' });
  const [decisions, setDecisions] = useState({}); // key -> 'Disetujui' | 'Ditolak'
  const [rejecting, setRejecting] = useState(null); // request being rejected
  const [chartPeriod, setChartPeriod] = useState('all');
  const [role, setRole] = useState('manager');
  const [preview, setPreviewState] = useState('data');
  const [failed, setFailed] = useState([]);
  const [retrying, setRetrying] = useState([]);
  const timers = useRef([]);
  const ids = useId();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const empty = preview === 'empty';
  const setPreview = (v) => {
    setPreviewState(v);
    // in the failure preview two cards fail and the rest of the page still shows
    setFailed(v === 'error' ? ['onLeave', 'attendanceChart'] : []);
    setRetrying([]);
  };
  const reloadKeys = (keys) => {
    setFailed((f) => f.filter((k) => !keys.includes(k)));
    setRetrying((r) => [...r, ...keys]);
    timers.current.push(setTimeout(() => setRetrying((r) => r.filter((k) => !keys.includes(k))), 800));
  };
  const isLoading = (key) => preview === 'loading' || retrying.includes(key);
  const hasFailed = (key) => failed.includes(key);
  const kpiLoading = isLoading('kpi');

  // only the HR team sees the kind of leave (sick, maternity, ...); everyone else just sees "Cuti"
  const showType = role === 'hr';
  const typeText = (l) => (showType ? `Cuti ${l.type.toLowerCase()}` : 'Cuti');
  const typeLook = showType ? 'dot' : undefined; // a colored dot and text: calm next to the statuses
  const typeColor = (l) => (showType ? TYPE_COLOR[l.type] : 'primary');

  const leaves = useMemo(() => (empty ? [] : LEAVES.map((l) => (decisions[l.key] ? { ...l, status: decisions[l.key] } : l))), [decisions, empty]);
  const queue = useMemo(() => leaves.filter((l) => l.status === 'Menunggu').sort((a, b) => a.deadline - b.deadline), [leaves]);
  const events = useMemo(() => {
    const active = leaves.filter((l) => l.status === 'Disetujui' || l.status === 'Menunggu');
    return [
      ...Object.entries(HOLIDAYS).map(([d, title]) => ({ key: `h-${d}`, date: d, title, color: 'danger' })),
      ...active.flatMap((l) =>
        datesBetween(l.start, l.end)
          .filter(isWorkingDay)
          .map((d) => {
            // name and kind are written out, so the line reads without its color (also in the list on phones)
            const text = showType ? `${firstName(l.employee)} · ${l.type.toLowerCase()}` : firstName(l.employee);
            const waiting = l.status === 'Menunggu';
            return { key: `${l.key}-${d}`, date: d, title: waiting ? `(${text})` : text, color: waiting ? 'default' : showType ? TYPE_COLOR[l.type] : 'primary', leave: l };
          })
      ),
    ];
  }, [leaves, showType]);

  const onLeave = (d) => leaves.filter((l) => l.status === 'Disetujui' && l.start <= d && l.end >= d);
  const onLeaveToday = onLeave(TODAY);
  const overdue = queue.filter((l) => l.deadline < NOW).length;
  const sickWaitingToday = queue.filter((l) => l.type === 'Sakit' && l.start <= TODAY && l.end >= TODAY).length;
  const waitingToday = queue.filter((l) => l.start <= TODAY && l.end >= TODAY).length;
  // requests for today approved here move from "Tanpa keterangan" to "Cuti", so the breakdown still adds up to the headcount
  const approvedHereToday = LEAVES.filter((l) => decisions[l.key] === 'Disetujui' && l.start <= TODAY && l.end >= TODAY).length;
  const movedToLeave = Math.min(approvedHereToday, ATTENDANCE_TODAY.absent);
  const breakdown = [
    { label: 'Hadir tepat waktu', value: ATTENDANCE_TODAY.onTime, status: 'success' },
    { label: 'Kerja jarak jauh', value: ATTENDANCE_TODAY.remote, status: 'normal' },
    { label: 'Terlambat', value: ATTENDANCE_TODAY.late, status: 'normal' },
    { label: 'Cuti', value: ATTENDANCE_TODAY.leave + movedToLeave, status: 'normal' },
    { label: 'Tanpa keterangan', value: ATTENDANCE_TODAY.absent - movedToLeave, status: 'exception' },
  ];

  const shownEvents = panel.mode === 'month' ? events.filter((e) => e.date.startsWith(panel.month)) : events;
  // the chosen date: a holiday or weekend is named as such, with who is on leave around it
  const holiday = empty ? undefined : HOLIDAYS[date];
  const dateLeaves = leaves.filter((l) => (l.status === 'Disetujui' || l.status === 'Menunggu') && l.start <= date && l.end >= date);
  const dateApproved = dateLeaves.filter((l) => l.status === 'Disetujui').length;
  const dateText = [
    holiday ? `Hari libur (${holiday})` : !isWorkingDay(date) && 'Akhir pekan',
    dateApproved > 0 ? `${dateApproved} orang cuti` : 'tidak ada yang cuti',
    dateLeaves.length > dateApproved && `${dateLeaves.length - dateApproved} pengajuan menunggu keputusan`,
  ]
    .filter(Boolean)
    .join(' · ');
  const cp = CHART_PERIODS[chartPeriod];
  const attendanceRows = empty ? [] : ATTENDANCE_BY_WEEK.filter((r) => cp.weeks.includes(r.week));
  const queueShown = queue.slice(0, 5);

  const decide = (status, r, note) => {
    setDecisions((d) => ({ ...d, [r.key]: status }));
    message.success(`Cuti ${r.employee} ${status === 'Disetujui' ? 'disetujui' : `ditolak${note ? `: ${note}` : ''}`}`);
  };
  const short = (r) => isShort(leaves, r);
  const approve = (r) => !short(r) && decide('Disetujui', r);

  return (
    <HrShell active="hr-dashboard" title="Dashboard SDM" breadcrumb={[{ title: 'Dashboard SDM' }]}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className={MUTED}>Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${ids}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${ids}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
        <span className="flex items-center gap-2">
          <span id={`${ids}-role`}>Dilihat oleh</span>
          <Segmented size="small" aria-labelledby={`${ids}-role`} options={ROLES} value={role} onChange={setRole} />
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span className={MUTED}>
          Data per <time dateTime="2026-12-04T09:00+07:00">4 Des 2026, 09.00 WIB</time>
        </span>
        <Button size="small" icon={<RotateCcwIcon />} loading={retrying.length > 0} onClick={() => reloadKeys(['kpi', 'queue', 'calendar', 'onLeave', 'attendance', 'attendanceChart', 'dept'])}>
          Muat ulang
        </Button>
        {!showType && <span className={MUTED}>Jenis cuti hanya terlihat oleh tim SDM.</span>}
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<UsersIcon />}
              color="primary"
              title="Jumlah karyawan"
              value={empty ? undefined : HEADCOUNT}
              loading={kpiLoading}
              period="per 4 Des 2026"
              decimalSeparator=","
              trend={empty ? undefined : { value: HEADCOUNT - HEADCOUNT_LAST_MONTH, suffix: ' orang', label: 'dibanding 4 Nov 2026' }}
            />
            <p className={`mt-3 text-xs ${MUTED}`}>7 departemen · 3 lokasi</p>
            <Go to="#/karyawan" what="daftar karyawan" className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat daftar karyawan
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<UserCheckIcon />}
              color="success"
              title="Kehadiran hari ini"
              value={empty ? undefined : rate}
              precision={1}
              suffix="%"
              decimalSeparator=","
              loading={kpiLoading}
              period="Hadir, terlambat, dan kerja jarak jauh"
              trend={empty ? undefined : { value: rateTrend, suffix: ' poin', label: `dibanding rata-rata ${PREV_DAYS} hari kerja sebelumnya (${fmt1(round1(prevAvg))}%)` }}
            />
            {!empty && !kpiLoading && <Tiny.Area data={DAILY} height={32} className="mt-3" aria-label={`Tingkat kehadiran harian, ${DAILY.length} hari kerja terakhir; hari ini ${fmt1(rate)}%`} />}
            <Go to="#/kehadiran?tanggal=2026-12-04" what="rekap kehadiran 4 Des 2026" className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat rekap kehadiran
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<CalendarOffIcon />} color="info" title="Cuti hari ini" value={empty ? undefined : onLeaveToday.length} suffix="orang" loading={kpiLoading} period="Cuti yang sudah disetujui" />
            {!empty && (
              <ul className={`mt-3 grid gap-0.5 text-xs ${MUTED}`}>
                {waitingToday > 0 && <li>{showType && sickWaitingToday === waitingToday ? `${sickWaitingToday} pengajuan sakit` : `${waitingToday} pengajuan cuti`} untuk hari ini belum diputuskan</li>}
                <li>{onLeave(addDays(TODAY, 3)).length} orang cuti pada Senin depan</li>
              </ul>
            )}
            <Go to={`#/cuti?status=Disetujui&tanggal=${TODAY}`} what="daftar cuti yang berlaku hari ini" className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat yang cuti hari ini
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic variant="tile" icon={<CalendarClockIcon />} color="warning" title="Menunggu keputusan" value={empty ? undefined : queue.length} suffix="pengajuan" loading={kpiLoading} period="Pengajuan cuti" />
            {!empty && overdue > 0 && <p className={`mt-3 text-xs ${MUTED}`}>{overdue} sudah lewat batas waktu keputusan</p>}
            <Go to="#/cuti?status=Menunggu&urut=sisa-sla" what="daftar pengajuan cuti berstatus Menunggu" className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat pengajuan menunggu
            </Go>
          </Card>
        </Col>

        {/* What needs action comes first: right after the KPIs, before the calendar and charts */}
        <Col span={24}>
          <Card
            title="Pengajuan cuti menunggu keputusan"
            extra={
              <Go to="#/cuti?status=Menunggu&urut=sisa-sla" what="daftar pengajuan cuti berstatus Menunggu, diurutkan dari batas waktu terdekat" className={`text-sm ${LINK}`}>
                Lihat semua
              </Go>
            }
          >
            {queue.length > 0 && !isLoading('queue') && (
              <p className={`mb-3 text-sm ${MUTED}`}>
                {queueShown.length} dari {queue.length} pengajuan, diurutkan dari batas waktu keputusan yang paling dekat ({DECISION_DAYS} hari kerja sejak diajukan).
              </p>
            )}
            <Table
              aria-label="Pengajuan cuti menunggu keputusan"
              size="small"
              pagination={false}
              rowKey="key"
              dataSource={isLoading('queue') ? [] : queueShown}
              loading={isLoading('queue')}
              locale={{ emptyText: 'Tidak ada pengajuan cuti yang menunggu keputusan' }}
              scroll={{ x: 'max-content' }}
              columns={[
                {
                  title: 'Karyawan',
                  dataIndex: 'employee',
                  render: (name, r) => (
                    <span className="flex items-center gap-2">
                      <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
                      <span className="min-w-0">
                        <span className="block truncate">{name}</span>
                        <span className={`block text-xs ${MUTED}`}>{r.department}</span>
                      </span>
                    </span>
                  ),
                },
                { title: 'Jenis', dataIndex: 'type', render: (_, r) => <Tag color={typeColor(r)} variant={typeLook}>{typeText(r)}</Tag> },
                { title: 'Tanggal', key: 'range', render: (_, r) => <span className="whitespace-nowrap">{formatRange(r.start, r.end)}</span> },
                { title: 'Hari kerja', dataIndex: 'days', align: 'right', render: (d) => `${d} hari` },
                { title: 'Sisa waktu keputusan', key: 'sla', render: (_, r) => <SlaBadge variant="bar" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
                {
                  title: 'Aksi',
                  key: 'actions',
                  render: (_, r) => (
                    <span className="flex items-center gap-1">
                      <Button size="small" variant="text" color="success" icon={<CheckIcon />} aria-label={`Setujui cuti ${r.employee}`} disabled={short(r)} disabledReason={`Saldo cuti ${r.employee} tidak cukup`} onClick={() => approve(r)}>
                        Setujui
                      </Button>
                      <Button size="small" type="text" danger icon={<XIcon />} aria-label={`Tolak cuti ${r.employee}`} onClick={() => setRejecting(r)}>
                        Tolak
                      </Button>
                      <Go to={`#/cuti/${encodeURIComponent(r.number)}`} what={`detail pengajuan ${r.number}`} className={`px-2 text-sm ${LINK}`} aria-label={`Buka pengajuan ${r.number} (${r.employee})`}>
                        Buka
                      </Go>
                    </span>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Kalender cuti tim" className="h-full">
            {/* below 640 px the month turns into a list of days, each line with its name (and kind for HR) */}
            <Calendar
              value={date}
              onChange={setDate}
              onPanelChange={(d, mode) => setPanel({ month: d.slice(0, 7), mode })}
              events={isLoading('calendar') ? [] : shownEvents}
              loading={isLoading('calendar')}
              maxEvents={2}
              firstDayOfWeek={1}
              locale={CAL_LOCALE}
              aria-label="Kalender cuti tim"
            />
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Keterangan warna">
              {showType ? (
                Object.keys(LEAVE_TYPES).map((t) => (
                  <li key={t}>
                    <Tag color={TYPE_COLOR[t]} variant={typeLook}>Cuti {t.toLowerCase()}</Tag>
                  </li>
                ))
              ) : (
                <li>
                  <Tag color="primary">Cuti disetujui</Tag>
                </li>
              )}
              <li>
                <Tag color="default">(Nama) menunggu keputusan</Tag>
              </li>
              <li>
                <Tag color="error">Hari libur</Tag>
              </li>
            </ul>
            <div className="mt-4 rounded-lg border border-line p-3 text-sm dark:border-line-dark" aria-live="polite">
              <p className="font-medium">
                {formatRange(date, date)} · {dateText}
              </p>
              {dateLeaves.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {dateLeaves.map((l) => (
                    <li key={l.key}>
                      <Tag color={l.status === 'Menunggu' ? 'default' : typeColor(l)} variant={l.status === 'Menunggu' ? undefined : typeLook}>{`${l.employee} · ${typeText(l).toLowerCase()}${l.status === 'Menunggu' ? ' (menunggu)' : ''}`}</Tag>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <div className="grid h-full grid-rows-[auto_1fr] gap-4">
            <Card title="Sedang cuti hari ini" extra={!empty && !hasFailed('onLeave') && !isLoading('onLeave') && <Tag color="info">{onLeaveToday.length} orang</Tag>} loading={isLoading('onLeave')}>
              {hasFailed('onLeave') ? (
                <CardError text="Daftar yang cuti hari ini tidak bisa dimuat." onRetry={() => reloadKeys(['onLeave'])} />
              ) : onLeaveToday.length === 0 ? (
                <p className={`text-sm ${MUTED}`}>Tidak ada yang cuti hari ini.</p>
              ) : (
                <ul className="grid gap-3">
                  {onLeaveToday.map((l) => (
                    <li key={l.key} className="flex items-center gap-3">
                      <Avatar size="small" variant="gradient">{initialsOf(l.employee)}</Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{l.employee}</span>
                        <span className={`block truncate text-xs ${MUTED}`}>
                          {l.department} · sampai {formatRange(l.end, l.end)}
                        </span>
                      </span>
                      <Tag color={typeColor(l)} variant={typeLook}>{showType ? l.type : 'Cuti'}</Tag>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Kehadiran hari ini" loading={isLoading('attendance')}>
              {empty ? (
                <p className={`text-sm ${MUTED}`}>Belum ada data absen hari ini.</p>
              ) : (
                <ul className="grid gap-3">
                  {breakdown.map((b) => (
                    <li key={b.label}>
                      <div className="mb-1 flex items-baseline gap-2 text-sm">
                        <span>{b.label}</span>
                        <span className={`ml-auto text-xs tabular-nums ${MUTED}`}>
                          {b.value} / {HEADCOUNT}
                        </span>
                      </div>
                      <Progress
                        percent={(b.value / HEADCOUNT) * 100}
                        showInfo={false}
                        size="small"
                        status={b.status}
                        aria-label={b.label}
                        valueText={`${b.value} dari ${HEADCOUNT} karyawan (${fmt1(round1((b.value / HEADCOUNT) * 100))}%)`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </Col>

        <Col xs={24} xl={16}>
          <Card
            title={`Tingkat kehadiran per lokasi (%), ${cp.range}`}
            extra={<Segmented size="small" aria-label="Periode grafik kehadiran" options={CHART_PERIOD_OPTIONS} value={chartPeriod} onChange={setChartPeriod} />}
            className="h-full"
          >
            {/* attendance sits in a narrow 92–97% band: zero: false fits the axis to it, max keeps 100% in view */}
            <Line
              data={attendanceRows}
              xField="week"
              yField="rate"
              colorField="location"
              smooth
              point
              height={260}
              yAxis={{ zero: false, max: 100 }}
              loading={isLoading('attendanceChart')}
              error={hasFailed('attendanceChart') ? 'Data kehadiran per lokasi tidak bisa dimuat.' : undefined}
              onRetry={() => reloadKeys(['attendanceChart'])}
              emptyText="Belum ada data kehadiran di periode ini"
              summary={attendanceSummary(attendanceRows)}
              tableToggle
              meta={{ rate: { alias: 'Hadir', formatter: (v) => `${v.toLocaleString('id-ID')}%` }, week: { alias: 'Minggu' }, location: { alias: 'Lokasi' } }}
              aria-label={`Tingkat kehadiran mingguan per lokasi, ${cp.range}`}
            />
            <p className={`mt-2 text-xs ${MUTED}`}>* Minggu {RUNNING_WEEK} masih berjalan, angkanya bisa berubah. Sumbu tidak dimulai dari 0.</p>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Karyawan per departemen, per 4 Des 2026" className="h-full">
            <Bar
              data={empty ? [] : HEADCOUNT_BY_DEPT}
              xField="count"
              yField="department"
              label
              loading={isLoading('dept')}
              emptyText="Belum ada data karyawan"
              summary={empty ? undefined : DEPT_SUMMARY}
              tableToggle
              meta={{ count: { alias: 'Karyawan' }, department: { alias: 'Departemen' } }}
              aria-label="Jumlah karyawan per departemen"
            />
          </Card>
        </Col>
      </Row>

      <ReasonModal
        open={!!rejecting}
        title={rejecting ? `Tolak cuti ${rejecting.employee}` : 'Tolak cuti'}
        description="Alasan ini dikirim ke karyawan lewat email dan notifikasi."
        reasons={REJECT_REASONS}
        required
        danger
        okText="Tolak"
        onOk={(reason) => {
          if (rejecting) decide('Ditolak', rejecting, reason);
          setRejecting(null);
        }}
        onCancel={() => setRejecting(null)}
      />
    </HrShell>
  );
}
