/**
 * title: Pipeline penjualan
 * title.en: Sales pipeline
 * description: Halaman pipeline siap salin: ringkasan nilai pipeline terbuka, perkiraan tertimbang (nilai x peluang tahap), nilai menang, dan win rate; filter sales, perkiraan closing, dan pencarian, dengan "Menampilkan x dari y deal" dan Hapus filter; lalu KanbanBoard dengan tahap Prospek sampai Menang/Kalah, total nilai per tahap di judul kolom, dan kartu deal berisi pelanggan, nilai, pemilik, dan tanggal closing (bertulisan "Terlambat" bila lewat). Pindah tahap dengan menyeret kartu, Spasi + panah, menu "Pindahkan ke" di kartu, atau Select "Tahap" di Drawer; setiap pindah tahap menampilkan pesan dengan Urungkan yang mengembalikan tahap, posisi, dan total kolom. Pindah ke Kalah meminta alasan lewat ReasonModal; alasannya disimpan, tampil di kartu dan Drawer, dan bila dibatalkan kartu kembali ke tempatnya. Klik kartu (atau Enter pada kartu yang terfokus) membuka Drawer detail, "Tambah deal" membuka Modal berisi Form. Bilah Pratinjau menampilkan keadaan memuat, gagal memuat (dengan Coba lagi), kosong, dan simpan gagal (kartu dikembalikan, pesan dengan Coba lagi). Badge menu Pipeline dan notifikasi menghitung deal terlambat dari data. Di layar sempit kolom ditumpuk ke bawah.
 * description.en: A ready-to-copy pipeline page: a summary of the open pipeline value, the weighted forecast (value x stage probability), won value and win rate; filters for sales person, expected close and a search, with "Showing x of y deals" and Clear filters; then a KanbanBoard with the stages Prospect to Won/Lost, the total value per stage in the column title, and deal cards with customer, value, owner and close date (marked "Late" when past). Change the stage by dragging a card, Space + arrows, the card's "Move to" menu, or the "Stage" Select in the Drawer; every stage change shows a message with Undo that puts back the stage, the position and the column total. Moving to Lost asks for a reason through ReasonModal; the reason is kept and shown on the card and in the Drawer, and cancelling puts the card back. Clicking a card (or Enter on a focused card) opens a detail Drawer, "Add deal" opens a Modal with a Form. The Preview bar shows the loading, failed to load (with Try again), empty and failed save (card put back, message with Try again) states. The Pipeline menu badge and the notification count the late deals from the data. On narrow screens the columns stack.
 * iframe: 980
 */
import { useId, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Button,
  CalendarClockIcon,
  Card,
  CurrencyInput,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  FileTextIcon,
  Form,
  Input,
  KanbanBoard,
  Modal,
  PlusIcon,
  Progress,
  ReasonModal,
  Result,
  SearchIcon,
  Segmented,
  Select,
  Skeleton,
  Statistic,
  Tag,
  initialsOf,
  message,
} from '@/components';
import { SalesShell } from '../templates-sales-shared/_menu.jsx';
import { CUSTOMERS, DEALS, OPEN_STAGES, SALES_PEOPLE, SALES_TODAY, STAGES, isLateDeal } from '../templates-sales-shared/_data.js';
import { formatDate, rupiah, shortRupiah } from '../templates-shared/_data.js';

const TODAY = SALES_TODAY;
const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s]));
const TAG_COLOR = { secondary: 'default', info: 'processing', primary: 'blue', warning: 'warning', success: 'success', danger: 'error' };
const OWNERS = [{ label: 'Semua sales', value: 'all' }, ...SALES_PEOPLE.map((p) => ({ label: p.name, value: p.name }))];
// expected close: this month, next month, next quarter (by the YYYY-MM-DD string)
const PERIODS = {
  all: null,
  dec: ['2026-12-01', '2026-12-31'],
  jan: ['2027-01-01', '2027-01-31'],
  q1: ['2027-01-01', '2027-03-31'],
};
const PERIOD_OPTIONS = [
  { label: 'Closing: semua waktu', value: 'all' },
  { label: 'Closing: Desember 2026', value: 'dec' },
  { label: 'Closing: Januari 2027', value: 'jan' },
  { label: 'Closing: kuartal 1 2027', value: 'q1' },
];
const LOST_REASONS = ['Harga kurang bersaing', 'Memilih pemasok lain', 'Anggaran pelanggan ditunda', 'Kebutuhan berubah', 'Tidak ada respons'];
// Preview only: sample states of the page
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal memuat', value: 'error' },
  { label: 'Kosong', value: 'empty' },
  { label: 'Simpan gagal', value: 'saveFail' },
];
const NO_DEALS = [];
const MOVE_TOAST = 'deal-move'; // one move message at a time: a new move replaces the old one

const sum = (list, f = (d) => d.value) => list.reduce((s, d) => s + f(d), 0);
const isLate = isLateDeal;

/** Puts deal `key` back as it was in `before` (stage, reason, place in its column), keeping every other change in `list`. */
function putBack(list, before, key) {
  const i = before.findIndex((d) => d.key === key);
  if (i < 0) return list;
  const old = before[i];
  const rest = list.filter((d) => d.key !== key);
  // the card that came after it in the same column, if it is still there
  const after = before.slice(i + 1).find((d) => d.column === old.column && rest.some((r) => r.key === d.key && r.column === old.column));
  let at = after ? rest.findIndex((r) => r.key === after.key) : -1;
  if (at < 0) {
    const last = rest.map((r) => r.column).lastIndexOf(old.column);
    at = last < 0 ? rest.length : last + 1;
  }
  return [...rest.slice(0, at), old, ...rest.slice(at)];
}

function DealCard({ deal }) {
  const late = isLate(deal);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-ink/65 dark:text-ink-dark/65">
        <span className="font-medium">{deal.key}</span>
        <span
          className={
            late
              ? 'relative -mr-1 inline-flex items-center gap-1 rounded bg-danger/10 px-1 py-0.5 font-medium text-danger-strong dark:text-danger-light [&_svg]:size-3'
              : 'relative inline-flex items-center gap-1 py-0.5 [&_svg]:size-3'
          }
        >
          <CalendarClockIcon aria-hidden="true" />
          <span>
            {late ? 'Terlambat · ' : <span className="sr-only">Perkiraan closing </span>}
            {formatDate(deal.close)}
          </span>
        </span>
      </div>
      <div className="mt-1 font-medium">{deal.customer}</div>
      <div className="text-sm text-ink/75 dark:text-ink-dark/75">{deal.title}</div>
      {deal.column === 'kalah' && deal.lostReason && <div className="mt-1 text-xs text-ink/75 dark:text-ink-dark/75">Alasan kalah: {deal.lostReason}</div>}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
          <Avatar size={20} variant="gradient" seed={deal.owner}>
            {initialsOf(deal.owner)}
          </Avatar>
          <span className="truncate">{deal.owner.split(' ')[0]}</span>
        </span>
        <span className="text-sm font-semibold tabular-nums">{shortRupiah(deal.value)}</span>
      </div>
    </>
  );
}

export default function Demo() {
  const [deals, setDeals] = useState(DEALS);
  const [owner, setOwner] = useState('all');
  const [period, setPeriod] = useState('all');
  const [search, setSearch] = useState('');
  const [openKey, setOpenKey] = useState(null);
  const [losing, setLosing] = useState(null); // { key, before, moved } waiting for a reason
  const [adding, setAdding] = useState(null); // stage key for the new deal
  const [preview, setPreview] = useState('data');
  const [form] = Form.useForm();
  const previewId = useId();

  const loaded = preview === 'data' || preview === 'saveFail';
  const source = loaded ? deals : NO_DEALS;
  const filtered = owner !== 'all' || period !== 'all' || search.trim() !== '';
  const clearFilters = () => {
    setOwner('all');
    setPeriod('all');
    setSearch('');
  };

  const shown = useMemo(() => {
    const range = PERIODS[period];
    const q = search.trim().toLowerCase();
    return source.filter(
      (d) =>
        (owner === 'all' || d.owner === owner) &&
        (!range || (d.close >= range[0] && d.close <= range[1])) &&
        (!q || `${d.customer} ${d.title} ${d.key}`.toLowerCase().includes(q))
    );
  }, [source, owner, period, search]);

  // board cards: deal titles repeat, so the card's name (announcements, actions button) is number + customer
  const cards = useMemo(() => shown.map((d) => ({ ...d, title: `${d.key} ${d.customer}`, deal: d })), [shown]);

  const open = shown.filter((d) => OPEN_STAGES.includes(d.column));
  const won = shown.filter((d) => d.column === 'menang');
  const lost = shown.filter((d) => d.column === 'kalah');
  const weighted = sum(open, (d) => d.value * STAGE[d.column].prob);
  const winRate = won.length + lost.length ? (won.length / (won.length + lost.length)) * 100 : 0;
  const current = loaded ? deals.find((d) => d.key === openKey) : undefined;

  // Saves a stage change that is already shown (or not yet: the map below sets it). Undo puts the deal back as it was in `before`.
  // In your app, send the change to the server here and put the card back when it fails.
  const finishMove = (key, to, before, reason) => {
    const from = before.find((d) => d.key === key)?.column;
    if (!from || from === to) return;
    if (preview === 'saveFail') {
      setDeals((list) => putBack(list, before, key));
      message.open({
        key: MOVE_TOAST,
        type: 'error',
        content: `${key} gagal dipindah ke ${STAGE[to].title}. Kartu dikembalikan ke ${STAGE[from].title}.`,
        action: { label: 'Coba lagi', onClick: () => latest.current.retry(key, to, reason) },
      });
      return;
    }
    setDeals((list) => list.map((d) => (d.key === key ? { ...d, column: to, ...(to === 'kalah' ? { lostReason: reason } : {}) } : d)));
    message.open({
      key: MOVE_TOAST,
      type: 'success',
      content: to === 'kalah' ? `${key} ditandai kalah: ${reason}` : `${key} dipindah ke ${STAGE[to].title}`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setDeals((list) => putBack(list, before, key));
          message.info(`${key} kembali ke ${STAGE[from].title}`);
        },
      },
    });
  };
  // the retry button outlives this render: it reads the newest deals and preview through a ref
  const latest = useRef(null);
  latest.current = {
    retry: (key, to, reason) => {
      if (to === 'kalah' && !reason) return;
      finishMove(key, to, deals, reason);
    },
  };

  /** Stage change without dragging (Drawer Select): Kalah asks for the reason first. */
  const moveTo = (key, to) => {
    if (to === 'kalah') setLosing({ key, before: deals, moved: false });
    else finishMove(key, to, deals);
  };

  const addDeal = async () => {
    let v;
    try {
      v = await form.validateFields();
    } catch {
      return; // the form shows what is missing
    }
    const key = `DL-${String(400 + deals.length).padStart(4, '0')}`;
    const customer = CUSTOMERS.find((c) => c.name === v.customer);
    setDeals((all) => [{ key, column: adding, segment: customer.segment, ...v }, ...all]);
    setAdding(null);
    form.resetFields();
    message.success(`${key} ditambahkan ke ${STAGE[adding].title}`);
  };

  let board;
  if (preview === 'loading') {
    board = (
      <div aria-busy="true" aria-label="Memuat deal" className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} active title paragraph={{ rows: 4 }} />
        ))}
      </div>
    );
  } else if (preview === 'error') {
    board = (
      <Result
        status="error"
        title="Pipeline tidak bisa dimuat"
        subTitle="Periksa koneksi lalu coba lagi."
        extra={
          <Button type="primary" onClick={() => setPreview('data')}>
            Coba lagi
          </Button>
        }
      />
    );
  } else if (preview === 'empty' || source.length === 0) {
    board = (
      <Empty description="Belum ada deal. Tambah deal pertama untuk mulai mengisi pipeline.">
        <Button type="primary" icon={<PlusIcon />} onClick={() => setAdding('prospek')}>
          Tambah deal
        </Button>
      </Empty>
    );
  } else if (shown.length === 0) {
    board = (
      <Empty description="Tidak ada deal yang cocok dengan filter">
        <Button onClick={clearFilters}>Hapus filter</Button>
      </Empty>
    );
  } else {
    board = (
      <KanbanBoard
        columns={STAGES}
        items={cards}
        size="small"
        layout="auto"
        columnWidth="auto"
        height={560}
        onChange={(moved, { item, from, to }) => {
          // the board only sees the filtered deals: put the hidden ones back after every move
          const next = moved.map((c) => ({ ...c.deal, column: c.column }));
          const keys = new Set(next.map((d) => d.key));
          const before = deals;
          setDeals((all) => [...next, ...all.filter((d) => !keys.has(d.key))]);
          if (!item || from === to) return;
          if (to === 'kalah') setLosing({ key: item.key, before, moved: true });
          else finishMove(item.key, to, before);
        }}
        columnExtra={(col, list) => <span className="text-xs font-medium text-ink/75 tabular-nums dark:text-ink-dark/75">{shortRupiah(sum(list))}</span>}
        itemRender={(c) => <DealCard deal={c.deal} />}
        onItemClick={(d) => setOpenKey(d.key)}
        onAddItem={(col) => setAdding(col)}
      />
    );
  }

  const stat = { loading: preview === 'loading', error: preview === 'error' ? true : undefined };

  return (
    <SalesShell
      active="pipeline"
      title="Pipeline penjualan"
      breadcrumb={[{ title: 'Penjualan', href: '#' }, { title: 'Pipeline' }]}
      late={loaded ? deals.filter(isLate).length : undefined}
    >
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
        <span className="flex flex-wrap items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Statistic title={`Pipeline terbuka (${open.length} deal)`} value={shortRupiah(sum(open))} {...stat} />
          <Statistic title="Perkiraan tertimbang" value={shortRupiah(weighted)} {...stat} />
          <Statistic title={`Menang (${won.length} deal)`} value={shortRupiah(sum(won))} valueStyle={{ color: 'var(--fg-success)' }} {...stat} />
          <div>
            <Statistic title="Win rate" value={winRate} precision={0} suffix="%" {...stat} />
            {loaded && <Progress percent={Math.round(winRate)} showInfo={false} size="small" className="mt-1" aria-label={`Win rate ${Math.round(winRate)}%`} />}
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            prefix={<SearchIcon aria-hidden="true" />}
            placeholder="Cari pelanggan, deal, nomor"
            aria-label="Cari deal"
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-60"
          />
          <Select options={OWNERS} value={owner} onChange={setOwner} aria-label="Filter sales" className="w-full sm:w-44" />
          <Select options={PERIOD_OPTIONS} value={period} onChange={setPeriod} aria-label="Perkiraan closing" className="w-full sm:w-56" />
          <Button type="primary" icon={<PlusIcon />} className="sm:ml-auto" onClick={() => setAdding('prospek')}>
            Tambah deal
          </Button>
        </div>
        <div role="status" className="-mt-2 mb-3 flex min-h-6 flex-wrap items-center gap-x-2 text-sm text-ink/65 dark:text-ink-dark/65">
          {loaded && filtered && source.length > 0 && (
            <>
              <span>
                Menampilkan {shown.length} dari {source.length} deal
              </span>
              <Button type="link" size="small" onClick={clearFilters}>
                Hapus filter
              </Button>
            </>
          )}
        </div>

        {board}
      </Card>

      <Drawer
        open={!!current}
        title={current ? `${current.key} · ${current.customer}` : ''}
        onClose={() => setOpenKey(null)}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setOpenKey(null)}>Tutup</Button>
            <Button type="primary" icon={<FileTextIcon />} onClick={() => message.info(`Membuat penawaran untuk ${current?.customer}`)}>
              Buat penawaran
            </Button>
          </div>
        }
      >
        {current && (
          <div className="grid gap-5">
            <div>
              <div className="text-sm text-ink/65 dark:text-ink-dark/65">{current.title}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{rupiah(current.value)}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Tag color={TAG_COLOR[STAGE[current.column].color]}>{STAGE[current.column].title}</Tag>
                {isLate(current) && <Tag color="error">Lewat tanggal closing</Tag>}
              </div>
              {current.column === 'kalah' && current.lostReason && <p className="mt-3 text-sm">Alasan kalah: {current.lostReason}</p>}
            </div>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Tahap</span>
              <Select
                value={current.column}
                options={STAGES.map((s) => ({ label: s.title, value: s.key }))}
                onChange={(to) => moveTo(current.key, to)}
                aria-label="Tahap deal"
                className="w-full"
              />
            </label>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium">Peluang menang</span>
                <span className="tabular-nums">{Math.round(STAGE[current.column].prob * 100)}%</span>
              </div>
              <Progress percent={STAGE[current.column].prob * 100} showInfo={false} size="small" aria-label="Peluang menang" />
            </div>
            <Descriptions
              column={1}
              size="small"
              items={[
                { label: 'Pelanggan', children: current.customer },
                { label: 'Segmen', children: current.segment },
                { label: 'Pemilik', children: current.owner },
                { label: 'Perkiraan closing', children: formatDate(current.close) },
                { label: 'Nilai tertimbang', children: rupiah(current.value * STAGE[current.column].prob) },
              ]}
            />
          </div>
        )}
      </Drawer>

      <Modal
        open={!!adding}
        title={`Tambah deal${adding ? ` · ${STAGE[adding].title}` : ''}`}
        okText="Simpan"
        cancelText="Batal"
        onOk={addDeal}
        onCancel={() => {
          setAdding(null);
          form.resetFields();
        }}
      >
        <Form form={form} layout="vertical" requiredMark initialValues={{ owner: SALES_PEOPLE[0].name }}>
          <Form.Item name="title" label="Nama deal" rules={[{ required: true, message: 'Nama deal wajib diisi' }]}>
            <Input placeholder="mis. Pengadaan Produk A" />
          </Form.Item>
          <Form.Item name="customer" label="Pelanggan" rules={[{ required: true, message: 'Pilih pelanggan' }]}>
            <Select showSearch placeholder="Pilih pelanggan" options={CUSTOMERS.map((c) => ({ label: c.name, value: c.name }))} />
          </Form.Item>
          <Form.Item name="value" label="Perkiraan nilai" rules={[{ required: true, message: 'Isi perkiraan nilai' }]}>
            <CurrencyInput placeholder="0" className="w-full" />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="owner" label="Pemilik" rules={[{ required: true, message: 'Pilih pemilik' }]}>
              <Select options={SALES_PEOPLE.map((p) => ({ label: p.name, value: p.name }))} />
            </Form.Item>
            <Form.Item name="close" label="Perkiraan closing" rules={[{ required: true, message: 'Isi tanggal' }]}>
              <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <ReasonModal
        open={!!losing}
        title={`Tandai ${losing?.key ?? ''} kalah`}
        description="Alasan kalah disimpan di deal dan dipakai di laporan win/loss."
        reasons={LOST_REASONS}
        required
        danger
        okText="Tandai kalah"
        onOk={(reason) => {
          if (!losing) return;
          finishMove(losing.key, 'kalah', losing.before, reason);
          setLosing(null);
        }}
        onCancel={() => {
          // a card dropped on Kalah goes back where it was
          if (losing?.moved) setDeals((list) => putBack(list, losing.before, losing.key));
          setLosing(null);
        }}
      />
    </SalesShell>
  );
}
