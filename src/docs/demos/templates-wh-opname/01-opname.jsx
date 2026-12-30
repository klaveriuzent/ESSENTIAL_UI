/**
 * title: Stok opname
 * title.en: Stock count
 * description: Halaman stok opname siap salin. Dibuka langsung, halaman mulai dari tahap "Persiapan": pilih gudang dan rak, lalu lembar hitungnya; tiap lembar menampilkan jadwal, penghitung, status, dan sisa barang, dan lembar yang terbuka tersimpan di alamat halaman. Tahap "Hitung fisik" adalah hitung buta: jumlah sistem, selisih, dan nilainya tidak tampil di layar maupun di lembar cetak (PrintLayout dengan kolom Jumlah fisik kosong), jadi petugas benar-benar menghitung. Kode barang bisa dipindai atau diketik lalu Enter untuk langsung ke Jumlah fisik barang itu (kode yang tidak ada di lembar diberi tahu), filter "Belum dihitung" menampilkan sisa pekerjaan, dan "Isi yang kosong = jumlah sistem" meminta konfirmasi berjumlah lalu bisa diurungkan dari pesannya. Setelah semua dihitung, tahap "Periksa selisih" membuka jumlah sistem, selisih dan nilainya bertanda +/− (cellStatus), alasan wajib (required berupa fungsi), dan hitung ulang oleh orang lain untuk selisih besar; daftar penyebab yang bisa diklik membawa ke selnya. Perubahan tersimpan otomatis ("Draf disimpan pukul …"), pindah halaman saat ada perubahan menawarkan Simpan draf / Buang / Kembali, dan "Ajukan persetujuan" membuka ringkasan dengan fokus awal di "Batal", tombol memuat selama dikirim, dan bila gagal pesan dengan "Coba lagi" tanpa mengunci lembar. Di HP lembar hitung tampil sebagai kartu per barang dengan Jumlah fisik besar.
 * description.en: A ready-to-copy stock count page. Opened directly it starts at "Persiapan" (preparation): pick the warehouse and rack, then the count sheet; each sheet shows its date, counters, status and items left, and the open sheet is kept in the page address. "Hitung fisik" is a blind count: the system quantity, the difference and its value are hidden on screen and on the printed sheet (a PrintLayout with an empty physical quantity column), so staff really count. An item code can be scanned or typed and Enter jumps to that item's physical quantity (a code that is not on the sheet is reported), a "Belum dihitung" filter shows what is left, and "Isi yang kosong = jumlah sistem" asks first with the number of items and can be undone from its message. Once everything is counted, "Periksa selisih" shows the system quantity, the signed difference and value (cellStatus), a required reason (required as a function) and a recount by another person for large differences; a clickable list of causes takes you to the cell. Changes are saved automatically ("Draf disimpan pukul …"), leaving with unsaved changes offers Save draft / Discard / Go back, and "Ajukan persetujuan" opens a summary with "Batal" focused, the button loads while sending, and a failure shows a message with "Coba lagi" without locking the sheet. On a phone the count sheet shows one card per item with a large physical quantity field.
 * iframe: 1200
 * control: keadaan = normal* | gagal kirim | sudah diposting
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  ArrowLeftIcon,
  Button,
  Card,
  ClipboardCheckIcon,
  ClipboardListIcon,
  Col,
  ConfigProvider,
  CopyCheckIcon,
  EditableGrid,
  Empty,
  Input,
  InputNumber,
  Modal,
  PrintLayout,
  PrinterIcon,
  Progress,
  Row,
  SaveIcon,
  ScaleIcon,
  ScanBarcodeIcon,
  Segmented,
  Select,
  SendIcon,
  Statistic,
  Steps,
  Table,
  Tag,
  TrendingDownIcon,
  TrendingUpIcon,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { useUrlState } from '../templates-shared/_url.js';
import { WH_APP, WH_COMPANY, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, ITEMS, NOW, PEOPLE, WAREHOUSES, formatDate, isoDay, rupiah, signed, signedRupiah, warehouseName } from '../templates-wh-shared/_data.js';

/** The count sheets that can be picked: one per warehouse area, with its counting day. */
const SHEETS = [
  { number: 'SO-2026-0012', site: 'GP', racks: ['A', 'B'], day: NOW, counters: ['Bayu Saputra', 'Wulan Sari'], journal: 'JP-2026-0347' },
  { number: 'SO-2026-0013', site: 'JKT', racks: ['B'], day: NOW, counters: ['Yusuf Hidayat', 'Wulan Sari'], journal: 'JP-2026-0348' },
  { number: 'SO-2026-0014', site: 'SBY', racks: ['A'], day: NOW, counters: ['Yusuf Hidayat', 'Bayu Saputra'], journal: 'JP-2026-0349' },
  { number: 'SO-2026-0015', site: 'GP', racks: ['C'], day: NOW + DAY_MS, counters: ['Bayu Saputra', 'Wulan Sari'], journal: 'JP-2026-0350' },
  { number: 'SO-2026-0016', site: 'GP', racks: ['D'], day: NOW + DAY_MS, counters: ['Bayu Saputra', 'Wulan Sari'], journal: 'JP-2026-0351' },
  { number: 'SO-2026-0011', site: 'JKT', racks: ['A'], day: NOW - 7 * DAY_MS, counters: ['Bayu Saputra', 'Wulan Sari'], journal: 'JP-2026-0339' },
].map((s) => ({ ...s, warehouse: warehouseName(s.site), area: `Rak ${s.racks.join(' dan ')}` }));
const HEADS = { GP: 'Dimas Wicaksono', JKT: 'Lina Marlina', SBY: 'Hendra Gunawan' };
// the stock the count is compared with: the balance at 18.00 on the day before
const cutoffOf = (doc) => `${formatDate(doc.day - DAY_MS)}, 18.00`;

// kept in the page address, so a reload or a shared link opens the same sheet
const VIEW = { lembar: '', gudang: '', rak: '' };
const VIEW_VALID = { lembar: (v) => SHEETS.some((s) => s.number === v), gudang: (v) => WAREHOUSES.some((w) => w.key === v) };
const REASONS = ['Rusak', 'Hilang', 'Salah catat', 'Belum diposting', 'Salah lokasi', 'Lainnya'];
const ASSUMED = 'Dianggap cocok';
// a difference this large is counted again by someone else before it is submitted
const LARGE_QTY = 5;
const LARGE_VALUE = 500000;
const AUTOSAVE_MS = 2000;

/** Physical count for a line: null until counted. Difference and its value follow from it. */
const withDiff = (row) => {
  const counted = typeof row.physical === 'number';
  const diff = counted ? row.physical - row.system : null;
  return { ...row, diff, value: counted ? diff * row.cost : null };
};
const isCounted = (r) => typeof r.physical === 'number';
const isLarge = (r) => !!r.diff && (Math.abs(r.diff) >= LARGE_QTY || Math.abs(r.value) >= LARGE_VALUE);

// the first ten lines are counted already: a few with a difference, one still without a reason
const DELTAS = [0, 0, -2, 0, 0, 3, 0, -5, 0, 0];
const FIRST_REASONS = { 2: 'Rusak', 7: 'Hilang' };
const rowsOf = (doc, started) =>
  ITEMS.filter((i) => doc.racks.some((r) => i.rack === `${doc.site}-${r}`))
    .slice(0, 14)
    .map((i, n) => {
      const counted = started && n < DELTAS.length;
      return withDiff({
        key: i.code,
        code: i.code,
        name: i.name,
        bin: i.bin,
        unit: i.unit,
        system: i.onHand,
        cost: i.cost,
        physical: counted ? Math.max(0, i.onHand + DELTAS[n]) : null,
        by: counted ? doc.counters[n < 5 ? 0 : 1] : null,
        assumed: false,
        reason: (counted && FIRST_REASONS[n]) || null,
        recount: null,
        note: counted && n === 7 ? 'Cek CCTV area B' : null,
      });
    });
// a sheet as it was approved and posted
const postedRows = (doc) =>
  rowsOf(doc, true).map((r) =>
    withDiff({ ...r, physical: r.physical ?? r.system, by: r.by ?? doc.counters[0], reason: r.reason ?? (r.diff ? 'Salah catat' : null), recount: isLarge(r) ? 'Yusuf Hidayat' : null })
  );
const FIRST_SHEET = SHEETS[0].number;
/** Where every sheet stands when the page opens: { [number]: { rows, phase, at } }. In your app this comes from the server. */
const startStore = (firstPosted) =>
  Object.fromEntries(
    SHEETS.map((doc) => {
      const posted = doc.number === 'SO-2026-0011' || (firstPosted && doc.number === FIRST_SHEET);
      return [doc.number, { rows: posted ? postedRows(doc) : rowsOf(doc, doc.number === FIRST_SHEET), phase: posted ? 'posted' : 'count', at: null }];
    })
  );

const MUTED = 'text-ink/65 dark:text-ink-dark/65';
// what a saved draft keeps of a row (the rest is computed)
const EDITABLE = ['physical', 'by', 'assumed', 'reason', 'recount', 'note'];
const sameRows = (a, b) => a.length === b.length && a.every((r, i) => EDITABLE.every((k) => (r[k] ?? null) === (b[i][k] ?? null)));
const timeNow = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
// below md the sheet shows as cards; the grid is hidden by CSS there
const qtyIdOf = (ids, key) => `${ids}-qty-${key}`;
const isPhone = () => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 767.98px)').matches;

/** A new physical count: who counted it follows the change. */
const markCounter = (before, next) => {
  if (next.physical === before.physical) return next;
  return { ...next, assumed: false, by: isCounted(next) ? WH_USER.name : null };
};

/** Surplus green, shortage red; the sign in the text says the same for people who do not see the color. */
const diffStatus = (v) => (v > 0 ? 'success' : v < 0 ? 'error' : undefined);
const reasonRequired = (row) => (row.diff ? 'Selisih ini perlu alasan' : false);
const recountRequired = (row) => (isLarge(row) ? 'Selisih besar: perlu dihitung ulang orang lain' : false);
const recountRule = (v, row) => (v && row && v === row.by ? 'Harus orang lain, bukan penghitung pertama' : null);

// the counting stage shows no system quantity, difference or value (blind count)
const COUNT_COLUMNS = [
  { key: 'name', title: 'Nama barang', width: 160, readOnly: true },
  { key: 'bin', title: 'Bin', width: 90, readOnly: true },
  { key: 'physical', title: 'Jumlah fisik', type: 'number', width: 120, min: 0, precision: 0 },
  { key: 'unit', title: 'Satuan', width: 80, readOnly: true },
  { key: 'by', title: 'Dihitung oleh', width: 150, readOnly: true, format: (v) => v ?? '-', cellStatus: (_, row) => (row.assumed ? 'warning' : undefined) },
  { key: 'code', title: 'Kode', width: 100, readOnly: true },
  { key: 'note', title: 'Catatan', width: 180 },
];
const REVIEW_COLUMNS = [
  { key: 'name', title: 'Nama barang', width: 160, readOnly: true },
  { key: 'bin', title: 'Bin', width: 90, readOnly: true },
  { key: 'physical', title: 'Jumlah fisik', type: 'number', width: 120, min: 0, precision: 0, summary: 'sum' },
  { key: 'system', title: 'Jumlah sistem', type: 'number', width: 125, readOnly: true, summary: 'sum' },
  { key: 'diff', title: 'Selisih', type: 'number', width: 90, readOnly: true, format: signed, summary: 'sum', cellStatus: diffStatus },
  // required as a function: the empty Alasan cell itself is flagged while its line has a difference
  { key: 'reason', title: 'Alasan selisih', type: 'select', width: 150, options: REASONS, required: reasonRequired },
  { key: 'recount', title: 'Dihitung ulang oleh', type: 'select', width: 170, options: PEOPLE, required: recountRequired, validate: recountRule },
  { key: 'value', title: 'Nilai selisih', type: 'currency', width: 140, readOnly: true, format: signedRupiah, summary: 'sum', cellStatus: diffStatus },
  { key: 'by', title: 'Dihitung oleh', width: 150, readOnly: true, format: (v) => v ?? '-', cellStatus: (_, row) => (row.assumed ? 'warning' : undefined) },
  { key: 'unit', title: 'Satuan', width: 80, readOnly: true },
  { key: 'code', title: 'Kode', width: 100, readOnly: true },
  { key: 'note', title: 'Catatan', width: 180 },
];
const COLUMN_TITLE = Object.fromEntries(REVIEW_COLUMNS.map((c) => [c.key, c.title]));

/** What stops a counted line from being submitted, with the cell to go to. */
const rowProblems = (row) => {
  const list = [];
  const label = `${row.code} ${row.name}`;
  if (!isCounted(row)) list.push({ key: `${row.key}:physical`, rowKey: row.key, column: 'physical', text: `${label}: belum dihitung` });
  if (row.diff && !row.reason) list.push({ key: `${row.key}:reason`, rowKey: row.key, column: 'reason', text: `${label}: alasan selisih belum diisi` });
  if (isLarge(row) && !row.recount) list.push({ key: `${row.key}:recount`, rowKey: row.key, column: 'recount', text: `${label}: selisih besar, perlu dihitung ulang orang lain` });
  if (row.recount && row.recount === row.by) list.push({ key: `${row.key}:recount`, rowKey: row.key, column: 'recount', text: `${label}: penghitung ulang harus orang lain` });
  return list;
};

const STAGES = ['Persiapan', 'Hitung fisik', 'Periksa selisih', 'Persetujuan', 'Posting'];
const PHASE_STEP = { count: 1, review: 2, submitted: 3, posted: 4 };
const PHASE_TAG = {
  count: { label: 'Sedang dihitung', color: 'warning' },
  review: { label: 'Periksa selisih', color: 'warning' },
  submitted: { label: 'Menunggu persetujuan', color: 'processing' },
  posted: { label: 'Diposting', color: 'success' },
};

/** One item as a card on a phone: name and bin, a large physical quantity field, then what the stage asks. */
function CountCard({ row, phase, locked, inputId, onPatch }) {
  const [open, setOpen] = useState(false);
  const review = phase !== 'count';
  const detailId = `${inputId}-detail`;
  const reasonMissing = review && !locked && row.diff && !row.reason;
  const recountMissing = review && !locked && isLarge(row) && !row.recount;
  return (
    <li className="rounded-lg border border-line p-3 dark:border-line-dark">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">
            Bin {row.bin}
            {row.assumed && ` · ${ASSUMED}`}
          </div>
        </div>
        <Button type="link" aria-expanded={open} aria-controls={detailId} onClick={() => setOpen((v) => !v)}>
          Detail
        </Button>
      </div>
      <label htmlFor={inputId} className="mt-2 block text-sm font-medium">
        Jumlah fisik ({row.unit})
      </label>
      <InputNumber
        id={inputId}
        size="large"
        min={0}
        precision={0}
        value={row.physical}
        disabled={locked}
        onChange={(v) => onPatch(row.key, { physical: v })}
        classNames={{ box: 'h-12', decrease: 'w-12', increase: 'w-12' }}
      />
      {review && (
        <>
          <p className="mt-2 text-sm tabular-nums">
            Sistem {row.system} · selisih{' '}
            <strong className={row.diff > 0 ? 'text-success-strong dark:text-success-light' : row.diff < 0 ? 'text-danger-strong dark:text-danger-light' : ''}>{signed(row.diff)}</strong>
            {row.diff ? ` · ${signedRupiah(row.value)}` : ''}
          </p>
          {!!row.diff && (
            <>
              <div id={`${inputId}-reason-label`} className="mt-2 text-sm font-medium">
                Alasan selisih
              </div>
              <Select
                id={`${inputId}-reason`}
                aria-labelledby={`${inputId}-reason-label`}
                size="large"
                className="h-12 w-full"
                placeholder="Pilih alasan"
                options={REASONS.map((r) => ({ value: r, label: r }))}
                value={row.reason ?? undefined}
                status={reasonMissing ? 'error' : undefined}
                disabled={locked}
                onChange={(v) => onPatch(row.key, { reason: v ?? null })}
              />
              {reasonMissing && <p className="mt-1 text-xs text-danger-strong dark:text-danger-light">Selisih ini perlu alasan</p>}
            </>
          )}
          {isLarge(row) && (
            <>
              <div id={`${inputId}-recount-label`} className="mt-2 text-sm font-medium">
                Dihitung ulang oleh
              </div>
              <Select
                id={`${inputId}-recount`}
                aria-labelledby={`${inputId}-recount-label`}
                size="large"
                className="h-12 w-full"
                placeholder="Pilih penghitung ulang"
                options={PEOPLE.filter((p) => p !== row.by).map((p) => ({ value: p, label: p }))}
                value={row.recount ?? undefined}
                status={recountMissing ? 'error' : undefined}
                disabled={locked}
                onChange={(v) => onPatch(row.key, { recount: v ?? null })}
              />
              {recountMissing && <p className="mt-1 text-xs text-danger-strong dark:text-danger-light">Selisih besar: perlu dihitung ulang orang lain</p>}
            </>
          )}
        </>
      )}
      {open && (
        <div id={detailId} className="mt-3 space-y-2 border-t border-line pt-3 text-sm dark:border-line-dark">
          <div>
            Kode {row.code} · satuan {row.unit} · dihitung oleh {row.by ?? '-'}
          </div>
          <label htmlFor={`${inputId}-note`} className="block font-medium">
            Catatan
          </label>
          <Input id={`${inputId}-note`} size="large" value={row.note ?? ''} disabled={locked} onChange={(e) => onPatch(row.key, { note: e.target.value || null })} />
        </div>
      )}
    </li>
  );
}

/** The paper form for a blind count: every item with an empty quantity, and no system quantity anywhere. */
function PrintSheetModal({ doc, rows, open, onClose }) {
  const columns = [
    { key: 'no', title: 'No', align: 'center', width: '6%' },
    { key: 'bin', title: 'Bin', width: '14%' },
    { key: 'code', title: 'Kode', width: '14%' },
    { key: 'name', title: 'Nama barang' },
    { key: 'unit', title: 'Satuan', width: '10%' },
    { key: 'physical', title: 'Jumlah fisik', width: '16%', render: () => <span className="block h-6" /> },
    { key: 'note', title: 'Catatan', width: '18%', render: () => null },
  ];
  // in walking order: bin after bin
  const data = [...rows].sort((a, b) => a.bin.localeCompare(b.bin)).map((r, i) => ({ key: r.key, no: i + 1, bin: r.bin, code: r.code, name: r.name, unit: r.unit }));
  return (
    <Modal open={open} title="Cetak lembar hitung" width={900} footer={null} onCancel={onClose}>
      <p className={`mb-3 text-sm ${MUTED}`}>Jumlah sistem sengaja tidak dicetak, agar petugas menghitung apa yang benar-benar ada di rak.</p>
      <PrintLayout
        company={WH_COMPANY}
        title="LEMBAR HITUNG STOK"
        number={doc.number}
        meta={[
          { label: 'Gudang', value: doc.warehouse },
          { label: 'Area', value: doc.area },
          { label: 'Tanggal hitung', value: formatDate(doc.day) },
        ]}
        signatures={[
          { role: 'Penghitung 1', name: doc.counters[0] },
          { role: 'Penghitung 2', name: doc.counters[1] },
          { role: 'Kepala gudang', name: HEADS[doc.site] },
        ]}
      >
        <PrintLayout.Table columns={columns} data={data} />
      </PrintLayout>
    </Modal>
  );
}

/** Stage "Persiapan": narrow down by warehouse and rack, then open a count sheet. */
function SheetPicker({ store, view, change, headingId }) {
  const ids = useId();
  const racks = SHEETS.filter((s) => s.site === view.gudang).flatMap((s) => s.racks);
  const list = SHEETS.filter((s) => (!view.gudang || s.site === view.gudang) && (!view.rak || s.racks.includes(view.rak)));
  return (
    <>
      <Card className="mb-4">
        <h2 id={headingId} tabIndex={-1} className="text-lg font-semibold outline-none">
          Pilih lembar hitung
        </h2>
        <p className={`mt-1 text-sm ${MUTED}`}>Pilih gudang dan rak yang akan dihitung, lalu buka lembarnya. Lembar yang sudah dimulai bisa dilanjutkan.</p>
        <Steps className="mt-5" current={0} items={STAGES.map((title) => ({ title }))} stepLabel={(n) => `Tahap ${n}`} responsive />
      </Card>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <div id={`${ids}-site`} className="mb-1 text-sm font-medium">
            Gudang
          </div>
          <Select
            aria-labelledby={`${ids}-site`}
            className="w-full"
            allowClear
            placeholder="Semua gudang"
            options={WAREHOUSES.map((w) => ({ value: w.key, label: w.title }))}
            value={view.gudang || undefined}
            onChange={(v) => change({ gudang: v, rak: '' })}
          />
        </div>
        <div className="w-full sm:w-48">
          <div id={`${ids}-rack`} className="mb-1 text-sm font-medium">
            Rak
          </div>
          <Select
            aria-labelledby={`${ids}-rack`}
            className="w-full"
            allowClear
            disabled={!view.gudang}
            placeholder={view.gudang ? 'Semua rak' : 'Pilih gudang dulu'}
            options={racks.sort().map((r) => ({ value: r, label: `Rak ${r}` }))}
            value={view.rak || undefined}
            onChange={(v) => change({ rak: v })}
          />
        </div>
        <span role="status" className={`text-sm sm:pb-2 ${MUTED}`}>
          {list.length} lembar
        </span>
      </div>

      {list.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Lembar hitung">
          {list.map((doc) => {
            const { rows, phase } = store[doc.number];
            const counted = rows.filter(isCounted).length;
            const early = isoDay(doc.day) > isoDay(NOW);
            const fresh = phase === 'count' && !counted;
            const tag = early ? { label: 'Terjadwal', color: 'default' } : fresh ? { label: 'Belum dimulai', color: 'default' } : PHASE_TAG[phase];
            const done = phase === 'submitted' || phase === 'posted';
            return (
              <li key={doc.number}>
                <Card className="h-full">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">
                      {doc.warehouse} · {doc.area}
                    </h3>
                    <Tag color={tag.color}>{tag.label}</Tag>
                  </div>
                  <p className={`mt-1 text-sm ${MUTED}`}>
                    {doc.number} · hitung {formatDate(doc.day)}
                  </p>
                  <p className={`text-sm ${MUTED}`}>Penghitung: {doc.counters.join(', ')}</p>
                  <Progress percent={Math.round((counted / rows.length) * 100)} size="small" className="mt-3" aria-label={`Progres ${doc.number}`} />
                  <p className="mt-1 mb-3 text-sm">
                    {counted} dari {rows.length} barang dihitung
                  </p>
                  <Button
                    type={done || early ? 'default' : 'primary'}
                    disabled={early}
                    disabledReason={early ? `Bisa dimulai pada ${formatDate(doc.day)}, setelah stok hari sebelumnya ditutup` : undefined}
                    onClick={() => change({ lembar: doc.number }, { push: true })}
                    aria-label={`${done ? 'Lihat hasil' : fresh ? 'Mulai hitung' : 'Lanjutkan'} ${doc.number}`}
                  >
                    {done ? 'Lihat hasil' : fresh ? 'Mulai hitung' : 'Lanjutkan'}
                  </Button>
                  {early && <p className={`mt-2 text-xs ${MUTED}`}>Bisa dimulai pada {formatDate(doc.day)}.</p>}
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <Card>
          <Empty description="Tidak ada lembar hitung untuk rak ini">
            <Button onClick={() => change({ gudang: '', rak: '' })}>Hapus filter</Button>
          </Empty>
        </Card>
      )}
    </>
  );
}

export default function Demo({ keadaan = 'normal' }) {
  const postedStart = keadaan === 'sudah diposting';
  const [view, change] = useUrlState(VIEW, VIEW_VALID);
  const [store, setStore] = useState(() => startStore(postedStart));
  // Preview only: "sudah diposting" opens the posted sheet at once
  const [opened, setOpened] = useState(postedStart ? FIRST_SHEET : '');
  const number = view.lembar || opened;
  const doc = SHEETS.find((s) => s.number === number);
  const headingId = useId();

  const keep = useCallback((key, sheet) => setStore((all) => ({ ...all, [key]: sheet })), []);
  const toList = () => {
    setOpened('');
    change({ lembar: '' }, { push: true });
  };

  // another sheet or the list opened: focus goes to its heading instead of falling to the page
  const before = useRef(number);
  useEffect(() => {
    if (before.current === number) return;
    before.current = number;
    document.getElementById(headingId)?.focus();
  }, [number, headingId]);

  if (doc) return <CountSheet key={number} doc={doc} start={store[number]} onKeep={keep} onList={toList} failSubmit={keadaan === 'gagal kirim'} headingId={headingId} />;
  return (
    <ConfigProvider locale={idID}>
      <Shell app={WH_APP} menu={WH_MENU} user={WH_USER} notifications={WH_NOTIFICATIONS} active="wh-opname" title="Stok opname" breadcrumb={[{ title: 'Gudang' }, { title: 'Stok opname' }]}>
        <SheetPicker store={store} view={view} change={change} headingId={headingId} />
      </Shell>
    </ConfigProvider>
  );
}

/** One count sheet, from counting to posting. onKeep(number, { rows, phase, at }) keeps it when the list is opened. */
function CountSheet({ doc, start, onKeep, onList, failSubmit, headingId }) {
  const [startRows] = useState(start.rows);
  const [rows, setRows] = useState(startRows);
  const [phase, setPhase] = useState(start.phase);
  const [printing, setPrinting] = useState(false);
  const [gridErrors, setGridErrors] = useState(() => new Map());
  const [saved, setSaved] = useState({ rows: startRows, at: start.at });
  const [filter, setFilter] = useState('all');
  const [scan, setScan] = useState('');
  const [scanError, setScanError] = useState(null);
  const [fillAsk, setFillAsk] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [focusReq, setFocusReq] = useState(null);
  const locked = phase === 'submitted' || phase === 'posted';
  const review = phase !== 'count';
  const ids = useId();
  const cancelId = `${ids}-cancel`;
  const fillCancelId = `${ids}-fill-cancel`;
  const stayId = `${ids}-stay`;
  const scanId = `${ids}-scan`;
  const scanMsgId = `${ids}-scan-msg`;
  const qtyId = (key) => qtyIdOf(ids, key);

  const pageRef = useRef(null);
  const gridRef = useRef(null);
  const resultRef = useRef(null);
  const blockersRef = useRef(null);
  const leaveTarget = useRef(null);
  const sendingRef = useRef(false);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  // no state updates or timers after the page is left
  const mounted = useRef(true);
  const timer = useRef(undefined);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const counted = rows.filter(isCounted).length;
  const todo = rows.length - counted;
  const variances = useMemo(() => rows.filter((r) => r.diff), [rows]);
  const surplus = variances.filter((r) => r.diff > 0).reduce((s, r) => s + r.value, 0);
  const shortage = variances.filter((r) => r.diff < 0).reduce((s, r) => s + r.value, 0);
  const net = surplus + shortage;

  // everything that keeps "Ajukan persetujuan" off, each with the cell to go to
  const blockers = useMemo(() => {
    if (phase !== 'review') return [];
    const list = rows.flatMap(rowProblems);
    const known = new Set(list.map((p) => p.key));
    // other problems the grid found (e.g. text in a number cell)
    gridErrors.forEach((_, key) => {
      if (known.has(key)) return;
      const [rowKey, column] = key.split(':');
      const row = rows.find((r) => r.key === rowKey);
      if (row) list.push({ key, rowKey, column, text: `${row.code} ${row.name}: ${String(COLUMN_TITLE[column] ?? column).toLowerCase()} belum benar` });
    });
    return list;
  }, [phase, rows, gridErrors]);
  const ready = phase === 'review' && blockers.length === 0;

  const view = useMemo(() => {
    if (filter === 'todo') return rows.filter((r) => !isCounted(r));
    if (filter === 'diff') return rows.filter((r) => r.diff);
    return rows;
  }, [rows, filter]);
  const filterOptions = review
    ? [
        { value: 'all', label: `Semua (${rows.length})` },
        { value: 'diff', label: `Berselisih (${variances.length})` },
      ]
    : [
        { value: 'all', label: `Semua (${rows.length})` },
        { value: 'todo', label: `Belum dihitung (${todo})` },
      ];

  const dirty = !locked && !sameRows(rows, saved.rows);

  const saveDraft = () => {
    const at = timeNow();
    setSaved({ rows, at });
    message.success(`Draf ${doc.number} disimpan pukul ${at}`);
  };
  const discard = () => {
    setRows(saved.rows);
    setGridErrors(new Map());
  };

  // the list shows where this sheet stands; edits not saved yet are kept too when the list opens
  useEffect(() => {
    onKeep(doc.number, { rows: saved.rows, phase, at: saved.at });
  }, [onKeep, doc.number, saved, phase]);
  const unsaved = useRef(null);
  unsaved.current = dirty ? { rows, phase } : null;
  useEffect(
    () => () => {
      if (unsaved.current) onKeep(doc.number, { ...unsaved.current, at: timeNow() });
    },
    [onKeep, doc.number]
  );

  // changes are saved by themselves a moment after the last edit
  useEffect(() => {
    if (!dirty) return undefined;
    const t = setTimeout(() => {
      if (mounted.current) setSaved({ rows, at: timeNow() });
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [rows, dirty]);

  // a line to focus once the filter shows it: the grid cell, or on a phone the card's field
  useEffect(() => {
    if (!focusReq) return;
    const { rowKey, column } = focusReq;
    setFocusReq(null);
    if (isPhone()) {
      const suffix = column === 'physical' ? '' : `-${column}`;
      const el = document.getElementById(`${qtyIdOf(ids, rowKey)}${suffix}`) ?? document.getElementById(qtyIdOf(ids, rowKey));
      el?.focus();
      el?.scrollIntoView?.({ block: 'center' });
      return;
    }
    const index = view.findIndex((r) => r.key === rowKey);
    if (index >= 0) gridRef.current?.focusCell(index, column);
  }, [focusReq, view, ids]);

  const goTo = (rowKey, column) => {
    if (!view.some((r) => r.key === rowKey)) setFilter('all');
    setFocusReq({ rowKey, column });
  };

  // after submitting, the buttons are gone: focus goes to the result instead of falling to the page
  useEffect(() => {
    if (phase !== 'submitted') return undefined;
    const frame = requestAnimationFrame(() => resultRef.current?.focus());
    resultRef.current?.focus();
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  // leaving with unsaved changes asks first: the frame's menu, breadcrumb, brand and user menu, and closing the tab
  const onNavigate = (target, e) => {
    // the list of sheets is part of this page: nothing gets lost, so it opens without asking
    if (target.key === 'sheets') {
      e.preventDefault();
      onList();
      return;
    }
    if (!dirty || target.current) return;
    e.preventDefault();
    leaveTarget.current = target;
    setLeaving(true);
  };
  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  const leave = (choice) => {
    setLeaving(false);
    const target = leaveTarget.current;
    leaveTarget.current = null;
    if (choice === 'stay') return;
    if (choice === 'save') saveDraft();
    else discard();
    // go on where the person was heading
    target?.go();
  };

  // edits from the grid come for the rows it shows (the filter may hide some)
  const change = (next, info) => {
    const byKey = new Map(next.map((r) => [r.key, r]));
    setRows((list) =>
      list.map((r) => {
        const n = byKey.get(r.key);
        return n ? withDiff(markCounter(r, n)) : r;
      })
    );
    setGridErrors((before) => {
      const map = new Map([...before].filter(([key]) => !byKey.has(key.split(':')[0])));
      info?.errors?.forEach((p, key) => {
        const [i, column] = key.split(':');
        const row = next[Number(i)];
        if (row) map.set(`${row.key}:${column}`, p);
      });
      return map;
    });
  };
  const patch = (key, values) => setRows((list) => list.map((r) => (r.key === key ? withDiff(markCounter(r, { ...r, ...values })) : r)));

  const onScan = () => {
    const code = scan.trim().toUpperCase();
    if (!code) return;
    const row = rows.find((r) => r.code.toUpperCase() === code);
    if (!row) {
      setScanError(`Kode ${code} tidak ada di lembar ${doc.number}`);
      return;
    }
    setScanError(null);
    setScan('');
    goTo(row.key, 'physical');
  };

  const fillBlanks = () => {
    const keys = new Set(rows.filter((r) => !isCounted(r)).map((r) => r.key));
    setFillAsk(false);
    if (!keys.size) return;
    setRows((list) => list.map((r) => (keys.has(r.key) ? withDiff({ ...r, physical: r.system, by: ASSUMED, assumed: true }) : r)));
    message.info({
      content: `${keys.size} barang dianggap cocok tanpa dihitung`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          if (lockedRef.current || !mounted.current) return;
          // only lines still untouched since go back to empty
          setRows((list) => list.map((r) => (keys.has(r.key) && r.assumed ? withDiff({ ...r, physical: null, by: null, assumed: false }) : r)));
          setPhase((p) => (p === 'review' ? 'count' : p));
          message.success('Isian dikembalikan: barang itu kosong lagi');
        },
      },
    });
  };

  const finishCount = () => {
    if (todo) return;
    setFilter('all');
    setPhase('review');
  };

  const askSubmit = () => {
    if (!ready) {
      blockersRef.current?.focus();
      return;
    }
    setSendError(null);
    setConfirming(true);
  };

  // simulated server: waits a moment; "gagal kirim" always fails
  const send = () =>
    new Promise((resolve, reject) => {
      timer.current = setTimeout(() => (failSubmit ? reject(new Error('offline')) : resolve()), 700);
    });

  const submit = async () => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError(null);
    try {
      await send();
      if (!mounted.current) return;
      setConfirming(false);
      setSaved({ rows, at: timeNow() });
      setPhase('submitted');
      message.success(`${doc.number} diajukan untuk disetujui`);
    } catch {
      if (mounted.current) setSendError('Server tidak menjawab, jadi lembar belum diajukan dan belum dikunci. Semua hitungan Anda masih ada; periksa koneksi lalu coba lagi.');
    } finally {
      sendingRef.current = false;
      if (mounted.current) setSending(false);
    }
  };

  const reasonTags = (v, r) => (
    <span className="flex flex-wrap gap-1">
      {v ? <Tag>{v}</Tag> : <Tag color="error">Belum diisi</Tag>}
      {r.recount ? <Tag color="processing">Dihitung ulang · {r.recount}</Tag> : isLarge(r) && <Tag color="warning">Perlu hitung ulang</Tag>}
    </span>
  );
  const varianceColumns = [
    { title: 'Kode', dataIndex: 'code', width: 100 },
    { title: 'Barang', dataIndex: 'name', width: 150 },
    {
      title: 'Selisih',
      dataIndex: 'diff',
      align: 'right',
      width: 110,
      render: (v, r) => (
        <span className={`inline-flex items-center gap-1 rounded px-1.5 font-semibold tabular-nums ${v > 0 ? 'bg-success/10 text-success-strong dark:text-success-light' : 'bg-danger/10 text-danger-strong dark:text-danger-light'}`}>
          {v > 0 ? <TrendingUpIcon className="size-3.5" aria-hidden="true" /> : <TrendingDownIcon className="size-3.5" aria-hidden="true" />}
          {signed(v)} {r.unit}
        </span>
      ),
    },
    { title: 'Nilai', dataIndex: 'value', align: 'right', width: 130, render: signedRupiah },
    { title: 'Alasan', dataIndex: 'reason', width: 200, render: reasonTags },
  ];

  const approvalItems = [
    { title: 'Penghitung', approver: { name: doc.counters[0], description: 'Staf gudang' }, status: locked ? 'approved' : 'pending', time: locked ? formatDate(doc.day) : undefined },
    { title: 'Kepala gudang', approver: { name: HEADS[doc.site] }, status: phase === 'posted' ? 'approved' : phase === 'submitted' ? 'pending' : 'waiting' },
    { title: 'Pengendali keuangan', approver: { name: 'Fitri Handayani', description: 'Menyetujui penyesuaian nilai' }, status: phase === 'posted' ? 'approved' : 'waiting' },
  ];

  const draftNote = locked ? null : dirty ? 'Ada perubahan, disimpan otomatis sebentar lagi' : saved.at ? `Draf disimpan pukul ${saved.at}` : 'Belum ada perubahan';
  const footerHint = phase === 'count' ? (todo ? `${todo} barang belum dihitung` : 'Semua barang sudah dihitung') : phase === 'review' && !ready ? `${blockers.length} isian perlu diperbaiki` : null;

  return (
    <ConfigProvider locale={idID}>
      <Shell
        app={WH_APP}
        menu={WH_MENU}
        user={WH_USER}
        notifications={WH_NOTIFICATIONS}
        active="wh-opname"
        onNavigate={onNavigate}
        title="Stok opname"
        breadcrumb={[{ title: 'Gudang' }, { key: 'sheets', title: 'Stok opname', href: '#/gudang/stok-opname' }, { title: doc.number }]}
      >
        <div ref={pageRef}>
          <Card className="mb-4">
            <div className="flex flex-wrap items-start gap-4">
              <div className="min-w-0 flex-1 basis-72">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id={headingId} tabIndex={-1} className="text-lg font-semibold outline-none">
                    {doc.warehouse} · {doc.area}
                  </h2>
                  <Tag color={PHASE_TAG[phase].color}>{PHASE_TAG[phase].label}</Tag>
                </div>
                <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                  {doc.number} · dibandingkan dengan stok per {cutoffOf(doc)} · penghitung {doc.counters.join(', ')}
                </p>
                {draftNote && (
                  <p role="status" className="mt-1 text-sm text-ink/75 dark:text-ink-dark/75">
                    {draftNote}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button icon={<ArrowLeftIcon />} onClick={onList}>
                  Pilih lembar lain
                </Button>
                <Button icon={<PrinterIcon />} onClick={() => setPrinting(true)}>
                  Cetak lembar hitung
                </Button>
              </div>
            </div>
            <Steps
              className="mt-5"
              current={PHASE_STEP[phase]}
              items={STAGES.map((title) => ({ title, ...(phase === 'posted' ? { status: 'finish' } : {}) }))}
              stepLabel={(n) => `Tahap ${n}`}
              responsive
            />
          </Card>

          {locked && (
            <div ref={resultRef} tabIndex={-1} className="mb-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {phase === 'posted' ? (
                <Alert
                  type="success"
                  showIcon
                  message={`Penyesuaian stok diposting · jurnal ${doc.journal}`}
                  description={`Stok ${doc.warehouse} sudah disesuaikan dengan hasil hitung. Selisih bersih ${signedRupiah(net)} dicatat di jurnal penyesuaian ${doc.journal}.`}
                />
              ) : (
                <Alert
                  type="info"
                  showIcon
                  message="Lembar hitung dikunci"
                  description="Status posting: belum diposting. Penyesuaian stok diposting otomatis setelah kepala gudang dan pengendali keuangan menyetujui; nomor jurnal penyesuaian muncul di sini."
                />
              )}
            </div>
          )}

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={<ClipboardListIcon />} color="primary" title="Sudah dihitung" value={counted} suffix={`/ ${rows.length}`} />
                <Progress percent={Math.round((counted / rows.length) * 100)} size="small" className="mt-3" aria-label="Progres penghitungan" />
              </Card>
            </Col>
            {review ? (
              <>
                <Col xs={24} sm={12} xl={6}>
                  <Card className="h-full">
                    <Statistic variant="tile" icon={<ScaleIcon />} color="warning" title="Barang berselisih" value={variances.length} />
                    <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">Akurasi {counted ? Math.round(((counted - variances.length) / counted) * 100) : 0}% dari yang sudah dihitung</p>
                  </Card>
                </Col>
                <Col xs={24} sm={12} xl={6}>
                  <Card className="h-full">
                    <Statistic variant="tile" icon={<TrendingUpIcon />} color="success" title="Selisih lebih" value={signedRupiah(surplus)} />
                  </Card>
                </Col>
                <Col xs={24} sm={12} xl={6}>
                  <Card className="h-full">
                    <Statistic variant="tile" icon={<TrendingDownIcon />} color="danger" title="Selisih kurang" value={rupiah(shortage)} />
                  </Card>
                </Col>
              </>
            ) : (
              <Col xs={24} sm={12} xl={18}>
                <Card className="h-full">
                  <Statistic variant="tile" icon={<ScaleIcon />} color="warning" title="Belum dihitung" value={todo} suffix="barang" />
                  <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/65">
                    Hitung buta: jumlah sistem, selisih, dan nilainya baru tampil di tahap Periksa selisih, setelah semua barang dihitung.
                  </p>
                </Card>
              </Col>
            )}
          </Row>

          <Card
            className="mb-4"
            title="Lembar hitung"
            extra={
              phase === 'count' && (
                <Button icon={<CopyCheckIcon />} disabled={!todo} disabledReason={todo ? undefined : 'Semua barang sudah dihitung'} onClick={() => setFillAsk(true)}>
                  Isi yang kosong = jumlah sistem
                </Button>
              )
            }
          >
            {!locked && (
              <div className="mb-3 flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1 basis-64">
                  <label htmlFor={scanId} className="mb-1 block text-sm font-medium">
                    Pindai / ketik kode barang
                  </label>
                  <Input
                    id={scanId}
                    size="large"
                    prefix={<ScanBarcodeIcon aria-hidden="true" />}
                    placeholder="mis. BRG-1036, lalu Enter"
                    value={scan}
                    status={scanError ? 'error' : undefined}
                    aria-describedby={scanMsgId}
                    autoComplete="off"
                    onChange={(e) => {
                      setScan(e.target.value);
                      if (scanError) setScanError(null);
                    }}
                    onPressEnter={onScan}
                  />
                  <p id={scanMsgId} role={scanError ? 'alert' : undefined} className={scanError ? 'mt-1 text-sm text-danger-strong dark:text-danger-light' : 'sr-only'}>
                    {scanError ?? 'Enter membawa ke Jumlah fisik barang itu'}
                  </p>
                </div>
                <Segmented aria-label="Tampilkan barang" options={filterOptions} value={filter} onChange={setFilter} />
              </div>
            )}

            <div aria-live="polite">
              {blockers.length > 0 && (
                <div ref={blockersRef} tabIndex={-1} className="mb-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <Alert
                    type="warning"
                    showIcon
                    role={null}
                    message={`Belum bisa diajukan: ${blockers.length} isian perlu diperbaiki`}
                    description={
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">
                        {blockers.map((b) => (
                          <li key={b.key}>
                            <Button type="link" size="small" className="h-auto p-0 text-left whitespace-normal" onClick={() => goTo(b.rowKey, b.column)}>
                              {b.text}
                            </Button>
                          </li>
                        ))}
                      </ul>
                    }
                  />
                </div>
              )}
            </div>

            <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
              {phase === 'count'
                ? 'Ketik jumlah fisik yang Anda hitung, atau salin satu kolom dari spreadsheet lalu klik sel Jumlah fisik pertama dan tekan Ctrl+V. Jumlah sistem sengaja tidak ditampilkan agar hitungan jujur.'
                : `Baris yang berselisih wajib diberi alasan. Selisih ${LARGE_QTY} atau lebih, atau senilai ${rupiah(LARGE_VALUE)} atau lebih, dihitung ulang oleh orang lain.`}
            </p>

            <div className="hidden md:block">
              <EditableGrid
                key={phase === 'count' ? 'count' : 'review'}
                ref={gridRef}
                columns={phase === 'count' ? COUNT_COLUMNS : REVIEW_COLUMNS}
                value={view}
                originalRows={startRows}
                onChange={change}
                allowAddRow={false}
                allowDeleteRow={false}
                showRowNumbers={false}
                rowLabel={(r) => r.code}
                readOnly={locked}
                height={420}
                size="small"
                aria-label={`Lembar hitung ${doc.number}`}
              />
            </div>
            <ul className="space-y-3 md:hidden" aria-label={`Lembar hitung ${doc.number}`}>
              {view.map((r) => (
                <CountCard key={r.key} row={r} phase={phase} locked={locked} inputId={qtyId(r.key)} onPatch={patch} />
              ))}
              {!view.length && <li className="py-6 text-center text-sm text-ink/65 dark:text-ink-dark/65">Tidak ada barang di tampilan ini</li>}
            </ul>
          </Card>

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} xl={15}>
              <Card title={review ? `Selisih (${variances.length})` : 'Selisih'} className="h-full">
                {review ? (
                  <Table
                    rowKey="key"
                    dataSource={variances}
                    columns={varianceColumns}
                    pagination={false}
                    scroll={{ x: 'max-content' }}
                    size="small"
                    locale={{ emptyText: 'Belum ada selisih' }}
                    summary={() => (
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={3}>
                          <span className="font-semibold">Selisih bersih</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={3} align="right">
                          <span className={`font-semibold tabular-nums ${net < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light'}`}>{signedRupiah(net)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={4} />
                      </Table.Summary.Row>
                    )}
                  />
                ) : (
                  <p className="text-sm text-ink/65 dark:text-ink-dark/65">Daftar selisih tampil di tahap Periksa selisih, setelah semua barang dihitung.</p>
                )}
              </Card>
            </Col>
            <Col xs={24} xl={9}>
              <Card title="Persetujuan" className="h-full">
                <ApprovalFlow items={approvalItems} />
              </Card>
            </Col>
          </Row>

          {!locked && (
            <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
              {review && (
                <span className="text-sm text-ink/65 dark:text-ink-dark/65">
                  Selisih bersih <strong className={`ml-1 text-base tabular-nums ${net < 0 ? 'text-danger-strong dark:text-danger-light' : 'text-ink dark:text-ink-dark'}`}>{signedRupiah(net)}</strong>
                </span>
              )}
              {footerHint && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{footerHint}</span>}
              <span className="ml-auto flex flex-wrap gap-2">
                {phase === 'review' && <Button onClick={() => setPhase('count')}>Kembali ke hitung</Button>}
                <Button icon={<SaveIcon />} onClick={() => saveDraft()}>
                  Simpan draf
                </Button>
                {phase === 'count' ? (
                  <Button type="primary" icon={<ClipboardCheckIcon />} disabled={!!todo} disabledReason={todo ? `${todo} barang belum dihitung` : undefined} onClick={finishCount}>
                    Selesai hitung, periksa selisih
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<SendIcon />}
                    disabled={!ready}
                    disabledReason={ready ? undefined : `Belum bisa diajukan: ${blockers.length} isian perlu diperbaiki, lihat daftar di atas lembar hitung`}
                    loading={sending}
                    onClick={askSubmit}
                  >
                    Ajukan persetujuan
                  </Button>
                )}
              </span>
            </div>
          )}
        </div>

        <PrintSheetModal doc={doc} rows={rows} open={printing} onClose={() => setPrinting(false)} />

        <Modal
          open={fillAsk}
          title={`Anggap ${todo} barang cocok?`}
          okText="Ya, anggap cocok"
          cancelText="Batal"
          cancelButtonProps={{ id: fillCancelId }}
          initialFocus={() => document.getElementById(fillCancelId)}
          onOk={fillBlanks}
          onCancel={() => setFillAsk(false)}
        >
          <p className="text-sm">
            {todo} barang akan dianggap cocok tanpa dihitung: jumlah fisiknya diisi sama dengan jumlah sistem dan ditandai &quot;{ASSUMED}&quot;. Pakai hanya bila barang itu memang sudah dipastikan, misalnya
            oleh kepala gudang. Setelahnya masih bisa diurungkan dari pesan yang muncul.
          </p>
        </Modal>

        <Modal
          open={confirming}
          title={`Ajukan ${doc.number} untuk disetujui?`}
          okText={sendError ? 'Coba lagi' : 'Ajukan'}
          cancelText="Batal"
          confirmLoading={sending}
          cancelButtonProps={{ id: cancelId, disabled: sending }}
          initialFocus={() => document.getElementById(cancelId)}
          maskClosable={!sending}
          keyboard={!sending}
          onOk={submit}
          onCancel={() => {
            if (sending) return;
            setConfirming(false);
            setSendError(null);
          }}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink/65 dark:text-ink-dark/65">Barang dihitung</dt>
            <dd className="font-medium">{rows.length} barang</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Berselisih</dt>
            <dd className="font-medium">{variances.length} barang</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Selisih lebih</dt>
            <dd className="font-medium tabular-nums">{signedRupiah(surplus)}</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Selisih kurang</dt>
            <dd className="font-medium tabular-nums">{rupiah(shortage)}</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Selisih bersih</dt>
            <dd className="font-medium tabular-nums">{signedRupiah(net)}</dd>
          </dl>
          <p className="mt-3 text-sm">Lembar akan dikunci dan tidak bisa diubah lagi selama menunggu persetujuan.</p>
          {sendError && <Alert type="error" showIcon className="mt-3" message="Pengajuan gagal" description={sendError} />}
        </Modal>

        <Modal
          open={leaving}
          title="Simpan perubahan sebelum pindah?"
          initialFocus={() => document.getElementById(stayId)}
          onCancel={() => leave('stay')}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button id={stayId} onClick={() => leave('stay')}>
                Kembali
              </Button>
              <Button danger onClick={() => leave('discard')}>
                Buang perubahan
              </Button>
              <Button type="primary" icon={<SaveIcon />} onClick={() => leave('save')}>
                Simpan draf
              </Button>
            </div>
          }
        >
          <p className="text-sm">Hitungan di lembar {doc.number} belum disimpan. Simpan sebagai draf agar bisa dilanjutkan nanti, atau buang perubahannya.</p>
        </Modal>
      </Shell>
    </ConfigProvider>
  );
}
