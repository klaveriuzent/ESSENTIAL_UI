/**
 * title: Daftar stok barang
 * title.en: Stock list
 * description: Halaman stok gudang siap salin: kotak ringkasan (jumlah SKU, nilai persediaan, barang rendah atau habis, barang habis) yang bisa diklik untuk menyaring daftar, filter lokasi bertingkat gudang → rak lewat TreeSelect, pencarian kode, nama, atau bin (Enter atau alat scan langsung membuka barangnya, tombol Scan juga bisa memakai kamera bila browser mendukung), lalu Table per barang per lokasi dengan stok fisik, dialokasikan, dalam pemesanan (PO yang belum datang), tersedia, dan stok minimum, semua dengan satuannya. Baris yang habis tampil paling atas, lalu yang rendah; lokasi, pencarian, dan tingkat stok tersimpan di alamat halaman. Kolom Kode tetap di kiri saat tabel digeser. Baris di bawah minimum diwarnai lewat rowClassName dan punya tombol "Buat PR" dengan saran jumlah (minimum − tersedia − dalam pemesanan); beberapa barang bisa dipilih sekaligus. Keadaan memuat, gagal, dan kosong bisa dicoba dari bilah pratinjau; waktu data tampil dengan tombol Muat ulang. Klik kode barang untuk membuka Drawer berisi label QRCode dan Barcode yang bisa dicetak, stok di semua lokasi, mutasi terakhir, kartu stok lengkap (rentang tanggal, nomor dokumen, saldo berjalan), dan form transfer yang sudah terisi. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu gudang dari templates-wh-shared/_menu.jsx.
 * description.en: A ready-to-copy warehouse stock page: summary tiles (SKU count, stock value, items low or out, items out of stock) that filter the list when clicked, a warehouse → rack location filter in a TreeSelect, a search on code, name or bin (Enter or a barcode scanner opens the item at once, the Scan button can also use the camera when the browser supports it), then a Table per item per location with on-hand, allocated, on order (purchase orders not yet received), available and minimum stock, all with their unit. Rows that are out come first, then the low ones; the location, search and stock level are kept in the page address. The Code column stays on the left when the table scrolls. Rows below the minimum are tinted through rowClassName and get a "Create PR" button with a suggested quantity (minimum − available − on order); several items can be picked at once. The loading, failed and empty states can be tried from the preview bar; the data time shows with a Reload button. Click an item code to open a Drawer with a printable QRCode and Barcode label, the stock at every location, recent movements, the full stock card (date range, document numbers, running balance) and a prefilled transfer form. The app frame uses templates-shared/_shell.jsx with the warehouse menu from templates-wh-shared/_menu.jsx.
 * iframe: 900
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRightIcon,
  Barcode,
  BoxesIcon,
  Button,
  CameraIcon,
  Card,
  CircleSlashIcon,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  HistoryIcon,
  Input,
  InputNumber,
  Modal,
  PackageSearchIcon,
  PrinterIcon,
  QRCode,
  Radio,
  RefreshCwIcon,
  Row,
  ScanBarcodeIcon,
  SearchIcon,
  Segmented,
  Select,
  ShoppingCartIcon,
  Statistic,
  Table,
  Tag,
  Timeline,
  TreeSelect,
  TriangleAlertIcon,
  WalletIcon,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { useUrlState } from '../templates-shared/_url.js';
import { WH_APP, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, LEVELS, LOCATION_TREE, NOW, STOCK_LINES, WAREHOUSES, formatDate, formatDateTime, isoDay, linesOf, qty, reorderQty, rupiah, stockCard, stockLevel, warehouseName } from '../templates-wh-shared/_data.js';

/** Row tint per stock level; the Code column stays fixed on the left and shows the tint too. */
const ROW_TINT = { low: 'bg-warning/[0.07] dark:bg-warning/[0.08]', out: 'bg-danger/[0.06] dark:bg-danger/10' };

// "Rendah atau habis" holds every line below the minimum, the same lines the summary tile counts
const LEVEL_FILTERS = [
  { label: 'Semua', value: 'semua' },
  { label: 'Rendah atau habis', value: 'rendah' },
  { label: 'Habis', value: 'habis' },
];

// kept in the page address, so a reload or a shared link opens the same list
const VIEW = { lokasi: '', cari: '', stok: 'semua' };
const LOCATION_KEYS = new Set(LOCATION_TREE.flatMap((w) => [w.key, ...w.children.map((r) => r.key)]));
const VIEW_VALID = { lokasi: (v) => LOCATION_KEYS.has(v), stok: (v) => LEVEL_FILTERS.some((f) => f.value === v) };

/** Most urgent first: out of stock, then low, then the rest; inside a level the largest shortage first. */
const URGENCY = { out: 0, low: 1, ok: 2 };
const byUrgency = (a, b) => {
  const [x, y] = [stockLevel(a), stockLevel(b)];
  if (x !== y) return URGENCY[x] - URGENCY[y];
  return (x === 'ok' ? 0 : a.available / a.min - b.available / b.min) || a.code.localeCompare(b.code);
};

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags.
const PREVIEWS = [
  { label: 'Data', value: 'data' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
  { label: 'Kosong', value: 'empty' },
];
const NO_LINES = [];

const MUTED = 'text-ink/65 dark:text-ink-dark/65';
const withUnit = (v, r) => `${qty(v)} ${r.unit}`;
const locationOf = (l) => `${warehouseName(l.warehouse)} · Bin ${l.bin}`;
// a scanned QR code holds the item link (…/barang/BRG-1001); a barcode holds the code itself
const codeFromScan = (text) => String(text).trim().split('/').pop().toUpperCase();

const TODAY = isoDay(NOW);
const CARD_RANGE = [isoDay(NOW - 89 * DAY_MS), TODAY];
const CARD_PRESETS = [
  { label: '30 hari terakhir', value: [isoDay(NOW - 29 * DAY_MS), TODAY] },
  { label: '90 hari terakhir', value: CARD_RANGE },
  { label: 'Tahun ini', value: ['2026-01-01', TODAY] },
];

/** Escape text written into the print window. */
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export default function Demo() {
  const [{ lokasi: location, cari: search, stok: level }, change] = useUrlState(VIEW, VIEW_VALID);
  const [openKey, setOpenKey] = useState(null);
  const [selected, setSelected] = useState([]);
  // lines a purchase request was made for in this session: { [line key]: { pr, qty } }
  const [requested, setRequested] = useState({});
  const [reorderLines, setReorderLines] = useState(null);
  const [transferLine, setTransferLine] = useState(null);
  const [cardLine, setCardLine] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [preview, setPreview] = useState('data');
  const [refreshedAt, setRefreshedAt] = useState(NOW);
  const [reloading, setReloading] = useState(false);
  const reloadTimer = useRef();
  const prCounter = useRef(181);
  const labelRef = useRef(null);
  const previewId = useId();

  useEffect(() => () => clearTimeout(reloadTimer.current), []);

  const data = preview === 'empty' ? NO_LINES : STOCK_LINES;
  const inLocation = useMemo(() => (location ? data.filter((l) => l.warehouse === location || l.rack === location) : data), [data, location]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inLocation
      .filter(
        (l) =>
          (level === 'semua' ? true : level === 'rendah' ? stockLevel(l) !== 'ok' : stockLevel(l) === 'out') &&
          (!q || l.code.toLowerCase().includes(q) || l.name.toLowerCase().includes(q) || l.bin.toLowerCase().includes(q)),
      )
      .sort(byUrgency);
  }, [inLocation, search, level]);
  const filtering = !!location || search.trim() !== '' || level !== 'semua';

  const skuCount = new Set(inLocation.map((l) => l.code)).size;
  const value = inLocation.reduce((s, l) => s + l.onHand * l.cost, 0);
  const belowMin = inLocation.filter((l) => stockLevel(l) !== 'ok').length;
  const outCount = inLocation.filter((l) => stockLevel(l) === 'out').length;

  const open = openKey ? STOCK_LINES.find((l) => l.key === openKey) : null;
  const toOrder = (l) => reorderQty(l, requested[l.key]?.qty ?? 0);
  const failed = preview === 'error';
  const loading = preview === 'loading';

  const clearFilters = () => change(VIEW);
  // the tiles count the chosen location without the search, so a tile clears the search to show just what it counts
  const pickLevel = (next) => change({ stok: level === next ? 'semua' : next, cari: '' });

  // a scanner types the code and presses Enter: an item code opens the item, a bin shows what is in it
  const findScanned = (text) => {
    const code = codeFromScan(text);
    if (!code) return false;
    const line = STOCK_LINES.find((l) => l.code === code);
    if (line) {
      setOpenKey(line.key);
      return true;
    }
    if (STOCK_LINES.some((l) => l.bin.toUpperCase() === code)) {
      change({ lokasi: '', stok: 'semua', cari: code });
      return true;
    }
    return false;
  };

  const reload = () => {
    if (reloading) return;
    setReloading(true);
    clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => {
      setReloading(false);
      setRefreshedAt(Date.now());
    }, 700);
  };

  const printLabel = () => {
    const label = labelRef.current;
    if (!open || !label) return;
    const svgs = [...label.querySelectorAll('svg')].map((s) => s.outerHTML);
    const w = window.open('', '_blank', 'width=480,height=420');
    if (!w) {
      message.error('Jendela cetak diblokir browser. Izinkan pop-up untuk halaman ini, lalu coba lagi.');
      return;
    }
    w.document.write(
      `<!DOCTYPE html><html lang="id"><head><title>Label ${escapeHtml(open.code)}</title><style>body{font:12px sans-serif;margin:16px;color:#111;background:#fff}.row{display:flex;gap:12px;align-items:center}dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:2px 8px}dt{color:#555}dd{margin:0}.bar{margin-top:12px;text-align:center}</style></head><body><div class="row">${svgs[0] ?? ''}<dl><dt>Barang</dt><dd>${escapeHtml(open.name)}</dd><dt>Kode</dt><dd>${escapeHtml(open.code)}</dd><dt>Gudang</dt><dd>${escapeHtml(warehouseName(open.warehouse))}</dd><dt>Bin</dt><dd>${escapeHtml(open.bin)}</dd><dt>Satuan</dt><dd>${escapeHtml(open.unit)}</dd></dl></div><div class="bar">${svgs[1] ?? ''}</div></body></html>`,
    );
    w.document.close();
    w.focus();
    // the browser's print dialog decides whether it is printed, so no "sent to the printer" message here
    w.print();
  };

  const createRequest = (lines) => {
    const pr = `PR-2026-${String(prCounter.current++).padStart(4, '0')}`;
    setRequested((r) => ({ ...r, ...Object.fromEntries(lines.map((l) => [l.key, { pr, qty: (r[l.key]?.qty ?? 0) + l.qty }])) }));
    setSelected([]);
    setReorderLines(null);
    message.success(`${pr} dibuat sebagai draf untuk ${lines.length} barang. Lanjutkan di Permintaan pembelian untuk diajukan.`);
  };

  const columns = [
    {
      title: 'Kode',
      dataIndex: 'code',
      width: 112,
      fixed: 'left',
      sorter: (a, b) => a.code.localeCompare(b.code),
      render: (v, r) => (
        <button
          type="button"
          onClick={() => setOpenKey(r.key)}
          className="-mx-1 rounded px-1 font-medium text-primary-strong outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary dark:text-primary-light"
          aria-label={`${v} ${r.name}, ${locationOf(r)}: lihat detail`}
        >
          {v}
        </button>
      ),
    },
    {
      title: 'Nama barang',
      dataIndex: 'name',
      width: 180,
      render: (v, r) => (
        <span className="block w-40 whitespace-normal">
          <span className="block break-words">{v}</span>
          <span className={`block text-xs ${MUTED}`}>{r.category}</span>
        </span>
      ),
    },
    {
      title: 'Lokasi',
      key: 'location',
      width: 170,
      exportValue: (r) => `${warehouseName(r.warehouse)} ${r.bin}`,
      render: (_, r) => (
        <span className="block w-40 whitespace-normal">
          <span className="block break-words">{warehouseName(r.warehouse)}</span>
          <span className={`block text-xs ${MUTED}`}>Bin {r.bin}</span>
        </span>
      ),
    },
    { title: 'Stok fisik', dataIndex: 'onHand', align: 'right', width: 100, render: withUnit, sorter: (a, b) => a.onHand - b.onHand, exportNumFmt: '#,##0', responsive: ['sm'] },
    { title: 'Dialokasikan', dataIndex: 'reserved', align: 'right', width: 130, render: withUnit, sorter: (a, b) => a.reserved - b.reserved, exportNumFmt: '#,##0', responsive: ['md'] },
    {
      title: 'Dalam pemesanan',
      dataIndex: 'onOrder',
      align: 'right',
      width: 130,
      exportNumFmt: '#,##0',
      responsive: ['md'],
      render: (v, r) =>
        v ? (
          <span className="block">
            <span className="block tabular-nums">{withUnit(v, r)}</span>
            <span className={`block text-xs ${MUTED}`}>{r.po}</span>
          </span>
        ) : (
          <span className={MUTED}>-</span>
        ),
    },
    {
      title: 'Tersedia',
      dataIndex: 'available',
      align: 'right',
      width: 100,
      sorter: (a, b) => a.available - b.available,
      exportNumFmt: '#,##0',
      render: (v, r) => {
        const l = stockLevel(r);
        if (l === 'ok') return <span className="font-medium tabular-nums">{withUnit(v, r)}</span>;
        return <span className={`inline-block rounded px-1.5 font-semibold tabular-nums ${l === 'out' ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-warning/20 text-ink dark:text-ink-dark'}`}>{withUnit(v, r)}</span>;
      },
    },
    { title: 'Stok minimum', dataIndex: 'min', align: 'right', width: 130, sorter: (a, b) => a.min - b.min, render: (v, r) => (v ? withUnit(v, r) : <span className={MUTED}>-</span>), exportNumFmt: '#,##0', responsive: ['sm'] },
    {
      title: 'Status',
      key: 'level',
      width: 170,
      exportValue: (r) => LEVELS[stockLevel(r)].label,
      render: (_, r) => {
        const l = stockLevel(r);
        const req = requested[r.key];
        const n = toOrder(r);
        return (
          <span className="flex flex-col items-start gap-1">
            <Tag color={LEVELS[l].color}>{LEVELS[l].label}</Tag>
            {req ? (
              <span className={`text-xs ${MUTED}`}>
                {req.pr} dibuat ({withUnit(req.qty, r)})
              </span>
            ) : l !== 'ok' ? (
              <span className={`text-xs ${MUTED}`}>{n > 0 ? `Saran pesan ${withUnit(n, r)}` : 'Kekurangan sudah dipesan'}</span>
            ) : null}
          </span>
        );
      },
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 104,
      exportable: false,
      render: (_, r) =>
        stockLevel(r) === 'ok' ? null : (
          <Button
            size="small"
            icon={<ShoppingCartIcon />}
            disabled={toOrder(r) === 0}
            disabledReason={requested[r.key] ? `${requested[r.key].pr} sudah dibuat untuk barang ini` : 'Kekurangannya sudah tertutup pesanan yang belum datang'}
            onClick={() => setReorderLines([r])}
            aria-label={`Buat PR untuk ${r.code} di ${locationOf(r)}`}
          >
            Buat PR
          </Button>
        ),
    },
    { title: 'Mutasi terakhir', dataIndex: 'lastMove', width: 130, render: formatDate, hidden: true, exportValue: (r) => formatDate(r.lastMove) },
  ];

  const emptyState =
    preview === 'empty' ? (
      <Empty description="Belum ada stok tercatat. Stok muncul setelah penerimaan barang pertama." />
    ) : preview === 'data' && shown.length === 0 && filtering ? (
      <Empty description="Tidak ada barang yang cocok dengan lokasi, pencarian, atau tingkat stok ini">
        <Button onClick={clearFilters}>Hapus filter</Button>
      </Empty>
    ) : null;

  const tiles = [
    { title: 'Jumlah SKU', value: skuCount, icon: <BoxesIcon />, color: 'primary', level: 'semua', action: 'Tampilkan semua barang' },
    { title: 'Nilai persediaan', value: (value / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }), prefix: 'Rp', suffix: 'juta', icon: <WalletIcon />, color: 'info' },
    { title: 'Rendah atau habis', value: belowMin, icon: <TriangleAlertIcon />, color: 'warning', level: 'rendah', action: 'Tampilkan hanya barang yang rendah atau habis' },
    { title: 'Habis', value: outCount, icon: <CircleSlashIcon />, color: 'danger', level: 'habis', action: 'Tampilkan hanya barang yang habis' },
  ];

  return (
    <Shell app={WH_APP} menu={WH_MENU} user={WH_USER} notifications={WH_NOTIFICATIONS} active="wh-stock" title="Stok barang" breadcrumb={[{ title: 'Gudang' }, { title: 'Stok barang' }]}>
      {/* Preview only: remove this bar in your app */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
        <span className={MUTED}>Pratinjau</span>
        <span className="flex items-center gap-2">
          <span id={`${previewId}-state`}>Keadaan</span>
          <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={setPreview} />
        </span>
      </div>

      <Row gutter={[16, 16]} className="mb-4">
        {tiles.map((t) => (
          <Col key={t.title} xs={24} sm={12} xl={6}>
            <Card className={`relative h-full ${t.level && t.level !== 'semua' && t.level === level ? 'ring-2 ring-primary/60' : ''}`} hoverable={!!t.action}>
              <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={t.value} prefix={t.prefix} suffix={t.suffix} loading={loading} error={failed ? true : undefined} />
              {t.action && (
                <button
                  type="button"
                  aria-pressed={level === t.level}
                  onClick={() => pickLevel(t.level)}
                  className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="sr-only">{t.action}</span>
                </button>
              )}
            </Card>
          </Col>
        ))}
      </Row>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <TreeSelect
            treeData={LOCATION_TREE}
            value={location || undefined}
            onChange={(v) => change({ lokasi: v })}
            treeDefaultExpandAll
            allowClear
            showSearch
            placeholder="Semua gudang & rak"
            aria-label="Lokasi: gudang atau rak"
            className="w-full sm:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <Input
              value={search}
              onChange={(e) => change({ cari: e.target.value })}
              onPressEnter={(e) => findScanned(e.currentTarget.value)}
              prefix={<SearchIcon />}
              allowClear
              placeholder="Cari kode, nama, atau bin"
              aria-label="Cari kode, nama, atau bin; Enter membuka barang dengan kode itu"
              className="min-w-0 flex-1 sm:w-64"
            />
            <Button icon={<ScanBarcodeIcon />} onClick={() => setScanning(true)}>
              Scan
            </Button>
          </div>
          <Radio.Group optionType="button" value={level} onChange={(e) => change({ stok: e.target.value })} options={LEVEL_FILTERS} aria-label="Tingkat stok" />
        </div>

        <div className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${MUTED}`}>
          <span role="status">
            {reloading ? (
              'Memuat ulang stok…'
            ) : (
              <>
                Data per <time dateTime={new Date(refreshedAt).toISOString()}>{formatDateTime(refreshedAt)}</time>
              </>
            )}
          </span>
          <Button type="link" size="small" icon={<RefreshCwIcon />} onClick={reload} loading={reloading}>
            Muat ulang
          </Button>
          <span>Tersedia = stok fisik − dialokasikan untuk permintaan barang.</span>
        </div>

        {emptyState ? (
          <div className="mt-4 py-8">{emptyState}</div>
        ) : (
          <Table
            className="mt-4"
            rowKey="key"
            aria-label="Stok barang per lokasi"
            dataSource={loading || failed ? NO_LINES : shown}
            loading={loading || reloading}
            error={failed ? 'Stok tidak bisa dimuat. Periksa koneksi, lalu coba lagi.' : false}
            onRetry={() => setPreview('data')}
            columns={columns}
            rowClassName={(r) => ROW_TINT[stockLevel(r)]}
            rowSelection={{
              selectedRowKeys: selected,
              onChange: setSelected,
              getRowLabel: (r) => `${r.code} ${locationOf(r)}`,
              getCheckboxProps: (r) => (toOrder(r) > 0 ? {} : { disabled: true, disabledReason: stockLevel(r) === 'ok' ? 'Stok masih aman' : 'Tidak ada yang perlu dipesan lagi' }),
              actions: [{ key: 'reorder', label: 'Buat permintaan pembelian', type: 'primary', icon: <ShoppingCartIcon />, onClick: (_, rows) => setReorderLines(rows) }],
            }}
            pagination={{ pageSize: 10, showTotal: (t) => `${t} baris stok` }}
            scroll={{ x: 'max-content' }}
            size="middle"
            columnChooser
            exportable={{ filename: 'stok-barang', formats: ['csv', 'xlsx'] }}
          />
        )}
      </Card>

      <Drawer
        open={!!open}
        onClose={() => setOpenKey(null)}
        title={open ? `${open.code} · ${open.name}` : ''}
        width={440}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button icon={<ArrowLeftRightIcon />} disabled={!open || open.available <= 0} disabledReason="Tidak ada stok tersedia untuk dipindah dari lokasi ini" onClick={() => setTransferLine(open)}>
              Buat transfer
            </Button>
            <Button type="primary" icon={<PrinterIcon />} onClick={printLabel}>
              Cetak label
            </Button>
          </div>
        }
      >
        {open && (
          <div className="grid gap-5">
            {/* the label is always black on white, also in dark mode, so scanners can read it */}
            <div ref={labelRef} className="overflow-hidden rounded-xl border border-black/15 bg-white text-neutral-900">
              <div className="flex items-center gap-4 p-4">
                <QRCode value={`https://gudang.example.com/barang/${open.code}`} size={104} bordered={false} />
                <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 text-xs">
                  <dt className="text-neutral-600">Barang</dt>
                  <dd className="font-medium break-words">{open.name}</dd>
                  <dt className="text-neutral-600">Gudang</dt>
                  <dd className="break-words">{warehouseName(open.warehouse)}</dd>
                  <dt className="text-neutral-600">Bin</dt>
                  <dd>{open.bin}</dd>
                  <dt className="text-neutral-600">Satuan</dt>
                  <dd>{open.unit}</dd>
                </dl>
              </div>
              <div className="flex justify-center border-t border-dashed border-black/15 px-4 py-3">
                <Barcode value={open.code} height={40} barWidth={1.6} fontSize={12} margin={10} />
              </div>
            </div>

            <div>
              <p className={`mb-2 text-xs ${MUTED}`}>{locationOf(open)}</p>
              <div className="grid grid-cols-2 gap-2 text-center">
                {[
                  ['Stok fisik', open.onHand],
                  ['Dialokasikan', open.reserved],
                  ['Dalam pemesanan', open.onOrder],
                  ['Tersedia', open.available],
                ].map(([label, v]) => (
                  <div key={label} className="rounded-lg border border-line px-2 py-3 dark:border-line-dark">
                    <div className={`text-xs ${MUTED}`}>{label}</div>
                    <div className="mt-1 text-lg font-semibold tabular-nums">{withUnit(v, open)}</div>
                  </div>
                ))}
              </div>
            </div>

            {stockLevel(open) !== 'ok' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
                <span>
                  {requested[open.key]
                    ? `${requested[open.key].pr} sudah dibuat (${withUnit(requested[open.key].qty, open)}).`
                    : toOrder(open) > 0
                      ? `Di bawah minimum. Saran pesan ${withUnit(toOrder(open), open)}.`
                      : `Di bawah minimum, tetapi kekurangannya sudah dipesan (${open.po}).`}
                </span>
                {toOrder(open) > 0 && (
                  <Button size="small" type="primary" icon={<ShoppingCartIcon />} onClick={() => setReorderLines([open])}>
                    Buat permintaan pembelian
                  </Button>
                )}
              </div>
            )}

            <Descriptions
              column={1}
              size="small"
              items={[
                { label: 'Kategori', children: open.category },
                { label: 'Status', children: <Tag color={LEVELS[stockLevel(open)].color}>{LEVELS[stockLevel(open)].label}</Tag> },
                { label: 'Stok minimum', children: open.min ? withUnit(open.min, open) : 'Tidak diatur' },
                { label: 'Harga pokok', children: `${rupiah(open.cost)} / ${open.unit}` },
                { label: 'Nilai stok', children: rupiah(open.onHand * open.cost) },
              ]}
            />

            <LocationList line={open} onPick={setOpenKey} />

            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <PackageSearchIcon className="size-4" aria-hidden="true" />
                Mutasi terakhir
              </h3>
              <Timeline
                items={stockCard(open)
                  .rows.slice(0, 3)
                  .map((m) => ({
                    color: m.in ? 'green' : 'red',
                    children: `${m.in ? `Masuk ${withUnit(m.in, open)}` : `Keluar ${withUnit(m.out, open)}`} · ${m.note} ${m.doc} · ${formatDate(m.time)}`,
                  }))}
              />
              <Button icon={<HistoryIcon />} onClick={() => setCardLine(open)}>
                Lihat kartu stok
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {reorderLines && <ReorderModal key={reorderLines.map((l) => l.key).join()} lines={reorderLines} toOrder={toOrder} onCancel={() => setReorderLines(null)} onDone={createRequest} />}
      {transferLine && <TransferModal key={transferLine.key} line={transferLine} onClose={() => setTransferLine(null)} />}
      {cardLine && <StockCardModal key={cardLine.key} line={cardLine} onClose={() => setCardLine(null)} />}
      {scanning && <ScanModal onClose={() => setScanning(false)} onFind={findScanned} />}
    </Shell>
  );
}

/** Stock of the same item at every warehouse and bin; picking one switches the drawer to it. */
function LocationList({ line, onPick }) {
  const lines = linesOf(line.code);
  const total = lines.reduce((s, l) => s + l.available, 0);
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Stok di semua lokasi</h3>
      <ul className="divide-y divide-line rounded-lg border border-line text-sm dark:divide-line-dark dark:border-line-dark">
        {lines.map((l) => (
          <li key={l.key}>
            <button
              type="button"
              onClick={() => onPick(l.key)}
              aria-current={l.key === line.key ? 'true' : undefined}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-black/[0.03] dark:hover:bg-white/5 ${l.key === line.key ? 'font-medium' : ''}`}
            >
              <span className="min-w-0">
                <span className="block break-words">{warehouseName(l.warehouse)}</span>
                <span className={`block text-xs ${MUTED}`}>
                  Bin {l.bin}
                  {l.key === line.key ? ' · sedang dilihat' : ''}
                </span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                {withUnit(l.available, l)}
                <span className={`block text-xs ${MUTED}`}>tersedia dari {qty(l.onHand)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {lines.length > 1 && (
        <p className={`mt-1 text-xs ${MUTED}`}>
          Total tersedia di {lines.length} lokasi: {withUnit(total, line)}
        </p>
      )}
    </div>
  );
}

/** Purchase request for one or more lines below the minimum; each quantity starts at the suggestion. */
function ReorderModal({ lines, toOrder, onCancel, onDone }) {
  // the suggestions when the dialog opened, to tell whether anything was changed
  const [start] = useState(() => Object.fromEntries(lines.map((l) => [l.key, toOrder(l) || 1])));
  const [amounts, setAmounts] = useState(start);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const dirty = note.trim() !== '' || lines.some((l) => amounts[l.key] !== start[l.key]);
  const invalid = lines.some((l) => !(amounts[l.key] >= 1));

  const submit = () => {
    if (invalid || saving) return;
    setSaving(true);
    // in your app: send the request to the server, then close
    timer.current = setTimeout(() => onDone(lines.map((l) => ({ key: l.key, qty: amounts[l.key] }))), 600);
  };

  return (
    <Modal
      open
      title="Buat permintaan pembelian"
      okText={`Buat PR (${lines.length} barang)`}
      cancelText="Batal"
      onOk={submit}
      onCancel={onCancel}
      confirmLoading={saving}
      okButtonProps={{ disabled: invalid }}
      dirty={dirty && !saving}
      width={600}
    >
      <p className={`mb-3 text-sm ${MUTED}`}>Jumlah awal = stok minimum − tersedia − dalam pemesanan. Ubah bila perlu; PR dibuat sebagai draf.</p>
      <ul className="grid gap-3">
        {lines.map((l) => (
          <li key={l.key} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_auto] sm:items-center dark:border-line-dark">
            <span className="min-w-0 text-sm">
              <span className="block font-medium">
                {l.code} · {l.name}
              </span>
              <span className={`block text-xs ${MUTED}`}>
                {locationOf(l)} · tersedia {withUnit(l.available, l)} · minimum {withUnit(l.min, l)}
                {l.onOrder ? ` · dalam pemesanan ${withUnit(l.onOrder, l)}` : ''}
              </span>
            </span>
            <InputNumber
              value={amounts[l.key]}
              onChange={(v) => setAmounts((a) => ({ ...a, [l.key]: v }))}
              min={1}
              precision={0}
              addonAfter={l.unit}
              status={amounts[l.key] >= 1 ? undefined : 'error'}
              aria-label={`Jumlah ${l.code} dalam ${l.unit}`}
              className="w-full sm:w-40"
            />
          </li>
        ))}
      </ul>
      {invalid && <p className="mt-2 text-sm text-danger-strong dark:text-danger-light">Isi jumlah minimal 1 untuk setiap barang.</p>}
      <label className="mt-4 block text-sm">
        <span className="mb-1 block">Catatan (opsional)</span>
        <Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} />
      </label>
    </Modal>
  );
}

/** Transfer form filled in from the line: item, source warehouse and bin; pick the target and quantity. */
function TransferModal({ line, onClose }) {
  const targets = WAREHOUSES.filter((w) => w.key !== line.warehouse).map((w) => ({ label: w.title, value: w.key }));
  const [target, setTarget] = useState();
  const [amount, setAmount] = useState(null);
  const [tried, setTried] = useState(false);
  const tooMuch = amount != null && amount > line.available;
  const missing = !target || !(amount >= 1);
  const submit = () => {
    setTried(true);
    if (missing || tooMuch) return;
    message.success(`Draf transfer dibuat: ${withUnit(amount, line)} ${line.code} dari ${warehouseName(line.warehouse)} ke ${warehouseName(target)}. Lanjutkan di Transfer gudang.`);
    onClose();
  };
  return (
    <Modal open title={`Transfer ${line.code}`} okText="Buat draf transfer" cancelText="Batal" onOk={submit} onCancel={onClose} dirty={!!target || amount != null}>
      <Descriptions
        column={1}
        size="small"
        items={[
          { label: 'Barang', children: `${line.code} · ${line.name}` },
          { label: 'Dari', children: locationOf(line) },
          { label: 'Tersedia', children: withUnit(line.available, line) },
        ]}
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block">Ke gudang</span>
          <Select value={target} onChange={setTarget} options={targets} placeholder="Pilih gudang" aria-label="Ke gudang" className="w-full" status={tried && !target ? 'error' : undefined} />
          {tried && !target && <span className="mt-1 block text-xs text-danger-strong dark:text-danger-light">Pilih gudang tujuan.</span>}
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">Jumlah</span>
          <InputNumber value={amount} onChange={setAmount} min={1} precision={0} addonAfter={line.unit} aria-label={`Jumlah dalam ${line.unit}`} className="w-full" status={(tried && !(amount >= 1)) || tooMuch ? 'error' : undefined} />
          {tooMuch ? (
            <span className="mt-1 block text-xs text-danger-strong dark:text-danger-light">Melebihi stok tersedia ({withUnit(line.available, line)}).</span>
          ) : tried && !(amount >= 1) ? (
            <span className="mt-1 block text-xs text-danger-strong dark:text-danger-light">Isi jumlah minimal 1.</span>
          ) : null}
        </label>
      </div>
    </Modal>
  );
}

/** Stock card: every movement in the date range, newest first, with document numbers and the running balance. */
function StockCardModal({ line, onClose }) {
  const [range, setRange] = useState(CARD_RANGE);
  const card = useMemo(() => stockCard(line), [line]);
  const rows = range ? card.rows.filter((m) => isoDay(m.time) >= range[0] && isoDay(m.time) <= range[1]) : card.rows;
  const oldest = rows[rows.length - 1];
  const opening = oldest ? oldest.balance - oldest.in + oldest.out : null;
  const totalIn = rows.reduce((s, m) => s + m.in, 0);
  const totalOut = rows.reduce((s, m) => s + m.out, 0);
  const columns = [
    { title: 'Tanggal', dataIndex: 'time', width: 110, render: formatDate, exportValue: (m) => formatDate(m.time) },
    { title: 'No. dokumen', dataIndex: 'doc', width: 130 },
    { title: 'Keterangan', dataIndex: 'note', width: 190 },
    { title: 'Masuk', dataIndex: 'in', align: 'right', width: 90, render: (v) => (v ? qty(v) : <span className={MUTED}>-</span>), exportNumFmt: '#,##0' },
    { title: 'Keluar', dataIndex: 'out', align: 'right', width: 90, render: (v) => (v ? qty(v) : <span className={MUTED}>-</span>), exportNumFmt: '#,##0' },
    { title: 'Saldo', dataIndex: 'balance', align: 'right', width: 90, render: (v) => <span className="font-medium tabular-nums">{qty(v)}</span>, exportNumFmt: '#,##0' },
  ];
  return (
    <Modal open title={`Kartu stok ${line.code} · ${line.name}`} onCancel={onClose} width={800} footer={<Button onClick={onClose}>Tutup</Button>}>
      <p className={`mb-3 text-sm ${MUTED}`}>
        {locationOf(line)} · jumlah dalam {line.unit} · terbaru di atas
      </p>
      <DatePicker.RangePicker value={range} onChange={setRange} presets={CARD_PRESETS} placeholder={['Dari tanggal', 'Sampai tanggal']} aria-label="Rentang tanggal kartu stok" className="w-full sm:w-72" />
      {rows.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {[
            ['Saldo awal', opening],
            ['Masuk', totalIn],
            ['Keluar', totalOut],
            ['Saldo akhir', rows[0].balance],
          ].map(([label, v]) => (
            <div key={label} className="rounded-lg border border-line px-3 py-2 dark:border-line-dark">
              <dt className={`text-xs ${MUTED}`}>{label}</dt>
              <dd className="font-semibold tabular-nums">{withUnit(v, line)}</dd>
            </div>
          ))}
        </dl>
      )}
      <Table
        className="mt-3"
        rowKey="key"
        aria-label={`Kartu stok ${line.code}`}
        dataSource={rows}
        columns={columns}
        pagination={false}
        size="small"
        scroll={{ x: 'max-content' }}
        exportable={{ filename: `kartu-stok-${line.code}`, formats: ['xlsx'] }}
        locale={{ emptyText: 'Tidak ada mutasi pada rentang tanggal ini' }}
      />
    </Modal>
  );
}

/**
 * Scan: a handheld scanner types the code and presses Enter in the field. With a browser that can read barcodes
 * from the camera (BarcodeDetector), "Pakai kamera" reads the label through the camera instead.
 */
function ScanModal({ onClose, onFind }) {
  const [code, setCode] = useState('');
  const [notFound, setNotFound] = useState('');
  const [camera, setCamera] = useState('off'); // 'off' | 'on' | 'failed'
  const [canUseCamera, setCanUseCamera] = useState(false);
  const videoRef = useRef(null);
  const inputRef = useRef(null);

  // checked after mount: there is no window during server rendering
  useEffect(() => {
    setCanUseCamera(typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia);
  }, []);

  const find = (text) => {
    if (!text.trim()) return;
    if (onFind(text)) onClose();
    else setNotFound(codeFromScan(text));
  };
  const findRef = useRef(find);
  findRef.current = find;

  useEffect(() => {
    if (camera !== 'on') return undefined;
    let stopped = false;
    let stream;
    let frame;
    const detector = new window.BarcodeDetector({ formats: ['code_128', 'qr_code'] });
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const video = videoRef.current;
        video.srcObject = s;
        video.play().catch(() => {});
        const tick = async () => {
          if (stopped) return;
          try {
            const found = await detector.detect(video);
            if (found[0] && !stopped) {
              setCamera('off');
              findRef.current(found[0].rawValue);
              return;
            }
          } catch {
            // the frame was not ready yet: try the next one
          }
          frame = requestAnimationFrame(tick);
        };
        tick();
        return undefined;
      })
      .catch(() => !stopped && setCamera('failed'));
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera]);

  return (
    <Modal open title="Scan barcode atau QR" onCancel={onClose} footer={<Button onClick={onClose}>Tutup</Button>} initialFocus={() => inputRef.current}>
      <p className={`mb-3 text-sm ${MUTED}`}>Arahkan alat scan ke label barang atau bin. Kode juga bisa diketik, lalu tekan Enter.</p>
      <Input
        ref={inputRef}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setNotFound('');
        }}
        onPressEnter={() => find(code)}
        prefix={<ScanBarcodeIcon />}
        placeholder="Kode barang atau bin"
        aria-label="Kode barang atau bin"
        status={notFound ? 'error' : undefined}
      />
      <p role="alert" className="mt-1 min-h-5 text-sm text-danger-strong dark:text-danger-light">
        {notFound ? `${notFound} tidak ditemukan. Periksa labelnya atau cari lewat nama barang.` : ''}
      </p>
      {canUseCamera && (
        <div className="mt-2 grid gap-2">
          {camera === 'on' ? (
            <>
              <video ref={videoRef} muted playsInline className="aspect-video w-full rounded-lg bg-black" aria-label="Gambar kamera" />
              <Button onClick={() => setCamera('off')}>Matikan kamera</Button>
            </>
          ) : (
            <Button icon={<CameraIcon />} onClick={() => setCamera('on')}>
              Pakai kamera
            </Button>
          )}
          {camera === 'failed' && <p className="text-sm text-danger-strong dark:text-danger-light">Kamera tidak bisa dibuka. Izinkan akses kamera di browser, atau pakai alat scan.</p>}
        </div>
      )}
    </Modal>
  );
}
