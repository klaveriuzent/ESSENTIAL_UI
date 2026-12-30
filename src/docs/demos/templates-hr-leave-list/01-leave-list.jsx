/**
 * title: Daftar pengajuan cuti
 * title.en: Leave request list
 * description: Halaman Manajer SDM siap salin: tab status dengan jumlahnya (dibuka di "Menunggu", diurutkan menurut SLA terdekat), FilterBar (pencarian + chip filter departemen, jenis cuti, dan periode cuti yang menampilkan cuti beririsan), Table dengan karyawan, jenis cuti, rentang tanggal, rekan satu tim yang juga cuti, hari kerja, saldo cuti sebelum dan sesudah (setelah pengajuan lain yang menunggu atau disetujui), serta sisa SLA. Setujui per baris dengan Urungkan, tolak dengan alasan (ReasonModal), atau sekaligus lewat SelectionBar dengan konfirmasi; pilihan yang tersembunyi oleh filter disebutkan dan tidak ikut diproses. Nama karyawan dan "Lihat detail" membuka Drawer berisi tanggal, delegasi, bentrok tim, dan alur persetujuan; fokus kembali ke baris saat ditutup. Tampilan "Pengajuan saya" bisa membatalkan pengajuan sendiri dengan Urungkan. Keadaan memuat, gagal, dan kosong bisa dicoba dari bilah pratinjau. Bingkai aplikasi SDM ada di templates-hr-shared/_menu.jsx.
 * description.en: A ready-to-copy page for the HR manager: status tabs with counts (opening on "Waiting", sorted by the nearest SLA), FilterBar (search + filter chips for department, leave type, and a leave period that shows overlapping leave), Table with the employee, leave type, date range, team members also on leave, working days, the leave balance before and after (after other waiting or approved requests), and the SLA left. Approve per row with Undo, reject with a reason (ReasonModal), or in bulk through a SelectionBar with a confirmation; selected rows hidden by filters are named and left out. The employee name and "View details" open a Drawer with the dates, delegate, team clashes and approval flow; focus goes back to the row on close. The "My requests" view cancels your own request with Undo. The loading, failed and empty states can be tried from the preview bar. The HR app frame lives in templates-hr-shared/_menu.jsx.
 * iframe: 780
 */
import { useId, useMemo, useRef, useState } from 'react';
import {
  ApprovalFlow,
  Avatar,
  Button,
  Card,
  CheckIcon,
  Descriptions,
  DownloadIcon,
  Drawer,
  Dropdown,
  EllipsisIcon,
  Empty,
  EyeIcon,
  FilterBar,
  MessageSquareIcon,
  ReasonModal,
  Segmented,
  SelectionBar,
  SlaBadge,
  Table,
  Tabs,
  Tag,
  Tooltip,
  UsersIcon,
  XIcon,
  applyFilters,
  initialsOf,
  message,
} from '@/components';
import { HR_MANAGER, HrShell } from '../templates-hr-shared/_menu.jsx';
import {
  DEPARTMENTS,
  LEAVES,
  LEAVE_TYPES,
  LEAVE_TYPE_OPTIONS,
  MY_LEAVES,
  NOW,
  SLA_ID,
  STATUSES,
  TODAY,
  formatDate,
  formatRange,
  overlapsPeriod,
  pendingCount,
  reservedDays,
  teamOverlap,
} from '../templates-hr-shared/_data.js';

const FIELDS = [
  { key: 'employee', label: 'Karyawan', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'type', label: 'Jenis cuti', type: 'select', options: LEAVE_TYPE_OPTIONS },
  // matched by overlap below (a leave that touches the period), not by its start date alone
  { key: 'period', label: 'Periode cuti', type: 'date', operators: ['between', 'on'], getValue: (r) => r.start, searchable: false },
];

const TABS = ['Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan', 'Semua'];
const REJECT_REASONS = ['Bentrok dengan jadwal tim', 'Saldo cuti tidak cukup', 'Delegasi belum ditentukan', 'Lampiran belum lengkap', 'Periode tutup buku'];
const PAGE_SIZE = 10;
const NO_ROWS = [];

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

const muted = 'text-ink/65 dark:text-ink-dark/65';
const listOf = (names) => (names.length > 5 ? `${names.slice(0, 5).join(', ')} dan ${names.length - 5} lainnya` : names.join(', '));
const firstName = (name) => name.split(' ')[0];

/** A period filter is complete when it has its date(s). */
const periodOf = (f) => {
  if (f.op === 'on' && f.value) return [f.value, f.value];
  if (f.op === 'between' && Array.isArray(f.value) && f.value[0] && f.value[1]) return [f.value[0], f.value[1]].sort();
  return null;
};

/** Waiting requests first, the nearest SLA deadline on top; the rest keep their order. */
const bySla = (a, b) => (a.status === 'Menunggu' ? a.deadline : Infinity) - (b.status === 'Menunggu' ? b.deadline : Infinity) || 0;

export default function Demo() {
  const [rows, setRows] = useState(LEAVES);
  const [mine, setMine] = useState(MY_LEAVES);
  const [view, setView] = useState('team');
  const [tab, setTab] = useState('Menunggu');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [rejecting, setRejecting] = useState(null); // keys being rejected
  const [openKey, setOpenKey] = useState(null);
  const [preview, setPreview] = useState('data');
  const clearedRef = useRef([]);
  const lastOpenedRef = useRef(null);
  const listRef = useRef(null);
  const previewId = useId();

  const data = preview === 'empty' ? NO_ROWS : rows;
  const filtered = useMemo(() => {
    const periods = filters.filter((f) => f.field === 'period').map(periodOf).filter(Boolean);
    const base = applyFilters(
      data,
      filters.filter((f) => f.field !== 'period'),
      FIELDS,
      search
    );
    return periods.length ? base.filter((r) => periods.every(([from, to]) => overlapsPeriod(r, from, to))) : base;
  }, [data, filters, search]);
  const shown = useMemo(() => (tab === 'Semua' ? filtered : filtered.filter((r) => r.status === tab)).slice().sort(bySla), [filtered, tab]);
  const countOf = (t) => (t === 'Semua' ? filtered.length : filtered.filter((r) => r.status === t).length);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const filtering = filters.length > 0 || search.trim() !== '';

  const rowOf = (k) => rows.find((r) => r.key === k);
  /** Balance left after the person's other waiting and approved-but-not-taken requests. */
  const availableOf = (r) => r.balance - reservedDays(rows, r);
  /** Annual leave that would take the balance below zero cannot be approved. */
  const short = (r) => LEAVE_TYPES[r.type].balance && r.days > availableOf(r);

  // bulk actions only touch the selected rows that are on screen; the others are named as hidden by the filters
  const shownKeys = new Set(shown.map((r) => r.key));
  const visible = selected.filter((k) => shownKeys.has(k));
  const hiddenCount = selected.length - visible.length;
  const pending = visible.map(rowOf).filter((r) => r?.status === 'Menunggu');
  const approvable = pending.filter((r) => !short(r));

  const openRow = openKey ? rowOf(openKey) : null;

  const resetView = () => setPage(1);
  const clearFilters = () => {
    setFilters([]);
    setSearch('');
    resetView();
  };

  // change the status, then offer Undo that puts the old status (and note) back
  const decide = (status, keys, note) => {
    if (!keys.length) return;
    const before = new Map(rows.filter((r) => keys.includes(r.key)).map((r) => [r.key, r]));
    setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, status, note } : r)));
    setSelected((s) => s.filter((k) => !keys.includes(k)));
    const one = keys.length === 1 ? before.get(keys[0]) : null;
    const who = one ? `Cuti ${one.employee}` : `${keys.length} pengajuan cuti`;
    message.open({
      type: 'success',
      content: `${who} ${status === 'Disetujui' ? 'disetujui' : 'ditolak'}`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setRows((list) => list.map((r) => (before.has(r.key) ? { ...r, status: before.get(r.key).status, note: before.get(r.key).note } : r)));
          message.info(`${who} kembali menunggu keputusan`);
        },
      },
    });
  };
  const approve = (r) => (short(r) ? message.error(`Saldo cuti ${r.employee} tinggal ${availableOf(r)} hari setelah pengajuan lain`) : decide('Disetujui', [r.key]));

  // cancel your own request (waiting, or approved and not started yet), with Undo
  const canCancel = (r) => r.status === 'Menunggu' || (r.status === 'Disetujui' && r.start > TODAY);
  const cancelMine = (r) => {
    const before = r.status;
    setMine((list) => list.map((x) => (x.key === r.key ? { ...x, status: 'Dibatalkan' } : x)));
    message.open({
      type: 'success',
      content: `Pengajuan ${r.number} dibatalkan`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setMine((list) => list.map((x) => (x.key === r.key ? { ...x, status: before } : x)));
          message.info(`Pengajuan ${r.number} kembali ${before === 'Menunggu' ? 'menunggu keputusan' : 'disetujui'}`);
        },
      },
    });
  };

  const openDetail = (r) => {
    lastOpenedRef.current = r.key;
    setOpenKey(r.key);
  };
  // after the drawer has closed, focus goes back to the employee name in the row (when the row is still on screen)
  const afterDrawer = (open) => {
    if (open || !lastOpenedRef.current) return;
    listRef.current?.querySelector(`[data-leave="${lastOpenedRef.current}"]`)?.focus();
  };

  const statusCell = (s, r) => (
    <span className="block max-w-48">
      <Tag color={STATUSES[s]}>{s}</Tag>
      {r.note && <span className={`mt-0.5 block text-xs ${muted}`}>{r.note}</span>}
    </span>
  );

  const columns = [
    {
      title: 'Karyawan',
      dataIndex: 'employee',
      width: 180,
      render: (name, r) => (
        <button
          type="button"
          data-leave={r.key}
          onClick={() => openDetail(r)}
          className="-my-1 flex w-full items-center gap-2 rounded py-1 text-left hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-primary dark:hover:bg-white/[0.06]"
        >
          <Avatar size="small" variant="gradient">
            {initialsOf(name)}
          </Avatar>
          <span className="min-w-0 max-w-32">
            <span className="block truncate font-medium text-primary underline-offset-2 hover:underline dark:text-primary-light">{name}</span>
            <span className={`block text-xs ${muted}`}>
              {r.position} · {r.department}
            </span>
          </span>
        </button>
      ),
    },
    {
      title: 'Jenis',
      dataIndex: 'type',
      width: 130,
      render: (t, r) => (
        <span className="block">
          <Tag color={LEAVE_TYPES[t].color}>Cuti {t.toLowerCase()}</Tag>
          <span className={`mt-0.5 block text-xs ${muted}`}>{r.number}</span>
        </span>
      ),
    },
    {
      title: 'Tanggal',
      dataIndex: 'start',
      width: 165,
      sorter: (a, b) => a.start.localeCompare(b.start),
      render: (_, r) => {
        const clash = r.status === 'Menunggu' ? teamOverlap(rows, r) : [];
        return (
          <span className="block max-w-40">
            <span className="block whitespace-nowrap">{formatRange(r.start, r.end)}</span>
            <span className={`block text-xs ${muted}`}>{r.reason}</span>
            {clash.length > 0 && (
              <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[var(--fg-warning)]">
                <UsersIcon aria-hidden="true" className="size-3.5 shrink-0" />
                {clash.length} orang di tim juga cuti
              </span>
            )}
          </span>
        );
      },
    },
    { title: 'Hari', dataIndex: 'days', align: 'right', width: 80, sorter: (a, b) => a.days - b.days, render: (d) => <span className="tabular-nums">{d} hari</span> },
    {
      title: 'Saldo cuti',
      key: 'balance',
      width: 130,
      render: (_, r) => {
        if (!LEAVE_TYPES[r.type].balance) return <span className={`text-xs ${muted}`}>tidak memotong</span>;
        const reserved = reservedDays(rows, r);
        if (r.status !== 'Menunggu') return <span className="tabular-nums">{r.balance} hari</span>;
        const available = r.balance - reserved;
        const after = available - r.days;
        return (
          <span className={`block whitespace-nowrap tabular-nums ${after < 0 ? 'font-medium text-danger-strong dark:text-danger-light' : ''}`}>
            {available} → {after} hari
            {reserved > 0 && <span className={`block max-w-28 text-xs font-normal whitespace-normal ${muted}`}>setelah {reserved} hari pengajuan lain</span>}
            {after < 0 && <span className="block text-xs">saldo kurang</span>}
          </span>
        );
      },
    },
    // the tab already says the status; the column shows on "Semua", and on "Ditolak" for the reason
    (tab === 'Semua' || tab === 'Ditolak') && { title: 'Status', dataIndex: 'status', width: 160, render: statusCell },
    (tab === 'Semua' || tab === 'Menunggu') && {
      title: 'SLA',
      key: 'sla',
      width: 175,
      sorter: bySla,
      render: (_, r) => (r.status === 'Menunggu' ? <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> : <span className={muted}>-</span>),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 104,
      align: 'right',
      fixed: 'right',
      render: (_, r) => (
        <span className="flex items-center justify-end gap-1">
          {r.status === 'Menunggu' && (
            <>
              <Tooltip title={short(r) ? 'Saldo tidak cukup' : 'Setujui'}>
                <Button variant="text" color="success" size="small" icon={<CheckIcon />} aria-label={`Setujui cuti ${r.employee}`} onClick={() => approve(r)} />
              </Tooltip>
              <Tooltip title="Tolak">
                <Button type="text" size="small" danger icon={<XIcon />} aria-label={`Tolak cuti ${r.employee}`} onClick={() => setRejecting([r.key])} />
              </Tooltip>
            </>
          )}
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            menu={{
              items: [
                { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
                { key: 'chat', label: 'Kirim pesan ke karyawan', icon: <MessageSquareIcon /> },
              ],
              onClick: ({ key }) => (key === 'view' ? openDetail(r) : message.info(`Pesan untuk ${r.employee} tentang ${r.number}`)),
            }}
          >
            <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi lain untuk ${r.number}`} />
          </Dropdown>
        </span>
      ),
    },
  ].filter(Boolean);

  const mineColumns = [
    { title: 'Nomor', dataIndex: 'number', width: 130 },
    { title: 'Jenis', dataIndex: 'type', width: 130, render: (t) => <Tag color={LEAVE_TYPES[t].color}>Cuti {t.toLowerCase()}</Tag> },
    { title: 'Tanggal', dataIndex: 'start', width: 170, render: (_, r) => <span className="whitespace-nowrap">{formatRange(r.start, r.end)}</span> },
    { title: 'Hari kerja', dataIndex: 'days', align: 'right', width: 90, render: (d) => <span className="tabular-nums">{d} hari</span> },
    { title: 'Status', dataIndex: 'status', width: 130, render: statusCell },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 170,
      align: 'right',
      render: (_, r) =>
        canCancel(r) ? (
          <Button size="small" danger onClick={() => cancelMine(r)}>
            Batalkan pengajuan
          </Button>
        ) : (
          <span className={`text-xs ${muted}`}>{r.status === 'Dibatalkan' ? 'Dibatalkan' : 'Sudah berjalan'}</span>
        ),
    },
  ];

  const approvableNames = approvable.map((r) => r.employee);
  const actions = [
    {
      key: 'approve',
      label: `Setujui (${approvable.length})`,
      type: 'primary',
      icon: <CheckIcon />,
      disabled: !approvable.length,
      confirm: {
        title: `Setujui ${approvable.length} pengajuan cuti?`,
        description: `${listOf(approvableNames)}.${pending.length > approvable.length ? ` ${pending.length - approvable.length} pengajuan dengan saldo kurang tidak ikut disetujui.` : ''}`,
        okText: 'Setujui',
      },
      onClick: () => decide('Disetujui', approvable.map((r) => r.key)),
    },
    { key: 'reject', label: `Tolak (${pending.length})`, danger: true, icon: <XIcon />, disabled: !pending.length, onClick: () => setRejecting(pending.map((r) => r.key)) },
  ];

  const emptyState =
    preview === 'empty' ? (
      <Empty description="Belum ada pengajuan cuti dari tim Anda." />
    ) : preview === 'data' && shown.length === 0 ? (
      filtering ? (
        <Empty description="Tidak ada pengajuan yang cocok dengan pencarian atau filter ini">
          <Button onClick={clearFilters}>Hapus filter</Button>
        </Empty>
      ) : (
        <Empty description={tab === 'Menunggu' ? 'Tidak ada pengajuan yang menunggu keputusan' : tab === 'Semua' ? 'Belum ada pengajuan cuti' : `Tidak ada pengajuan berstatus ${tab.toLowerCase()}`} />
      )
    ) : null;

  const rejectRows = (rejecting ?? []).map(rowOf).filter(Boolean);
  const clash = openRow ? teamOverlap(rows, openRow) : [];
  const flow = openRow
    ? [
        { key: 'submit', title: 'Diajukan', approver: { name: openRow.employee, description: openRow.position }, status: 'approved', time: new Date(openRow.submitted) },
        {
          key: 'hr',
          title: 'Keputusan SDM',
          approver: { name: HR_MANAGER.name, description: HR_MANAGER.description },
          status: { Menunggu: 'pending', Disetujui: 'approved', Ditolak: 'rejected', Dibatalkan: 'skipped' }[openRow.status],
          waitingSince: openRow.status === 'Menunggu' ? openRow.submitted : undefined,
          comment: openRow.note,
        },
      ]
    : [];

  const title = view === 'team' ? 'Persetujuan cuti' : 'Pengajuan cuti saya';

  return (
    <HrShell active="leave-list" title={title} breadcrumb={[{ title: 'Cuti' }, { title }]} pending={pendingCount(rows)}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className={muted}>Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span id={`${previewId}-view`} className="sr-only">
            Tampilan
          </span>
          <Segmented
            aria-labelledby={`${previewId}-view`}
            options={[
              { label: 'Persetujuan tim', value: 'team' },
              { label: 'Pengajuan saya', value: 'mine' },
            ]}
            value={view}
            onChange={setView}
          />
          <span className={`text-sm ${muted}`}>
            {view === 'team' ? `Sebagai ${HR_MANAGER.description}, Anda memutuskan cuti semua departemen.` : 'Pengajuan Anda diputuskan oleh atasan Anda.'}
          </span>
        </div>

        {view === 'mine' ? (
          <Table rowKey="key" aria-label="Pengajuan cuti saya" dataSource={mine} columns={mineColumns} pagination={false} scroll={{ x: 'max-content' }} size="middle" />
        ) : (
          <div ref={listRef}>
            <div className="flex flex-wrap items-center gap-3">
              <Tabs
                activeKey={tab}
                onChange={(k) => {
                  setTab(k);
                  setSelected([]);
                  resetView();
                }}
                items={TABS.map((t) => ({
                  key: t,
                  label: (
                    <span className="flex items-center gap-1.5">
                      {t}
                      <span className="rounded-full bg-black/[0.06] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">{countOf(t)}</span>
                    </span>
                  ),
                }))}
                className="min-w-0 flex-1"
              />
              <Button icon={<DownloadIcon />} disabled={!shown.length} onClick={() => message.success(`${shown.length} pengajuan diekspor`)}>
                Ekspor
              </Button>
            </div>

            <FilterBar
              className="mt-4"
              fields={FIELDS}
              value={filters}
              onChange={(f) => {
                setFilters(f);
                resetView();
              }}
              search={{ placeholder: 'Cari nama, nomor, alasan' }}
              searchValue={search}
              onSearch={(s) => {
                setSearch(s);
                resetView();
              }}
            />

            <SelectionBar
              className="mt-4"
              count={selected.length}
              total={shown.length}
              hiddenCount={hiddenCount}
              paged={pageCount > 1}
              actions={actions}
              extra={
                visible.length > 0 && approvable.length < visible.length ? (
                  <span className={muted}>
                    {approvable.length} bisa disetujui
                    {pending.length > approvable.length ? `, ${pending.length - approvable.length} saldo kurang` : ''}
                    {visible.length > pending.length ? `, ${visible.length - pending.length} sudah diputuskan` : ''}
                  </span>
                ) : null
              }
              onSelectAll={() => setSelected((s) => [...new Set([...s, ...shown.map((r) => r.key)])])}
              onClear={() => {
                clearedRef.current = selected;
                setSelected([]);
              }}
              onRestore={() => setSelected(clearedRef.current)}
            />

            {emptyState ? (
              <div className="mt-4 py-8">{emptyState}</div>
            ) : (
              <Table
                className="mt-4"
                rowKey="key"
                aria-label="Daftar pengajuan cuti"
                dataSource={preview === 'loading' || preview === 'error' ? NO_ROWS : shown}
                loading={preview === 'loading'}
                error={preview === 'error' ? 'Pengajuan cuti tidak bisa dimuat. Periksa koneksi lalu coba lagi.' : false}
                onRetry={() => setPreview('data')}
                locale={{ retry: 'Coba lagi' }}
                columns={columns}
                rowSelection={{ selectedRowKeys: selected, onChange: setSelected, getRowLabel: (r) => `${r.employee} ${r.number}` }}
                pagination={{ pageSize: PAGE_SIZE, current, onChange: setPage }}
                scroll={{ x: 'max-content' }}
                size="middle"
              />
            )}
          </div>
        )}
      </Card>

      <Drawer
        open={!!openRow}
        title={openRow ? `Cuti ${openRow.employee}` : ''}
        onClose={() => setOpenKey(null)}
        afterOpenChange={afterDrawer}
        footer={
          openRow?.status === 'Menunggu' ? (
            <span className="flex flex-wrap justify-end gap-2">
              <Button danger icon={<XIcon />} onClick={() => setRejecting([openRow.key])}>
                Tolak
              </Button>
              <Button type="primary" icon={<CheckIcon />} onClick={() => approve(openRow)}>
                Setujui
              </Button>
            </span>
          ) : null
        }
      >
        {openRow && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag color={LEAVE_TYPES[openRow.type].color}>Cuti {openRow.type.toLowerCase()}</Tag>
              <Tag color={STATUSES[openRow.status]}>{openRow.status}</Tag>
              {openRow.status === 'Menunggu' && <SlaBadge variant="text" start={openRow.submitted} deadline={openRow.deadline} locale={SLA_ID} />}
            </div>
            <Descriptions
              bordered
              size="small"
              column={1}
              items={[
                { key: 'number', label: 'Nomor', children: openRow.number },
                { key: 'employee', label: 'Karyawan', children: `${openRow.employee} · ${openRow.position} · ${openRow.department}` },
                { key: 'dates', label: 'Tanggal', children: formatRange(openRow.start, openRow.end) },
                { key: 'days', label: 'Hari kerja', children: `${openRow.days} hari` },
                LEAVE_TYPES[openRow.type].balance && {
                  key: 'balance',
                  label: 'Saldo cuti',
                  children:
                    openRow.status === 'Menunggu'
                      ? `${availableOf(openRow)} → ${availableOf(openRow) - openRow.days} hari${reservedDays(rows, openRow) ? ` (setelah ${reservedDays(rows, openRow)} hari pengajuan lain)` : ''}`
                      : `${openRow.balance} hari`,
                },
                { key: 'delegate', label: 'Delegasi', children: openRow.delegate },
                { key: 'reason', label: 'Alasan', children: openRow.reason },
                { key: 'submitted', label: 'Diajukan', children: formatDate(openRow.submitted) },
                openRow.note && { key: 'note', label: 'Alasan penolakan', children: openRow.note },
              ].filter(Boolean)}
            />
            <section aria-labelledby={`${previewId}-clash`}>
              <h3 id={`${previewId}-clash`} className="mb-2 text-sm font-semibold">
                Tim {openRow.department} yang juga cuti
              </h3>
              {clash.length ? (
                <ul className="space-y-1 text-sm">
                  {clash.map((o) => (
                    <li key={o.key} className="flex flex-wrap items-center gap-x-2">
                      <UsersIcon aria-hidden="true" className="size-3.5 shrink-0 text-[var(--fg-warning)]" />
                      <span className="font-medium">{o.employee}</span>
                      <span className={muted}>
                        {formatRange(o.start, o.end)} · {o.status === 'Menunggu' ? 'menunggu keputusan' : 'disetujui'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`text-sm ${muted}`}>Tidak ada rekan satu departemen yang cuti di tanggal ini.</p>
              )}
            </section>
            <section aria-labelledby={`${previewId}-flow`}>
              <h3 id={`${previewId}-flow`} className="mb-2 text-sm font-semibold">
                Alur persetujuan
              </h3>
              <ApprovalFlow items={flow} />
            </section>
          </div>
        )}
      </Drawer>

      <ReasonModal
        open={!!rejecting}
        title={rejectRows.length === 1 ? `Tolak cuti ${rejectRows[0].employee}` : `Tolak ${rejectRows.length} pengajuan cuti`}
        description={`Alasan ini dikirim lewat email dan notifikasi ke ${rejectRows.length === 1 ? rejectRows[0].employee : listOf(rejectRows.map((r) => firstName(r.employee)))}.`}
        reasons={REJECT_REASONS}
        required
        danger
        okText="Tolak"
        onOk={(reason) => {
          decide(
            'Ditolak',
            rejectRows.map((r) => r.key),
            reason
          );
          setRejecting(null);
        }}
        onCancel={() => setRejecting(null)}
      />
      <span className="sr-only">Data per {formatDate(NOW)}</span>
    </HrShell>
  );
}
