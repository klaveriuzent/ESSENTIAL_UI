/**
 * title: Riwayat aktivitas
 * title.en: Audit log
 * description: Halaman jejak audit siap salin: siapa mengubah apa dan kapan. Filter tanggal lewat RangePicker dengan pilihan cepat, pengguna, modul, jenis aksi (pilihan ganda), dan pencarian nomor atau nama data. Table dikelompokkan per hari (groupBy), dengan jam, pengguna, aksi berwarna, modul, data, dan ringkasan field yang berubah; kolom IP bisa ditampilkan lewat pilihan kolom dan semuanya bisa diekspor ke Excel. Bawaannya 7 hari terakhir; jam ditulis dalam WIB, juga di file ekspor (yang memuat sebelum dan sesudah tiap field, IP, dan perangkat). Gagal masuk punya aksi sendiri berwarna bahaya. Keadaan memuat, gagal, dan tanpa akses bisa dicoba dari bilah pratinjau. Klik baris atau nomor data untuk Drawer detail: Descriptions (waktu sampai detik, pengguna, IP, perangkat, catatan, tautan ke data yang diubah atau tanda bila sudah dihapus), DiffViewer per field yang membandingkan sebelum dan sesudah (bisa hanya yang berubah), dan Timeline riwayat data yang sama untuk berpindah ke perubahan lain. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy audit trail page: who changed what and when. A date filter through RangePicker with quick ranges, the user, the module, the kind of action (multiple choice), and a search on the record number or name. The Table is grouped per day (groupBy), with the time, user, colored action, module, record, and a summary of the changed fields; the IP column can be shown through the column chooser and everything exports to Excel. It starts at the last 7 days; times are written in WIB, in the export file too (which holds the before and after of each field, the IP and the device). A failed sign-in has its own action in a danger color. The loading, failed and no-access states can be tried from the preview bar. Click a row or the record number for a detail Drawer: Descriptions (time to the second, user, IP, device, note, a link to the changed record or a mark once it was deleted), a field-by-field DiffViewer comparing before and after (optionally only the changes), and a Timeline of the same record's history to move to another change. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 900
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Alert, Avatar, Button, Card, ConfigProvider, DatePicker, Descriptions, DiffViewer, Drawer, FilterXIcon, HistoryIcon, Input, Result, RotateCwIcon, SearchIcon, Segmented, Select, Switch, Table, Tag, Timeline, idID, initialsOf } from '@/components';
import { CommonShell } from '../templates-common-shared/_menu.jsx';
import { AUDIT_ACTIONS, AUDIT_FIELDS, AUDIT_LOG as RAW_LOG, AUDIT_MODULES, DAY, HOUR, NOW, formatDate, formatDateTime, formatDay, formatTime, isoDay, rupiah } from '../templates-common-shared/_data.js';
import { useUrlState } from '../templates-shared/_url.js';

// A failed sign-in gets its own action, in a danger color, so it does not look like a normal sign-in
const ACTIONS = { ...AUDIT_ACTIONS, loginFailed: { label: 'Gagal masuk', color: 'error' } };
const AUDIT_LOG = RAW_LOG.map((e) => (e.action === 'login' && e.record.label === 'Gagal masuk' ? { ...e, action: 'loginFailed' } : e));

/** Time to the second, with the zone: the sample times are in WIB (Asia/Jakarta) on every machine. */
const formatExact = (v) => `${formatDate(v)} ${new Date(v).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;
/**
 * The WIB wall-clock time as a local Date: export files write a Date in the computer's own zone, so this keeps
 * the file at the same time as the screen on every machine (the column title says WIB).
 */
const wibDate = (v) => {
  const d = new Date(v + 7 * HOUR);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
};

// Loads a week by default: in your app, ask the server for that range and page (or use Table virtual for long lists)
const TODAY = isoDay(NOW);
const DEFAULT_RANGE = [isoDay(NOW - 6 * DAY), TODAY];
const sameRange = (a, b) => (a ?? null) === (b ?? null) || (!!a && !!b && a[0] === b[0] && a[1] === b[1]);
// quick ranges tied to the sample's "today", so they match the sample data
const PRESETS = [
  { label: 'Hari ini', value: [TODAY, TODAY] },
  { label: 'Kemarin', value: [isoDay(NOW - DAY), isoDay(NOW - DAY)] },
  { label: '7 hari terakhir', value: DEFAULT_RANGE },
  { label: '30 hari terakhir', value: [isoDay(NOW - 29 * DAY), TODAY] },
];

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error/access flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
  { label: 'Tanpa akses', value: 'denied' },
];

// Where the changed record opens in your app (null = nothing to open, e.g. a sign-in)
const recordHref = (e) => (e.module === 'Sistem' ? null : `#${encodeURIComponent(e.record.id)}`);

const option = (v) => ({ label: v, value: v });
const USERS = [...new Set(AUDIT_LOG.map((e) => e.user))].sort();
// the address keeps the filters, so a filtered view can be shared:
// ?tanggal=2026-12-01,2026-12-04 (or semua) &pengguna= &modul= &aksi=update,delete &cari=
const DATES = /^\d{4}-\d\d-\d\d,\d{4}-\d\d-\d\d$/;
const VIEW = { tanggal: DEFAULT_RANGE.join(), pengguna: '', modul: '', aksi: [], cari: '' };
const VALID = { tanggal: (v) => v === 'semua' || DATES.test(v), pengguna: (v) => USERS.includes(v), modul: (v) => AUDIT_MODULES.includes(v), aksi: (v) => Object.hasOwn(ACTIONS, v) };

const hasDiff = (e) => !!(e.before || e.after);
const keysOf = (e) => [...new Set([...Object.keys(e.before ?? {}), ...Object.keys(e.after ?? {})])];
const changedKeys = (e) => keysOf(e).filter((k) => (e.before ?? {})[k] !== (e.after ?? {})[k]);
const fieldLabel = (k) => AUDIT_FIELDS[k]?.label ?? k;
const fieldValue = (k, v) => {
  if (v == null || v === '') return '';
  const f = AUDIT_FIELDS[k];
  return f?.money ? rupiah(v) : f?.render ? f.render(v) : String(v);
};

/** "Modul: lihat, buat" lines as a map of module to rights. */
const rightsOf = (text) => new Map((text ?? '').split('\n').filter(Boolean).map((line) => [line.split(': ')[0], line.split(': ')[1].split(', ')]));
/** The rights in `a` that `b` does not have: "Penerimaan barang (hapus), Master data (lihat)". */
const rightsOnlyIn = (a, b) =>
  [...a]
    .map(([module, rights]) => [module, rights.filter((r) => !b.get(module)?.includes(r))])
    .filter(([, rights]) => rights.length)
    .map(([module, rights]) => `${module} (${rights.join(', ')})`)
    .join(', ');

/** One line that says what changed. */
function summaryOf(e) {
  if (e.action === 'create') return 'Data baru dibuat';
  if (e.action === 'delete') return 'Data dihapus';
  if (!hasDiff(e)) return e.note ?? '-';
  const keys = changedKeys(e);
  if (e.action === 'approve' || e.action === 'reject') {
    const note = e.after?.note;
    return `Status: ${e.before?.status} → ${e.after?.status}${note ? `, dengan catatan “${note}”` : ''}`;
  }
  if (keys.length === 1) {
    const k = keys[0];
    if (k === 'permissions') {
      const [before, after] = [rightsOf(e.before?.[k]), rightsOf(e.after?.[k])];
      const [added, removed] = [rightsOnlyIn(after, before), rightsOnlyIn(before, after)];
      return [added && `Hak ditambah: ${added}`, removed && `Hak dicabut: ${removed}`].filter(Boolean).join('. ');
    }
    return `${fieldLabel(k)}: ${fieldValue(k, e.before?.[k]) || '(kosong)'} → ${fieldValue(k, e.after?.[k]) || '(kosong)'}`;
  }
  return `${keys.length} isian diubah: ${keys.map(fieldLabel).join(', ')}`;
}

/** Every changed field with its before and after value, plus the note: the full change for the export file. */
function detailOf(e) {
  const keys = e.action === 'create' || e.action === 'delete' ? keysOf(e) : changedKeys(e);
  const parts = keys.map((k) => `${fieldLabel(k)}: ${fieldValue(k, e.before?.[k]) || '(kosong)'} → ${fieldValue(k, e.after?.[k]) || '(kosong)'}`.replace(/\n/g, ', '));
  if (e.note) parts.push(`Catatan: ${e.note}`);
  return parts.join('; ') || summaryOf(e);
}

function Person({ name }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar size="small" variant="gradient">
        {initialsOf(name)}
      </Avatar>
      <span className="truncate">{name}</span>
    </span>
  );
}

export default function Demo() {
  const [view, changeView] = useUrlState(VIEW, VALID);
  const range = useMemo(() => (view.tanggal === 'semua' ? null : view.tanggal.split(',')), [view.tanggal]);
  const user = view.pengguna || undefined;
  const moduleName = view.modul || undefined;
  const actions = view.aksi;
  const search = view.cari;
  const [preview, setPreview] = useState('data');
  const previewId = useId();
  const titleRef = useRef(null);
  const focusTitle = useRef(false);
  const [reloading, setReloading] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** Stands in for asking the server again. */
  const reload = () => {
    setPreview('data');
    setReloading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setReloading(false), 800);
  };
  const [openKey, setOpenKey] = useState(null);
  const [onlyChanged, setOnlyChanged] = useState(false);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AUDIT_LOG.filter((e) => {
      const day = isoDay(e.time);
      return (
        (!range || (day >= range[0] && day <= range[1])) &&
        (!user || e.user === user) &&
        (!moduleName || e.module === moduleName) &&
        (!actions.length || actions.includes(e.action)) &&
        (!q || [e.record.id, e.record.label, e.note, e.after?.note, e.ip].some((t) => t?.toLowerCase().includes(q)))
      );
    });
  }, [range, user, moduleName, actions, search]);
  const filtered = !!(!sameRange(range, DEFAULT_RANGE) || user || moduleName || actions.length || search);
  const reset = () => changeView(VIEW);

  const open = AUDIT_LOG.find((e) => e.key === openKey);
  const history = open ? AUDIT_LOG.filter((e) => e.record.id === open.record.id && e.module === open.module) : [];
  const deleted = history.some((e) => e.action === 'delete');
  const href = open ? recordHref(open) : null;

  // moving through the history replaces the clicked button: put focus on the drawer title instead of losing it
  const showFromHistory = (key) => {
    focusTitle.current = true;
    setOpenKey(key);
  };
  useEffect(() => {
    if (!focusTitle.current) return;
    focusTitle.current = false;
    titleRef.current?.focus();
  }, [openKey]);

  const columns = [
    {
      title: 'Jam (WIB)',
      exportTitle: 'Waktu (WIB)',
      dataIndex: 'time',
      width: 96,
      render: (t) => <span className="tabular-nums">{formatTime(t)}</span>,
      exportValue: (t) => wibDate(t),
      exportNumFmt: 'dd/mm/yyyy hh:mm:ss',
    },
    { title: 'Pengguna', dataIndex: 'user', width: 180, responsive: ['sm'], render: (name) => <Person name={name} /> },
    { title: 'Aksi', dataIndex: 'action', width: 120, render: (a) => <Tag color={ACTIONS[a].color}>{ACTIONS[a].label}</Tag>, exportValue: (a) => ACTIONS[a].label },
    { title: 'Modul', dataIndex: 'module', width: 160, responsive: ['md'] },
    {
      title: 'Data',
      key: 'record',
      width: 230,
      exportValue: (_, e) => `${e.record.id} · ${e.record.label}`,
      render: (_, e) => (
        <span className="block min-w-0">
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              setOpenKey(e.key);
            }}
            className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light"
            aria-label={`Lihat detail perubahan ${e.record.id} ${formatDateTime(e.time)}`}
          >
            {e.record.id}
          </button>
          <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{e.record.label}</span>
          <span className="block truncate text-xs text-ink/65 sm:hidden dark:text-ink-dark/65">oleh {e.user}</span>
        </span>
      ),
    },
    {
      title: 'Perubahan',
      exportTitle: 'Perubahan (sebelum → sesudah)',
      key: 'summary',
      width: 255,
      render: (_, e) => <span className="line-clamp-2 text-sm">{summaryOf(e)}</span>,
      exportValue: (_, e) => detailOf(e),
    },
    // shown on wide screens only, but always in the export file (unless hidden through the column chooser)
    { title: 'Alamat IP', dataIndex: 'ip', width: 110, responsive: ['xxl'] },
    { title: 'Perangkat', dataIndex: 'device', width: 150, responsive: ['xxl'] },
  ];

  const fields = open ? keysOf(open).map((k) => ({ key: k, label: fieldLabel(k), render: (v) => fieldValue(k, v) })) : [];

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="audit-log" title="Riwayat aktivitas" breadcrumb={[{ title: 'Administrasi' }, { title: 'Riwayat aktivitas' }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex items-center gap-2">
            <span id={`${previewId}-state`}>Keadaan</span>
            <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
          </span>
        </div>

        {preview === 'denied' ? (
          <Card>
            <Result
              status="403"
              title="Tidak punya akses ke riwayat aktivitas"
              subTitle="Riwayat aktivitas hanya bisa dilihat administrator dan auditor. Minta akses ke administrator aplikasi bila Anda perlu memeriksanya."
            />
          </Card>
        ) : (
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <DatePicker.RangePicker value={range} onChange={(v) => changeView({ tanggal: v?.[0] && v[1] ? v.join() : 'semua' })} presets={PRESETS} placeholder={['Dari tanggal', 'Sampai tanggal']} aria-label="Rentang tanggal" className="w-full sm:w-72" />
              <Select value={user} onChange={(v) => changeView({ pengguna: v })} allowClear showSearch placeholder="Semua pengguna" aria-label="Pengguna" options={USERS.map(option)} className="w-full sm:w-48" />
              <Select value={moduleName} onChange={(v) => changeView({ modul: v })} allowClear placeholder="Semua modul" aria-label="Modul" options={AUDIT_MODULES.map(option)} className="w-full sm:w-48" />
              <Select
                mode="multiple"
                value={actions}
                onChange={(v) => changeView({ aksi: v })}
                allowClear
                placeholder="Semua aksi"
                aria-label="Jenis aksi"
                options={Object.entries(ACTIONS).map(([value, a]) => ({ label: a.label, value }))}
                className="w-full sm:w-56"
              />
              <Input value={search} onChange={(e) => changeView({ cari: e.target.value })} prefix={<SearchIcon />} allowClear placeholder="Cari nomor, nama, catatan, atau IP" aria-label="Cari nomor, nama, catatan, atau IP" className="w-full sm:w-72" />
              {filtered && (
                <Button type="text" icon={<FilterXIcon />} onClick={reset}>
                  Hapus filter
                </Button>
              )}
            </div>

            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/65 dark:text-ink-dark/65">
              <time dateTime={new Date(NOW).toISOString()}>
                Data per {formatDate(NOW)}, {formatTime(NOW)} WIB
              </time>
              <Button size="small" type="text" icon={<RotateCwIcon />} loading={reloading} onClick={reload}>
                Muat ulang
              </Button>
              <span>Riwayat tidak bisa diubah atau dihapus.</span>
            </p>

            <Table
              className="mt-4"
              rowKey="key"
              dataSource={preview === 'data' ? shown : []}
              loading={preview === 'loading' || reloading}
              error={preview === 'error' ? 'Riwayat aktivitas tidak bisa dimuat. Periksa koneksi lalu coba lagi.' : false}
              onRetry={reload}
              columns={columns}
              groupBy={(e) => isoDay(e.time)}
              groupRender={(_, list) => formatDay(list[0].time)}
              onRow={(e) => ({ onClick: () => setOpenKey(e.key), className: 'cursor-pointer' })}
              pagination={{ pageSize: 15, showTotal: (t) => `${t} aktivitas` }}
              scroll={{ x: 'max-content' }}
              size="middle"
              columnChooser
              exportable={{ filename: 'riwayat-aktivitas', formats: ['xlsx', 'csv'], sheetName: 'Riwayat', separator: ';' }}
              aria-label="Riwayat aktivitas"
              locale={{ emptyText: filtered ? 'Tidak ada aktivitas yang cocok dengan filter' : 'Belum ada aktivitas dalam 7 hari terakhir' }}
            />
          </Card>
        )}

        <Drawer
          open={!!open}
          onClose={() => setOpenKey(null)}
          size="large"
          title={
            open ? (
              <span ref={titleRef} tabIndex={-1} className="outline-none">
                {ACTIONS[open.action].label} · {open.record.id}
              </span>
            ) : (
              ''
            )
          }
        >
          {open && (
            <div className="grid gap-5">
              <Descriptions
                size="small"
                column={{ xs: 1, sm: 2 }}
                items={[
                  { label: 'Waktu', children: <span className="tabular-nums">{formatExact(open.time)}</span> },
                  { label: 'Pengguna', children: <Person name={open.user} /> },
                  { label: 'Aksi', children: <Tag color={ACTIONS[open.action].color}>{ACTIONS[open.action].label}</Tag> },
                  { label: 'Modul', children: open.module },
                  {
                    label: 'Data',
                    children: (
                      <span className="block">
                        {open.record.id} · {open.record.label}
                        {deleted ? (
                          <span className="block text-sm text-ink/65 dark:text-ink-dark/65">Data ini sudah dihapus, jadi tidak bisa dibuka lagi</span>
                        ) : (
                          href && (
                            <a href={href} className="block text-sm font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light">
                              Buka {open.record.id}
                            </a>
                          )
                        )}
                      </span>
                    ),
                  },
                  { label: 'Alamat IP · perangkat', children: `${open.ip} · ${open.device}` },
                  ...(open.note ? [{ label: 'Catatan', children: open.note, span: 2 }] : []),
                ]}
              />

              {hasDiff(open) ? (
                <section aria-label="Sebelum dan sesudah" className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="flex-1 text-sm font-semibold">Sebelum dan sesudah</h3>
                    {open.before && open.after && (
                      <label htmlFor="audit-only-changed" className="flex cursor-pointer items-center gap-2 text-sm">
                        <Switch id="audit-only-changed" size="small" checked={onlyChanged} onChange={setOnlyChanged} />
                        Hanya yang berubah
                      </label>
                    )}
                  </div>
                  <DiffViewer oldValue={open.before ?? {}} newValue={open.after ?? {}} fields={fields} hideUnchanged={onlyChanged} oldTitle={open.before ? 'Sebelum' : '(belum ada)'} newTitle={open.after ? 'Sesudah' : '(dihapus)'} aria-label="Perbandingan sebelum dan sesudah" />
                </section>
              ) : (
                <Alert type="info" showIcon message="Aktivitas ini tidak mengubah data" description={open.note} />
              )}

              {history.length > 1 && (
                <section aria-label="Riwayat data ini">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <HistoryIcon className="size-4" aria-hidden="true" />
                    Riwayat {open.record.id}
                  </h3>
                  <Timeline
                    items={history.map((e) => ({
                      color: e.key === open.key ? 'blue' : 'gray',
                      title: `${formatDateTime(e.time)} WIB`,
                      content:
                        e.key === open.key ? (
                          <span>
                            <strong>{ACTIONS[e.action].label}</strong> oleh {e.user} <span className="text-ink/65 dark:text-ink-dark/65">(sedang dilihat)</span>
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{summaryOf(e)}</span>
                          </span>
                        ) : (
                          <span>
                            <button type="button" onClick={() => showFromHistory(e.key)} className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light">
                              {ACTIONS[e.action].label}
                            </button>{' '}
                            oleh {e.user}
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{summaryOf(e)}</span>
                          </span>
                        ),
                    }))}
                  />
                </section>
              )}
              <p className="text-xs text-ink/65 dark:text-ink-dark/65">Riwayat tidak bisa diubah atau dihapus.</p>
            </div>
          )}
        </Drawer>
      </CommonShell>
    </ConfigProvider>
  );
}
