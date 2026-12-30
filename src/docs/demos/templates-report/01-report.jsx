/**
 * title: Laporan pembelian
 * title.en: Purchasing report
 * description: Halaman laporan siap salin: filter periode (kuartal, semester, tahun), departemen (pilihan ganda), dan dimensi pengelompokan (departemen, kategori, atau vendor). Satu baris ringkasan menyebut periode, departemen, dan waktu data. Periode yang masih berjalan dihitung sampai hari ini dan dibandingkan dengan rentang yang sama panjang di periode sebelumnya. Di bawahnya empat Statistic dengan tren, grafik Column bertumpuk per bulan (bisa ditampilkan sebagai tabel) dan Pie porsi per dimensi (paling banyak lima irisan). Table memakai groupBy dengan aggregate per kolom dan total keseluruhan lewat summary. Ekspor Excel dan Pratinjau cetak memuat kolom yang sama dengan layar, ditambah waktu data. Keadaan memuat, gagal, dan kosong bisa dicoba dari baris pratinjau. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy report page: filters for the period (quarter, half year, year), departments (multiple choice) and the grouping dimension (department, category or vendor). One summary line names the period, departments and data time. A period still running counts up to today and is compared with an equally long range of the previous period. Below it four Statistics with a trend, a stacked Column chart per month (can be shown as a table) and a Pie of the share per dimension (at most five slices). The Table uses groupBy with aggregate per column and a grand total through summary. Excel export and Print preview hold the same columns as the screen, plus the data time. The loading, failed and empty states can be tried from the preview bar. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 1000
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BoxesIcon,
  Button,
  Card,
  Col,
  Column,
  ConfigProvider,
  Empty,
  Grid,
  FileSpreadsheetIcon,
  Modal,
  Pie,
  PrintLayout,
  PrinterIcon,
  Radio,
  ReceiptIcon,
  Row,
  Segmented,
  Select,
  Statistic,
  StoreIcon,
  Table,
  WalletIcon,
  downloadBytes,
  idID,
  message,
  writeXlsx,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { CATEGORIES, COMPANY, DEPARTMENTS, HOUR, MONTHS, NOW, PURCHASES, formatDate, formatTime, qty, rupiah, shortRupiah } from '../templates-common-shared/_data.js';
import { useUrlState } from '../templates-shared/_url.js';

const YEAR = 2026;
// "today" in the company time zone (WIB); a period that holds it is still running
const TODAY = (() => {
  const d = new Date(NOW + 7 * HOUR);
  return { month: d.getUTCMonth(), day: d.getUTCDate() };
})();
const dayMonth = (day, m) => `${day} ${MONTHS[m]}`;
/** When the numbers were taken; shown above the KPIs, in the Excel file and on the printout. */
const DATA_AS_OF = `Data per ${dayMonth(TODAY.day, TODAY.month)} ${YEAR}, ${formatTime(NOW)} WIB`;

const PERIODS = [
  { value: 'q4', label: 'Kuartal 4 2026', months: [9, 10, 11], prev: 'q3' },
  { value: 'q3', label: 'Kuartal 3 2026', months: [6, 7, 8], prev: 'q2' },
  { value: 'q2', label: 'Kuartal 2 2026', months: [3, 4, 5] },
  { value: 'h2', label: 'Semester 2 2026', months: [6, 7, 8, 9, 10, 11], prev: 'h1' },
  { value: 'h1', label: 'Semester 1 2026', months: [0, 1, 2, 3, 4, 5] },
  { value: 'y', label: 'Tahun 2026', months: MONTHS.map((_, i) => i) },
];
const periodOf = (v) => PERIODS.find((p) => p.value === v);

/**
 * The months a period really covers. A running period stops at today: its last month counts only `days` days, and the
 * comparison takes the same number of months and days from the start of the previous period (1 Oct–4 Dec vs 1 Jul–4 Sep).
 */
function spanOf(period) {
  const k = period.months.indexOf(TODAY.month);
  const running = k >= 0;
  const cut = (months) => (running ? months.slice(0, k + 1).map((m, i) => ({ m, days: i === k ? TODAY.day : null })) : months.map((m) => ({ m, days: null })));
  const prev = period.prev ? periodOf(period.prev) : null;
  const prevMonths = prev ? cut(prev.months) : null;
  return {
    running,
    months: cut(period.months),
    label: running ? `${period.label} (s.d. ${dayMonth(TODAY.day, TODAY.month)})` : period.label,
    prevMonths,
    prevLabel: prev && (running ? `1 ${MONTHS[prevMonths[0].m]}–${dayMonth(TODAY.day, prevMonths[prevMonths.length - 1].m)} ${YEAR}` : prev.label),
  };
}

const daysIn = (m) => new Date(Date.UTC(YEAR, m + 1, 0)).getUTCDate();
/**
 * The sample data has one row per month; for a part of a month only the rows "bought" in its first `days` days count
 * (a fixed spread over the month). In your app the server filters by date instead.
 */
const inFirstDays = (r, days) => days == null || (DEPARTMENTS.indexOf(r.department) * 6 + CATEGORIES.indexOf(r.category) + r.month * 13) % daysIn(r.month) < days;

/** Grouping dimension and the breakdown shown inside each group. */
const DIMENSIONS = {
  department: { label: 'Departemen', sub: 'category', subLabel: 'Kategori' },
  category: { label: 'Kategori', sub: 'vendor', subLabel: 'Vendor' },
  vendor: { label: 'Vendor', sub: 'category', subLabel: 'Kategori' },
};
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const percent = (v) => `${(v * 100).toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
const change = (now, before) => (before ? Math.round(((now - before) / before) * 1000) / 10 : undefined);

/** Rows of the given months (each maybe cut to its first days) and department choice. */
const pick = (months, depts) =>
  months ? PURCHASES.filter((p) => months.some((x) => x.m === p.month && inFirstDays(p, x.days)) && (!depts.length || depts.includes(p.department))) : [];

/** One row per group × breakdown with PO count, value and share, groups ordered by their total. */
function summarize(rows, dim) {
  const { sub } = DIMENSIONS[dim];
  const total = sum(rows, (r) => r.amount) || 1;
  const map = new Map();
  for (const r of rows) {
    const k = `${r[dim]}|${r[sub]}`;
    const cur = map.get(k) ?? { key: k, group: r[dim], name: r[sub], poCount: 0, amount: 0 };
    cur.poCount += r.poCount;
    cur.amount += r.amount;
    map.set(k, cur);
  }
  const list = [...map.values()].map((r) => ({ ...r, share: r.amount / total }));
  const groupTotal = (g) => sum(list.filter((r) => r.group === g), (r) => r.amount);
  return list.sort((a, b) => groupTotal(b.group) - groupTotal(a.group) || a.group.localeCompare(b.group) || b.amount - a.amount);
}

// the address keeps the choices: ?periode=q3&departemen=IT,Gudang&per=vendor
const VIEW = { periode: 'q4', departemen: [], per: 'department' };
const VALID = { periode: (v) => !!periodOf(v), departemen: (v) => DEPARTMENTS.includes(v), per: (v) => Object.hasOwn(DIMENSIONS, v) };

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];
const LOAD_ERROR = 'Laporan gagal dimuat. Periksa koneksi, lalu muat ulang.';
const EMPTY_TEXT = 'Tidak ada pembelian di periode ini';

// Excel cell looks: bold column heads, subtotals and total
const BOLD = { bold: true };
const HEAD = { bold: true, fill: '#EEF2F7', border: true };
const b = (value) => ({ value, style: BOLD });

export default function Demo() {
  const [{ periode: periodKey, departemen: depts, per: dim }, changeView] = useUrlState(VIEW, VALID);
  const setPeriodKey = (v) => changeView({ periode: v });
  const setDepts = (v) => changeView({ departemen: v });
  const setDim = (v) => changeView({ per: v });
  const wide = Grid.useBreakpoint().md;
  const [printing, setPrinting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [preview, setPreviewState] = useState('data');
  const [retrying, setRetrying] = useState(false);
  const previewId = useId();
  const timers = useRef([]);
  const alive = useRef(true);
  useEffect(() => {
    const pending = timers.current;
    alive.current = true;
    return () => {
      alive.current = false;
      pending.forEach(clearTimeout);
    };
  }, []);

  const setPreview = (v) => {
    setPreviewState(v);
    setRetrying(false);
  };
  const retry = () => {
    setPreviewState('data');
    setRetrying(true);
    timers.current.push(setTimeout(() => alive.current && setRetrying(false), 800));
  };
  const loading = preview === 'loading' || retrying;
  const failed = preview === 'error';
  const blank = preview === 'empty';
  const ready = !loading && !failed;

  const period = periodOf(periodKey);
  const span = useMemo(() => spanOf(period), [period]);
  const allRows = useMemo(() => pick(span.months, depts), [span, depts]);
  const shown = ready && !blank;
  const rows = useMemo(() => (shown ? allRows : []), [shown, allRows]);
  const prevRows = useMemo(() => pick(span.prevMonths, depts), [span, depts]);
  const table = useMemo(() => summarize(rows, dim), [rows, dim]);
  const { label: dimLabel, subLabel } = DIMENSIONS[dim];
  const deptText = depts.length ? depts.join(', ') : 'Semua departemen';

  const total = sum(rows, (r) => r.amount);
  const pos = sum(rows, (r) => r.poCount);
  const prevTotal = sum(prevRows, (r) => r.amount);
  const prevPos = sum(prevRows, (r) => r.poCount);
  const vendors = new Set(rows.map((r) => r.vendor)).size;
  const trend = (now, before, good = 'up') => (span.prevLabel && before && rows.length ? { value: change(now, before), suffix: '%', label: `dibanding ${span.prevLabel}`, good } : undefined);

  const groupNames = [...new Set(table.map((r) => r.group))];
  const monthLabel = (x) => (x.days ? `${MONTHS[x.m]} (s.d. ${x.days})` : MONTHS[x.m]);
  const byMonth = rows.length
    ? span.months.flatMap((x) => {
        const inMonth = rows.filter((r) => r.month === x.m);
        return groupNames.map((g) => ({ month: monthLabel(x), [dimLabel]: g, value: sum(inMonth.filter((r) => r[dim] === g), (r) => r.amount) }));
      })
    : [];
  const byGroup = groupNames.map((g) => ({ name: g, value: sum(table.filter((r) => r.group === g), (r) => r.amount) }));

  const avg = (r) => (r.poCount ? r.amount / r.poCount : 0);
  // on a phone the average and the share leave the table (the Excel file and the printout keep them)
  const columns = [
    { title: subLabel, dataIndex: 'name', width: wide ? 220 : 120 },
    { title: wide ? 'Jumlah PO' : 'PO', dataIndex: 'poCount', align: 'right', width: wide ? 110 : 55, render: qty, aggregate: 'sum', aggregateRender: (v) => <strong className="tabular-nums">{qty(v)}</strong> },
    {
      title: wide ? 'Nilai pembelian' : 'Nilai',
      dataIndex: 'amount',
      align: 'right',
      width: wide ? 170 : 130,
      render: (v) => <span className="tabular-nums">{rupiah(v)}</span>,
      aggregate: 'sum',
      aggregateRender: (v) => <strong className="tabular-nums">{rupiah(v)}</strong>,
    },
    wide && {
      title: 'Rata-rata per PO',
      key: 'avg',
      align: 'right',
      width: 160,
      render: (_, r) => <span className="tabular-nums">{rupiah(avg(r))}</span>,
      aggregate: (list) => avg({ amount: sum(list, (r) => r.amount), poCount: sum(list, (r) => r.poCount) }),
      aggregateRender: (v) => <strong className="tabular-nums">{rupiah(v)}</strong>,
    },
    wide && { title: 'Porsi', dataIndex: 'share', align: 'right', width: 90, render: percent, aggregate: 'sum', aggregateRender: (v) => <strong className="tabular-nums">{percent(v)}</strong> },
  ].filter(Boolean);

  // grouped rows for the Excel file and the printout: group, its lines, then its subtotal
  const groups = groupNames.map((g) => {
    const lines = table.filter((r) => r.group === g);
    return { name: g, lines, poCount: sum(lines, (r) => r.poCount), amount: sum(lines, (r) => r.amount), share: sum(lines, (r) => r.share) };
  });

  // why the file and the printout are not available, shown on the buttons
  const blocked = loading ? 'Tunggu sampai laporan selesai dimuat' : failed ? 'Laporan gagal dimuat, muat ulang dulu' : rows.length ? undefined : 'Tidak ada data untuk pilihan ini';

  const fileName = `laporan-pembelian-${periodKey}.xlsx`;
  const exportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // same columns and order as the table on screen; the first five rows (title, filters, data time, head) stay in view
      const sheetRows = [
        [b(`Laporan pembelian per ${dimLabel.toLowerCase()} — ${span.label}`)],
        [`Departemen: ${deptText} · dibuat ${formatDate(NOW)}`],
        [DATA_AS_OF],
        [],
        [dimLabel, subLabel, 'Jumlah PO', 'Nilai pembelian (Rp)', 'Rata-rata per PO (Rp)', 'Porsi'].map((v) => ({ value: v, style: HEAD })),
        ...groups.flatMap((g) => [
          ...g.lines.map((r) => [g.name, r.name, r.poCount, r.amount, avg(r), r.share]),
          [b(`Subtotal ${g.name}`), '', b(g.poCount), b(g.amount), b(avg(g)), b(g.share)],
        ]),
        [b('Total keseluruhan'), '', b(pos), b(total), b(pos ? total / pos : 0), b(1)],
      ];
      // the monthly numbers of the chart, so they are not only in a picture
      const monthRows = [
        [b(`Pembelian per bulan dan ${dimLabel.toLowerCase()} — ${span.label}`)],
        [DATA_AS_OF],
        [],
        ['Bulan', ...groupNames, 'Total'].map((v) => ({ value: v, style: HEAD })),
        ...span.months.map((x) => {
          const values = groupNames.map((g) => sum(rows.filter((r) => r.month === x.m && r[dim] === g), (r) => r.amount));
          return [monthLabel(x), ...values, b(sum(values, (v) => v))];
        }),
      ];
      const money = { width: 22, numFmt: '#,##0' };
      const bytes = await writeXlsx([
        { name: 'Laporan', rows: sheetRows, freeze: { rows: 5 }, columns: [{ width: 28 }, { width: 28 }, { width: 12, numFmt: '#,##0' }, money, money, { width: 10, numFmt: '0.0%' }] },
        { name: 'Per bulan', rows: monthRows, freeze: { rows: 4 }, columns: [{ width: 14 }, ...groupNames.map(() => money), money] },
      ]);
      downloadBytes(bytes, fileName);
      message.success(`${fileName} diunduh`);
    } catch {
      message.error('File gagal dibuat. Coba lagi.');
    } finally {
      if (alive.current) setExporting(false);
    }
  };

  const printData = groups.flatMap((g) => [
    { key: `${g.name}-h`, kind: 'group', name: g.name },
    ...g.lines.map((r) => ({ ...r, kind: 'line' })),
    { key: `${g.name}-s`, kind: 'subtotal', name: `Subtotal ${g.name}`, poCount: g.poCount, amount: g.amount, share: g.share },
  ]);
  const strong = (r, text) => (r.kind === 'line' ? text : <strong>{text}</strong>);

  // empty: offer the way out that fits the filters
  const emptyAction = depts.length ? (
    <Button
      size="small"
      onClick={() => {
        setDepts([]);
        setPreview('data');
      }}
    >
      Hapus filter departemen
    </Button>
  ) : period.prev ? (
    <Button
      size="small"
      onClick={() => {
        setPeriodKey(period.prev);
        setPreview('data');
      }}
    >
      Lihat {periodOf(period.prev).label}
    </Button>
  ) : null;

  const statError = failed ? true : undefined;

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="report" title="Laporan pembelian" breadcrumb={[{ title: 'Laporan' }, { title: 'Pembelian' }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex items-center gap-2">
            <span id={`${previewId}-state`}>Keadaan</span>
            <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
          </span>
        </div>

        <Card className="mb-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid w-full gap-1 text-sm sm:w-48">
              <span className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">Periode</span>
              <Select value={periodKey} onChange={setPeriodKey} options={PERIODS.map((p) => ({ label: p.label, value: p.value }))} aria-label="Periode" />
            </div>
            <div className="grid w-full gap-1 text-sm sm:w-72">
              <span className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">Departemen</span>
              <Select mode="multiple" value={depts} onChange={setDepts} allowClear placeholder="Semua departemen" options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} aria-label="Departemen" />
            </div>
            <div className="grid gap-1 text-sm">
              <span id="report-dim" className="text-xs font-medium text-ink/75 dark:text-ink-dark/75">
                Kelompokkan per
              </span>
              <Radio.Group
                optionType="button"
                value={dim}
                onChange={(e) => setDim(e.target.value)}
                aria-labelledby="report-dim"
                options={Object.entries(DIMENSIONS).map(([value, d]) => ({ label: d.label, value }))}
              />
            </div>
            <span className="flex w-full flex-wrap gap-2 lg:ml-auto lg:w-auto">
              <Button icon={<FileSpreadsheetIcon />} onClick={exportExcel} loading={exporting} disabled={!!blocked} disabledReason={blocked}>
                {exporting ? 'Membuat file…' : 'Ekspor Excel'}
              </Button>
              <Button icon={<PrinterIcon />} onClick={() => setPrinting(true)} disabled={!!blocked} disabledReason={blocked}>
                Pratinjau cetak
              </Button>
            </span>
          </div>
        </Card>

        {/* what the numbers below cover, and how fresh they are */}
        <p className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink/75 dark:text-ink-dark/75">
          <strong className="font-semibold text-ink dark:text-ink-dark">{span.label}</strong>
          <span>{deptText}</span>
          <span>
            <time dateTime={new Date(NOW).toISOString()}>{DATA_AS_OF}</time>
          </span>
          <span>PO = pesanan pembelian</span>
          {!span.prevLabel && <span>Tanpa perbandingan: belum ada data untuk periode sebelum {period.label}</span>}
        </p>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic
                variant="tile"
                icon={<WalletIcon />}
                color="primary"
                title="Total pembelian"
                value={total}
                formatter={shortRupiah}
                loading={loading}
                error={statError}
                period={span.label}
                trend={trend(total, prevTotal, 'down')}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ReceiptIcon />} color="primary" title="Jumlah PO" value={pos} formatter={qty} loading={loading} error={statError} period={span.label} trend={trend(pos, prevPos)} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic
                variant="tile"
                icon={<BoxesIcon />}
                color="primary"
                title="Rata-rata per PO"
                value={pos ? total / pos : 0}
                formatter={shortRupiah}
                loading={loading}
                error={statError}
                period={span.label}
                trend={trend(pos ? total / pos : 0, prevPos ? prevTotal / prevPos : 0, 'down')}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<StoreIcon />} color="primary" title="Vendor dipakai" value={vendors} loading={loading} error={statError} period={span.label} />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} xl={16}>
            <Card title={`Pembelian per bulan dan ${dimLabel.toLowerCase()} · ${span.label}`} className="h-full">
              <Column
                data={byMonth}
                xField="month"
                yField="value"
                colorField={dimLabel}
                stack
                pattern
                tableToggle
                height={280}
                loading={loading}
                error={failed ? LOAD_ERROR : undefined}
                onRetry={retry}
                emptyText={EMPTY_TEXT}
                meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }}
                aria-label={`Nilai pembelian per bulan, ditumpuk per ${dimLabel.toLowerCase()}, ${span.label}`}
              />
            </Card>
          </Col>
          <Col xs={24} xl={8}>
            <Card title={`Porsi per ${dimLabel.toLowerCase()} · ${span.label}`} className="h-full">
              <Pie
                data={byGroup}
                angleField="value"
                colorField="name"
                innerRadius={0.6}
                maxSlices={5}
                height={280}
                legend={{ position: 'bottom' }}
                loading={loading}
                error={failed ? LOAD_ERROR : undefined}
                onRetry={retry}
                emptyText={EMPTY_TEXT}
                meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }}
                aria-label={`Porsi nilai pembelian per ${dimLabel.toLowerCase()}, ${span.label}`}
              />
            </Card>
          </Col>
        </Row>

        <Card title={`Rincian per ${dimLabel.toLowerCase()} dan ${subLabel.toLowerCase()} · ${span.label}`}>
          {ready && !rows.length ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={depts.length ? `${EMPTY_TEXT} untuk ${deptText}` : EMPTY_TEXT}>
              {emptyAction}
            </Empty>
          ) : (
            <Table
              rowKey="key"
              dataSource={table}
              columns={columns}
              groupBy="group"
              groupRender={(key) => key}
              pagination={false}
              scroll={{ x: 'max-content' }}
              size={wide ? 'middle' : 'small'}
              loading={loading}
              error={failed ? LOAD_ERROR : undefined}
              onRetry={retry}
              aria-label={`Rincian laporan pembelian, ${span.label}`}
              locale={{ emptyText: EMPTY_TEXT }}
              summary={() =>
                rows.length ? (
                  <Table.Summary>
                    <Table.Summary.Row>
                      <Table.Summary.Cell>
                        <strong>Total keseluruhan</strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell align="right">
                        <strong className="tabular-nums">{qty(pos)}</strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell align="right">
                        <strong className="tabular-nums">{rupiah(total)}</strong>
                      </Table.Summary.Cell>
                      {wide && (
                        <>
                          <Table.Summary.Cell align="right">
                            <strong className="tabular-nums">{rupiah(pos ? total / pos : 0)}</strong>
                          </Table.Summary.Cell>
                          <Table.Summary.Cell align="right">
                            <strong className="tabular-nums">100,0%</strong>
                          </Table.Summary.Cell>
                        </>
                      )}
                    </Table.Summary.Row>
                  </Table.Summary>
                ) : null
              }
            />
          )}
        </Card>

        <Modal open={printing} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPrinting(false)}>
          <div className="overflow-x-auto">
            <PrintLayout
              company={COMPANY}
              title="LAPORAN PEMBELIAN"
              number={`LAP-2026-${periodKey.toUpperCase()}`}
              meta={[
                { label: 'Periode', value: span.label },
                { label: 'Per', value: dimLabel },
                { label: 'Departemen', value: deptText },
                { label: 'Waktu data', value: DATA_AS_OF.replace('Data per ', '') },
                { label: 'Dicetak', value: formatDate(NOW) },
              ]}
              footerNote={`Laporan pembelian · ${span.label} · ${DATA_AS_OF}`}
              signatures={[
                { role: 'Disusun oleh', name: COMMON_USER.name, title: 'Administrator Sistem' },
                { role: 'Diketahui', name: 'Arief Kurniawan', title: 'Manajer Pembelian' },
              ]}
              footer="Laporan ini dibuat dari sistem; angka dalam Rupiah sebelum pajak."
            >
              <div className="mb-4 grid grid-cols-3 gap-2 text-[11px]">
                {[
                  ['Total pembelian', rupiah(total)],
                  ['Jumlah PO', qty(pos)],
                  ['Vendor dipakai', qty(vendors)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded border border-neutral-300 px-2 py-1.5">
                    <div className="text-neutral-600">{label}</div>
                    <div className="text-sm font-semibold">{value}</div>
                  </div>
                ))}
              </div>
              {/* same columns and order as the table on screen */}
              <PrintLayout.Table
                columns={[
                  { key: 'name', title: `${dimLabel} / ${subLabel}`, render: (v, r) => (r.kind === 'line' ? <span className="pl-3">{v}</span> : <strong>{v}</strong>) },
                  { key: 'poCount', title: 'Jumlah PO', align: 'right', width: '10%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, qty(v))) },
                  { key: 'amount', title: 'Nilai (Rp)', align: 'right', width: '20%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, rupiah(v))) },
                  { key: 'avg', title: 'Rata-rata per PO (Rp)', align: 'right', width: '18%', render: (_, r) => (r.kind === 'group' ? '' : strong(r, rupiah(avg(r)))) },
                  { key: 'share', title: 'Porsi', align: 'right', width: '10%', render: (v, r) => (r.kind === 'group' ? '' : strong(r, percent(v))) },
                ]}
                data={printData}
                summary={[{ label: 'Total keseluruhan', value: rupiah(total), strong: true }]}
              />
            </PrintLayout>
          </div>
        </Modal>
      </CommonShell>
    </ConfigProvider>
  );
}
