/**
 * title: Dashboard pengadaan
 * title.en: Purchasing dashboard
 * description: Halaman dashboard siap salin: filter periode dan waktu data di atas, empat kotak KPI (Statistic variant tile dengan periode, pembanding yang setara, dan tren), antrean persetujuan yang paling dekat batas SLA tepat di bawahnya, nilai PR dan PO per bulan (Column), status PR (Pie dengan warna yang sama seperti Tag status), pemakaian anggaran per departemen (BudgetMeter), dan lama persetujuan per departemen dengan garis rata-rata (Bar). Setiap angka, status, dan departemen membuka daftar yang tersaring. Keadaan memuat, gagal per kartu, dan kosong bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy dashboard: a period filter and data time on top, four KPI tiles (Statistic tile variant with period, a like-for-like comparison and trend), the approval queue closest to its SLA right below them, request vs order value per month (Column), request status (Pie in the same colors as the status Tags), budget use per department (BudgetMeter), and approval time per department with a line at the average (Bar). Every number, status and department opens the filtered list. The loading, per-card failure and empty states can be tried from the preview bar.
 * iframe: 980
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Bar, BudgetMeter, Card, CircleCheckIcon, ClipboardListIcon, Col, Column, HourglassIcon, Pie, Row, Segmented, SlaBadge, Statistic, Table, Tiny, WalletIcon, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { BUDGETS, PR_BY_STATUS, REQUESTS, SPEND_BY_MONTH, STATUSES, WEEKLY_APPROVAL_HOURS, WEEKLY_PR, SLA_ID, rupiah, shortRupiah } from '../templates-shared/_data.js';

// December has only run up to the 4th: its column and point say so, and the KPIs compare it with 1-4 November.
const PARTIAL = 'Des (1–4)';
const monthLabel = (m) => (m === 'Des' ? PARTIAL : m);

// Average approval time per month (hours), behind the KPI and its comparison.
const HOURS = { Jun: 36, Jul: 34, Agu: 31, Sep: 29, Okt: 27, Nov: 24, Des: 21 };
// How far each department is from the average (hours); the differences add up to 0, so the KPI stays the average.
const DEPARTMENT_DIFF = { Pemeliharaan: 9, Produksi: 5, Gudang: 1, Keuangan: -3, HRD: -5, IT: -7 };
const hoursByDepartment = (average) => Object.entries(DEPARTMENT_DIFF).map(([department, d]) => ({ department, hours: Math.round((average + d) * 10) / 10 }));
const spend = SPEND_BY_MONTH.map((r) => ({ ...r, month: monthLabel(r.month), type: r.type.startsWith('PR') ? 'Nilai PR' : 'Nilai PO' }));
const poOf = (month) => SPEND_BY_MONTH.find((r) => r.month === month && r.type === 'PO terbit').value;
const avg = (list) => list.reduce((s, v) => s + v, 0) / list.length;

// Purchase order value of 1-4 November and of June (not in the chart), for a like-for-like comparison.
const PO_NOV_1_4 = 468e6;
const PO_JUN = 498e6;

/** What each period shows and what it is compared with (same length of time). */
const PERIODS = {
  month: {
    label: 'Bulan ini',
    range: '1–4 Des 2026',
    vs: 'vs 1–4 Nov',
    status: PR_BY_STATUS,
    prevCount: 27,
    prevApproved: 65.4,
    hours: HOURS.Des,
    prevHours: HOURS.Nov,
    po: poOf('Des'),
    prevPo: PO_NOV_1_4,
  },
  quarter: {
    label: '3 bulan',
    range: 'Sep–Nov 2026',
    vs: 'vs Jun–Agu',
    status: [
      { status: 'Disetujui', count: 498 },
      { status: 'Diajukan', count: 31 },
      { status: 'Revisi', count: 42 },
      { status: 'Ditolak', count: 47 },
    ],
    prevCount: 572,
    prevApproved: 78.1,
    hours: avg([HOURS.Sep, HOURS.Okt, HOURS.Nov]),
    prevHours: avg([HOURS.Jun, HOURS.Jul, HOURS.Agu]),
    po: poOf('Sep') + poOf('Okt') + poOf('Nov'),
    prevPo: PO_JUN + poOf('Jul') + poOf('Agu'),
  },
  year: {
    label: 'Tahun ini',
    range: '1 Jan–4 Des 2026',
    vs: 'vs 1 Jan–4 Des 2025',
    status: [
      { status: 'Disetujui', count: 1874 },
      { status: 'Diajukan', count: 58 },
      { status: 'Revisi', count: 121 },
      { status: 'Ditolak', count: 165 },
    ],
    prevCount: 2016,
    prevApproved: 82,
    hours: 28.4,
    prevHours: 32.6,
    po: 6.84e9,
    prevPo: 6.21e9,
  },
};
const PERIOD_OPTIONS = Object.entries(PERIODS).map(([value, p]) => ({ value, label: p.label }));

const round1 = (v) => Math.round(v * 10) / 10;
const change = (now, before) => round1(((now - before) / before) * 100);
const fmt1 = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 });

// The status colors of Tag, so a status looks the same in the chart, its legend and the table.
const TAG_FILL = { default: 'var(--color-secondary)', processing: 'var(--color-primary)', success: 'var(--color-success)', warning: 'var(--color-warning)', error: 'var(--color-danger)' };
// Request / order value are not statuses: two colors no status uses, plus hatching
const SPEND_COLORS = ['var(--color-chart-7)', 'var(--color-chart-5)'];

const queue = REQUESTS.filter((r) => r.status === 'Diajukan')
  .sort((a, b) => a.deadline - b.deadline)
  .slice(0, 5);

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal sebagian', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

const LINK = 'font-medium text-primary hover:underline dark:text-primary-light';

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

export default function Demo() {
  const [periodKey, setPeriodKey] = useState('month');
  const [preview, setPreviewState] = useState('data');
  const [failed, setFailed] = useState([]);
  const [retrying, setRetrying] = useState([]);
  const timers = useRef([]);
  const previewId = useId();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const p = PERIODS[periodKey];
  const empty = preview === 'empty';
  const setPreview = (v) => {
    setPreviewState(v);
    // in the failure preview two cards fail and the rest of the page still shows
    setFailed(v === 'error' ? ['status', 'hours'] : []);
    setRetrying([]);
  };
  const retry = (key) => {
    setFailed((f) => f.filter((k) => k !== key));
    setRetrying((r) => [...r, key]);
    timers.current.push(setTimeout(() => setRetrying((r) => r.filter((k) => k !== key)), 800));
  };
  const isLoading = (key) => preview === 'loading' || retrying.includes(key);
  const errorOf = (key, text) => (failed.includes(key) ? text : undefined);

  const departmentRows = hoursByDepartment(p.hours);
  const [slowest, fastest] = [departmentRows[0], departmentRows[departmentRows.length - 1]];
  const statusRows = empty ? [] : p.status;
  const count = p.status.reduce((s, r) => s + r.count, 0);
  const approved = round1((p.status.find((r) => r.status === 'Disetujui').count / count) * 100);
  const period = `periode=${periodKey}`;
  const kpiLoading = preview === 'loading';

  return (
    <Shell active="dashboard" title="Dashboard pengadaan" breadcrumb={[{ title: 'Dashboard' }]}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-2 text-sm">
          <span id={`${previewId}-period`}>Periode</span>
          <Segmented aria-labelledby={`${previewId}-period`} options={PERIOD_OPTIONS} value={periodKey} onChange={setPeriodKey} />
        </span>
        <span className="text-sm text-ink/65 dark:text-ink-dark/65">
          {p.range} · Diperbarui <time dateTime="2026-12-04T09:00+07:00">4 Des 2026, 09.00 WIB</time>
        </span>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<ClipboardListIcon />}
              title="PR masuk"
              value={empty ? undefined : count}
              groupSeparator="."
              decimalSeparator=","
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(count, p.prevCount), label: p.vs }}
            />
            <Tiny.Area data={WEEKLY_PR} height={32} className="mt-3" aria-label="PR per minggu, 12 minggu terakhir" />
            <Go to={`#/pr?${period}`} what={`Daftar PR ${p.range}`} className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat daftar PR
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<CircleCheckIcon />}
              title="PR disetujui"
              value={empty ? undefined : approved}
              precision={1}
              suffix="%"
              groupSeparator="."
              decimalSeparator=","
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: round1(approved - p.prevApproved), suffix: ' poin', label: p.vs }}
            />
            <Go to={`#/pr?status=Disetujui&${period}`} what={`Daftar PR yang disetujui, ${p.range}`} className={`mt-3 inline-block text-sm ${LINK}`}>
              Lihat PR disetujui
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<HourglassIcon />}
              title="Rata-rata lama persetujuan"
              value={empty ? undefined : round1(p.hours)}
              precision={Number.isInteger(round1(p.hours)) ? 0 : 1}
              suffix="jam"
              groupSeparator="."
              decimalSeparator=","
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(p.hours, p.prevHours), good: 'down', label: periodKey === 'month' ? 'vs rata-rata Nov' : p.vs }}
            />
            <Tiny.Line data={WEEKLY_APPROVAL_HOURS} height={32} className="mt-3" aria-label="Lama persetujuan per minggu, 12 minggu terakhir" />
            <Go to={`#/pr?urut=lama-persetujuan&${period}`} what={`Daftar PR diurutkan dari yang paling lama disetujui, ${p.range}`} className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat yang paling lama
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<WalletIcon />}
              title="Nilai PO terbit"
              value={empty ? undefined : shortRupiah(p.po)}
              decimalSeparator=","
              groupSeparator="."
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(p.po, p.prevPo), good: 'down', label: p.vs }}
            />
            <Go to={`#/po?${period}`} what={`Daftar PO yang terbit ${p.range}`} className={`mt-3 inline-block text-sm ${LINK}`}>
              Lihat PO terbit
            </Go>
          </Card>
        </Col>

        {/* What needs action comes first: right after the KPIs, before any chart */}
        <Col span={24}>
          <Card
            title="Antrean persetujuan"
            extra={
              <Go to="#/pr?status=Diajukan&urut=sisa-sla" what="Daftar PR berstatus Diajukan, diurutkan dari sisa SLA tersingkat" className={`text-sm ${LINK}`}>
                Lihat semua
              </Go>
            }
          >
            <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">PR yang paling dekat batas waktu persetujuan (SLA). Buka nomor PR untuk memeriksa dan memutuskan.</p>
            <Table
              size="small"
              pagination={false}
              rowKey="key"
              aria-label="Antrean persetujuan PR"
              dataSource={empty || isLoading('queue') ? [] : queue}
              loading={isLoading('queue')}
              locale={{ emptyText: 'Tidak ada PR yang menunggu persetujuan' }}
              scroll={{ x: 'max-content' }}
              columns={[
                {
                  title: 'Nomor PR',
                  dataIndex: 'number',
                  render: (n, r) => (
                    <Go to={`#/pr/${encodeURIComponent(n)}`} what={`detail ${n}: ${r.title}`}>
                      {n}
                    </Go>
                  ),
                },
                { title: 'Judul', dataIndex: 'title' },
                { title: 'Departemen', dataIndex: 'department' },
                { title: 'Nilai', dataIndex: 'amount', align: 'right', render: rupiah },
                // every row here is "Diajukan", so the column says who has to decide
                {
                  title: 'Menunggu',
                  dataIndex: 'waitingFor',
                  render: (w) => (
                    <span className="block">
                      {w.name}
                      <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{w.role}</span>
                    </span>
                  ),
                },
                { title: 'Sisa SLA', key: 'sla', render: (_, r) => <SlaBadge variant="bar" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} xl={16}>
          <Card title="Nilai PR dan PO per bulan, Jul–Des 2026" className="h-full">
            <Column
              data={empty ? [] : spend}
              xField="month"
              yField="value"
              colorField="type"
              color={SPEND_COLORS}
              pattern
              height={260}
              loading={isLoading('spend')}
              emptyText="Belum ada PR atau PO"
              meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }}
              summary={`Desember baru sampai tanggal 4: PO terbit ${shortRupiah(poOf('Des'))}, turun ${fmt1(Math.abs(change(poOf('Des'), PO_NOV_1_4)))}% dari 1–4 Nov (${shortRupiah(PO_NOV_1_4)}).`}
              tableToggle
              aria-label="Nilai PR dan PO per bulan"
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title={`Status PR, ${p.range}`} className="h-full">
            <Pie
              data={statusRows}
              angleField="count"
              colorField="status"
              color={statusRows.map((r) => TAG_FILL[STATUSES[r.status]])}
              innerRadius={0.6}
              height={220}
              legend={false}
              loading={isLoading('status')}
              error={errorOf('status', 'Status PR tidak bisa dimuat.')}
              onRetry={() => retry('status')}
              emptyText="Belum ada PR di periode ini"
              aria-label={`Jumlah PR per status, ${p.range}`}
            />
            {/* the legend doubles as links to the list of each status */}
            {statusRows.length > 0 && !failed.includes('status') && !isLoading('status') && (
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {statusRows.map((r) => (
                  <li key={r.status} className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: TAG_FILL[STATUSES[r.status]] }} />
                    <Go to={`#/pr?status=${r.status}&${period}`} what={`Daftar PR berstatus ${r.status}, ${p.range}`}>
                      {r.status}
                    </Go>
                    <span className="ml-auto tabular-nums text-ink/70 dark:text-ink-dark/70">{r.count.toLocaleString('id-ID')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card title="Anggaran terpakai, tahun anggaran 2026" className="h-full">
            <ul className="grid gap-4">
              {BUDGETS.map((b) => (
                <li key={b.department} className="grid gap-1">
                  <Go to={`#/pr?departemen=${encodeURIComponent(b.department)}&status=Disetujui`} what={`PR ${b.department} yang memakai anggaran 2026`} className={`text-sm ${LINK}`}>
                    {b.department}
                  </Go>
                  <BudgetMeter size="small" title={b.department} budget={b.total} actual={b.used} warnAt={0.8} formatter={shortRupiah} />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-ink/65 dark:text-ink-dark/65">Tanda “Hampir habis” muncul saat anggaran terpakai 80%.</p>
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card title={`Lama persetujuan per departemen (jam), ${p.range}`} className="h-full">
            <Bar
              data={empty ? [] : departmentRows}
              xField="hours"
              yField="department"
              label
              height={240}
              referenceLine={{ value: round1(p.hours), label: 'Rata-rata' }}
              loading={isLoading('hours')}
              error={errorOf('hours', 'Data lama persetujuan tidak bisa dimuat.')}
              onRetry={() => retry('hours')}
              emptyText="Belum ada PR yang disetujui"
              meta={{ hours: { alias: 'Lama persetujuan', formatter: (v) => `${fmt1(v)} jam` }, department: { alias: 'Departemen' } }}
              summary={`Paling lama ${slowest.department} (${fmt1(slowest.hours)} jam), paling cepat ${fastest.department} (${fmt1(fastest.hours)} jam). Rata-rata ${fmt1(p.hours)} jam.`}
              tableToggle
              aria-label={`Rata-rata lama persetujuan per departemen, ${p.range}`}
            />
          </Card>
        </Col>
      </Row>
    </Shell>
  );
}
