/**
 * title: Dashboard anggaran
 * title.en: Budget dashboard
 * description: Halaman dashboard keuangan siap salin: pilihan periode dan lokasi yang menyaring data, peringatan di atas untuk departemen yang lewat anggaran atau hampir habis, empat kotak KPI (anggaran, realisasi, komitmen PO, sisa), tabel per departemen dengan komitmen, sisa, status berupa teks dan baris total, realisasi + komitmen terhadap anggaran per departemen (BudgetMeter), kategori biaya terbesar (Bar), tren realisasi dengan serapan kumulatif (DualAxes), jalan dari anggaran ke sisa (Waterfall), dan persetujuan yang menunggu. Nama departemen dan nomor dokumen membuka transaksi yang tersaring; tiap baris bisa mengajukan pindah anggaran atau tambahan anggaran dengan alasan dan alur persetujuan. Keadaan memuat, gagal per kartu, dan kosong bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy finance dashboard: period and location choices that filter the data, a warning on top for departments over budget or nearly used up, four KPI tiles (budget, actual, PO commitments, remaining), a per-department table with commitments, remaining, a text status and a total row, actual + commitments against the budget per department (BudgetMeter), the largest cost categories (Bar), the actual trend with cumulative absorption (DualAxes), the walk from budget to what is left (Waterfall), and waiting approvals. Department names and document numbers open the filtered transactions; each row can ask for a budget transfer or increase with a reason and the approval flow. The loading, per-card failure and empty states can be tried from the preview bar.
 * iframe: 1100
 */
import { useEffect, useId, useRef, useState } from 'react';
import {
  Alert,
  Bar,
  BudgetMeter,
  Button,
  Card,
  Col,
  ConfigProvider,
  CurrencyInput,
  DownloadIcon,
  Dropdown,
  DualAxes,
  Empty,
  Form,
  Input,
  LandmarkIcon,
  Modal,
  Pie,
  PiggyBankIcon,
  Progress,
  ReceiptTextIcon,
  Row,
  Segmented,
  Select,
  SlaBadge,
  Statistic,
  Table,
  Tag,
  WalletIcon,
  Waterfall,
  downloadBytes,
  message,
  writeXlsx,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, SLA_ID, rupiah, shortRupiah } from '../templates-shared/_data.js';
import { FIN_APP, FIN_MENU, FIN_NOTIFICATIONS, FIN_USER } from '../templates-fin-shared/_menu.jsx';
import { APPROVAL_HOURS, DEPT_BUDGETS, FIN_MONTHS, PENDING_APPROVALS } from '../templates-fin-shared/_data.js';
import { BUDGET_LOCATIONS, BUDGET_PERIODS, CATEGORY_BY_LOCATION, DEPT_BY_LOCATION, MONTHLY_BY_LOCATION, PENDING_LOCATION, REVISION_BY_LOCATION, REVISION_FLOW, TRANSFER_FLOW } from './_data.js';

const JT = 1e6;
// share of the budget where a department counts as nearly used up
const WARN_AT = 0.9;
const money = (v) => (v < 0 ? `−${shortRupiah(-v)}` : shortRupiah(v));
const pctOf = (part, whole) => `${Math.floor((part / whole) * 100)}%`;
const METER_ID = {
  budget: 'Anggaran',
  actual: 'Realisasi',
  committed: 'Komitmen PO',
  request: 'Diajukan',
  remaining: 'Sisa',
  over: 'Lewat anggaran',
  overBy: (a) => `Lewat anggaran ${a}`,
  nearLimit: 'Hampir habis',
  used: (p) => `${p} terpakai`,
  overShort: 'Lewat',
  nearShort: 'Hampir habis',
  ofBudget: (a) => `dari ${a}`,
  noBudget: 'Anggaran belum diatur',
};
const TYPE_COLORS = { 'Permintaan pembelian': 'processing', Invoice: 'warning', 'Penggantian biaya': 'success', 'Pindah anggaran': 'default', 'Tambah anggaran': 'default' };
const RANK = { over: 0, near: 1, ok: 2 };
const STATE_TAG = { over: { color: 'error', text: 'Lewat anggaran' }, near: { color: 'warning', text: 'Hampir habis' }, ok: { color: 'success', text: 'Aman' } };
const LINK = 'font-medium text-primary hover:underline dark:text-primary-light';
const MUTED = 'text-ink/65 dark:text-ink-dark/65';
const PERIOD_OPTIONS = Object.entries(BUDGET_PERIODS).map(([value, p]) => ({ value, label: p.label }));
const LOCATION_OPTIONS = ['Semua', ...BUDGET_LOCATIONS].map((l) => ({ value: l, label: l === 'Semua' ? 'Semua lokasi' : l }));

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal sebagian', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

/**
 * Every number of the page for one location ('Semua' = all) and period, computed from the per-location data.
 * Amounts are in rupiah. A department without a budget at the location is left out.
 */
function budgetModel(location, periodKey) {
  const p = BUDGET_PERIODS[periodKey];
  const locs = location === 'Semua' ? BUDGET_LOCATIONS : [location];
  // share of a location's yearly spend that falls in the period (its own monthly pattern)
  const weight = Object.fromEntries(
    locs.map((l) => {
      const months = MONTHLY_BY_LOCATION[l];
      return [l, p.months.reduce((s, m) => s + months[m], 0) / months.reduce((s, v) => s + v, 0)];
    })
  );
  const depts = DEPT_BUDGETS.map((d) => {
    const parts = locs.map((l) => DEPT_BY_LOCATION[d.key][l]);
    const budget = locs.reduce((s, l, i) => s + parts[i][0] * p.share, 0) * JT;
    const actual = locs.reduce((s, l, i) => s + parts[i][1] * weight[l], 0) * JT;
    const committed = p.open ? parts.reduce((s, x) => s + x[2], 0) * JT : 0;
    const left = budget - actual - committed;
    const ratio = budget > 0 ? (actual + committed) / budget : 0;
    return { key: d.key, department: d.department, cc: d.cc, budget, actual, committed, left, ratio, state: left < 0 ? 'over' : ratio >= WARN_AT ? 'near' : 'ok' };
  }).filter((d) => d.budget > 0);
  const total = depts.reduce((s, d) => ({ budget: s.budget + d.budget, actual: s.actual + d.actual, committed: s.committed + d.committed }), { budget: 0, actual: 0, committed: 0 });
  total.left = total.budget - total.actual - total.committed;
  const monthly = p.months.map((m) => locs.reduce((s, l) => s + MONTHLY_BY_LOCATION[l][m], 0) * JT);
  const categories = Object.entries(CATEGORY_BY_LOCATION)
    .map(([category, byLoc]) => ({ category, value: locs.reduce((s, l) => s + byLoc[l] * weight[l], 0) * JT }))
    .sort((a, b) => b.value - a.value);
  const revision = p.share === 1 ? locs.reduce((s, l) => s + REVISION_BY_LOCATION[l], 0) * JT : 0;
  const [now, before] = p.compare.map((m) => locs.reduce((s, l) => s + MONTHLY_BY_LOCATION[l][m], 0));
  return { p, depts, total, monthly, categories, revision, change: Math.round(((now - before) / before) * 1000) / 10, compareLabel: `${FIN_MONTHS[p.compare[0]]} vs ${FIN_MONTHS[p.compare[1]]}` };
}

/** Address of the transaction list of a department. In your app use your router path. */
const txHref = (d, location, periodKey) => `#/keuangan/transaksi?pusat-biaya=${encodeURIComponent(d.cc)}&lokasi=${encodeURIComponent(location)}&periode=${periodKey}`;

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

/**
 * Asks for more budget for one department: moved from another department, or a budget increase. Shows the remaining
 * before and after, and who approves it. After a change, Cancel / Esc ask first; a failed send keeps the input.
 */
function BudgetRequestModal({ target, depts, onClose, onSubmit }) {
  const [form] = Form.useForm();
  const [values, setValues] = useState({ kind: 'transfer' });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    []
  );
  useEffect(() => {
    setValues({ kind: 'transfer' });
    setDirty(false);
  }, [target]);

  const sources = depts.filter((d) => d.key !== target?.key && d.left > 0);
  const kind = values.kind ?? 'transfer';
  const from = sources.find((d) => d.key === values.from);
  const amount = values.amount > 0 ? values.amount : 0;
  const flow = kind === 'transfer' ? TRANSFER_FLOW.map((s) => (s === 'Kepala departemen asal' && from ? `Kepala ${from.department}` : s)) : REVISION_FLOW;

  const finish = async (v) => {
    setSaving(true);
    try {
      await onSubmit({ ...v, target, from: sources.find((d) => d.key === v.from) });
      if (alive.current) setDirty(false);
    } catch {
      if (alive.current) message.error('Pengajuan belum terkirim. Isian Anda masih ada; coba kirim lagi.');
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  return (
    <Modal
      open={!!target}
      title={target ? `Tambah anggaran ${target.department}` : ''}
      okText="Kirim pengajuan"
      cancelText="Batal"
      confirmLoading={saving}
      onOk={() => form.submit()}
      onCancel={onClose}
      dirty={dirty}
      locale={{ discardTitle: 'Buang pengajuan ini?', discardContent: 'Isian pengajuan akan hilang.', discardOk: 'Buang', discardCancel: 'Lanjut mengisi' }}
      destroyOnHidden
      width={560}
    >
      {target && (
        <Form
          form={form}
          layout="vertical"
          initialValues={{ kind: 'transfer' }}
          onValuesChange={(_, all) => {
            setValues(all);
            setDirty(true);
          }}
          onFinish={finish}
        >
          <Form.Item name="kind" label="Cara menambah">
            <Segmented
              options={[
                { value: 'transfer', label: 'Pindah dari departemen lain' },
                { value: 'revision', label: 'Revisi: tambah anggaran' },
              ]}
            />
          </Form.Item>
          {kind === 'transfer' && (
            <Form.Item name="from" label="Diambil dari" rules={[{ required: true, message: 'Pilih departemen asal' }]}>
              <Select placeholder="Pilih departemen yang masih punya sisa" options={sources.map((d) => ({ value: d.key, label: `${d.department} · sisa ${shortRupiah(d.left)}` }))} />
            </Form.Item>
          )}
          <Form.Item
            name="amount"
            label="Jumlah"
            rules={[
              { required: true, message: 'Isi jumlah' },
              { type: 'number', min: 1, message: 'Jumlah harus lebih dari 0' },
              { validator: (_, v) => (kind === 'transfer' && from && v > from.left ? Promise.reject(new Error(`Paling banyak ${rupiah(from.left)}, sisa ${from.department}`)) : Promise.resolve()) },
            ]}
          >
            <CurrencyInput min={0} placeholder="0" />
          </Form.Item>
          <Form.Item name="reason" label="Alasan" rules={[{ required: true, whitespace: true, message: 'Tulis alasannya' }, { min: 10, message: 'Minimal 10 huruf' }]}>
            <Input.TextArea rows={3} maxLength={300} showCount placeholder="mis. Kampanye akhir tahun sudah berjalan dan PO-nya sudah terbit" />
          </Form.Item>
          <dl className="grid gap-2 rounded-md bg-black/[0.03] p-3 text-sm dark:bg-white/5">
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt>Sisa {target.department}</dt>
              <dd className="tabular-nums">
                {money(target.left)} → <strong>{money(target.left + amount)}</strong>
              </dd>
            </div>
            {kind === 'transfer' && from && (
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt>Sisa {from.department}</dt>
                <dd className="tabular-nums">
                  {money(from.left)} → <strong>{money(from.left - amount)}</strong>
                </dd>
              </div>
            )}
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt>Disetujui oleh</dt>
              <dd>{flow.join(' → ')}</dd>
            </div>
          </dl>
        </Form>
      )}
    </Modal>
  );
}

export default function Demo() {
  const [location, setLocation] = useState('Semua');
  const [periodKey, setPeriodKey] = useState('year');
  const [preview, setPreviewState] = useState('data');
  const [failed, setFailed] = useState([]);
  const [retrying, setRetrying] = useState([]);
  const [requestFor, setRequestFor] = useState(null);
  const [sent, setSent] = useState([]);
  const timers = useRef([]);
  const alive = useRef(true);
  const ids = useId();
  useEffect(
    () => () => {
      alive.current = false;
      timers.current.forEach(clearTimeout);
    },
    []
  );

  const setPreview = (v) => {
    setPreviewState(v);
    // in the failure preview two cards fail and the rest of the page still shows
    setFailed(v === 'error' ? ['trend', 'approvals'] : []);
    setRetrying([]);
  };
  const retry = (key) => {
    setFailed((f) => f.filter((k) => k !== key));
    setRetrying((r) => [...r, key]);
    timers.current.push(setTimeout(() => setRetrying((r) => r.filter((k) => k !== key)), 800));
  };
  const loading = preview === 'loading';
  const isLoading = (key) => loading || retrying.includes(key);
  const errorOf = (key, text) => (failed.includes(key) ? text : undefined);
  const empty = preview === 'empty';

  const model = budgetModel(location, periodKey);
  const { p, total } = model;
  const depts = empty ? [] : model.depts;
  const over = depts.filter((d) => d.state === 'over').sort((a, b) => a.left - b.left);
  const near = depts.filter((d) => d.state === 'near').sort((a, b) => b.ratio - a.ratio);
  // the table and the meters put what needs action first: over budget, then nearly used up, then by use
  const ranked = [...depts].sort((a, b) => RANK[a.state] - RANK[b.state] || b.ratio - a.ratio);
  const where = location === 'Semua' ? 'semua lokasi' : location;
  const scope = `${p.label}, ${where}`;

  let running = 0;
  const trend = model.monthly.map((v, i) => {
    running += v;
    return { bulan: FIN_MONTHS[p.months[i]], realisasi: v, serapan: Math.round((running / total.budget) * 1000) / 10 };
  });
  const cat = (name) => model.categories.find((c) => c.category === name).value;
  const walk = [
    ...(model.revision > 0
      ? [
          { pos: 'Anggaran awal', nilai: total.budget - model.revision, type: 'total' },
          { pos: 'Revisi tengah tahun', nilai: model.revision },
          { pos: 'Anggaran berjalan', type: 'subtotal' },
        ]
      : [{ pos: 'Anggaran kuartal', nilai: total.budget, type: 'total' }]),
    { pos: 'Pemasaran & promosi', nilai: -cat('Pemasaran & promosi') },
    { pos: 'Sewa & utilitas', nilai: -cat('Sewa & utilitas') },
    { pos: 'Perjalanan & transport', nilai: -(cat('Perjalanan dinas') + cat('Transport & logistik')) },
    { pos: 'Jasa & lisensi', nilai: -(cat('Jasa profesional') + cat('Lisensi perangkat lunak')) },
    { pos: 'Lainnya', nilai: -(cat('ATK & perlengkapan') + cat('Lain-lain')) },
    ...(total.committed > 0 ? [{ pos: 'Komitmen PO', nilai: -total.committed }] : []),
    { pos: 'Sisa', type: 'total' },
  ];

  // approvals of the chosen location (sent requests of all locations show everywhere)
  const pending = empty
    ? []
    : [...sent, ...PENDING_APPROVALS.map((a) => ({ ...a, location: PENDING_LOCATION[a.key] }))]
        .filter((a) => location === 'Semua' || a.location === location || a.location === 'Semua')
        .sort((a, b) => b.amount - a.amount);
  const pendingByType = Object.entries(pending.reduce((acc, a) => ({ ...acc, [a.type]: (acc[a.type] ?? 0) + a.amount }), {})).map(([type, value]) => ({ type, value }));

  const leftColor = over.length ? 'danger' : near.length ? 'warning' : 'success';
  const leftNote = [`${((total.left / total.budget) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% dari anggaran`, over.length ? `${over.length} departemen lewat anggaran` : null].filter(Boolean).join(' · ');
  const used = (total.actual / total.budget) * 100;
  const tiles = [
    { key: 'budget', icon: <LandmarkIcon />, color: 'primary', title: 'Anggaran', value: total.budget, note: model.revision > 0 ? 'Termasuk revisi tengah tahun' : 'Seperempat anggaran tahunan' },
    { key: 'actual', icon: <ReceiptTextIcon />, color: 'info', title: 'Realisasi', value: total.actual, trend: { value: model.change, label: model.compareLabel, good: 'down' } },
    { key: 'committed', icon: <WalletIcon />, color: 'warning', title: 'Komitmen PO', value: total.committed, note: p.open ? 'PO terbit, belum ditagih' : 'Periode sudah ditutup: tidak ada PO terbuka' },
    { key: 'remaining', icon: <PiggyBankIcon />, color: leftColor, title: 'Sisa anggaran', value: total.left, note: leftNote },
  ];

  const submitRequest = async ({ kind, target, from, amount, reason }) => {
    // e.g. POST to the server; a short wait stands in for it
    await new Promise((r) => timers.current.push(setTimeout(r, 600)));
    if (!alive.current) return;
    const number = `BT-2026-${String(20 + sent.length).padStart(4, '0')}`;
    const title = kind === 'transfer' ? `${from.department} → ${target.department}: ${reason.trim()}` : `Tambah anggaran ${target.department}: ${reason.trim()}`;
    setSent((s) => [
      { key: number, type: kind === 'transfer' ? 'Pindah anggaran' : 'Tambah anggaran', number, title, department: target.department, amount, submitted: NOW, deadline: NOW + APPROVAL_HOURS * 36e5, location },
      ...s,
    ]);
    setRequestFor(null);
    message.success(`${number} dikirim untuk disetujui ${kind === 'transfer' ? `Kepala ${from.department}` : REVISION_FLOW[0]}`);
  };

  /** The table on screen as rows for a file: heads, one row per department, the total. Amounts are full rupiah. */
  const reportRows = () => [
    ['Pusat biaya', 'Departemen', 'Anggaran', 'Realisasi', 'Komitmen PO', 'Sisa', 'Terpakai (%)', 'Status'],
    ...ranked.map((d) => [d.cc, d.department, ...[d.budget, d.actual, d.committed, d.left].map(Math.round), Math.round(d.ratio * 1000) / 10, STATE_TAG[d.state].text]),
    ['', 'Total', ...[total.budget, total.actual, total.committed, total.left].map(Math.round), Math.round(((total.actual + total.committed) / total.budget) * 1000) / 10, ''],
  ];
  const [saving, setSaving] = useState(false);
  const downloadReport = async (format) => {
    // the name says what is inside: anggaran-2026-kuartal-iv-cabang-jakarta.xlsx
    const name = `anggaran-${p.label.includes('2026') ? '' : '2026-'}${p.label}-${where}`.toLowerCase().replaceAll(' ', '-') + `.${format}`;
    setSaving(true);
    try {
      const rows = reportRows();
      if (format === 'csv') {
        // semicolons and a decimal comma, as spreadsheet programs expect with Indonesian settings
        const text = rows.map((r) => r.map((v) => String(v).replace('.', ',')).join(';')).join('\r\n');
        downloadBytes(`\uFEFF${text}`, name, 'text/csv;charset=utf-8');
      } else {
        const money = { width: 18, numFmt: '#,##0' };
        const head = [[`Anggaran 2026, ${scope}`], [`${p.range} · realisasi sampai 4 Des 2026`], []];
        downloadBytes(
          await writeXlsx([
            { name: 'Per departemen', rows: [...head, ...rows], freeze: { rows: 4 }, columns: [{ width: 14 }, { width: 20 }, money, money, money, money, { width: 14 }, { width: 18 }] },
            { name: 'Per kategori', rows: [['Kategori', 'Realisasi'], ...model.categories.map((c) => [c.category, Math.round(c.value)])], columns: [{ width: 28 }, money] },
          ]),
          name
        );
      }
      message.success(`${name} diunduh`);
    } catch {
      message.error('File gagal dibuat. Coba lagi.');
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  const deptLink = (d) => (
    <Go to={txHref(d, location, periodKey)} what={`transaksi ${d.department} (${d.cc}), ${scope}`}>
      {d.department}
    </Go>
  );

  return (
    <Shell app={FIN_APP} menu={FIN_MENU} user={FIN_USER} notifications={FIN_NOTIFICATIONS} active="budget" title="Anggaran 2026" breadcrumb={[{ title: 'Anggaran' }]}>
      <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' } }}>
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
          <span className="flex items-center gap-2 text-sm">
            <span id={`${ids}-loc`}>Lokasi</span>
            <Select value={location} onChange={setLocation} options={LOCATION_OPTIONS} className="w-48" aria-labelledby={`${ids}-loc`} />
          </span>
          <span className={`text-sm ${MUTED}`}>
            {p.range} · Realisasi sampai <time dateTime="2026-12-04">4 Des 2026</time>
          </span>
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            disabled={!depts.length || loading}
            menu={{
              items: [
                { key: 'xlsx', label: 'Excel (.xlsx)' },
                { key: 'csv', label: 'CSV (.csv)' },
              ],
              onClick: ({ key }) => downloadReport(key),
            }}
          >
            <Button className="ml-auto" icon={<DownloadIcon />} loading={saving} disabled={!depts.length || loading} disabledReason={loading ? 'Tunggu sampai data selesai dimuat' : 'Tidak ada data untuk diunduh'}>
              Unduh laporan
            </Button>
          </Dropdown>
        </div>

        {/* What needs action comes first, in words and links, not only in color */}
        {!loading && (over.length > 0 || near.length > 0) && (
          <Alert
            type={over.length ? 'error' : 'warning'}
            showIcon
            role="status"
            className="mb-4"
            message={[over.length ? `${over.length} departemen lewat anggaran` : null, near.length ? `${near.length} hampir habis` : null].filter(Boolean).join(', ') + ` (${scope})`}
            description={
              <ul className="grid gap-1">
                {over.map((d) => (
                  <li key={d.key}>
                    {deptLink(d)} lewat anggaran {money(d.left)}: realisasi + komitmen {shortRupiah(d.actual + d.committed)} dari {shortRupiah(d.budget)}.
                  </li>
                ))}
                {near.map((d) => (
                  <li key={d.key}>
                    {deptLink(d)} hampir habis: {pctOf(d.actual + d.committed, d.budget)} terpakai, sisa {shortRupiah(d.left)}.
                  </li>
                ))}
              </ul>
            }
          />
        )}

        <Row gutter={[16, 16]}>
          {tiles.map((t) => (
            <Col key={t.key} xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={empty ? undefined : t.value} formatter={(v) => (v == null ? v : money(v))} trend={empty ? undefined : t.trend} period={p.range} loading={loading} />
                {t.key === 'actual' ? (
                  !empty && !loading && <Progress percent={Math.round(used * 10) / 10} size="small" className="mt-3" aria-label="Realisasi dari anggaran" />
                ) : (
                  !empty && <p className={`mt-3 text-xs ${MUTED}`}>{t.note}</p>
                )}
              </Card>
            </Col>
          ))}

          {/* The department table comes right after the KPIs; every number is text, the status is a word */}
          <Col span={24}>
            <Card title={`Pemakaian per departemen, ${scope}`}>
              <Table
                aria-label={`Pemakaian per departemen, ${scope}`}
                size="small"
                rowKey="key"
                pagination={false}
                dataSource={loading ? [] : ranked}
                loading={loading}
                locale={{ emptyText: `Belum ada anggaran atau realisasi untuk ${where} di ${p.label}` }}
                scroll={{ x: 'max-content' }}
                columns={[
                  {
                    title: 'Departemen',
                    dataIndex: 'department',
                    render: (v, r) => (
                      <span className="block">
                        <span className="block">{deptLink(r)}</span>
                        <span className={`block text-xs ${MUTED}`}>{r.cc}</span>
                      </span>
                    ),
                  },
                  { title: 'Anggaran', dataIndex: 'budget', align: 'right', render: shortRupiah, sorter: (a, b) => a.budget - b.budget },
                  { title: 'Realisasi', dataIndex: 'actual', align: 'right', render: shortRupiah, sorter: (a, b) => a.actual - b.actual },
                  { title: 'Komitmen PO', dataIndex: 'committed', align: 'right', render: shortRupiah, sorter: (a, b) => a.committed - b.committed },
                  {
                    title: 'Sisa',
                    dataIndex: 'left',
                    align: 'right',
                    sorter: (a, b) => a.left - b.left,
                    render: (v) => <span className={v < 0 ? 'font-medium text-danger-strong tabular-nums dark:text-danger-light' : 'tabular-nums'}>{money(v)}</span>,
                  },
                  {
                    title: 'Status',
                    key: 'state',
                    render: (_, r) => (
                      <Tag color={STATE_TAG[r.state].color}>
                        {STATE_TAG[r.state].text} · {pctOf(r.actual + r.committed, r.budget)}
                      </Tag>
                    ),
                  },
                  {
                    title: 'Aksi',
                    key: 'action',
                    render: (_, r) => (
                      <Button size="small" onClick={() => setRequestFor(r)} aria-label={`Tambah anggaran ${r.department}`}>
                        Tambah anggaran
                      </Button>
                    ),
                  },
                ]}
                summary={() =>
                  depts.length > 0 && !loading ? (
                    <Table.Summary>
                      <Table.Summary.Row>
                        <Table.Summary.Cell>
                          <strong>Total</strong>
                        </Table.Summary.Cell>
                        {[total.budget, total.actual, total.committed].map((v, i) => (
                          <Table.Summary.Cell key={i} align="right">
                            <strong className="tabular-nums">{shortRupiah(v)}</strong>
                          </Table.Summary.Cell>
                        ))}
                        <Table.Summary.Cell align="right">
                          <strong className="tabular-nums">{money(total.left)}</strong>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell colSpan={2}>{pctOf(total.actual + total.committed, total.budget)} terpakai</Table.Summary.Cell>
                      </Table.Summary.Row>
                    </Table.Summary>
                  ) : null
                }
              />
              <p className={`mt-3 text-xs ${MUTED}`}>Sisa = anggaran − realisasi − komitmen PO. “Hampir habis” muncul saat {Math.round(WARN_AT * 100)}% anggaran terpakai.</p>
            </Card>
          </Col>

          <Col xs={24} xl={14}>
            <Card title={`Realisasi + komitmen terhadap anggaran, ${scope}`} className="h-full" loading={loading}>
              {depts.length === 0 ? (
                <Empty description={`Belum ada anggaran untuk ${where}`} />
              ) : (
                <ul className="grid gap-x-6 gap-y-5 md:grid-cols-2">
                  {ranked.map((d) => (
                    <li key={d.key}>
                      <BudgetMeter
                        title={deptLink(d)}
                        description={d.cc}
                        budget={d.budget}
                        actual={d.actual}
                        committed={d.committed}
                        warnAt={WARN_AT}
                        showLegend={false}
                        formatter={shortRupiah}
                        locale={METER_ID}
                        aria-label={`Anggaran ${d.department}`}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {depts.length > 0 && (
                <p className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${MUTED}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary-strong dark:bg-primary-light" />
                    Realisasi
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary dark:bg-blue-200" />
                    Komitmen PO
                  </span>
                  <span>Ujung batang = anggaran; bagian merah bergaris = lewat anggaran.</span>
                </p>
              )}
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card title={`Kategori biaya terbesar, ${scope}`} className="h-full">
              <Bar
                data={empty ? [] : model.categories}
                xField="value"
                yField="category"
                loading={isLoading('categories')}
                emptyText="Belum ada realisasi"
                meta={{ value: { alias: 'Realisasi', formatter: shortRupiah }, category: { alias: 'Kategori' } }}
                aria-label={`Realisasi per kategori biaya, ${scope}`}
              />
            </Card>
          </Col>

          <Col xs={24} xl={12}>
            <Card title={`Tren realisasi bulanan, ${scope}`} className="h-full">
              <DualAxes
                data={empty ? [] : trend}
                xField="bulan"
                yField={['realisasi', 'serapan']}
                height={280}
                loading={isLoading('trend')}
                error={errorOf('trend', 'Tren realisasi tidak bisa dimuat.')}
                onRetry={() => retry('trend')}
                emptyText="Belum ada realisasi"
                meta={{ realisasi: { alias: 'Realisasi', formatter: shortRupiah }, serapan: { alias: 'Serapan kumulatif (%)', formatter: (v) => `${v.toLocaleString('id-ID')}%` }, bulan: { alias: 'Bulan' } }}
                aria-label={`Realisasi per bulan dan serapan kumulatif anggaran, ${scope}`}
              />
            </Card>
          </Col>
          <Col xs={24} xl={12}>
            <Card title={`Dari anggaran ke sisa, ${scope}`} className="h-full">
              <Waterfall
                data={empty ? [] : walk}
                xField="pos"
                yField="nilai"
                height={280}
                loading={isLoading('walk')}
                emptyText="Belum ada anggaran"
                meta={{ pos: { alias: 'Pos' }, nilai: { alias: 'Nilai', formatter: money } }}
                locale={{ increase: 'Naik', decrease: 'Turun', total: 'Total', runningTotal: 'Jumlah berjalan' }}
                aria-label="Anggaran, realisasi per kelompok biaya, komitmen, dan sisa anggaran"
              />
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title={`Menunggu persetujuan, ${where}`} className="h-full">
              <Pie
                data={failed.includes('approvals') ? [] : pendingByType}
                angleField="value"
                colorField="type"
                innerRadius={0.6}
                height={260}
                legend={{ position: 'bottom' }}
                loading={isLoading('approvals')}
                error={errorOf('approvals', 'Persetujuan tidak bisa dimuat.')}
                onRetry={() => retry('approvals')}
                emptyText="Tidak ada yang menunggu persetujuan"
                meta={{ value: { alias: 'Nilai', formatter: shortRupiah } }}
                aria-label="Nilai yang menunggu persetujuan per jenis dokumen"
              />
            </Card>
          </Col>
          <Col xs={24} xl={16}>
            <Card
              title={`Persetujuan terbesar, ${where}`}
              extra={
                <Go to={`#/keuangan/persetujuan?lokasi=${encodeURIComponent(location)}&urut=nilai`} what={`semua persetujuan yang menunggu, ${where}, dari nilai terbesar`} className={`text-sm ${LINK}`}>
                  Lihat semua
                </Go>
              }
              className="h-full"
            >
              <Table
                aria-label={`Persetujuan terbesar, ${where}`}
                size="small"
                rowKey="key"
                pagination={false}
                dataSource={isLoading('approvals') || failed.includes('approvals') ? [] : pending}
                loading={isLoading('approvals')}
                error={errorOf('approvals', 'Persetujuan tidak bisa dimuat.')}
                onRetry={() => retry('approvals')}
                locale={{ emptyText: `Tidak ada yang menunggu persetujuan di ${where}` }}
                scroll={{ x: 'max-content' }}
                columns={[
                  {
                    title: 'Dokumen',
                    dataIndex: 'number',
                    render: (v, r) => (
                      <span className="block">
                        <Go to={`#/keuangan/persetujuan/${encodeURIComponent(v)}`} what={`${v}: ${r.title}`}>
                          {v}
                        </Go>
                        <span className={`block max-w-40 truncate text-xs ${MUTED}`}>{r.title}</span>
                      </span>
                    ),
                  },
                  { title: 'Jenis', dataIndex: 'type', render: (t) => <Tag color={TYPE_COLORS[t]}>{t}</Tag> },
                  { title: 'Departemen', dataIndex: 'department' },
                  { title: 'Nilai', dataIndex: 'amount', align: 'right', render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
                  { title: 'Sisa waktu', key: 'sla', render: (_, r) => <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> },
                ]}
              />
              <p className={`mt-3 text-xs ${MUTED}`}>Penyetuju punya {APPROVAL_HOURS} jam untuk memutuskan, dihitung sejak dokumen diajukan.</p>
            </Card>
          </Col>
        </Row>

        <BudgetRequestModal target={requestFor} depts={depts} onClose={() => setRequestFor(null)} onSubmit={submitRequest} />
      </ConfigProvider>
    </Shell>
  );
}
