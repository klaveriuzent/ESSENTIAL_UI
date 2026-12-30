/**
 * title: Daftar Purchase Request
 * title.en: Purchase request list
 * description: Halaman daftar siap salin: tab status dengan jumlahnya, FilterBar (pencarian + chip filter), Table dengan pilihan baris, SelectionBar untuk aksi massal (setujui dengan konfirmasi dan Urungkan, tolak dengan alasan, ekspor), ekspor semua hasil filter ke Excel atau CSV, sisa SLA per PR, menu aksi per baris (hapus dengan Urungkan), dan detail PR yang kembali ke tab, filter, dan halaman yang sama. Pilihan yang tersembunyi oleh filter disebutkan dan tidak ikut diproses. Contoh keadaan memuat, gagal, kosong, dan peran tanpa hak menyetujui bisa dicoba dari bilah pratinjau. Bingkai aplikasi (AdminLayout, header, sidebar) ada di templates-shared/_shell.jsx.
 * description.en: A ready-to-copy list page: status tabs with counts, FilterBar (search + filter chips), Table with row selection, SelectionBar for bulk actions (approve with a confirmation and Undo, reject with a reason, export), an export of every filtered row to Excel or CSV, the SLA left per request, a row action menu (delete with Undo), and a request detail that goes back to the same tab, filters and page. Selected rows hidden by filters are named and left out of the action. The loading, failed, empty and no-approval-right states can be tried from the preview bar. The app frame (AdminLayout, header, sidebar) lives in templates-shared/_shell.jsx.
 * iframe: 760
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  CheckIcon,
  CopyIcon,
  Descriptions,
  DownloadIcon,
  Dropdown,
  EllipsisIcon,
  Empty,
  EyeIcon,
  FilterBar,
  PencilIcon,
  PlusIcon,
  ReasonModal,
  Segmented,
  SelectionBar,
  SlaBadge,
  Table,
  Tabs,
  Tag,
  Trash2Icon,
  XIcon,
  applyFilters,
  initialsOf,
  message,
} from '@/components';
import { Shell, purchasingMenu } from '../templates-shared/_shell.jsx';
import { DATA_TIME, DEPARTMENTS, NOW, REQUESTS, STATUSES, formatDate, SLA_ID, rupiah } from '../templates-shared/_data.js';

const FIELDS = [
  { key: 'number', label: 'Nomor PR', type: 'text' },
  { key: 'department', label: 'Departemen', type: 'select', options: DEPARTMENTS.map((d) => ({ label: d, value: d })) },
  { key: 'amount', label: 'Nilai', type: 'number' },
  { key: 'date', label: 'Tanggal', type: 'date' },
];

const TABS = ['Semua', ...Object.keys(STATUSES)];
const PAGE_SIZE = 8;
const NO_ROWS = [];
// the detail of a request lives in the URL hash (#pr/PR-2026-0160), so the browser Back button returns to the list
const HASH = '#pr/';

// Sample signed-in users: the manager may approve, the staff member only views and exports.
const USERS = {
  approver: { name: 'Sari Dewi', description: 'Manajer Purchasing' },
  staff: { name: 'Rina Kartika', description: 'Staf Purchasing' },
};

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];

const listOf = (numbers) => (numbers.length > 5 ? `${numbers.slice(0, 5).join(', ')} dan ${numbers.length - 5} lainnya` : numbers.join(', '));

export default function Demo() {
  const [rows, setRows] = useState(REQUESTS);
  const [tab, setTab] = useState('Semua');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [rejecting, setRejecting] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [preview, setPreview] = useState('data');
  const [role, setRole] = useState('approver');
  const user = USERS[role];
  const canDecide = role === 'approver';
  const clearedRef = useRef([]);
  // the request whose detail was opened last, to put focus back on its link after Back
  const lastOpenedRef = useRef(null);
  const pushedRef = useRef(false);
  const listRef = useRef(null);
  const detailHeadingRef = useRef(null);
  const previewId = useId();

  const data = preview === 'empty' ? NO_ROWS : rows;
  const filtered = useMemo(() => applyFilters(data, filters, FIELDS, search), [data, filters, search]);
  const shown = tab === 'Semua' ? filtered : filtered.filter((r) => r.status === tab);
  const countOf = (t) => (t === 'Semua' ? filtered.length : filtered.filter((r) => r.status === t).length);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const filtering = filters.length > 0 || search.trim() !== '';

  // the bulk actions only touch the selected rows that are on screen; the others are named as hidden by the filters
  const shownKeys = new Set(shown.map((r) => r.key));
  const visible = selected.filter((k) => shownKeys.has(k));
  const hiddenCount = selected.length - visible.length;
  const rowOf = (k) => rows.find((r) => r.key === k);
  // only submitted requests can be decided, and never your own
  const canDecideRow = (r) => !!r && r.status === 'Diajukan' && r.requester !== user.name;
  const decidable = visible.filter((k) => canDecideRow(rowOf(k)));
  const ownSelected = visible.some((k) => rowOf(k)?.status === 'Diajukan' && rowOf(k)?.requester === user.name);

  const openRow = openKey ? rows.find((r) => r.key === openKey) : null;

  // follow the URL hash: #pr/<number> opens that request, an empty hash shows the list
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash;
      if (h.startsWith(HASH)) setOpenKey(decodeURIComponent(h.slice(HASH.length)));
      else if (h === '' || h === '#') setOpenKey(null);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  // focus: the detail heading when a request opens, its link in the table when going back
  useEffect(() => {
    if (openKey) {
      detailHeadingRef.current?.focus();
    } else if (lastOpenedRef.current) {
      const link = listRef.current?.querySelector(`[data-pr="${lastOpenedRef.current}"]`);
      link?.focus();
    }
  }, [openKey]);

  const openDetail = (r) => {
    lastOpenedRef.current = r.key;
    pushedRef.current = true;
    window.location.hash = HASH + encodeURIComponent(r.key);
  };
  const backToList = () => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
    } else {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
      setOpenKey(null);
    }
  };

  const resetView = () => {
    setPage(1);
  };
  const clearFilters = () => {
    setFilters([]);
    setSearch('');
    resetView();
  };

  const setStatus = (keys, status) => setRows((list) => list.map((r) => (keys.includes(r.key) ? { ...r, status } : r)));

  // change status, then offer Undo that puts the old statuses back
  const decide = (status, keys) => {
    if (!keys.length) return;
    const before = new Map(rows.filter((r) => keys.includes(r.key)).map((r) => [r.key, r.status]));
    setStatus(keys, status);
    setSelected((s) => s.filter((k) => !keys.includes(k)));
    message.open({
      type: 'success',
      content: `${keys.length} PR ${status === 'Disetujui' ? 'disetujui' : 'ditolak'}`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setRows((list) => list.map((r) => (before.has(r.key) ? { ...r, status: before.get(r.key) } : r)));
          message.info(`${keys.length} PR kembali ${before.size === 1 ? `berstatus ${[...before.values()][0]}` : 'ke status semula'}`);
        },
      },
    });
  };

  // delete a draft, with Undo that puts the row back at its place
  const remove = (r) => {
    const index = rows.findIndex((x) => x.key === r.key);
    setRows((list) => list.filter((x) => x.key !== r.key));
    setSelected((s) => s.filter((k) => k !== r.key));
    message.open({
      type: 'success',
      content: `${r.number} dihapus`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setRows((list) => (list.some((x) => x.key === r.key) ? list : [...list.slice(0, index), r, ...list.slice(index)]));
          message.info(`${r.number} dikembalikan`);
        },
      },
    });
  };

  const duplicate = (r) => {
    const next = Math.max(...rows.map((x) => Number(x.number.slice(-4)))) + 1;
    const number = `PR-2026-${String(next).padStart(4, '0')}`;
    setRows((list) => [{ ...r, key: number, number, status: 'Draft', date: new Date(NOW).toISOString().slice(0, 10) }, ...list]);
    message.success(`${r.number} diduplikat menjadi ${number} (Draf)`);
  };

  const columns = [
    {
      title: 'Nomor PR',
      dataIndex: 'number',
      width: 125,
      fixed: 'left',
      render: (v, r) => (
        <a
          href={HASH + encodeURIComponent(r.key)}
          data-pr={r.key}
          onClick={() => {
            lastOpenedRef.current = r.key;
            pushedRef.current = true;
          }}
          className="font-medium text-primary hover:underline dark:text-primary-light"
        >
          {v}
        </a>
      ),
    },
    { title: 'Judul', dataIndex: 'title', width: 150, ellipsis: true, responsive: ['md'] },
    {
      title: 'Pemohon',
      dataIndex: 'requester',
      exportValue: (name, r) => `${name} (${r.department})`,
      render: (name, r) => (
        <span className="flex items-center gap-2">
          <Avatar size="small" variant="gradient">{initialsOf(name)}</Avatar>
          <span className="min-w-0">
            <span className="block truncate">{name}</span>
            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.department}</span>
          </span>
        </span>
      ),
    },
    { title: 'Tanggal', dataIndex: 'date', width: 110, exportValue: (d) => formatDate(d), render: formatDate, sorter: (a, b) => a.date.localeCompare(b.date), responsive: ['lg'] },
    { title: 'Nilai', dataIndex: 'amount', align: 'right', width: 130, render: rupiah, sorter: (a, b) => a.amount - b.amount },
    { title: 'Status', dataIndex: 'status', width: 95, render: (s) => <Tag color={STATUSES[s]}>{s}</Tag> },
    {
      title: 'SLA',
      key: 'sla',
      width: 185,
      render: (_, r) => (r.status === 'Diajukan' ? <SlaBadge variant="text" start={r.submitted} deadline={r.deadline} locale={SLA_ID} /> : <span className="text-ink/65 dark:text-ink-dark/65">-</span>),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, r) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'view', label: 'Lihat detail', icon: <EyeIcon /> },
              { key: 'edit', label: 'Ubah', icon: <PencilIcon />, disabled: r.status !== 'Draft' && r.status !== 'Revisi', disabledReason: 'Hanya PR Draft atau Revisi yang bisa diubah' },
              { key: 'copy', label: 'Duplikat', icon: <CopyIcon /> },
              { type: 'divider' },
              { key: 'delete', label: 'Hapus', icon: <Trash2Icon />, danger: true, disabled: r.status !== 'Draft', disabledReason: 'Hanya PR Draft yang bisa dihapus' },
            ],
            onClick: ({ key }) => {
              if (key === 'view') openDetail(r);
              else if (key === 'edit') message.info(`Membuka ${r.number} untuk diubah`);
              else if (key === 'copy') duplicate(r);
              else if (key === 'delete') remove(r);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.number}`} />
        </Dropdown>
      ),
    },
  ];

  const decidableNumbers = decidable.map((k) => rowOf(k)?.number).filter(Boolean);
  const actions = [
    ...(canDecide
      ? [
          {
            key: 'approve',
            label: `Setujui (${decidable.length})`,
            type: 'primary',
            icon: <CheckIcon />,
            disabled: !decidable.length,
            confirm: { title: `Setujui ${decidable.length} PR?`, description: listOf(decidableNumbers), okText: 'Setujui' },
            onClick: () => decide('Disetujui', decidable),
          },
        ]
      : []),
    { key: 'export', label: `Ekspor (${visible.length})`, icon: <DownloadIcon />, disabled: !visible.length, onClick: () => message.success(`${visible.length} PR diekspor`) },
    ...(canDecide ? [{ key: 'reject', label: `Tolak (${decidable.length})`, danger: true, icon: <XIcon />, disabled: !decidable.length, onClick: () => setRejecting(true) }] : []),
  ];

  const emptyState =
    preview === 'data' && shown.length === 0 ? (
      filtering ? (
        <Empty description="Tidak ada PR yang cocok dengan pencarian atau filter ini">
          <Button onClick={clearFilters}>Hapus filter</Button>
        </Empty>
      ) : (
        <Empty description={tab === 'Semua' ? 'Belum ada PR' : `Belum ada PR berstatus ${tab}`}>
          <Button type="primary" icon={<PlusIcon />}>
            Buat PR
          </Button>
        </Empty>
      )
    ) : preview === 'empty' ? (
      <Empty description="Belum ada PR. Buat PR pertama untuk mengajukan pembelian.">
        <Button type="primary" icon={<PlusIcon />}>
          Buat PR
        </Button>
      </Empty>
    ) : null;

  const title = openRow ? openRow.number : 'Daftar PR';
  const breadcrumb = openRow ? [{ title: 'Permintaan pembelian' }, { title: 'Daftar PR' }, { title: openRow.number }] : [{ title: 'Permintaan pembelian' }, { title: 'Daftar PR' }];

  return (
    <Shell active="pr-list" title={title} breadcrumb={breadcrumb} user={user} menu={purchasingMenu(rows.filter((r) => r.status === 'Diajukan').length)}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-role`}>Peran</span>
          <Segmented
            size="small"
            aria-labelledby={`${previewId}-role`}
            options={[
              { label: 'Manajer', value: 'approver' },
              { label: 'Staf', value: 'staff' },
            ]}
            value={role}
            onChange={setRole}
          />
        </span>
      </div>

      <div ref={listRef} hidden={!!openRow}>
        <Card>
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
            <Button type="primary" icon={<PlusIcon />}>
              Buat PR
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
            search={{ placeholder: 'Cari nomor, judul, pemohon' }}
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
              canDecide && visible.length > 0 && decidable.length < visible.length ? (
                <span className="text-ink/65 dark:text-ink-dark/65">
                  {decidable.length} bisa diputuskan{ownSelected ? ' · PR Anda sendiri tidak bisa Anda setujui' : ''}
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
              aria-label="Daftar permintaan pembelian (PR)"
              dataSource={preview === 'loading' || preview === 'error' ? [] : shown}
              loading={preview === 'loading'}
              error={preview === 'error' ? 'Daftar PR tidak bisa dimuat. Periksa koneksi lalu coba lagi.' : false}
              onRetry={() => setPreview('data')}
              columns={columns}
              rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
              pagination={{ pageSize: PAGE_SIZE, current, onChange: setPage }}
              scroll={{ x: 'max-content' }}
              size="middle"
              // every row of the current tab, filters and search, on all pages; the selection bar exports only the picked ones
              exportable={preview === 'data' && { filename: 'daftar-pr', sheetName: 'Daftar PR', formats: ['xlsx', 'csv'] }}
              locale={{ exportCsv: `Ekspor semua hasil (${shown.length})` }}
            />
          )}
          <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">{DATA_TIME}</p>
        </Card>
      </div>

      {openRow && (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={backToList}>Kembali ke daftar</Button>
            <h2 ref={detailHeadingRef} tabIndex={-1} className="min-w-0 flex-1 text-base font-semibold outline-none">
              {openRow.title}
            </h2>
            <Tag color={STATUSES[openRow.status]}>{openRow.status}</Tag>
          </div>
          <Descriptions
            className="mt-4"
            bordered
            size="small"
            column={{ xs: 1, md: 2 }}
            items={[
              { key: 'number', label: 'Nomor PR', children: openRow.number },
              { key: 'requester', label: 'Pemohon', children: `${openRow.requester} (${openRow.department})` },
              { key: 'date', label: 'Tanggal', children: formatDate(openRow.date) },
              { key: 'amount', label: 'Nilai', children: rupiah(openRow.amount) },
              {
                key: 'sla',
                label: 'SLA',
                children: openRow.status === 'Diajukan' ? <SlaBadge variant="text" start={openRow.submitted} deadline={openRow.deadline} locale={SLA_ID} /> : '-',
              },
            ]}
          />
          {canDecide && canDecideRow(openRow) && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="primary" icon={<CheckIcon />} onClick={() => decide('Disetujui', [openRow.key])}>
                Setujui
              </Button>
              <Button
                danger
                icon={<XIcon />}
                onClick={() => setRejecting(true)}
              >
                Tolak
              </Button>
            </div>
          )}
        </Card>
      )}

      <ReasonModal
        open={rejecting}
        title={`Tolak ${openRow && canDecideRow(openRow) ? 1 : decidable.length} PR`}
        description={`Alasan ini dikirim ke setiap pemohon: ${listOf(openRow && canDecideRow(openRow) ? [openRow.number] : decidableNumbers)}.`}
        reasons={['Anggaran tidak cukup', 'Spesifikasi kurang jelas', 'Sudah ada stok', 'Perlu penawaran pembanding']}
        required
        danger
        okText="Tolak"
        onOk={() => {
          decide('Ditolak', openRow && canDecideRow(openRow) ? [openRow.key] : decidable);
          setRejecting(false);
        }}
        onCancel={() => setRejecting(false)}
      />
    </Shell>
  );
}
