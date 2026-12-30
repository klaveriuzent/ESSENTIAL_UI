/**
 * title: Daftar tiket helpdesk IT
 * title.en: IT helpdesk ticket list
 * description: Halaman antrean tiket siap salin untuk tim IT: ringkasan angka di atas yang mengikuti filter dan bisa diklik untuk menampilkan tiketnya, tab status dengan jumlahnya, filter cepat (ditugaskan ke saya, belum ditugaskan, lewat SLA, kritis & tinggi) sebagai CheckableTag dengan "Hapus semua filter", FilterBar untuk kategori, prioritas, lokasi, dan tanggal, lalu Table yang bawaannya diurutkan menurut sisa waktu tiket terbuka (SlaBadge), dengan teknisi dan pilihan baris. SelectionBar menampung aksi massal ("Tugaskan 3 tiket ke…", tutup) dan menyebut pilihan yang tersembunyi oleh filter; aksi hanya mengenai tiket yang terlihat. Menutup tiket meminta catatan penyelesaian (ReasonModal), dan tutup maupun tugaskan memberi pesan dengan Urungkan. Nomor tiket, kartu, dan "Lihat detail" membuka detail; tab, filter, pencarian, urutan, dan halaman disimpan di URL sehingga Kembali memulihkannya. "Tiket baru" membuka formulir di Drawer (kategori, prioritas beserta artinya, uraian, foto). Di HP tabel berganti menjadi kartu dengan kotak pilih, pilihan urutan, dan tombol Aksi (geser kanan/kiri hanya membuka tombol). Keadaan memuat, gagal, dan kosong bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy ticket queue for an IT team: key numbers on top that follow the filters and show their tickets when clicked, status tabs with counts, quick filters (assigned to me, unassigned, past SLA, critical & high) as CheckableTags with "Clear all filters", FilterBar for category, priority, location and date, then a Table sorted by the time left on open tickets by default (SlaBadge), with the technician and row selection. A SelectionBar holds the bulk actions ("Assign 3 tickets to…", close) and names selected tickets hidden by filters; actions only touch the shown tickets. Closing asks for a resolution note (ReasonModal), and both close and assign give a message with Undo. The ticket number, the card and "View details" open the details; tab, filters, search, sort and page live in the URL, so Back restores them. "New ticket" opens a form in a Drawer (category, priority with its meaning, description, photos). On phones the table becomes cards with a select box, a sort choice and an Actions button (swiping only uncovers the buttons). Loading, failed and empty states can be tried from the preview bar.
 * iframe: 900
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlarmClockIcon,
  Avatar,
  Button,
  CameraIcon,
  Card,
  CheckCheckIcon,
  CheckIcon,
  Checkbox,
  Descriptions,
  Drawer,
  Dropdown,
  EllipsisIcon,
  Empty,
  EyeIcon,
  FilterBar,
  FilterXIcon,
  Form,
  HandIcon,
  InboxIcon,
  Input,
  Modal,
  PlusIcon,
  Radio,
  ReasonModal,
  Result,
  Segmented,
  Select,
  SelectionBar,
  Skeleton,
  SlaBadge,
  SwipeAction,
  Table,
  Tabs,
  Tag,
  Upload,
  UserPlusIcon,
  applyFilters,
  initialsOf,
  message,
  parseFilters,
  serializeFilters,
} from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { CATEGORIES, DONE_STATUSES, LOCATIONS, ME, NOW, PRIORITIES, SLA_HINT, SLA_ID, TECHNICIANS, TICKETS, TICKET_HASH, TICKET_STATUSES, dayOf, formatDate } from '../templates-itga-shared/_data.js';

const option = (v) => ({ label: v, value: v });
const FIELDS = [
  { key: 'category', label: 'Kategori', type: 'select', options: CATEGORIES.map(option) },
  { key: 'priority', label: 'Prioritas', type: 'select', options: Object.keys(PRIORITIES).map(option) },
  { key: 'location', label: 'Lokasi', type: 'select', options: LOCATIONS.map(option) },
  { key: 'date', label: 'Dibuat', type: 'date' },
];

const TABS = ['Semua', ...Object.keys(TICKET_STATUSES)];
// tab keys without spaces (they end up in element ids and the URL)
const keyOf = (t) => t.split(' ')[0];
const TAB_KEYS = TABS.map(keyOf);
const open = (t) => !!t && !DONE_STATUSES.includes(t.status);
const QUICK = [
  { key: 'mine', label: 'Ditugaskan ke saya', test: (t) => t.assignee === ME },
  { key: 'unassigned', label: 'Belum ditugaskan', test: (t) => !t.assignee && open(t) },
  { key: 'late', label: 'Lewat SLA', test: (t) => open(t) && t.deadline < NOW },
  { key: 'urgent', label: 'Kritis & tinggi', test: (t) => t.priority === 'Kritis' || t.priority === 'Tinggi' },
  // only on the summary cards, not among the quick filter chips
  { key: 'open', card: true, test: open },
  { key: 'today', card: true, test: (t) => !!t.doneAt && dayOf(t.doneAt) === dayOf(NOW) },
];
/** The summary cards; one at a time, next to the other filters. */
const CARDS = [
  { key: 'open', label: 'Tiket terbuka', icon: <InboxIcon />, tone: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light' },
  { key: 'late', label: 'Lewat SLA', icon: <AlarmClockIcon />, tone: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light' },
  { key: 'unassigned', label: 'Belum ditugaskan', icon: <UserPlusIcon />, tone: 'bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning' },
  { key: 'today', label: 'Selesai hari ini', icon: <CheckCheckIcon />, tone: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light' },
];
const CARD_KEYS = CARDS.map((c) => c.key);
// the search box looks in these texts (the filter fields are only category, priority, location and date)
const SEARCH_KEYS = ['number', 'title', 'requester', 'assignee', 'category', 'location'];
const matchesSearch = (t, q) => !q || SEARCH_KEYS.some((k) => String(t[k] ?? '').toLowerCase().includes(q));
const PRIORITY_ORDER = Object.keys(PRIORITIES);
const SORTS = {
  // open tickets first, the least time left on top; closed tickets after, the last closed first
  sla: (a, b) => (open(a) === open(b) ? (open(a) ? a.deadline - b.deadline : (b.doneAt ?? 0) - (a.doneAt ?? 0)) : open(a) ? -1 : 1),
  new: (a, b) => b.created - a.created,
  priority: (a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) || a.deadline - b.deadline,
};
const SORT_OPTIONS = [
  { value: 'sla', label: 'Sisa waktu tersingkat' },
  { value: 'priority', label: 'Prioritas tertinggi' },
  { value: 'new', label: 'Terbaru dibuat' },
];
const PAGE_SIZE = 8;
const NO_ROWS = [];
const CLOSE_REASONS = ['Masalah sudah teratasi', 'Diganti perangkat cadangan', 'Pemohon tidak membalas', 'Sama dengan tiket lain'];

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

/* ---------- list state in the URL: #tiket?tab=Baru&cepat=late&cari=vpn&urut=new&hal=2&filter=[...] ---------- */

const LIST_HASH = '#tiket';
const DEFAULT_VIEW = { tab: 'Semua', quick: [], filters: [], search: '', sort: 'sla', page: 1 };

function viewToHash(v) {
  const p = new URLSearchParams();
  if (v.tab !== 'Semua') p.set('tab', v.tab);
  if (v.quick.length) p.set('cepat', v.quick.join(','));
  if (v.search) p.set('cari', v.search);
  if (v.sort !== 'sla') p.set('urut', v.sort);
  if (v.page > 1) p.set('hal', String(v.page));
  if (v.filters.length) p.set('filter', serializeFilters(v.filters));
  const q = p.toString();
  return q ? `${LIST_HASH}?${q}` : '';
}

function hashToView(hash) {
  const q = hash.startsWith(`${LIST_HASH}?`) ? hash.slice(LIST_HASH.length + 1) : '';
  const p = new URLSearchParams(q);
  const filters = parseFilters(p.get('filter'), FIELDS);
  const tab = p.get('tab');
  const sort = p.get('urut');
  const page = Number(p.get('hal'));
  return {
    tab: TAB_KEYS.includes(tab) ? tab : 'Semua',
    quick: (p.get('cepat') ?? '').split(',').filter((k) => QUICK.some((x) => x.key === k)),
    filters,
    search: p.get('cari') ?? '',
    sort: sort in SORTS ? sort : 'sla',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

const listOf = (numbers) => (numbers.length > 4 ? `${numbers.slice(0, 4).join(', ')} dan ${numbers.length - 4} lainnya` : numbers.join(', '));

const techMenu = (onPick, exclude) => ({
  items: TECHNICIANS.map((name) => ({
    key: name,
    label: name === ME ? `${name} (saya)` : name,
    icon: <Avatar size={20} variant="gradient">{initialsOf(name)}</Avatar>,
    disabled: name === exclude,
  })),
  onClick: ({ key }) => onPick(key),
});

function Person({ name, sub }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
      <span className="min-w-0">
        <span className="block truncate">{name}</span>
        {sub && <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{sub}</span>}
      </span>
    </span>
  );
}

function Sla({ t, variant = 'text' }) {
  return <SlaBadge variant={variant} start={t.created} deadline={t.deadline} doneAt={t.doneAt} locale={SLA_ID} />;
}

/** "Tiket baru": category, priority with what it means, description and photos. Asks before throwing away typed input. */
function NewTicketDrawer({ open: isOpen, onClose, onCreate }) {
  const [form] = Form.useForm();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!isOpen) setDirty(false);
  }, [isOpen]);
  // Batal asks first, like × and Esc do through `dirty`
  const cancel = () => {
    if (!dirty) {
      onClose();
      return;
    }
    Modal.confirm({ title: 'Buang tiket ini?', content: 'Isian tiket akan hilang.', okText: 'Buang', cancelText: 'Lanjut mengisi', okButtonProps: { danger: true }, onOk: onClose });
  };
  const finish = (v) => {
    onCreate(v);
    form.resetFields();
    setDirty(false);
  };
  return (
    <Drawer
      open={isOpen}
      title="Tiket baru"
      width={480}
      dirty={dirty}
      destroyOnHidden
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={cancel}>Batal</Button>
          <Button type="primary" onClick={() => form.submit()}>
            Kirim tiket
          </Button>
        </div>
      }
    >
      <Form form={form} layout="vertical" initialValues={{ priority: 'Sedang', location: LOCATIONS[0], photos: [] }} onValuesChange={() => setDirty(true)} onFinish={finish}>
        <Form.Item name="title" label="Judul singkat" rules={[{ required: true, whitespace: true, message: 'Tulis judul singkat masalahnya' }]}>
          <Input maxLength={80} placeholder="mis. Printer lantai 2 macet kertas" />
        </Form.Item>
        <Form.Item name="category" label="Kategori" rules={[{ required: true, message: 'Pilih kategori' }]}>
          <Select placeholder="Pilih kategori" options={CATEGORIES.map(option)} />
        </Form.Item>
        <Form.Item name="location" label="Lokasi">
          <Select options={LOCATIONS.map(option)} />
        </Form.Item>
        <Form.Item name="priority" label="Prioritas" extra="Pilih sesuai dampaknya pada pekerjaan; tim IT bisa mengubahnya.">
          <Radio.Group
            className="flex flex-col gap-2"
            options={Object.entries(PRIORITIES).map(([name, p]) => ({ value: name, label: `${name} · selesai dalam ${p.hours} jam`, description: p.meaning }))}
          />
        </Form.Item>
        <Form.Item name="description" label="Uraian" rules={[{ required: true, whitespace: true, message: 'Ceritakan masalahnya' }, { min: 10, message: 'Minimal 10 huruf' }]}>
          <Input.TextArea rows={4} maxLength={1000} showCount placeholder="Apa yang terjadi, sejak kapan, dan pesan yang muncul di layar" />
        </Form.Item>
        <Form.Item name="photos" label="Foto (boleh lebih dari satu)" valuePropName="fileList" getValueFromEvent={(e) => e?.fileList ?? []} extra="Foto layar atau perangkat, paling besar 5 MB per foto.">
          <Upload beforeUpload={() => false} accept="image/*" maxCount={3} maxSize={5 * 1024 * 1024} listType="picture">
            <Button icon={<CameraIcon />}>Tambah foto</Button>
          </Upload>
        </Form.Item>
      </Form>
    </Drawer>
  );
}

export default function Demo() {
  const [rows, setRows] = useState(TICKETS);
  const [tab, setTab] = useState(DEFAULT_VIEW.tab);
  const [quick, setQuick] = useState(DEFAULT_VIEW.quick);
  const [filters, setFilters] = useState(DEFAULT_VIEW.filters);
  const [search, setSearch] = useState(DEFAULT_VIEW.search);
  const [sort, setSort] = useState(DEFAULT_VIEW.sort);
  const [page, setPage] = useState(DEFAULT_VIEW.page);
  const [selected, setSelected] = useState([]);
  const [more, setMore] = useState(PAGE_SIZE);
  const [openKey, setOpenKey] = useState(null);
  const [closing, setClosing] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [assignTo, setAssignTo] = useState(null);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState('data');
  const clearedRef = useRef([]);
  const lastOpenedRef = useRef(null);
  const pushedRef = useRef(false);
  const listRef = useRef(null);
  const detailHeadingRef = useRef(null);
  const previewId = useId();
  const sortId = useId();

  const data = preview === 'empty' ? NO_ROWS : rows;
  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applyFilters(data, filters, FIELDS).filter((t) => matchesSearch(t, q));
  }, [data, filters, search]);
  const filtered = useMemo(() => {
    const tests = QUICK.filter((q) => quick.includes(q.key)).map((q) => q.test);
    return searched.filter((t) => tests.every((test) => test(t)));
  }, [searched, quick]);
  const shown = useMemo(() => (tab === 'Semua' ? filtered : filtered.filter((t) => keyOf(t.status) === tab)).slice().sort(SORTS[sort]), [filtered, tab, sort]);
  const countOf = (s) => (s === 'Semua' ? filtered.length : filtered.filter((t) => t.status === s).length);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const narrowed = tab !== 'Semua' || quick.length > 0 || filters.length > 0 || search.trim() !== '';

  // bulk actions only touch the selected tickets that are shown; the others are named as hidden by the filters
  const shownKeys = new Set(shown.map((t) => t.key));
  const visible = selected.filter((k) => shownKeys.has(k));
  const hiddenCount = selected.length - visible.length;
  const rowOf = (k) => rows.find((t) => t.key === k);
  const openSelected = visible.filter((k) => open(rowOf(k)));
  const openRow = openKey ? rows.find((t) => t.key === openKey) : null;

  /* ---------- URL: the detail is #tiket/<number>; the list keeps its view in #tiket?... ---------- */

  const applyView = (v) => {
    setTab(v.tab);
    setQuick(v.quick);
    setFilters(v.filters);
    setSearch(v.search);
    setSort(v.sort);
    setPage(v.page);
  };
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash;
      if (h.startsWith(TICKET_HASH)) {
        setOpenKey(decodeURIComponent(h.slice(TICKET_HASH.length)));
      } else if (h === '' || h === '#' || h === LIST_HASH || h.startsWith(`${LIST_HASH}?`)) {
        setOpenKey(null);
        applyView(hashToView(h));
      }
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (openKey || window.location.hash.startsWith(TICKET_HASH)) return;
    const next = viewToHash({ tab, quick, filters, search, sort, page: current });
    if (next !== window.location.hash && !(next === '' && (window.location.hash === '' || window.location.hash === '#'))) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + next);
    }
  }, [openKey, tab, quick, filters, search, sort, current]);

  // focus: the detail heading when a ticket opens, its link in the list when going back
  useEffect(() => {
    if (openKey) detailHeadingRef.current?.focus();
    else if (lastOpenedRef.current) listRef.current?.querySelector(`[data-ticket="${lastOpenedRef.current}"]`)?.focus();
  }, [openKey]);

  const markOpened = (t) => {
    lastOpenedRef.current = t.key;
    pushedRef.current = true;
  };
  const openDetail = (t) => {
    markOpened(t);
    window.location.hash = TICKET_HASH + encodeURIComponent(t.key);
  };
  const backToList = () => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
    } else {
      window.history.pushState(null, '', window.location.pathname + window.location.search + viewToHash({ tab, quick, filters, search, sort, page: current }));
      setOpenKey(null);
    }
  };

  const resetPaging = () => {
    setPage(1);
    setMore(PAGE_SIZE);
  };
  const clearAll = () => {
    setTab('Semua');
    setQuick([]);
    setFilters([]);
    setSearch('');
    resetPaging();
  };

  /* ---------- changes, each with Undo ---------- */

  // puts the saved fields of the given tickets back
  const restore = (before, text) => {
    setRows((list) => list.map((t) => (before.has(t.key) ? { ...t, ...before.get(t.key) } : t)));
    message.info(text);
  };
  const assign = (keys, name) => {
    const targets = rows.filter((t) => keys.includes(t.key) && open(t));
    if (!targets.length) return;
    const before = new Map(targets.map((t) => [t.key, { assignee: t.assignee, status: t.status }]));
    setRows((list) => list.map((t) => (before.has(t.key) ? { ...t, assignee: name, status: t.status === 'Baru' ? 'Dikerjakan' : t.status } : t)));
    setSelected((s) => s.filter((k) => !before.has(k)));
    message.open({
      type: 'success',
      content: `${targets.length === 1 ? targets[0].number : `${targets.length} tiket`} ditugaskan ke ${name}`,
      action: { label: 'Urungkan', onClick: () => restore(before, `${targets.length === 1 ? targets[0].number : `${targets.length} tiket`} kembali ke teknisi dan status semula`) },
    });
  };
  const close = (keys, note) => {
    const targets = rows.filter((t) => keys.includes(t.key) && open(t));
    if (!targets.length) return;
    const before = new Map(targets.map((t) => [t.key, { status: t.status, doneAt: t.doneAt, assignee: t.assignee, resolution: t.resolution }]));
    setRows((list) => list.map((t) => (before.has(t.key) ? { ...t, status: 'Selesai', doneAt: NOW, assignee: t.assignee ?? ME, resolution: note } : t)));
    setSelected((s) => s.filter((k) => !before.has(k)));
    message.open({
      type: 'success',
      content: `${targets.length === 1 ? targets[0].number : `${targets.length} tiket`} ditutup`,
      action: { label: 'Urungkan', onClick: () => restore(before, `${targets.length === 1 ? targets[0].number : `${targets.length} tiket`} dibuka kembali`) },
    });
  };
  const create = (v) => {
    const next = Math.max(...rows.map((t) => Number(t.number.slice(-4)))) + 1;
    const number = `TK-2612-${String(next).padStart(4, '0')}`;
    const ticket = {
      key: number,
      number,
      title: v.title.trim(),
      category: v.category,
      requester: ME,
      department: 'IT',
      location: v.location,
      priority: v.priority,
      status: 'Baru',
      assignee: null,
      created: NOW,
      date: dayOf(NOW),
      deadline: NOW + PRIORITIES[v.priority].hours * 36e5,
      photos: v.photos?.length ?? 0,
    };
    setRows((list) => [ticket, ...list]);
    setCreating(false);
    message.success(`${number} dibuat. Batas selesai ${PRIORITIES[v.priority].hours} jam sejak sekarang.`);
  };

  const closingRows = (closing ?? []).map(rowOf).filter(open);
  const startAssign = (keys) => {
    setAssignTo(null);
    setAssigning(keys);
  };

  /* ---------- table ---------- */

  const rowMenu = (t) => ({
    items: [
      { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
      { key: 'take', label: 'Ambil tiket', icon: <HandIcon />, disabled: t.assignee === ME || !open(t), disabledReason: !open(t) ? 'Tiket sudah selesai' : 'Tiket ini sudah Anda pegang' },
      { key: 'assign', label: t.assignee ? 'Alihkan ke teknisi lain' : 'Tugaskan ke…', icon: <UserPlusIcon />, disabled: !open(t), disabledReason: 'Tiket sudah selesai' },
      { type: 'divider' },
      { key: 'close', label: 'Tutup tiket', icon: <CheckIcon />, disabled: !open(t), disabledReason: 'Tiket sudah selesai' },
    ],
    onClick: ({ key }) => {
      if (key === 'view') openDetail(t);
      else if (key === 'take') assign([t.key], ME);
      else if (key === 'assign') startAssign([t.key]);
      else if (key === 'close') setClosing([t.key]);
    },
  });

  const columns = [
    {
      title: 'Tiket',
      dataIndex: 'number',
      width: 230,
      render: (v, t) => (
        <span className="block min-w-0">
          <a href={TICKET_HASH + encodeURIComponent(t.key)} data-ticket={t.key} onClick={() => markOpened(t)} className="font-medium text-primary hover:underline dark:text-primary-light">
            {v}
          </a>
          <span className="block truncate">{t.title}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
            {t.category} · {t.location}
          </span>
        </span>
      ),
    },
    { title: 'Pemohon', dataIndex: 'requester', width: 160, render: (name, t) => <Person name={name} sub={t.department} /> },
    {
      title: 'Prioritas',
      dataIndex: 'priority',
      width: 110,
      render: (p) => (
        <span className="flex flex-col items-start gap-0.5">
          <Tag color={PRIORITIES[p].color}>{p}</Tag>
          <span className="text-xs text-ink/65 dark:text-ink-dark/65">batas {PRIORITIES[p].hours} jam</span>
        </span>
      ),
      sorter: SORTS.priority,
    },
    {
      title: 'Teknisi',
      dataIndex: 'assignee',
      width: 140,
      render: (name, t) =>
        name ? (
          <Person name={name} />
        ) : open(t) ? (
          <Dropdown trigger={['click']} menu={techMenu((n) => assign([t.key], n))}>
            <Button type="dashed" size="small" block icon={<UserPlusIcon />} aria-label={`Tugaskan ${t.number}`}>
              Tugaskan
            </Button>
          </Dropdown>
        ) : (
          <span className="text-ink/65 dark:text-ink-dark/65">-</span>
        ),
    },
    {
      title: 'Status · sisa waktu',
      key: 'status',
      width: 160,
      sorter: SORTS.sla,
      render: (_, t) => (
        <span className="flex flex-col items-start gap-1">
          <Tag color={TICKET_STATUSES[t.status]}>{t.status}</Tag>
          <Sla t={t} />
        </span>
      ),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, t) => (
        <Dropdown trigger={['click']} placement="bottomRight" menu={rowMenu(t)}>
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${t.number}`} />
        </Dropdown>
      ),
    },
  ];

  /* ---------- summary numbers ---------- */

  // each card counts what a click on it shows: the search, the filters and the other quick filters apply, the tab does not
  const others = QUICK.filter((q) => quick.includes(q.key) && !CARD_KEYS.includes(q.key));
  const cardCount = (key) => {
    const { test } = QUICK.find((q) => q.key === key);
    return searched.filter((t) => test(t) && others.every((q) => q.test(t))).length;
  };
  const pickCard = (key) => {
    const on = quick.includes(key);
    setQuick([...quick.filter((k) => !CARD_KEYS.includes(k)), ...(on ? [] : [key])]);
    if (!on) setTab('Semua');
    resetPaging();
  };

  const emptyState =
    preview === 'empty' ? (
      <Empty description="Belum ada tiket. Tiket yang dibuat karyawan akan muncul di sini.">
        <Button type="primary" icon={<PlusIcon />} onClick={() => setCreating(true)}>
          Tiket baru
        </Button>
      </Empty>
    ) : preview === 'data' && shown.length === 0 ? (
      <Empty description={narrowed ? 'Tidak ada tiket yang cocok dengan tab, filter, atau pencarian ini' : 'Belum ada tiket'}>
        {narrowed && (
          <Button icon={<FilterXIcon />} onClick={clearAll}>
            Hapus filter
          </Button>
        )}
      </Empty>
    ) : null;

  const busy = preview === 'loading' || preview === 'error';
  const newCount = rows.filter((t) => t.status === 'Baru').length;
  const title = openRow ? openRow.number : 'Semua tiket';
  const breadcrumb = openRow ? [{ title: 'Tiket helpdesk' }, { title: 'Semua tiket' }, { title: openRow.number }] : [{ title: 'Tiket helpdesk' }, { title: 'Semua tiket' }];

  return (
    <ItgaShell active="ticket-list" title={title} breadcrumb={breadcrumb} newTickets={newCount}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <div ref={listRef} hidden={!!openRow}>
        <ul className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan tiket">
          {CARDS.map((s) => (
            <li
              key={s.key}
              className={`relative flex items-center gap-3 rounded-lg border border-line bg-surface p-3 transition-shadow hover:shadow-md dark:border-line-dark dark:bg-surface-dark ${quick.includes(s.key) ? 'ring-2 ring-primary/60' : ''}`}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-lg [&>svg]:size-5 ${s.tone}`} aria-hidden="true">
                {s.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-xl leading-tight font-semibold tabular-nums">{busy || preview === 'empty' ? '-' : cardCount(s.key)}</span>
                <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{s.label}</span>
              </span>
              <button
                type="button"
                aria-pressed={quick.includes(s.key)}
                disabled={busy || preview === 'empty'}
                onClick={() => pickCard(s.key)}
                className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default"
              >
                <span className="sr-only">Tampilkan tiket: {s.label}</span>
              </button>
            </li>
          ))}
        </ul>

        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <Tabs
              activeKey={tab}
              onChange={(k) => {
                setTab(k);
                setSelected([]);
                resetPaging();
              }}
              items={TABS.map((t) => ({
                key: keyOf(t),
                label: (
                  <span className="flex items-center gap-1.5">
                    {t}
                    <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{countOf(t)}</span>
                  </span>
                ),
              }))}
              className="min-w-0 basis-full md:basis-0 md:flex-1"
            />
            <Button type="primary" icon={<PlusIcon />} className="w-full md:w-auto" onClick={() => setCreating(true)}>
              Tiket baru
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter cepat">
            <span className="text-sm text-ink/65 dark:text-ink-dark/65">Filter cepat:</span>
            {QUICK.filter((q) => !q.card).map((q) => (
              <Tag.CheckableTag
                key={q.key}
                checked={quick.includes(q.key)}
                onChange={(on) => {
                  setQuick((list) => (on ? [...list, q.key] : list.filter((k) => k !== q.key)));
                  resetPaging();
                }}
                className={`rounded-full px-2.5 py-0.5 ${quick.includes(q.key) ? '' : 'bg-black/[0.05] dark:bg-white/10'}`}
              >
                {q.label}
              </Tag.CheckableTag>
            ))}
            {narrowed && (
              <Button type="link" size="small" icon={<FilterXIcon />} onClick={clearAll}>
                Hapus semua filter
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{SLA_HINT}</p>

          <FilterBar
            className="mt-3"
            fields={FIELDS}
            value={filters}
            onChange={(f) => {
              setFilters(f);
              resetPaging();
            }}
            search={{ placeholder: 'Cari nomor, judul, pemohon' }}
            searchValue={search}
            onSearch={(s) => {
              setSearch(s);
              resetPaging();
            }}
            extra={busy ? '' : `${shown.length} tiket`}
          />

          <SelectionBar
            className="mt-4"
            count={selected.length}
            total={shown.length}
            hiddenCount={hiddenCount}
            paged={pageCount > 1}
            actions={[
              {
                key: 'close',
                label: `Tutup ${openSelected.length} tiket`,
                icon: <CheckIcon />,
                disabled: !openSelected.length,
                onClick: () => setClosing(openSelected),
              },
            ]}
            onSelectAll={() => setSelected((s) => [...new Set([...s, ...shown.map((t) => t.key)])])}
            onClear={() => {
              clearedRef.current = selected;
              setSelected([]);
            }}
            onRestore={() => setSelected(clearedRef.current)}
          >
            <Dropdown trigger={['click']} disabled={!openSelected.length} menu={techMenu((n) => assign(openSelected, n))}>
              <Button size="small" type="primary" icon={<UserPlusIcon />} disabled={!openSelected.length}>
                Tugaskan {openSelected.length} tiket ke…
              </Button>
            </Dropdown>
          </SelectionBar>

          {emptyState ? (
            <div className="mt-4 py-8">{emptyState}</div>
          ) : (
            <>
              {/* wide screens: a table with row selection */}
              <div className="hidden md:block">
                <Table
                  className="mt-4"
                  rowKey="key"
                  aria-label="Daftar tiket"
                  dataSource={busy ? NO_ROWS : shown}
                  loading={preview === 'loading'}
                  error={preview === 'error' ? 'Daftar tiket tidak bisa dimuat. Periksa koneksi lalu coba lagi.' : false}
                  onRetry={() => setPreview('data')}
                  columns={columns}
                  rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
                  pagination={{ pageSize: PAGE_SIZE, current, onChange: setPage }}
                  scroll={{ x: 'max-content' }}
                  size="middle"
                />
              </div>

              {/* phones: cards with a select box and an Actions button; swiping only uncovers the buttons */}
              <div className="mt-4 md:hidden">
                {preview === 'loading' ? (
                  <div aria-busy="true" aria-label="Memuat tiket">
                    <Skeleton active paragraph={{ rows: 3 }} />
                    <Skeleton active paragraph={{ rows: 3 }} className="mt-4" />
                  </div>
                ) : preview === 'error' ? (
                  <Result
                    status="error"
                    title="Daftar tiket tidak bisa dimuat"
                    subTitle="Periksa koneksi lalu coba lagi."
                    extra={
                      <Button type="primary" onClick={() => setPreview('data')}>
                        Coba lagi
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div className="mb-2 flex items-center gap-2">
                      <span id={`${sortId}-label`} className="shrink-0 text-sm">
                        Urutkan
                      </span>
                      <Select
                        id={sortId}
                        aria-labelledby={`${sortId}-label`}
                        size="small"
                        className="min-w-0 flex-1"
                        options={SORT_OPTIONS}
                        value={sort}
                        onChange={(v) => {
                          setSort(v);
                          resetPaging();
                        }}
                      />
                    </div>
                    <p className="mb-2 text-xs text-ink/65 dark:text-ink-dark/65">Ketuk Aksi untuk mengambil, menugaskan, atau menutup tiket. Geser kartu juga membuka tombolnya.</p>
                    <ul className="-mx-4 divide-y divide-line border-y border-line dark:divide-line-dark dark:border-line-dark" aria-label="Daftar tiket">
                      {shown.slice(0, more).map((t) => (
                        <li key={t.key}>
                          <SwipeAction
                            disabled={!open(t)}
                            fullSwipe={false}
                            label={t.number}
                            actionsButton
                            leftActions={[{ key: 'take', text: 'Ambil', ariaLabel: `Ambil ${t.number}`, color: 'primary', icon: <HandIcon /> }]}
                            rightActions={[
                              { key: 'assign', text: t.assignee ? 'Alihkan' : 'Tugaskan', ariaLabel: `Tugaskan ${t.number} ke teknisi`, color: 'warning', icon: <UserPlusIcon /> },
                              { key: 'close', text: 'Tutup', ariaLabel: `Tutup ${t.number}`, color: 'success', icon: <CheckIcon /> },
                            ]}
                            onAction={(a) => (a.key === 'take' ? assign([t.key], ME) : a.key === 'assign' ? startAssign([t.key]) : setClosing([t.key]))}
                          >
                            <div className="flex items-start gap-2 pl-4">
                              <Checkbox className="mt-3" checked={selected.includes(t.key)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, t.key] : s.filter((k) => k !== t.key)))} aria-label={`Pilih ${t.number}`} />
                              <a href={TICKET_HASH + encodeURIComponent(t.key)} data-ticket={t.key} onClick={() => markOpened(t)} className="block min-w-0 flex-1 py-3 pr-4" aria-label={`${t.number}: ${t.title}`}>
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold">{t.number}</span>
                                  <Tag color={PRIORITIES[t.priority].color}>{t.priority}</Tag>
                                  <span className="ml-auto">
                                    <Sla t={t} />
                                  </span>
                                </span>
                                <span className="mt-0.5 block truncate text-sm">{t.title}</span>
                                <span className="mt-1 flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
                                  <span className="truncate">
                                    {t.requester} · {t.category}
                                  </span>
                                  <span className="ml-auto flex shrink-0 items-center gap-1.5">
                                    <Tag color={TICKET_STATUSES[t.status]}>{t.status}</Tag>
                                    {t.assignee ? (
                                      <span title={`Teknisi: ${t.assignee}`}>
                                        <Avatar size={22} variant="gradient" seed={t.assignee}>
                                          {initialsOf(t.assignee)}
                                        </Avatar>
                                        <span className="sr-only">Teknisi {t.assignee}</span>
                                      </span>
                                    ) : (
                                      <span className="text-xs">tanpa teknisi</span>
                                    )}
                                  </span>
                                </span>
                              </a>
                            </div>
                          </SwipeAction>
                        </li>
                      ))}
                    </ul>
                    {shown.length > more && (
                      <Button block className="mt-3" onClick={() => setMore((n) => n + PAGE_SIZE)}>
                        Tampilkan lebih banyak ({shown.length - more} lagi)
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      {openRow && (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={backToList}>Kembali ke daftar</Button>
            <h2 ref={detailHeadingRef} tabIndex={-1} className="min-w-0 flex-1 text-base font-semibold outline-none">
              {openRow.title}
            </h2>
            <Tag color={TICKET_STATUSES[openRow.status]}>{openRow.status}</Tag>
          </div>
          <div className="mt-4">
            <Sla t={openRow} variant="bar" />
          </div>
          <Descriptions
            className="mt-4"
            bordered
            size="small"
            column={{ xs: 1, md: 2 }}
            items={[
              { key: 'number', label: 'Nomor tiket', children: openRow.number },
              { key: 'requester', label: 'Pemohon', children: `${openRow.requester} (${openRow.department})` },
              { key: 'category', label: 'Kategori', children: openRow.category },
              { key: 'location', label: 'Lokasi', children: openRow.location },
              { key: 'priority', label: 'Prioritas', children: `${openRow.priority} · selesai dalam ${PRIORITIES[openRow.priority].hours} jam` },
              { key: 'assignee', label: 'Teknisi', children: openRow.assignee ?? 'Belum ditugaskan' },
              { key: 'created', label: 'Dibuat', children: formatDate(openRow.created) },
              ...(openRow.resolution ? [{ key: 'resolution', label: 'Catatan penyelesaian', children: openRow.resolution }] : []),
            ]}
          />
          {open(openRow) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {openRow.assignee !== ME && (
                <Button type="primary" icon={<HandIcon />} onClick={() => assign([openRow.key], ME)}>
                  Ambil tiket
                </Button>
              )}
              <Dropdown trigger={['click']} menu={techMenu((n) => assign([openRow.key], n), openRow.assignee)}>
                <Button icon={<UserPlusIcon />}>{openRow.assignee ? 'Alihkan ke…' : 'Tugaskan ke…'}</Button>
              </Dropdown>
              <Button icon={<CheckIcon />} onClick={() => setClosing([openRow.key])}>
                Tutup tiket
              </Button>
            </div>
          )}
        </Card>
      )}

      <ReasonModal
        open={closingRows.length > 0}
        title={`Tutup ${closingRows.length === 1 ? closingRows[0].number : `${closingRows.length} tiket`}`}
        description={`Catatan ini dikirim ke ${closingRows.length === 1 ? 'pemohon' : 'setiap pemohon'}: ${listOf(closingRows.map((t) => t.number))}.`}
        reasons={CLOSE_REASONS}
        required
        okText={closingRows.length === 1 ? 'Tutup tiket' : `Tutup ${closingRows.length} tiket`}
        locale={{ note: 'Catatan penyelesaian', placeholder: 'Apa yang dikerjakan dan hasilnya' }}
        onOk={(note) => {
          close(closingRows.map((t) => t.key), note);
          setClosing(null);
        }}
        onCancel={() => setClosing(null)}
      />

      {/* phones: pick the technician in a dialog (the row menu on wide screens uses a dropdown) */}
      <Modal
        open={!!assigning}
        title={`Tugaskan ${assigning?.length === 1 ? rowOf(assigning[0])?.number ?? '' : `${assigning?.length ?? 0} tiket`}`}
        okText="Tugaskan"
        cancelText="Batal"
        okButtonProps={{ disabled: !assignTo }}
        onOk={() => {
          assign(assigning ?? [], assignTo);
          setAssigning(null);
        }}
        onCancel={() => setAssigning(null)}
      >
        <Radio.Group
          aria-label="Teknisi"
          className="flex flex-col gap-2"
          value={assignTo}
          onChange={(e) => setAssignTo(e.target.value)}
          options={TECHNICIANS.map((name) => ({ value: name, label: name === ME ? `${name} (saya)` : name, disabled: assigning?.length === 1 && rowOf(assigning[0])?.assignee === name }))}
        />
      </Modal>

      <NewTicketDrawer open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <span className="sr-only">Data per {formatDate(NOW)}</span>
    </ItgaShell>
  );
}
