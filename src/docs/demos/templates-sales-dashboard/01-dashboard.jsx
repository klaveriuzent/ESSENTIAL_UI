/**
 * title: Dashboard penjualan
 * title.en: Sales dashboard
 * description: Dashboard penjualan siap salin: filter periode dan waktu data di atas, empat kotak KPI dengan periode, pembanding yang sama panjang, dan tren yang dihitung dari data; kartu "Perlu ditindak" tepat di bawahnya (peringatan bila peluang yang ditutup bulan ini kurang dari sisa target, deal lewat tanggal tutup, penawaran hampir kedaluwarsa); pencapaian target tahun ini dan bulan berjalan (Gauge dengan batas yang mengikuti jalur); omzet dibanding target per bulan (Line); konversi tahap dibanding periode yang sama panjang (Funnel, warnanya sama dengan tahap di Pipeline); peringkat tenaga penjualan dengan status berkata dan target yang belum dibagi; dan tabel pelanggan teratas. Setiap angka, tahap, dan nama sales membuka Pipeline atau Penawaran yang tersaring. Keadaan memuat, gagal per kartu, dan kosong bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy sales dashboard: a period filter and data time on top, four KPI tiles with period, a same-length comparison and trends computed from the data; a "Needs action" card right below them (a warning when the deals closing this month fall short of the remaining target, deals past their close date, quotations about to expire); target achievement for the year and the current month (Gauge with bands that follow the pace); revenue against target per month (Line); stage conversion against a period of the same length (Funnel, in the stage colors of the Pipeline); a sales leaderboard with worded status and the target not assigned yet; and a top customers table. Every number, stage and sales person opens the filtered Pipeline or Quotation list. The loading, per-card failure and empty states can be tried from the preview bar.
 * iframe: 1180
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Avatar, Button, Card, Col, Funnel, Gauge, HandshakeIcon, Line, Progress, ReceiptIcon, Row, Segmented, Skeleton, Statistic, Table, Tag, TargetIcon, Tiny, WalletIcon, initialsOf, message } from '@/components';
import { SalesShell } from '../templates-sales-shared/_menu.jsx';
import { DEALS, LEADERBOARD, MONTH_TARGET, MONTHS_12, OPEN_STAGES, REVENUE_BY_MONTH, SALES_TODAY, STAGES, TOP_CUSTOMERS, UNASSIGNED_TARGET, WEEKLY_REVENUE, WON_BY_MONTH, YEAR_REVENUE, YEAR_TARGET, expiringQuotations, isLateDeal } from '../templates-sales-shared/_data.js';
import { formatDate, NOW, rupiah, shortRupiah } from '../templates-shared/_data.js';

const DAY = 864e5;
const round1 = (v) => Math.round(v * 10) / 10;
const change = (now, before) => round1(((now - before) / before) * 100);
const sum = (list) => list.reduce((s, v) => s + v, 0);
const pct = (v) => `${v}%`;
const fmt1 = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 1 });

// ---- one source for every number on the page (December has run until the 4th) ----
const MONTH_REVENUE = REVENUE_BY_MONTH.map((r) => r.omzet);
// MONTH_TARGET adds up to the year target; WON_BY_MONTH adds up to the leaderboard's deals (146), so month <= quarter <= year.
const DEC = 11;
const MONTH_TARGET_DEC = MONTH_TARGET[DEC];

/**
 * Each period with a comparison of the same length:
 * this month 1–4 Dec vs 1–4 Nov, this quarter 1 Oct–4 Dec vs 1 Jul–3 Sep, this year vs the same days of 2025.
 * `prev` numbers are not in the charts (part of a month or last year), so they are given here.
 */
const PERIODS = {
  month: {
    label: 'Bulan ini',
    range: '1–4 Des 2026',
    vs: 'dibanding 1–4 Nov',
    revenue: MONTH_REVENUE[DEC],
    won: WON_BY_MONTH[DEC],
    winRate: 40,
    prev: { revenue: 0.38e9, won: 3, winRate: 38 },
    funnel: [30, 19, 11, 6, WON_BY_MONTH[DEC]],
    prevFunnel: [27, 17, 10, 6, 3],
  },
  quarter: {
    label: 'Kuartal ini',
    range: '1 Okt–4 Des 2026',
    vs: 'dibanding 1 Jul–3 Sep',
    revenue: sum(MONTH_REVENUE.slice(9)),
    won: sum(WON_BY_MONTH.slice(9)),
    winRate: 41,
    // July and August in full plus 1–3 September
    prev: { revenue: MONTH_REVENUE[6] + MONTH_REVENUE[7] + 0.25e9, won: WON_BY_MONTH[6] + WON_BY_MONTH[7] + 1, winRate: 38.5 },
    funnel: [206, 134, 87, 51, sum(WON_BY_MONTH.slice(9))],
    prevFunnel: [190, 125, 75, 48, WON_BY_MONTH[6] + WON_BY_MONTH[7] + 1],
  },
  year: {
    label: 'Tahun ini',
    range: '1 Jan–4 Des 2026',
    vs: 'dibanding 1 Jan–4 Des 2025',
    revenue: YEAR_REVENUE,
    won: sum(WON_BY_MONTH),
    winRate: 39,
    prev: { revenue: 22.92e9, won: 128, winRate: 37 },
    funnel: [820, 536, 350, 214, sum(WON_BY_MONTH)],
    prevFunnel: [760, 497, 322, 198, 128],
  },
};
const PERIOD_OPTIONS = Object.entries(PERIODS).map(([value, p]) => ({ value, label: p.label }));
const STAGE_NAMES = [
  ['prospek', 'Prospek'],
  ['kualifikasi', 'Kualifikasi'],
  ['penawaran', 'Penawaran'],
  ['negosiasi', 'Negosiasi'],
  ['menang', 'Menang'],
];

/** The stage colors of the Pipeline board, in the order of STAGE_NAMES. */
const STAGE_COLORS = STAGE_NAMES.map(([key]) => `var(--color-${STAGES.find((s) => s.key === key).color})`);

// Target pace: the share of the target that should be reached by today (Jan–Nov in full plus 4 of 31 days of December).
const YEAR_PACE = Math.round(((YEAR_TARGET - MONTH_TARGET_DEC + (MONTH_TARGET_DEC * 4) / 31) / YEAR_TARGET) * 100);
const MONTH_PACE = Math.round((4 / 31) * 100);
/** One rule for every status on the page: on pace or better, within 10% below the pace, further behind. */
const statusOf = (reach, pace) => (reach >= pace ? 'Sesuai jalur' : reach >= pace * 0.9 ? 'Perlu dikejar' : 'Tertinggal');
const paceRanges = (pace) => [
  { to: Math.round(pace * 0.9), color: 'danger', label: 'Tertinggal' },
  { to: pace, color: 'warning', label: 'Perlu dikejar' },
  { to: 100, color: 'success', label: 'Sesuai jalur' },
];
const STATUS_TEXT = { 'Sesuai jalur': 'text-success-strong dark:text-success-light', 'Perlu dikejar': 'text-ink/80 dark:text-ink-dark/80', Tertinggal: 'text-danger-strong dark:text-danger-light' };
const STATUS_BAR = { 'Sesuai jalur': 'success', 'Perlu dikejar': 'normal', Tertinggal: 'exception' };

// Working days left in December, today included (25 December is a holiday).
const WORKDAYS_LEFT = 19;
const YEAR_LEFT = YEAR_TARGET - YEAR_REVENUE;
const MONTH_LEFT = MONTH_TARGET_DEC - MONTH_REVENUE[DEC];

// Open deals that are expected to close in December, straight from the deal list.
const openDecember = DEALS.filter((d) => OPEN_STAGES.includes(d.column) && d.close.startsWith(SALES_TODAY.slice(0, 8)));
const PIPELINE_DEC = sum(openDecember.map((d) => d.value));
const lateDeals = DEALS.filter(isLateDeal)
  .map((d) => ({ ...d, daysLate: Math.round((NOW - Date.parse(d.close)) / DAY) }))
  .sort((a, b) => b.daysLate - a.daysLate);
// Sent quotations whose validity ends within 7 days.
const EXPIRING = expiringQuotations(7);

const monthly = MONTHS_12.slice(0, DEC).flatMap((bulan, i) => [
  { bulan, seri: 'Omzet', nilai: MONTH_REVENUE[i] },
  { bulan, seri: 'Target', nilai: MONTH_TARGET[i] },
]);
const aboveTarget = MONTHS_12.slice(0, DEC).filter((_, i) => MONTH_REVENUE[i] >= MONTH_TARGET[i]).length;

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal sebagian', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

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

export default function Demo() {
  const [periodKey, setPeriodKey] = useState('month');
  const [preview, setPreviewState] = useState('data');
  const [failed, setFailed] = useState([]);
  const [retrying, setRetrying] = useState([]);
  const timers = useRef([]);
  const ids = useId();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const p = PERIODS[periodKey];
  const empty = preview === 'empty';
  const setPreview = (v) => {
    setPreviewState(v);
    // in the failure preview two cards fail and the rest of the page still shows
    setFailed(v === 'error' ? ['funnel', 'leaders'] : []);
    setRetrying([]);
  };
  const retry = (key) => {
    setFailed((f) => f.filter((k) => k !== key));
    setRetrying((r) => [...r, key]);
    timers.current.push(setTimeout(() => setRetrying((r) => r.filter((k) => k !== key)), 800));
  };
  const isLoading = (key) => preview === 'loading' || retrying.includes(key);
  const errorOf = (key, text) => (failed.includes(key) ? text : undefined);
  const kpiLoading = preview === 'loading';
  const period = `periode=${periodKey}`;

  const avgDeal = p.revenue / p.won;
  const prevAvgDeal = p.prev.revenue / p.prev.won;
  const funnel = STAGE_NAMES.map(([, tahap], i) => ({ tahap, jumlah: p.funnel[i], lalu: p.prevFunnel[i] }));
  const gap = YEAR_LEFT - PIPELINE_DEC;
  const yearReach = Math.round((YEAR_REVENUE / YEAR_TARGET) * 100);
  const monthReach = Math.round((MONTH_REVENUE[DEC] / MONTH_TARGET_DEC) * 100);

  return (
    <SalesShell active="dashboard" title="Dashboard penjualan" breadcrumb={[{ title: 'Dashboard penjualan' }]}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className={MUTED}>Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${ids}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${ids}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-2 text-sm">
          <span id={`${ids}-period`}>Periode</span>
          <Segmented aria-labelledby={`${ids}-period`} options={PERIOD_OPTIONS} value={periodKey} onChange={setPeriodKey} />
        </span>
        <span className={`text-sm ${MUTED}`}>
          {p.range} · semua cabang · Diperbarui <time dateTime="2026-12-04T09:00+07:00">4 Des 2026, 09.00 WIB</time>
        </span>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<WalletIcon />}
              title="Omzet"
              value={empty ? undefined : shortRupiah(p.revenue)}
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(p.revenue, p.prev.revenue), label: p.vs }}
            />
            <Tiny.Area data={WEEKLY_REVENUE} height={32} className="mt-3" aria-label="Omzet per minggu, 12 minggu terakhir" />
            <Go to={`#/pipeline?tahap=menang&${period}`} what={`Pipeline: deal menang ${p.range}`} className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat deal menang
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<HandshakeIcon />}
              title="Deal menang"
              value={empty ? undefined : p.won}
              groupSeparator="."
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(p.won, p.prev.won), label: p.vs }}
            />
            <Tiny.Column data={WON_BY_MONTH.slice(0, DEC)} labels={MONTHS_12.slice(0, DEC)} height={32} className="mt-3" aria-label="Deal menang per bulan, Jan–Nov 2026" />
            <Go to={`#/pipeline?tahap=menang&${period}`} what={`Pipeline: ${p.won} deal menang ${p.range}`} className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat {empty ? '' : `${p.won} `}deal
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<TargetIcon />}
              title="Tingkat kemenangan"
              value={empty ? undefined : p.winRate}
              precision={Number.isInteger(p.winRate) ? 0 : 1}
              decimalSeparator=","
              suffix="%"
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: round1(p.winRate - p.prev.winRate), suffix: ' poin', label: p.vs }}
            />
            <Progress percent={empty ? 0 : p.winRate} showInfo={false} size="small" className="mt-4" aria-label={`Tingkat kemenangan ${empty ? 0 : fmt1(p.winRate)}%`} />
            <Go to={`#/pipeline?tahap=menang,kalah&${period}`} what={`Pipeline: deal menang dan kalah ${p.range}`} className={`mt-2 inline-block text-sm ${LINK}`}>
              Lihat deal yang selesai
            </Go>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="h-full">
            <Statistic
              variant="tile"
              icon={<ReceiptIcon />}
              title="Rata-rata nilai deal menang"
              value={empty ? undefined : shortRupiah(avgDeal)}
              loading={kpiLoading}
              period={p.range}
              trend={empty ? undefined : { value: change(avgDeal, prevAvgDeal), label: p.vs }}
            />
            <Go to={`#/pipeline?tahap=menang&urut=nilai&${period}`} what={`Pipeline: deal menang ${p.range}, nilai terbesar dulu`} className={`mt-3 inline-block text-sm ${LINK}`}>
              Lihat dari nilai terbesar
            </Go>
          </Card>
        </Col>

        {/* What needs action comes first: right after the KPIs, before any chart */}
        <Col span={24}>
          <Card
            title="Perlu ditindak"
            extra={
              <Go to="#/pipeline?terlambat=1" what="Pipeline: deal yang lewat tanggal tutup" className={`text-sm ${LINK}`}>
                Lihat semua
              </Go>
            }
          >
            {!empty && !kpiLoading && gap > 0 && (
              <Alert
                type="warning"
                showIcon
                className="mb-4"
                message={`Peluang ditutup Desember ${shortRupiah(PIPELINE_DEC)}, kurang ${shortRupiah(gap)} dari sisa target 2026 (${shortRupiah(YEAR_LEFT)})`}
                description="Walau semua peluang itu menang, target tahun ini belum tercapai. Tambah peluang baru atau majukan deal yang tutup Januari."
                action={
                  <Go to="#/pipeline?tutup=2026-12&status=terbuka" what={`Pipeline: ${openDecember.length} deal terbuka yang tutup Desember`} className={`text-sm ${LINK}`}>
                    Lihat peluang Desember
                  </Go>
                }
              />
            )}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Deal lewat tanggal tutup</h3>
                <Table
                  aria-label="Deal lewat tanggal tutup"
                  size="small"
                  pagination={false}
                  rowKey="key"
                  dataSource={empty || kpiLoading ? [] : lateDeals}
                  loading={kpiLoading}
                  locale={{ emptyText: 'Tidak ada deal yang lewat tanggal tutup' }}
                  scroll={{ x: 'max-content' }}
                  columns={[
                    {
                      title: 'Deal',
                      dataIndex: 'key',
                      render: (k, r) => (
                        <Go to={`#/pipeline/${k}`} what={`deal ${k}: ${r.title}`}>
                          {k}
                        </Go>
                      ),
                    },
                    { title: 'Judul', dataIndex: 'title' },
                    { title: 'Pelanggan', dataIndex: 'customer' },
                    { title: 'Pemilik', dataIndex: 'owner' },
                    { title: 'Nilai', dataIndex: 'value', align: 'right', render: shortRupiah },
                    {
                      title: 'Tanggal tutup',
                      dataIndex: 'close',
                      render: (c, r) => (
                        <span className="whitespace-nowrap">
                          {formatDate(c)}
                          <span className={`block text-xs ${MUTED}`}>lewat {r.daysLate} hari</span>
                        </span>
                      ),
                    },
                  ]}
                />
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">Penawaran hampir kedaluwarsa</h3>
                {kpiLoading ? (
                  <Skeleton active paragraph={{ rows: 2 }} title={false} />
                ) : empty ? (
                  <p className={`text-sm ${MUTED}`}>Tidak ada penawaran yang berakhir 7 hari ke depan</p>
                ) : (
                  <ul className="grid gap-2 text-sm">
                    {EXPIRING.map((q) => (
                      <li key={q.key} className="flex flex-wrap items-baseline gap-x-2">
                        <Go to={`#/penawaran/${q.key}`} what={`penawaran ${q.key} untuk ${q.customer}`}>
                          {q.key}
                        </Go>
                        <span className="min-w-0 truncate">{q.customer}</span>
                        <span className="ml-auto tabular-nums">{shortRupiah(q.value)}</span>
                        <span className={`w-full text-xs ${MUTED}`}>Berlaku sampai {formatDate(q.validUntil)} (sisa {Math.round((q.validUntil - NOW) / DAY)} hari)</span>
                      </li>
                    ))}
                  </ul>
                )}
                {!empty && !kpiLoading && (
                  <Go to="#/penawaran?berakhir=7-hari" what="Daftar penawaran yang berakhir 7 hari ke depan" className={`mt-2 inline-block text-sm ${LINK}`}>
                    Lihat semua penawaran ini
                  </Go>
                )}
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card title="Pencapaian target" className="h-full">
            <div className="grid grid-cols-2 gap-2">
              <div className="text-center">
                <Gauge value={empty ? undefined : yearReach} ranges={paceRanges(YEAR_PACE)} target={YEAR_PACE} formatter={pct} title="tahun 2026" size="small" loading={kpiLoading} aria-label="Pencapaian target tahun 2026" />
                <p className={`mt-1 text-xs tabular-nums ${MUTED}`}>
                  {shortRupiah(YEAR_REVENUE)} dari {shortRupiah(YEAR_TARGET)}
                </p>
              </div>
              <div className="text-center">
                <Gauge value={empty ? undefined : monthReach} ranges={paceRanges(MONTH_PACE)} target={MONTH_PACE} formatter={pct} title="Desember" size="small" loading={kpiLoading} aria-label="Pencapaian target Desember" />
                <p className={`mt-1 text-xs tabular-nums ${MUTED}`}>
                  {shortRupiah(MONTH_REVENUE[DEC])} dari {shortRupiah(MONTH_TARGET_DEC)}
                </p>
              </div>
            </div>
            <p className={`mt-4 text-xs ${MUTED}`}>
              Penanda di busur: posisi yang seharusnya dicapai per hari ini ({YEAR_PACE}% untuk tahun, {MONTH_PACE}% untuk Desember). Di bawah 90% dari penanda itu: Tertinggal.
            </p>
            <dl className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t border-line pt-4 text-sm dark:border-line-dark">
              <dt className={MUTED}>Sisa target 2026</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah(YEAR_LEFT)}</dd>
              <dt className={MUTED}>Perlu per hari kerja untuk target 2026 ({WORKDAYS_LEFT} hari kerja lagi)</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah(YEAR_LEFT / WORKDAYS_LEFT)}</dd>
              <dt className={MUTED}>Perlu per hari kerja untuk target Desember</dt>
              <dd className="text-right font-medium tabular-nums">{shortRupiah(MONTH_LEFT / WORKDAYS_LEFT)}</dd>
              <dt className={MUTED}>Peluang ditutup Desember ({openDecember.length} deal terbuka)</dt>
              <dd className="text-right font-medium tabular-nums">
                <Go to="#/pipeline?tutup=2026-12&status=terbuka" what={`Pipeline: ${openDecember.length} deal terbuka yang tutup Desember`}>
                  {shortRupiah(PIPELINE_DEC)}
                </Go>
              </dd>
            </dl>
          </Card>
        </Col>
        <Col xs={24} xl={15}>
          <Card title="Omzet dan target per bulan, Jan–Nov 2026" className="h-full">
            <Line
              data={empty ? [] : monthly}
              xField="bulan"
              yField="nilai"
              seriesField="seri"
              point
              height={300}
              loading={isLoading('monthly')}
              emptyText="Belum ada omzet tahun ini"
              meta={{ bulan: { alias: 'Bulan' }, nilai: { alias: 'Nilai', formatter: shortRupiah }, seri: { alias: 'Seri' } }}
              summary={`Omzet mencapai target pada ${aboveTarget} dari 11 bulan. November ${shortRupiah(MONTH_REVENUE[10])} dari target ${shortRupiah(MONTH_TARGET[10])}. Desember baru berjalan 4 hari dan belum masuk grafik.`}
              tableToggle
              aria-label="Omzet dan target per bulan 2026"
            />
          </Card>
        </Col>

        <Col xs={24} xl={10}>
          <Card title={`Konversi tahap, ${p.range}`} className="h-full">
            <p className={`mb-2 text-xs ${MUTED}`}>Garis putus: {p.vs.replace('dibanding ', '')} (sama panjang)</p>
            <Funnel
              data={empty ? [] : funnel}
              xField="tahap"
              yField="jumlah"
              compareField="lalu"
              color={STAGE_COLORS}
              height={260}
              loading={isLoading('funnel')}
              error={errorOf('funnel', 'Konversi tahap tidak bisa dimuat.')}
              onRetry={() => retry('funnel')}
              emptyText="Belum ada deal di periode ini"
              meta={{ tahap: { alias: 'Tahap' }, jumlah: { alias: 'Deal' }, lalu: { alias: p.vs.replace('dibanding ', '') } }}
              aria-label={`Konversi tahap penjualan, ${p.range}`}
            />
            {/* each stage opens the pipeline filtered to it */}
            {!empty && !failed.includes('funnel') && !isLoading('funnel') && (
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                {STAGE_NAMES.map(([key, name], i) => (
                  <li key={key} className="flex items-center gap-2">
                    <Go to={`#/pipeline?tahap=${key}&${period}`} what={`Pipeline: tahap ${name}, ${p.range}`}>
                      {name}
                    </Go>
                    <span className={`ml-auto tabular-nums ${MUTED}`}>{p.funnel[i].toLocaleString('id-ID')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Col>
        <Col xs={24} xl={14}>
          <Card title="Peringkat tenaga penjualan, 1 Jan–4 Des 2026" className="h-full">
            {isLoading('leaders') ? (
              <Skeleton active avatar paragraph={{ rows: 4 }} />
            ) : failed.includes('leaders') ? (
              <div className="grid justify-items-start gap-2 text-sm" role="alert">
                <p>Peringkat tenaga penjualan tidak bisa dimuat.</p>
                <Button size="small" onClick={() => retry('leaders')}>
                  Muat ulang
                </Button>
              </div>
            ) : empty ? (
              <p className={`text-sm ${MUTED}`}>Belum ada omzet tenaga penjualan di periode ini</p>
            ) : (
              <>
                <p className={`mb-3 text-xs ${MUTED}`}>Sesuai jalur: minimal {YEAR_PACE}% target per hari ini. Perlu dikejar: sampai 10% di bawahnya.</p>
                <ol className="grid gap-4">
                  {LEADERBOARD.map((r, i) => {
                    const reach = Math.round((r.revenue / r.target) * 100);
                    const status = statusOf(reach, YEAR_PACE);
                    return (
                      <li key={r.name} className="flex items-center gap-3">
                        <span
                          className={
                            i === 0
                              ? 'relative grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary-strong tabular-nums dark:bg-primary/20 dark:text-primary-light'
                              : 'relative grid size-7 shrink-0 place-items-center rounded-full bg-black/5 text-sm font-semibold text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75'
                          }
                        >
                          <span className="sr-only">Peringkat </span>
                          {i + 1}
                        </span>
                        <Avatar size="small" variant="gradient" seed={r.name}>
                          {initialsOf(r.name)}
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <Go to={`#/pipeline?pemilik=${encodeURIComponent(r.name)}`} what={`Pipeline milik ${r.name}`} className={`truncate ${LINK}`}>
                              {r.name}
                            </Go>
                            <span className={`text-xs ${MUTED}`}>
                              {r.branch} · {r.won} deal
                            </span>
                            <span className="ml-auto text-sm font-semibold tabular-nums">{shortRupiah(r.revenue)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress percent={Math.min(reach, 100)} format={() => `${reach}%`} size="small" status={STATUS_BAR[status]} className="min-w-0 flex-1" aria-label={`${r.name} mencapai ${reach}% target, ${status}`} />
                            <span className={`shrink-0 text-xs font-medium ${STATUS_TEXT[status]}`}>{status}</span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {UNASSIGNED_TARGET > 0 && (
                  <p className="mt-4 flex flex-wrap justify-between gap-x-4 border-t border-line pt-3 text-sm dark:border-line-dark">
                    <span className={MUTED}>Target yang belum dibagi ke tenaga penjualan</span>
                    <span className="tabular-nums">
                      {shortRupiah(UNASSIGNED_TARGET)} dari {shortRupiah(YEAR_TARGET)}
                    </span>
                  </p>
                )}
              </>
            )}
          </Card>
        </Col>

        <Col span={24}>
          <Card
            title="Pelanggan teratas, 1 Jan–4 Des 2026"
            extra={
              <Go to="#/pelanggan?urut=omzet" what="Daftar pelanggan, omzet terbesar dulu" className={`text-sm ${LINK}`}>
                Lihat semua
              </Go>
            }
          >
            <Table
              aria-label="Pelanggan teratas"
              size="small"
              pagination={false}
              rowKey="key"
              dataSource={empty || kpiLoading ? [] : TOP_CUSTOMERS}
              loading={kpiLoading}
              locale={{ emptyText: 'Belum ada pesanan pelanggan tahun ini' }}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: '#', key: 'rank', width: 48, render: (_, r, i) => <span className={`tabular-nums ${MUTED}`}>{i + 1}</span> },
                { title: 'Pelanggan', dataIndex: 'customer' },
                { title: 'Segmen', dataIndex: 'segment', render: (s) => <Tag>{s}</Tag> },
                { title: 'Pesanan', dataIndex: 'orders', align: 'right' },
                { title: 'Omzet tahun ini', dataIndex: 'revenue', align: 'right', render: rupiah, sorter: (a, b) => a.revenue - b.revenue },
                {
                  title: 'Dibanding 1 Jan–4 Des 2025',
                  dataIndex: 'growth',
                  align: 'right',
                  render: (g) => <Tag color={g >= 0 ? 'success' : 'error'}>{`${g >= 0 ? '+' : '−'}${Math.abs(g)}%`}</Tag>,
                },
                {
                  title: 'Porsi omzet',
                  key: 'share',
                  width: 160,
                  render: (_, r) => <Progress percent={Math.round((r.revenue / YEAR_REVENUE) * 100)} size="small" aria-label={`Porsi omzet ${r.customer}`} />,
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </SalesShell>
  );
}
