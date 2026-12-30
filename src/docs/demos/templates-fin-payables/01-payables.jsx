/**
 * title: Antrean pembayaran
 * title.en: Payment queue
 * description: Halaman hutang usaha siap salin untuk staf keuangan: empat kotak KPI dari semua data (kotak bisa dipakai sebagai filter), filter umur hutang (1–30, 31–60, >60 hari), Tabs per status dengan jumlah dan total sesuai filter, FilterBar, Table dengan jatuh tempo, status bayar berupa teks (terjadwal, diproses bank, gagal dengan alasan dan Coba lagi, dibayar sebagian), kolom kecocokan PO, penerimaan barang, dan invoice, ekspor daftar, dan aksi massal lewat bilah pilihan (pilih semua di tab, hanya baris yang tampil yang diproses). Jadwalkan pembayaran lewat Modal dengan rekening sumber, nominal per invoice untuk pembayaran sebagian, peringatan jadwal lama yang diganti, total, dan terbilang. Setiap perubahan bisa diurungkan dari pesannya; jadwal bisa diubah atau dibatalkan. Klik nomor invoice untuk Drawer detail berisi ThreeWayMatch, TaxSummary, riwayat bayar, dan bukti pengeluaran.
 * description.en: A ready-to-copy accounts payable page for finance staff: four KPI tiles from all data (tiles work as filters), an aging filter (1–30, 31–60, >60 days), Tabs per status with the count and total of the filtered rows, FilterBar, a Table with the due date, the payment status as text (scheduled, at the bank, failed with the reason and Retry, partly paid), a 3-way match column, list export, and bulk actions in the selection bar (select all in the tab; only shown rows are processed). Schedule payment in a Modal with the source account, an amount per invoice for partial payment, a warning when an old schedule is replaced, and the total in figures and words. Every change can be undone from its message; a schedule can be changed or cancelled. Click an invoice number for a detail Drawer with ThreeWayMatch, TaxSummary, the payment history and a payment voucher.
 * iframe: 980
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AmountInWords,
  Button,
  CalendarClockIcon,
  CalendarXIcon,
  Card,
  CircleCheckIcon,
  CirclePauseIcon,
  Col,
  CurrencyInput,
  DatePicker,
  Descriptions,
  Drawer,
  Dropdown,
  EllipsisIcon,
  EyeIcon,
  FilterBar,
  Form,
  HourglassIcon,
  Modal,
  PencilIcon,
  PlayIcon,
  ReasonModal,
  RefreshCwIcon,
  Row,
  Segmented,
  Select,
  SlaBadge,
  Statistic,
  Table,
  Tabs,
  Tag,
  TaxSummary,
  ThreeWayMatch,
  TriangleAlertIcon,
  WalletIcon,
  applyFilters,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DAY, NOW, SLA_ID, formatDate, rupiah, shortRupiah } from '../templates-shared/_data.js';
import { FIN_APP, finMenu, FIN_NOTIFICATIONS, FIN_USER } from '../templates-fin-shared/_menu.jsx';
import { AP_STATUSES, BANK_ACCOUNTS, FIN_DEPARTMENTS, INVOICES, LOCATIONS, MATCH_STATUSES, TAX_ID, THREE_WAY_ID, TODAY } from '../templates-fin-shared/_data.js';

const FIELDS = [
  { key: 'vendor', label: 'Vendor', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: FIN_DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'location', label: 'Lokasi', type: 'select', options: LOCATIONS.map((l) => ({ label: l, value: l })) },
  { key: 'payable', label: 'Nilai', type: 'number' },
];
const SEARCHED = ['number', 'vendorInvoice', 'po', 'vendor', 'department', 'location'];
const TOLERANCE = { qtyPercent: 0, pricePercent: 2 };
const TABS = Object.keys(AP_STATUSES);
const AGING = [
  { value: 'all', label: 'Semua umur' },
  { value: 'current', label: 'Belum jatuh tempo' },
  { value: 'overdue', label: 'Lewat jatuh tempo' },
  { value: 'd30', label: '1–30 hari' },
  { value: 'd60', label: '31–60 hari' },
  { value: 'd60plus', label: '>60 hari' },
];
const BANK_DELAY = 3000; // demo: time the bank takes to confirm a transfer
const MATCHED = ['match', 'tolerance'];

const accountLabel = (v) => BANK_ACCOUNTS.find((a) => a.value === v)?.label ?? '-';
/** What is still owed on an invoice (after partial payments). */
const rest = (r) => r.payable - (r.paidAmount || 0);
/** Amount counted in totals: the payable of paid invoices, else what is still owed. */
const amountOf = (r) => (r.status === 'paid' ? r.payable : rest(r));
const sum = (list) => list.reduce((s, r) => s + amountOf(r), 0);
const daysLate = (r) => Math.floor((NOW - r.due) / DAY);
const isOverdue = (r) => r.status !== 'paid' && r.due < NOW && !r.payState;
function inAging(r, aging) {
  if (aging === 'all') return true;
  const late = daysLate(r);
  if (aging === 'current') return r.due >= NOW;
  if (aging === 'overdue') return r.due < NOW;
  if (aging === 'd30') return late >= 1 && late <= 30;
  if (aging === 'd60') return late >= 31 && late <= 60;
  return late > 60;
}
const listNumbers = (list) => (list.length > 3 ? `${list.slice(0, 3).map((r) => r.number).join(', ')} dan ${list.length - 3} lainnya` : list.map((r) => r.number).join(', '));

// demo payment states: a schedule from the shared data, one transfer at the bank, one failed, one partly paid
const SEED = { 4: 'processing', 8: 'failed', 11: 'partial' };
const INITIAL = INVOICES.map((r, i) => {
  const row = { ...r, paidAmount: r.status === 'paid' ? r.payable : 0, payments: r.status === 'paid' ? [{ date: r.paidAt, amount: r.payable, account: BANK_ACCOUNTS[0].value }] : [], payState: null };
  if (r.scheduled) Object.assign(row, { payState: r.scheduled <= TODAY ? 'processing' : 'scheduled', account: BANK_ACCOUNTS[0].value, payAmount: r.payable });
  if (SEED[i] === 'processing') Object.assign(row, { payState: 'processing', scheduled: TODAY, account: BANK_ACCOUNTS[0].value, payAmount: r.payable });
  if (SEED[i] === 'failed') Object.assign(row, { payState: 'failed', scheduled: TODAY, account: BANK_ACCOUNTS[1].value, payAmount: r.payable, failReason: 'Rekening tujuan ditolak bank: nama pemilik tidak sesuai' });
  if (SEED[i] === 'partial') {
    const part = Math.round((r.payable * 0.4) / 1000) * 1000;
    Object.assign(row, { paidAmount: part, payments: [{ date: NOW - 6 * DAY, amount: part, account: BANK_ACCOUNTS[0].value }] });
  }
  return row;
});

/** Due date with the payment status as text (scheduled, at the bank, failed, partly paid) or the time left. */
function DueCell({ row, onRetry }) {
  const partial = row.status !== 'paid' && row.paidAmount > 0;
  return (
    <span className="block">
      <span className="block tabular-nums">{formatDate(row.due)}</span>
      {row.status === 'paid' ? (
        <span className="block text-xs text-success-strong dark:text-success-light">Dibayar {formatDate(row.paidAt)}</span>
      ) : row.payState === 'processing' ? (
        <span className="block text-xs font-medium text-ink dark:text-ink-dark">Diproses bank · {formatDate(row.scheduled)}</span>
      ) : row.payState === 'failed' ? (
        <span className="block text-xs text-danger-strong dark:text-danger-light">
          Gagal: {row.failReason}
          <Button type="link" size="small" className="ml-1 h-auto p-0 text-xs" onClick={() => onRetry(row)}>
            Coba lagi
          </Button>
        </span>
      ) : row.payState === 'scheduled' ? (
        <span className="block text-xs text-primary-strong dark:text-primary-light">Terjadwal {formatDate(row.scheduled)}</span>
      ) : (
        <SlaBadge variant="text" start={row.received} deadline={row.due} warnBefore={5 * 864e5} locale={SLA_ID} className="text-xs" />
      )}
      {partial && <span className="block text-xs text-ink/75 dark:text-ink-dark/75">Dibayar sebagian</span>}
    </span>
  );
}

export default function Demo() {
  const [rows, setRows] = useState(INITIAL);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [tab, setTab] = useState('verify');
  const [aging, setAging] = useState('all');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);
  const [openKey, setOpenKey] = useState(null);
  const [holding, setHolding] = useState(null); // keys to put on hold
  const [scheduling, setScheduling] = useState(null); // keys to schedule
  const [scheduleDirty, setScheduleDirty] = useState(false);
  const [scheduleAmount, setScheduleAmount] = useState(null); // amount of a single-invoice payment
  const [scheduleForm] = Form.useForm();
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const timers = useRef(new Set());
  const payIds = useRef(0);

  // demo: the first load; a real page sets loadError when the request fails, and the table shows it with "Reload"
  const load = () => {
    setLoading(true);
    setLoadError(null);
    const t = setTimeout(() => {
      timers.current.delete(t);
      setLoading(false);
    }, 600);
    timers.current.add(t);
  };
  useEffect(() => {
    load();
    const set = timers.current;
    return () => set.forEach(clearTimeout);
  }, []);

  const filtering = filters.length > 0 || search !== '' || (aging !== 'all' && tab !== 'paid');
  // the search also covers the invoice, vendor invoice and PO numbers named in its placeholder
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applyFilters(rows, filters, FIELDS).filter((r) => !q || SEARCHED.some((k) => String(r[k]).toLowerCase().includes(q)));
  }, [rows, filters, search]);
  const byStatus = (s) => filtered.filter((r) => r.status === s && (s === 'paid' || inAging(r, aging)));
  const shown = byStatus(tab);
  const shownKeys = new Set(shown.map((r) => r.key));
  // only rows that are shown take part in bulk actions; the others are named in the bar
  const sel = selected.filter((k) => shownKeys.has(k));
  const hiddenSel = selected.length - sel.length;
  const open = rows.find((r) => r.key === openKey);
  const pick = (keys) => rows.filter((r) => keys.includes(r.key));

  /** Changes rows; the message has Undo that puts the rows back as they were. */
  const change = (keys, patch, text, undo = true) => {
    const before = rows.filter((r) => keys.includes(r.key));
    setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)));
    setSelected([]);
    message.success(
      undo
        ? {
            content: text,
            action: {
              label: 'Urungkan',
              onClick: () => {
                setRows((list) => list.map((r) => before.find((b) => b.key === r.key) ?? r));
                message.info('Perubahan diurungkan');
              },
            },
          }
        : text,
    );
  };

  /** Demo bank: a transfer sent today is confirmed after a moment, unless it was undone or changed meanwhile. */
  const sendToBank = (sent) => {
    sent.forEach(({ key, payId }) => {
      const t = setTimeout(() => {
        timers.current.delete(t);
        const r = rowsRef.current.find((x) => x.key === key);
        if (!r || r.payState !== 'processing' || r.payId !== payId) return;
        const paidAmount = (r.paidAmount || 0) + r.payAmount;
        const done = paidAmount >= r.payable;
        const payment = { date: NOW, amount: r.payAmount, account: r.account };
        setRows((list) =>
          list.map((x) =>
            x.key === key && x.payId === payId
              ? { ...x, paidAmount, payments: [...x.payments, payment], payState: null, scheduled: null, payAmount: null, status: done ? 'paid' : x.status, paidAt: done ? NOW : x.paidAt }
              : x,
          ),
        );
        message.success(done ? `${r.number} dibayar ${rupiah(r.payAmount)}` : `${r.number} dibayar sebagian ${rupiah(r.payAmount)}, sisa ${rupiah(r.payable - paidAmount)}`);
      }, BANK_DELAY);
      timers.current.add(t);
    });
  };

  const retry = (r) => {
    const payId = ++payIds.current;
    change([r.key], { payState: 'processing', failReason: null, scheduled: TODAY, payId }, `${r.number} dikirim ulang ke bank`, false);
    sendToBank([{ key: r.key, payId }]);
  };
  const cancelSchedule = (keys) => {
    const list = pick(keys);
    change(keys, { payState: null, scheduled: null, payAmount: null, failReason: null }, list.length === 1 ? `Jadwal bayar ${list[0].number} dibatalkan` : `${list.length} jadwal bayar dibatalkan`);
  };
  const markReady = (keys) => {
    const list = pick(keys);
    const ok = list.filter((r) => MATCHED.includes(r.match));
    const skipped = list.filter((r) => !MATCHED.includes(r.match));
    if (!ok.length) return;
    const text = `${ok.length} invoice siap dibayar${skipped.length ? `. ${skipped.length} dilewati karena belum cocok dengan PO: ${listNumbers(skipped)}` : ''}`;
    change(
      ok.map((r) => r.key),
      { status: 'ready' },
      text,
    );
  };
  const release = (keys) => change(keys, { status: 'verify', holdReason: null }, keys.length === 1 ? `${pick(keys)[0].number} kembali ke verifikasi` : `${keys.length} invoice kembali ke verifikasi`);
  const openSchedule = (keys) => {
    setScheduleDirty(false);
    setScheduleAmount(null);
    setScheduling(keys);
  };

  // Holding or releasing an invoice from its Drawer takes the row out of the tab: once the Drawer has closed, the
  // focus goes to the row now at that place (or the row itself when it stayed), else to the list.
  const listRef = useRef(null);
  const leavingRow = useRef(null); // { key, at }
  const afterDrawer = (isOpen) => {
    const left = leavingRow.current;
    if (isOpen || !left) return;
    leavingRow.current = null;
    // the reason dialog closes at the same moment and hands focus back first
    const t = setTimeout(() => {
      timers.current.delete(t);
      const buttons = [...(listRef.current?.querySelectorAll('[data-invoice]') ?? [])];
      const target = buttons.find((b) => b.dataset.invoice === left.key) ?? buttons[Math.min(left.at, buttons.length - 1)] ?? listRef.current;
      target?.focus();
    }, 300);
    timers.current.add(t);
  };
  /** Remembers where the open invoice stands in the list, before an action removes it. */
  const rememberRow = () => {
    if (!open) return;
    const buttons = [...(listRef.current?.querySelectorAll('[data-invoice]') ?? [])];
    leavingRow.current = { key: open.key, at: Math.max(0, buttons.findIndex((b) => b.dataset.invoice === open.key)) };
  };

  const canSchedule = (r) => r.status === 'ready' && r.payState !== 'processing';
  const canHold = (r) => r.status !== 'paid' && r.status !== 'hold' && r.payState !== 'processing';

  const columns = [
    {
      title: 'Invoice',
      dataIndex: 'number',
      width: 170,
      render: (v, r) => (
        <span className="block">
          <button type="button" data-invoice={r.key} onClick={() => setOpenKey(r.key)} className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light">
            {v}
          </button>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.vendorInvoice}</span>
          <span className="block max-w-[9rem] truncate text-xs text-ink/65 md:hidden dark:text-ink-dark/65">{r.vendor}</span>
        </span>
      ),
    },
    {
      title: 'Vendor',
      dataIndex: 'vendor',
      width: 220,
      responsive: ['md'],
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
            {r.po} · {r.department}
          </span>
        </span>
      ),
    },
    {
      title: 'Jatuh tempo',
      dataIndex: 'due',
      width: 170,
      sorter: (a, b) => a.due - b.due,
      render: (_, r) => <DueCell row={r} onRetry={retry} />,
      exportValue: (v) => formatDate(v),
    },
    {
      title: 'Cocok dengan PO',
      dataIndex: 'match',
      width: 140,
      responsive: ['md'],
      render: (_, r) => <ThreeWayMatch.Badge lines={r.lines} tolerance={TOLERANCE} locale={THREE_WAY_ID} />,
      exportValue: (v) => MATCH_STATUSES[v]?.label ?? v,
    },
    {
      title: tab === 'paid' ? 'Jumlah dibayar' : 'Sisa hutang',
      dataIndex: 'payable',
      align: 'right',
      width: 150,
      sorter: (a, b) => amountOf(a) - amountOf(b),
      render: (_, r) => (
        <span className="block tabular-nums">
          {rupiah(amountOf(r))}
          {r.status !== 'paid' && r.paidAmount > 0 && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">dari {rupiah(r.payable)}</span>}
        </span>
      ),
      exportValue: (_, r) => amountOf(r),
      exportNumFmt: '#,##0',
    },
    ...(tab === 'hold' ? [{ title: 'Alasan ditahan', dataIndex: 'holdReason', width: 200, responsive: ['md'] }] : []),
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      exportable: false,
      render: (_, r) => {
        const planned = r.payState === 'scheduled' || r.payState === 'failed';
        return (
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            menu={{
              items: [
                { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
                ...(r.status === 'verify' ? [{ key: 'ready', label: 'Tandai siap bayar', icon: <CircleCheckIcon />, disabled: !MATCHED.includes(r.match), disabledReason: 'Belum cocok dengan PO dan penerimaan barang' }] : []),
                ...(r.payState === 'failed' ? [{ key: 'retry', label: 'Coba lagi', icon: <RefreshCwIcon /> }] : []),
                ...(r.status === 'ready' && !r.payState ? [{ key: 'schedule', label: 'Jadwalkan pembayaran', icon: <CalendarClockIcon /> }] : []),
                ...(planned ? [{ key: 'schedule', label: 'Ubah jadwal', icon: <PencilIcon /> }, { key: 'cancel', label: 'Batalkan jadwal', icon: <CalendarXIcon /> }] : []),
                ...(r.status === 'hold' ? [{ key: 'release', label: 'Lepas tahanan', icon: <PlayIcon /> }] : []),
                ...(r.status !== 'paid' && r.status !== 'hold'
                  ? [{ type: 'divider' }, { key: 'hold', label: 'Tahan', icon: <CirclePauseIcon />, danger: true, disabled: !canHold(r), disabledReason: 'Transfer sedang diproses bank' }]
                  : []),
              ],
              onClick: ({ key }) => {
                if (key === 'view') setOpenKey(r.key);
                if (key === 'ready') markReady([r.key]);
                if (key === 'retry') retry(r);
                if (key === 'schedule') openSchedule([r.key]);
                if (key === 'cancel') cancelSchedule([r.key]);
                if (key === 'release') release([r.key]);
                if (key === 'hold') setHolding([r.key]);
              },
            }}
          >
            <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.number}`} />
          </Dropdown>
        );
      },
    },
  ];

  const unpaid = rows.filter((r) => r.status !== 'paid');
  const overdue = unpaid.filter(isOverdue);
  const tiles = [
    { key: 'verify', icon: <HourglassIcon />, color: 'info', title: 'Perlu verifikasi', list: rows.filter((r) => r.status === 'verify'), active: tab === 'verify' && aging === 'all' },
    { key: 'ready', icon: <WalletIcon />, color: 'warning', title: 'Siap bayar', list: rows.filter((r) => r.status === 'ready'), active: tab === 'ready' && aging === 'all' },
    { key: 'overdue', icon: <TriangleAlertIcon />, color: 'danger', title: 'Lewat jatuh tempo', list: overdue, active: aging === 'overdue' && tab !== 'paid' },
    { key: 'paid', icon: <CircleCheckIcon />, color: 'success', title: 'Sudah dibayar', list: rows.filter((r) => r.status === 'paid'), active: tab === 'paid' },
  ];
  const agingCount = (min, max) => overdue.filter((r) => daysLate(r) >= min && daysLate(r) <= max).length;
  const switchTab = (k) => {
    setTab(k);
    setSelected([]);
  };
  const onTile = (key) => {
    if (key === 'overdue') {
      setAging(aging === 'overdue' ? 'all' : 'overdue');
      if (tab === 'paid') switchTab('verify');
      return;
    }
    setAging('all');
    switchTab(key);
  };
  const clearAll = () => {
    setFilters([]);
    setSearch('');
    setAging('all');
  };

  // schedule modal
  const toPlan = scheduling ? pick(scheduling) : [];
  const toSchedule = toPlan.filter(canSchedule);
  const atBank = toPlan.filter((r) => !canSchedule(r));
  const replacing = toSchedule.filter((r) => r.payState === 'scheduled' || r.payState === 'failed');
  const single = toSchedule.length === 1 ? toSchedule[0] : null;
  const amountFor = (r) => (single ? (scheduleAmount ?? r.payAmount ?? rest(r)) : rest(r));
  const scheduleTotal = toSchedule.reduce((s, r) => s + amountFor(r), 0);
  const editing = toSchedule.length > 0 && replacing.length === toSchedule.length;

  const tableLocale = {
    emptyText: filtering ? (
      <span className="grid justify-items-center gap-2">
        <span>Tidak ada invoice yang cocok dengan filter</span>
        <Button size="small" onClick={clearAll}>
          Hapus filter
        </Button>
      </span>
    ) : (
      `Belum ada invoice ${AP_STATUSES[tab].label.toLowerCase()}`
    ),
  };

  return (
    <Shell app={FIN_APP} menu={finMenu(rows.filter((r) => r.status === 'verify').length)} user={FIN_USER} notifications={FIN_NOTIFICATIONS} active="ap-queue" title="Antrean pembayaran" breadcrumb={[{ title: 'Hutang usaha' }, { title: 'Antrean pembayaran' }]}>
      <p className="mb-2 text-xs text-ink/65 dark:text-ink-dark/65">Ringkasan semua invoice (tanpa filter). Klik kotak untuk membuka daftarnya.</p>
      <Row gutter={[16, 16]} className="mb-4">
        {tiles.map((t) => (
          <Col key={t.key} xs={24} sm={12} xl={6}>
            <Card className={`relative h-full ${t.active ? 'ring-2 ring-primary/60' : ''}`} hoverable>
              <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={sum(t.list)} formatter={shortRupiah} loading={loading} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">
                {t.list.length} invoice
                {t.key === 'overdue' && ` · 1–30 hari: ${agingCount(1, 30)} · 31–60: ${agingCount(31, 60)} · >60: ${agingCount(61, Infinity)}`}
              </p>
              <button type="button" aria-pressed={t.active} onClick={() => onTile(t.key)} className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-primary">
                <span className="sr-only">{t.key === 'overdue' ? `Saring: ${t.title}` : `Buka tab ${t.title}`}</span>
              </button>
            </Card>
          </Col>
        ))}
      </Row>

      <Card title="Daftar invoice">
        <Tabs
          activeKey={tab}
          onChange={switchTab}
          items={TABS.map((s) => ({
            key: s,
            label: (
              <span className="flex items-center gap-1.5">
                {AP_STATUSES[s].label}
                <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{byStatus(s).length}</span>
              </span>
            ),
          }))}
        />

        <FilterBar className="mt-4" fields={FIELDS} value={filters} onChange={setFilters} search={{ placeholder: 'Cari invoice, vendor, PO' }} searchValue={search} onSearch={setSearch} />
        {tab !== 'paid' && (
          <div className="mt-3 overflow-x-auto">
            <Segmented size="small" options={AGING} value={aging} onChange={setAging} aria-label="Umur hutang" />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-live="polite">
          <span className="text-ink/65 dark:text-ink-dark/65">
            {shown.length} invoice {AP_STATUSES[tab].label.toLowerCase()}
            {filtering ? ' sesuai filter' : ''} · total <strong className="text-ink tabular-nums dark:text-ink-dark">{rupiah(sum(shown))}</strong>
          </span>
          {tab === 'ready' && <span className="text-ink/65 dark:text-ink-dark/65">{shown.filter((r) => r.payState).length} sudah terjadwal atau diproses bank</span>}
        </div>

        <div ref={listRef} tabIndex={-1} className="outline-none">
          <Table
            className="mt-4"
            rowKey="key"
            aria-label={`Invoice ${AP_STATUSES[tab].label.toLowerCase()}`}
            dataSource={loading ? [] : shown}
            columns={columns}
            loading={loading}
            error={loadError}
            onRetry={load}
            locale={tableLocale}
            exportable={{ filename: `hutang-usaha-${tab}`, formats: ['csv', 'xlsx'], sheetName: 'Hutang usaha', separator: ';' }}
            rowSelection={
              tab === 'paid'
                ? undefined
                : {
                    selectedRowKeys: sel,
                    onChange: setSelected,
                    getRowLabel: (r) => r.number,
                    barExtra: (list) => (
                      <span className="text-ink/65 dark:text-ink-dark/65">
                        Total <span className="tabular-nums">{rupiah(sum(list))}</span>
                        {hiddenSel > 0 && ` · ${hiddenSel} terpilih tidak tampil karena filter dan tidak ikut diproses`}
                      </span>
                    ),
                    actions: [
                      ...(tab === 'verify'
                        ? [
                            {
                              key: 'ready',
                              type: 'primary',
                              icon: <CircleCheckIcon />,
                              label: (() => {
                                const ok = pick(sel).filter((r) => MATCHED.includes(r.match)).length;
                                return ok < sel.length ? `Tandai siap bayar (${ok} dari ${sel.length})` : 'Tandai siap bayar';
                              })(),
                              disabled: !pick(sel).some((r) => MATCHED.includes(r.match)),
                              onClick: (keys) => markReady(keys),
                            },
                          ]
                        : []),
                      ...(tab === 'ready'
                        ? [
                            { key: 'schedule', type: 'primary', icon: <CalendarClockIcon />, label: 'Jadwalkan pembayaran', disabled: !pick(sel).some(canSchedule), onClick: (keys) => openSchedule(keys) },
                            { key: 'cancel', icon: <CalendarXIcon />, label: 'Batalkan jadwal', disabled: !pick(sel).some((r) => r.payState === 'scheduled' || r.payState === 'failed'), onClick: (keys) => cancelSchedule(pick(keys).filter((r) => r.payState === 'scheduled' || r.payState === 'failed').map((r) => r.key)) },
                          ]
                        : []),
                      ...(tab === 'hold' ? [{ key: 'release', icon: <PlayIcon />, label: 'Lepas tahanan', onClick: (keys) => release(keys) }] : []),
                      ...(tab === 'verify' || tab === 'ready'
                        ? [{ key: 'hold', danger: true, icon: <CirclePauseIcon />, label: 'Tahan', disabled: !pick(sel).some(canHold), onClick: (keys) => setHolding(pick(keys).filter(canHold).map((r) => r.key)) }]
                        : []),
                    ],
                  }
            }
            pagination={{ pageSize: 8 }}
            scroll={{ x: 'max-content' }}
            size="middle"
          />
        </div>
      </Card>

      <Drawer
        open={!!open}
        onClose={() => setOpenKey(null)}
        afterOpenChange={afterDrawer}
        title={open ? `${open.number} · ${open.vendor}` : ''}
        size="large"
        footer={
          open && (
            <div className="flex flex-wrap justify-end gap-2">
              {canHold(open) && (
                <Button danger icon={<CirclePauseIcon />} onClick={() => setHolding([open.key])}>
                  Tahan
                </Button>
              )}
              {open.status === 'hold' && (
                <Button icon={<PlayIcon />} onClick={() => release([open.key])}>
                  Lepas tahanan
                </Button>
              )}
              {(open.payState === 'scheduled' || open.payState === 'failed') && (
                <Button icon={<CalendarXIcon />} onClick={() => cancelSchedule([open.key])}>
                  Batalkan jadwal
                </Button>
              )}
              {open.payState === 'failed' && (
                <Button icon={<RefreshCwIcon />} onClick={() => retry(open)}>
                  Coba lagi
                </Button>
              )}
              {open.status === 'verify' && (
                <Button type="primary" icon={<CircleCheckIcon />} disabled={!MATCHED.includes(open.match)} onClick={() => markReady([open.key])}>
                  Tandai siap bayar
                </Button>
              )}
              {canSchedule(open) && (
                <Button type="primary" icon={open.payState ? <PencilIcon /> : <CalendarClockIcon />} onClick={() => openSchedule([open.key])}>
                  {open.payState ? 'Ubah jadwal' : 'Jadwalkan pembayaran'}
                </Button>
              )}
            </div>
          )
        }
      >
        {open && (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag color={AP_STATUSES[open.status].color}>{AP_STATUSES[open.status].label}</Tag>
              {open.status !== 'paid' && open.paidAmount > 0 && <Tag color="warning">Dibayar sebagian</Tag>}
              <ThreeWayMatch.Badge lines={open.lines} tolerance={TOLERANCE} locale={THREE_WAY_ID} showCount />
              {open.status !== 'paid' && !open.payState && <SlaBadge start={open.received} deadline={open.due} warnBefore={5 * 864e5} locale={SLA_ID} />}
            </div>
            {open.holdReason && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger-strong dark:text-danger-light">Ditahan: {open.holdReason}</p>}
            {open.payState === 'failed' && <Alert type="error" showIcon message="Transfer gagal" description={`${open.failReason}. Periksa rekening vendor, lalu tekan Coba lagi atau ubah jadwal.`} />}
            {open.payState === 'processing' && <Alert type="info" showIcon message="Diproses bank" description={`Transfer ${rupiah(open.payAmount)} dari ${accountLabel(open.account)} sedang diproses. Status berubah setelah bank mengonfirmasi.`} />}
            <Descriptions
              size="small"
              column={{ xs: 1, sm: 2 }}
              items={[
                { label: 'No. invoice vendor', children: open.vendorInvoice },
                { label: 'Pesanan pembelian (PO)', children: open.po },
                { label: 'Diterima', children: formatDate(open.received) },
                { label: 'Jatuh tempo', children: formatDate(open.due) },
                { label: 'NPWP', children: open.npwp },
                { label: 'Rekening vendor', children: open.bank },
                { label: 'Departemen', children: `${open.department} · ${open.location}` },
                {
                  label: 'Jadwal bayar',
                  children:
                    open.status === 'paid'
                      ? `Dibayar ${formatDate(open.paidAt)}`
                      : open.payState
                        ? `${formatDate(open.scheduled)} · ${rupiah(open.payAmount)} · ${{ scheduled: 'terjadwal', processing: 'diproses bank', failed: 'gagal' }[open.payState]}`
                        : '-',
                },
                { label: 'Dari rekening', children: open.payState ? accountLabel(open.account) : '-' },
                { label: 'Sisa hutang', children: <span className="tabular-nums">{rupiah(rest(open))}</span> },
              ]}
            />
            {open.payments.length > 0 && (
              <section aria-label="Riwayat bayar" className="text-sm">
                <h3 className="mb-2 font-semibold">Riwayat bayar</h3>
                <ul className="divide-y divide-line rounded-md border border-line dark:divide-line-dark dark:border-line-dark">
                  {open.payments.map((p, i) => (
                    <li key={i} className="flex flex-wrap gap-x-3 px-3 py-1.5">
                      <span className="tabular-nums">{formatDate(p.date)}</span>
                      <span className="min-w-0 flex-1 truncate text-ink/65 dark:text-ink-dark/65">{accountLabel(p.account)}</span>
                      <span className="tabular-nums">{rupiah(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <ThreeWayMatch title={`${open.po} · ${open.vendor}`} lines={open.lines} tolerance={TOLERANCE} view="compact" formatter={rupiah} locale={THREE_WAY_ID} />
            <TaxSummary
              lines={open.lines.map((l) => ({ qty: l.invoice.qty, price: l.invoice.price }))}
              pph={open.service ? '23' : undefined}
              locale={TAX_ID}
            />
            <section aria-label="Bukti pengeluaran" className="rounded-lg border border-line p-4 text-sm dark:border-line-dark">
              <div className="mb-3 flex flex-wrap justify-between gap-4">
                <div>
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">Dibayarkan kepada</div>
                  <div className="font-semibold">{open.vendor}</div>
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">{open.bank}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-ink/65 dark:text-ink-dark/65">No. bukti</div>
                  <div className="font-semibold">BKK-{open.number.slice(4)}</div>
                </div>
              </div>
              <div className="text-xs text-ink/65 dark:text-ink-dark/65">Uang sejumlah</div>
              <div className="rounded-md bg-ink/5 px-3 py-2 dark:bg-ink-dark/10">
                <AmountInWords value={open.payable} lang="id" capitalize="upper" suffix="saja" label={false} className="font-medium" />
              </div>
              <div className="mt-3 text-right text-base font-semibold tabular-nums">{rupiah(open.payable)}</div>
            </section>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!scheduling}
        title={editing && toSchedule.length === 1 ? `Ubah jadwal ${toSchedule[0].number}` : `Jadwalkan ${toSchedule.length} pembayaran`}
        okText={editing ? 'Simpan jadwal' : 'Jadwalkan'}
        cancelText="Batal"
        okButtonProps={{ disabled: !toSchedule.length }}
        dirty={scheduleDirty}
        onCancel={() => setScheduling(null)}
        onOk={() => scheduleForm.submit()}
        destroyOnHidden
      >
        <Form
          form={scheduleForm}
          layout="vertical"
          initialValues={{
            date: single?.payState === 'scheduled' ? single.scheduled : TODAY,
            account: single?.account ?? BANK_ACCOUNTS[0].value,
            amount: single ? (single.payAmount ?? rest(single)) : undefined,
          }}
          onValuesChange={(changed) => {
            setScheduleDirty(true);
            if ('amount' in changed) setScheduleAmount(changed.amount ?? null);
          }}
          onFinish={(v) => {
            const sent = [];
            const later = v.date > TODAY;
            const plan = toSchedule.map((r) => {
              const payId = ++payIds.current;
              if (!later) sent.push({ key: r.key, payId });
              return { key: r.key, payId, payAmount: single ? v.amount : rest(r) };
            });
            change(
              plan.map((p) => p.key),
              (r) => {
                const p = plan.find((x) => x.key === r.key);
                return { scheduled: v.date, account: v.account, payAmount: p.payAmount, payId: p.payId, payState: later ? 'scheduled' : 'processing', failReason: null };
              },
              later ? `${plan.length} pembayaran dijadwalkan ${formatDate(v.date)} dari ${accountLabel(v.account)}` : `${plan.length} pembayaran dikirim ke bank`,
              later,
            );
            if (sent.length) sendToBank(sent);
            setScheduling(null);
          }}
        >
          <Form.Item name="date" label="Tanggal bayar" extra="Pembayaran hari ini langsung dikirim ke bank." rules={[{ required: true, message: 'Pilih tanggal bayar' }]}>
            <DatePicker min={TODAY} className="w-full" />
          </Form.Item>
          <Form.Item name="account" label="Dari rekening" rules={[{ required: true, message: 'Pilih rekening' }]}>
            <Select options={BANK_ACCOUNTS} />
          </Form.Item>
          {single && (
            <Form.Item
              name="amount"
              label="Nominal dibayar"
              extra={`Sisa hutang ${rupiah(rest(single))}. Isi lebih kecil untuk pembayaran sebagian.`}
              rules={[
                { required: true, message: 'Isi nominal dibayar' },
                { validator: (_, val) => (val == null || (val > 0 && val <= rest(single)) ? Promise.resolve() : Promise.reject(new Error(`Nominal antara Rp 1 dan ${rupiah(rest(single))}`))) },
              ]}
            >
              <CurrencyInput min={1} max={rest(single)} />
            </Form.Item>
          )}
        </Form>
        {replacing.length > 0 && (
          <Alert
            className="mb-3"
            type="warning"
            showIcon
            message={`${replacing.length} invoice sudah punya jadwal`}
            description={`Jadwal lama akan diganti: ${replacing.map((r) => `${r.number} (${r.payState === 'failed' ? 'gagal' : formatDate(r.scheduled)})`).join(', ')}.`}
          />
        )}
        {atBank.length > 0 && <Alert className="mb-3" type="info" showIcon message={`${atBank.length} invoice tidak ikut karena sedang diproses bank: ${listNumbers(atBank)}`} />}
        <ul className="mb-3 max-h-40 divide-y divide-line overflow-auto rounded-md border border-line text-sm dark:divide-line-dark dark:border-line-dark">
          {toSchedule.map((r) => (
            <li key={r.key} className="flex gap-3 px-3 py-1.5">
              <span className="min-w-0 flex-1 truncate">
                {r.number} · {r.vendor}
              </span>
              <span className="tabular-nums">{rupiah(amountFor(r))}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-md bg-ink/5 px-3 py-2 text-sm dark:bg-ink-dark/10">
          <div className="flex justify-between gap-3 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{rupiah(scheduleTotal)}</span>
          </div>
          <AmountInWords value={scheduleTotal} lang="id" label="Terbilang" className="mt-1 text-ink/75 dark:text-ink-dark/75" />
        </div>
      </Modal>

      <ReasonModal
        open={!!holding}
        title={`Tahan ${holding?.length ?? 0} invoice`}
        description={
          holding && pick(holding).some((r) => r.payState)
            ? 'Invoice yang ditahan tidak ikut jadwal pembayaran sampai dilepas. Jadwal bayar yang sudah ada ikut dibatalkan.'
            : 'Invoice yang ditahan tidak ikut jadwal pembayaran sampai dilepas.'
        }
        reasons={['Harga invoice di atas PO', 'Barang belum diterima gudang', 'Faktur pajak belum diterima', 'Rekening vendor berubah']}
        required
        danger
        okText="Tahan"
        onOk={(text) => {
          rememberRow();
          const withPlan = pick(holding).filter((r) => r.payState).length;
          change(
            holding,
            { status: 'hold', scheduled: null, payState: null, payAmount: null, failReason: null, holdReason: text },
            `${holding.length} invoice ditahan${withPlan ? `; ${withPlan} jadwal bayar dibatalkan` : ''}`,
          );
          setHolding(null);
          setOpenKey(null);
        }}
        onCancel={() => setHolding(null)}
      />
    </Shell>
  );
}
