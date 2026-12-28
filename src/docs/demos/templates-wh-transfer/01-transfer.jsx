/**
 * title: Transfer antar gudang
 * title.en: Warehouse transfer
 * description: Halaman transfer barang siap salin: kepala dokumen dengan status dan tahapan (Steps: draf, diajukan, disetujui, dalam perjalanan, diterima) beserta tombol langkah berikutnya, yang diulang di bawah daftar barang. Form gudang asal dan tujuan (tujuan tidak boleh sama dengan asal), tanggal kirim, kendaraan dan sopir, lalu daftar barang di EditableGrid dengan kolom Kode, Qty kirim, dan Tersedia paling kiri: kode dipilih dari stok gudang asal, kode yang sama tidak boleh dua kali, dan qty melebihi stok tersedia ditandai merah. Mengajukan dengan isian salah menampilkan ringkasan error di atas form dengan tautan ke isian atau sel, dan stok dicek ulang dari daftar barang (juga setelah gudang asal diganti). Persetujuan datang dari kepala gudang tujuan, bukan dari pengaju. "Kirim barang" dan "Konfirmasi diterima" meminta konfirmasi yang menyebut perubahan stok; tombol memuat selama diproses, dan bila gagal ada pesan dengan "Coba lagi" tanpa kehilangan isian. Saat diterima, tiap barang punya Qty diterima, dan selisih wajib diberi alasan. Transfer bisa dibatalkan sampai sebelum diterima lewat ReasonModal. Perubahan yang belum disimpan ditandai, dan pindah halaman menawarkan Simpan draf / Buang / Kembali. Di kanan ada ringkasan dan riwayat (Timeline); di bawah, pratinjau surat jalan PrintLayout A5 mendatar yang ikut berubah dan bisa langsung dicetak.
 * description.en: A ready-to-copy goods transfer page: a document header with status and stages (Steps: draft, submitted, approved, in transit, received) and the next-step button, repeated under the item list. A Form for source and destination warehouse (the destination cannot be the source), ship date, vehicle and driver, then the items in an EditableGrid with Code, Quantity and Available leftmost: the code is picked from the source warehouse stock, a code cannot appear twice, and a quantity above the available stock is marked red. Submitting with wrong input shows an error summary above the form with links to the field or cell, and stock is checked again from the item list (also after the source warehouse changes). Approval comes from the destination warehouse head, not from the person who submitted. "Ship goods" and "Confirm received" ask first and name the stock change; the button loads while it runs, and a failure shows a message with "Try again" and keeps every input. On receipt each item has a Received quantity, and a difference needs a reason. The transfer can be cancelled until it is received through a ReasonModal. Unsaved changes are marked, and leaving the page offers Save draft / Discard / Go back. On the right a summary and history (Timeline); below, an A5 landscape PrintLayout delivery note preview that follows the form and prints right away.
 * iframe: 1500
 * control: keadaan = normal* | gagal simpan
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ArrowRightIcon,
  BanIcon,
  Button,
  Card,
  Col,
  ConfigProvider,
  DatePicker,
  Descriptions,
  EditableGrid,
  Form,
  Input,
  Modal,
  PackageCheckIcon,
  PrintLayout,
  ReasonModal,
  Row,
  SaveIcon,
  Select,
  SendIcon,
  Steps,
  Tag,
  Timeline,
  TruckIcon,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { WH_APP, WH_MENU, WH_NOTIFICATIONS, WH_USER } from '../templates-wh-shared/_menu.jsx';
import { DAY_MS, ITEMS, NOW, WAREHOUSES, formatDate, qty, warehouseName } from '../templates-wh-shared/_data.js';

const NUMBER = 'TRF-2026-0087';
const FORM_NAME = 'trf';
const TODAY = new Date(NOW).toISOString().slice(0, 10);
const REQUESTER = 'Dimas Wicaksono';
const APPROVER = 'Lina Marlina';
// the stages in order; a cancelled transfer stays on the stage where it stopped
const STAGES = [
  { key: 'draft', title: 'Draf' },
  { key: 'submitted', title: 'Diajukan' },
  { key: 'approved', title: 'Disetujui' },
  { key: 'transit', title: 'Dalam perjalanan' },
  { key: 'received', title: 'Diterima' },
];
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  submitted: { label: 'Menunggu persetujuan', color: 'processing' },
  approved: { label: 'Disetujui', color: 'processing' },
  transit: { label: 'Dalam perjalanan', color: 'warning' },
  received: { label: 'Diterima', color: 'success' },
  cancelled: { label: 'Dibatalkan', color: 'error' },
};
const WAITING = { draft: 'diajukan', submitted: `persetujuan ${APPROVER} (kepala gudang tujuan)`, approved: 'barang dikirim', transit: 'barang diterima' };
const CANCELLABLE = ['draft', 'submitted', 'approved', 'transit'];
const DIFF_REASONS = ['Rusak', 'Kurang', 'Lebih'];
const CANCEL_REASONS = ['Permintaan dibatalkan cabang', 'Stok dipakai untuk pesanan lain', 'Kendaraan tidak tersedia', 'Salah gudang tujuan'];
const WAREHOUSE_OPTIONS = WAREHOUSES.map((w) => ({ label: w.title, value: w.key }));
const byCode = new Map(ITEMS.map((i) => [i.code, i]));
const FOCUSABLE = 'input:not([type=hidden]):not([disabled]),button:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const COMPANY = {
  name: 'PT Contoh Sejahtera',
  address: 'Jl. Industri Raya No. 12, Bekasi 17530',
  contact: 'Telp. (021) 555 0123 · gudang@contoh.example',
  logo: (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#1e3a8a" />
      <path d="M12 20 24 13l12 7v15H12Z" fill="#93c5fd" />
      <path d="M19 35v-8h10v8" fill="#1e3a8a" />
    </svg>
  ),
};
const PRINT_LOCALE = { print: 'Cetak surat jalan', pageText: (p, n) => ['Halaman ', p, ' dari ', n], hint: 'Yang dicetak hanya surat jalan ini.', signedBy: 'Nama', date: 'Tanggal' };

/** Fills name, unit and the stock available at the source warehouse from the item code. */
const fillLine = (line, source) => {
  const item = byCode.get(line.code);
  const atSource = item && item.warehouse === source;
  return { ...line, name: item?.name ?? null, unit: item?.unit ?? null, available: atSource ? item.available : item ? 0 : null };
};

const FIRST_HEADER = { source: 'GP', destination: 'JKT', shipDate: TODAY, vehicle: 'B 9512 KQA', driver: 'Yusuf Hidayat', note: 'Untuk stok promosi akhir tahun cabang Jakarta.' };
const FIRST_LINES = ['BRG-1002', 'BRG-1004', 'BRG-1009', 'BRG-1016'].map((code, i) => fillLine({ key: `l${i}`, code, qty: [20, 40, 12, 30][i], note: i === 1 ? '2 koli' : null }, 'GP'));

const isBlank = (v) => v == null || String(v).trim() === '';
const isUsed = (l) => !isBlank(l.code) || !isBlank(l.qty) || !isBlank(l.note);
const timeNow = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const sameHeader = (a, b) => Object.keys(FIRST_HEADER).every((k) => (a[k] ?? '') === (b[k] ?? ''));
const sameLines = (a, b) => a.length === b.length && a.every((l, i) => ['code', 'qty', 'note'].every((k) => (l[k] ?? null) === (b[i][k] ?? null)));

/** What is wrong in the transfer data, with the field to go to (same texts as the Form rules). */
const headerProblems = (h) => {
  const list = [];
  if (!h.source) list.push({ key: 'source', field: 'source', text: 'Pilih gudang asal' });
  if (!h.destination) list.push({ key: 'destination', field: 'destination', text: 'Pilih gudang tujuan' });
  else if (h.destination === h.source) list.push({ key: 'destination', field: 'destination', text: 'Gudang tujuan harus berbeda dari gudang asal' });
  if (!h.shipDate) list.push({ key: 'shipDate', field: 'shipDate', text: 'Isi tanggal kirim' });
  if (isBlank(h.vehicle)) list.push({ key: 'vehicle', field: 'vehicle', text: 'Isi nomor kendaraan' });
  if (isBlank(h.driver)) list.push({ key: 'driver', field: 'driver', text: 'Isi nama sopir' });
  return list;
};

/**
 * What is wrong in the item lines, worked out from the lines themselves (not from the grid's last check), so a
 * source warehouse changed after the quantities were typed is caught too. Each problem names the cell to go to.
 */
const lineProblems = (lines, source) => {
  const list = [];
  const firstRow = new Map();
  lines.forEach((l, r) => {
    if (!isUsed(l)) return;
    const name = l.code || `Baris ${r + 1}`;
    if (isBlank(l.code)) list.push({ key: `${r}:code`, row: r, column: 'code', text: `Baris ${r + 1}: kode barang belum dipilih` });
    else if (firstRow.has(l.code)) list.push({ key: `${r}:code`, row: r, column: 'code', text: `${l.code}: kode sudah ada di baris ${firstRow.get(l.code) + 1}; gabungkan jadi satu baris` });
    else if (!l.available) list.push({ key: `${r}:code`, row: r, column: 'code', text: `${l.code}: tidak ada stok di ${warehouseName(source)}` });
    if (!isBlank(l.code) && !firstRow.has(l.code)) firstRow.set(l.code, r);
    const n = Number(l.qty);
    if (isBlank(l.qty) || !(n >= 1)) list.push({ key: `${r}:qty`, row: r, column: 'qty', text: `${name}: qty kirim belum diisi` });
    else if (l.available && n > l.available) list.push({ key: `${r}:qty`, row: r, column: 'qty', text: `${name}: qty kirim ${qty(n)} melebihi stok tersedia (${qty(l.available)})` });
  });
  if (!lines.some((l) => !isBlank(l.code))) list.push({ key: 'none', row: 0, column: 'code', text: 'Tambahkan minimal satu barang' });
  return list;
};

/** What stops the receipt from being confirmed: a received quantity missing, or a difference without a reason. */
const receiveProblems = (lines) =>
  lines.flatMap((l, r) => {
    if (isBlank(l.code)) return [];
    if (isBlank(l.received)) return [{ key: `${r}:received`, row: r, column: 'received', text: `${l.code}: qty diterima belum diisi` }];
    if (Number(l.received) !== Number(l.qty) && !l.diffReason) return [{ key: `${r}:diffReason`, row: r, column: 'diffReason', text: `${l.code}: alasan selisih belum dipilih` }];
    return [];
  });

export default function Demo({ keadaan = 'normal' }) {
  const failSaving = keadaan === 'gagal simpan';
  const [form] = Form.useForm();
  const [header, setHeader] = useState(FIRST_HEADER);
  const [lines, setLines] = useState(FIRST_LINES);
  const [saved, setSaved] = useState({ header: FIRST_HEADER, lines: FIRST_LINES, at: null });
  const [stage, setStage] = useState('draft');
  const [cancelled, setCancelled] = useState(null);
  const [history, setHistory] = useState([{ color: 'gray', children: `Dibuat oleh ${REQUESTER} · ${formatDate(NOW - DAY_MS)}` }]);
  // which check failed last ('submit' | 'receive'); its summary stays until everything in it is fixed
  const [attempt, setAttempt] = useState(null);
  const [summaryFocus, setSummaryFocus] = useState(0);
  const [busy, setBusy] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [confirmError, setConfirmError] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const ids = useId();
  const backId = `${ids}-back`;
  const stayId = `${ids}-stay`;
  const summaryTitleId = `${ids}-summary`;
  const pageRef = useRef(null);
  const gridRef = useRef(null);
  const summaryRef = useRef(null);
  const bannerRef = useRef(null);
  const leaveTarget = useRef(null);
  const busyRef = useRef(false);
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

  const draft = stage === 'draft';
  const receiving = stage === 'transit';
  const showReceived = stage === 'transit' || stage === 'received' || (stage === 'cancelled' && cancelled?.from === 'transit');
  const stageIndex = STAGES.findIndex((s) => s.key === (stage === 'cancelled' ? cancelled?.from : stage));

  const filled = lines.filter((l) => !isBlank(l.code));
  const totalQty = filled.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const receivedTotal = filled.reduce((s, l) => s + (Number(l.received) || 0), 0);
  const diffs = filled.filter((l) => !isBlank(l.received) && Number(l.received) !== Number(l.qty));
  const source = warehouseName(header.source);
  const destination = header.destination ? warehouseName(header.destination) : '-';

  const problems = useMemo(() => {
    if (attempt === 'submit') return [...headerProblems(header), ...lineProblems(lines, header.source)];
    if (attempt === 'receive') return receiveProblems(lines);
    return [];
  }, [attempt, header, lines]);
  const dirty = draft && (!sameHeader(header, saved.header) || !sameLines(lines, saved.lines));

  // after a failed check focus moves to the summary, so it is read out and its links come next
  useEffect(() => {
    if (summaryFocus) summaryRef.current?.focus();
  }, [summaryFocus]);

  // after a step the buttons change: focus goes to the line that says what happened and what comes next
  const firstStage = useRef(true);
  useEffect(() => {
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    bannerRef.current?.focus();
  }, [stage]);

  // leaving with unsaved changes asks first: the frame's menu, breadcrumb, brand and user menu, and closing the tab
  const onNavigate = (target, e) => {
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

  const codeOptions = useMemo(() => ITEMS.filter((i) => i.warehouse === header.source && i.available > 0).map((i) => ({ label: i.code, value: i.code })), [header.source]);
  // Code, quantity and available come first, so a phone shows what is sent and what is in stock side by side
  const columns = [
    {
      key: 'code',
      title: 'Kode',
      type: 'select',
      width: 120,
      options: codeOptions,
      required: true,
      readOnly: !draft,
      validate: (v) => (lines.filter((l) => l.code === v).length > 1 ? 'Kode sudah ada di baris lain' : null),
    },
    {
      key: 'qty',
      title: 'Qty kirim',
      type: 'number',
      width: 100,
      required: true,
      min: 1,
      precision: 0,
      readOnly: !draft,
      summary: 'sum',
      validate: (v, row) => (row?.available != null && v > row.available ? `Melebihi stok tersedia (${qty(row.available)})` : null),
    },
    ...(showReceived
      ? [
          {
            key: 'received',
            title: 'Qty diterima',
            type: 'number',
            width: 110,
            min: 0,
            precision: 0,
            required: (row) => !isBlank(row.code),
            readOnly: !receiving,
            summary: 'sum',
            cellStatus: (v, row) => (isBlank(v) ? null : Number(v) === Number(row.qty) ? 'success' : 'warning'),
          },
          {
            key: 'diffReason',
            title: 'Alasan selisih',
            type: 'select',
            width: 140,
            options: DIFF_REASONS,
            readOnly: !receiving,
            required: (row) => (!isBlank(row.received) && Number(row.received) !== Number(row.qty) ? 'Qty diterima berbeda dari qty kirim: pilih alasannya' : false),
          },
        ]
      : []),
    { key: 'available', title: 'Tersedia', type: 'number', width: 90, readOnly: true },
    { key: 'name', title: 'Nama barang', width: 170, readOnly: true },
    { key: 'unit', title: 'Sat.', width: 70, readOnly: true },
    { key: 'note', title: 'Keterangan', width: 180, readOnly: !draft },
  ];

  const changeHeader = (_, all) => {
    setHeader(all);
    if (all.source !== header.source) setLines((list) => list.map((l) => fillLine(l, all.source)));
  };
  const log = (color, text) => setHistory((h) => [...h, { color, children: `${text} · ${formatDate(NOW)}, ${timeNow()}` }]);

  // simulated server: waits a moment; "gagal simpan" always fails
  const send = (failText) =>
    new Promise((resolve, reject) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => (failSaving ? reject(new Error(failText)) : resolve()), 600);
    });

  const goTo = (p) => {
    if (p.field) {
      const el = document.getElementById(`${FORM_NAME}_${p.field}`);
      const target = el?.matches(FOCUSABLE) ? el : (el?.querySelector(FOCUSABLE) ?? el);
      target?.focus();
      target?.scrollIntoView?.({ block: 'center' });
    } else if (!gridRef.current?.focusCell(p.row, p.column)) {
      gridRef.current?.focus();
    }
  };

  const saveDraft = () => {
    const at = timeNow();
    setSaved({ header, lines, at });
    log('gray', `Draf disimpan oleh ${REQUESTER}`);
    message.success(`Draf ${NUMBER} disimpan pukul ${at}`);
  };
  const discard = () => {
    setHeader(saved.header);
    setLines(saved.lines);
    form.setFieldsValue(saved.header);
  };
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

  const submit = async () => {
    if (busyRef.current) return;
    // checked from the current header and lines, so nothing stale from the grid decides
    const found = [...headerProblems(header), ...lineProblems(lines, header.source)];
    // the Form marks its own fields too
    form.validateFields().catch(() => {});
    if (found.length) {
      setAttempt('submit');
      setSummaryFocus((n) => n + 1);
      return;
    }
    setAttempt(null);
    setSubmitError(null);
    busyRef.current = true;
    setBusy('submit');
    try {
      await send('offline');
      if (!mounted.current) return;
      setSaved({ header, lines, at: saved.at });
      setStage('submitted');
      log('blue', `Diajukan oleh ${REQUESTER}, menunggu persetujuan ${APPROVER}`);
      message.success(`${NUMBER} diajukan ke ${APPROVER}`);
    } catch {
      if (mounted.current) setSubmitError('Server tidak menjawab, jadi transfer belum diajukan. Semua isian masih ada; periksa koneksi lalu coba lagi.');
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(null);
    }
  };

  const approve = () => {
    setStage('approved');
    log('blue', `Disetujui ${APPROVER} (kepala gudang tujuan)`);
    message.success(`${NUMBER} disetujui, siap dikirim`);
  };

  const askShip = () => {
    setConfirmError(null);
    setConfirm('ship');
  };
  const askReceive = () => {
    const found = receiveProblems(lines);
    if (found.length) {
      setAttempt('receive');
      setSummaryFocus((n) => n + 1);
      return;
    }
    setAttempt(null);
    setConfirmError(null);
    setConfirm('receive');
  };

  const runConfirmed = async () => {
    if (busyRef.current || !confirm) return;
    const step = confirm;
    busyRef.current = true;
    setBusy(step);
    setConfirmError(null);
    try {
      await send('offline');
      if (!mounted.current) return;
      setConfirm(null);
      if (step === 'ship') {
        // the receiver starts from what was sent and changes only what differs
        setLines((list) => list.map((l) => (isBlank(l.code) ? l : { ...l, received: l.qty, diffReason: null })));
        setStage('transit');
        log('orange', `Dikirim dengan ${header.vehicle}, sopir ${header.driver}; stok ${source} berkurang ${qty(totalQty)} unit`);
        message.success(`Barang dalam perjalanan; stok ${source} berkurang ${qty(totalQty)} unit`);
      } else {
        setStage('received');
        log('green', diffs.length ? `Diterima di ${destination}, ${diffs.length} selisih` : `Diterima lengkap di ${destination}`);
        message.success(`Barang diterima; stok ${destination} bertambah ${qty(receivedTotal)} unit`);
      }
    } catch {
      if (mounted.current) setConfirmError(step === 'ship' ? 'Server tidak menjawab, jadi stok belum berubah dan barang belum tercatat dikirim. Coba lagi.' : 'Server tidak menjawab, jadi penerimaan belum tercatat. Isian qty diterima masih ada; coba lagi.');
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(null);
    }
  };

  // what cancelling does to the stock, by the stage it stops at
  const cancelEffect = (from) =>
    from === 'transit' ? `Barang kembali ke ${source}; stok bertambah lagi ${qty(totalQty)} unit.` : from === 'draft' ? 'Stok tidak berubah.' : `Stok ${source} yang disiapkan untuk transfer ini dilepas lagi.`;
  const cancelTransfer = (reason) =>
    send('Server tidak menjawab, jadi transfer belum dibatalkan. Alasan Anda masih ada; coba lagi.').then(() => {
      if (!mounted.current) return;
      const from = stage;
      setCancelled({ from, reason });
      setCancelOpen(false);
      setAttempt(null);
      setStage('cancelled');
      log('red', `Dibatalkan oleh ${REQUESTER}: ${reason}. ${cancelEffect(from)}`);
      message.success(`${NUMBER} dibatalkan`);
    });

  // the same step buttons sit above the form and again under the item list
  const primary = {
    draft: { text: 'Ajukan transfer', icon: <SendIcon />, onClick: submit, loading: busy === 'submit' },
    approved: { text: 'Kirim barang', icon: <TruckIcon />, onClick: askShip },
    transit: { text: 'Konfirmasi diterima', icon: <PackageCheckIcon />, onClick: askReceive },
  }[stage];
  const actionButtons = (
    <>
      {CANCELLABLE.includes(stage) && (
        <Button danger icon={<BanIcon />} disabled={!!busy} onClick={() => setCancelOpen(true)}>
          Batalkan transfer
        </Button>
      )}
      {draft && (
        <Button icon={<SaveIcon />} disabled={!!busy} onClick={saveDraft}>
          Simpan draf
        </Button>
      )}
      {primary && (
        <Button type="primary" icon={primary.icon} loading={primary.loading} onClick={primary.onClick}>
          {primary.text}
        </Button>
      )}
    </>
  );

  const banner = {
    submitted: (
      <Alert
        type="info"
        showIcon
        message={`Menunggu persetujuan ${APPROVER} (kepala gudang tujuan)`}
        description="Transfer disetujui oleh kepala gudang tujuan, bukan oleh pengaju. Tombol di kanan hanya untuk mencoba alur ini."
        action={
          <Button size="small" onClick={approve}>
            Simulasi: {APPROVER} menyetujui
          </Button>
        }
      />
    ),
    approved: <Alert type="info" showIcon message="Disetujui, siap dikirim" description={`Siapkan barang lalu klik Kirim barang. Stok ${source} baru berkurang saat barang dikirim.`} />,
    transit: <Alert type="warning" showIcon message="Barang dalam perjalanan" description="Saat barang tiba, periksa tiap barang dan isi Qty diterima. Jika berbeda dari qty kirim, pilih alasan selisihnya." />,
    received: (
      <Alert
        type="success"
        showIcon
        message="Transfer selesai"
        description={`Stok ${filled.length} barang sudah dipindahkan ke ${destination}${diffs.length ? `, dengan ${diffs.length} baris selisih (${diffs.map((l) => `${l.code}: ${l.diffReason?.toLowerCase()}`).join(', ')})` : ''}.`}
      />
    ),
    cancelled: cancelled && <Alert type="error" showIcon message="Transfer dibatalkan" description={`Alasan: ${cancelled.reason}. ${cancelEffect(cancelled.from)}`} />,
  }[stage];

  const printLines = filled.map((l, i) => ({ key: l.key, no: i + 1, code: l.code, item: l.name ?? '-', qty: l.qty ?? 0, unit: l.unit ?? '', note: l.note ?? '' }));
  const printColumns = [
    { key: 'no', title: 'No', align: 'center', width: '6%' },
    { key: 'code', title: 'Kode', width: '16%' },
    { key: 'item', title: 'Barang' },
    { key: 'qty', title: 'Qty', align: 'right', width: '14%', render: (v, row) => `${qty(v)} ${row.unit}` },
    { key: 'note', title: 'Keterangan', width: '24%' },
  ];

  return (
    <ConfigProvider locale={idID}>
      <Shell
        app={WH_APP}
        menu={WH_MENU}
        user={WH_USER}
        notifications={WH_NOTIFICATIONS}
        active="wh-transfer"
        onNavigate={onNavigate}
        title="Transfer gudang"
        breadcrumb={[{ title: 'Gudang', href: '#' }, { title: 'Transfer gudang', href: '#' }, { title: NUMBER }]}
      >
        <div ref={pageRef}>
          <Card className="mb-4">
            <div className="flex flex-wrap items-start gap-4">
              <div className="min-w-0 flex-1 basis-72">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                    {source}
                    <ArrowRightIcon className="size-4 text-ink/65 dark:text-ink-dark/65" aria-label="ke" />
                    {destination}
                  </h2>
                  <Tag color={STATUS[stage].color}>{STATUS[stage].label}</Tag>
                </div>
                <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                  {NUMBER} · dibuat {REQUESTER} · {formatDate(NOW - DAY_MS)}
                </p>
                {draft && (
                  <p role="status" className="mt-1 text-sm text-ink/75 dark:text-ink-dark/75">
                    {dirty ? 'Ada perubahan yang belum disimpan' : saved.at ? `Draf disimpan pukul ${saved.at}` : 'Belum ada perubahan'}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">{actionButtons}</div>
            </div>
            <Steps
              className="mt-5"
              current={stageIndex}
              status={stage === 'cancelled' ? 'error' : stage === 'received' ? 'finish' : 'process'}
              items={STAGES.map(({ title }) => ({ title }))}
              stepLabel={(n) => `Tahap ${n}`}
              responsive
            />
          </Card>

          {banner && (
            <div ref={bannerRef} tabIndex={-1} className="mb-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {banner}
            </div>
          )}

          {submitError && (
            <Alert
              type="error"
              showIcon
              className="mb-4"
              message="Pengajuan gagal"
              description={submitError}
              action={
                <Button size="small" loading={busy === 'submit'} onClick={submit}>
                  Coba lagi
                </Button>
              }
            />
          )}

          {problems.length > 0 && (
            <div ref={summaryRef} tabIndex={-1} role="group" aria-labelledby={summaryTitleId} className="mb-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Alert
                type="error"
                showIcon
                role={null}
                message={
                  <span id={summaryTitleId}>
                    {attempt === 'receive' ? `Penerimaan belum bisa dikonfirmasi: ${problems.length} hal perlu dibereskan` : `Transfer belum bisa diajukan: ${problems.length} isian perlu diperbaiki`}
                  </span>
                }
                description={
                  <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {problems.map((p) => (
                      <li key={p.key}>
                        <Button type="link" size="small" className="h-auto p-0 text-left whitespace-normal" onClick={() => goTo(p)}>
                          {p.text}
                        </Button>
                      </li>
                    ))}
                  </ul>
                }
              />
            </div>
          )}

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} xl={16}>
              <Card title="Informasi transfer" className="mb-4">
                {/* one summary above covers both these fields and the item lines, so the Form's own summary is off */}
                <Form form={form} name={FORM_NAME} layout="vertical" requiredMark errorSummary={false} initialValues={FIRST_HEADER} onValuesChange={changeHeader} disabled={!draft}>
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item name="source" label="Gudang asal" rules={[{ required: true, message: 'Pilih gudang asal' }]}>
                        <Select options={WAREHOUSE_OPTIONS} placeholder="Pilih gudang asal" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="destination"
                        label="Gudang tujuan"
                        rules={[
                          { required: true, message: 'Pilih gudang tujuan' },
                          { validator: (_, v) => (v && v === form.getFieldsValue().source ? Promise.reject(new Error('Gudang tujuan harus berbeda dari gudang asal')) : Promise.resolve()) },
                        ]}
                      >
                        <Select options={WAREHOUSE_OPTIONS} placeholder="Pilih gudang tujuan" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="shipDate" label="Tanggal kirim" rules={[{ required: true, message: 'Isi tanggal kirim' }]}>
                        <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="vehicle" label="No. kendaraan" rules={[{ required: true, whitespace: true, message: 'Isi nomor kendaraan' }]}>
                        <Input placeholder="mis. B 1234 XYZ" maxLength={12} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="driver" label="Sopir" rules={[{ required: true, whitespace: true, message: 'Isi nama sopir' }]}>
                        <Input placeholder="Nama sopir" />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="note" label="Catatan" className="mb-0">
                        <Input.TextArea rows={2} maxLength={300} showCount placeholder="Tujuan transfer, instruksi bongkar muat" />
                      </Form.Item>
                    </Col>
                  </Row>
                </Form>
              </Card>

              <Card title="Barang">
                <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
                  {receiving
                    ? 'Isi Qty diterima sesuai barang yang tiba. Jika berbeda dari qty kirim, pilih alasan selisih: rusak, kurang, atau lebih.'
                    : `Pilih kode dari stok ${source}; nama dan stok tersedia terisi sendiri. Satu kode cukup satu baris. Daftar kode juga bisa ditempel dari spreadsheet.`}
                </p>
                <EditableGrid
                  ref={gridRef}
                  columns={columns}
                  value={lines}
                  onChange={(rows) => setLines(rows.map((l) => fillLine(l, header.source)))}
                  readOnly={!draft && !receiving}
                  allowAddRow={draft}
                  allowDeleteRow={draft}
                  rowLabel={(row, i) => row.code || `Baris ${i + 1}`}
                  height={260}
                  size="small"
                  aria-label={`Barang ${NUMBER}`}
                />
                {primary && (
                  <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
                    {actionButtons}
                  </div>
                )}
              </Card>
            </Col>

            <Col xs={24} xl={8}>
              <Card title="Ringkasan" className="mb-4">
                <Descriptions
                  column={1}
                  size="small"
                  items={[
                    { label: 'Asal', children: source },
                    { label: 'Tujuan', children: destination },
                    { label: 'Tanggal kirim', children: header.shipDate ? formatDate(header.shipDate) : '-' },
                    { label: 'Jumlah barang', children: `${filled.length} baris · ${qty(totalQty)} unit` },
                    ...(showReceived ? [{ label: 'Diterima', children: `${qty(receivedTotal)} unit${diffs.length ? ` · ${diffs.length} selisih` : ''}` }] : []),
                    { label: 'Kendaraan', children: header.vehicle || '-' },
                  ]}
                />
              </Card>
              <Card title="Riwayat">
                <Timeline items={history} pending={WAITING[stage] ? `Menunggu: ${WAITING[stage]}` : undefined} />
              </Card>
            </Col>
          </Row>

          <Card title="Pratinjau surat jalan">
            <div className="overflow-x-auto">
              <PrintLayout
                size="A5"
                orientation="landscape"
                margin="10mm"
                company={COMPANY}
                title="SURAT JALAN"
                number={NUMBER.replace('TRF', 'SJ')}
                meta={[
                  { label: 'Tanggal', value: header.shipDate ? formatDate(header.shipDate) : '-' },
                  { label: 'Ref. transfer', value: NUMBER },
                  { label: 'Kendaraan', value: header.vehicle || '-' },
                ]}
                signatures={[
                  { role: 'Pengirim', name: REQUESTER, title: source },
                  { role: 'Sopir', name: header.driver || '' },
                  { role: 'Penerima', title: header.destination ? destination : '' },
                ]}
                locale={PRINT_LOCALE}
              >
                <div className="mb-3 grid gap-1 sm:grid-cols-2">
                  <div>
                    <span className="text-neutral-600">Dari: </span>
                    <span className="font-medium">{source}</span>
                    <div className="text-neutral-600">{WAREHOUSES.find((w) => w.key === header.source)?.address}</div>
                  </div>
                  <div>
                    <span className="text-neutral-600">Tujuan: </span>
                    <span className="font-medium">{destination}</span>
                    <div className="text-neutral-600">{WAREHOUSES.find((w) => w.key === header.destination)?.address}</div>
                  </div>
                </div>
                <PrintLayout.Table columns={printColumns} data={printLines} summary={[{ label: 'Total qty', value: qty(totalQty) }]} />
                {header.note && <p className="mt-3 text-neutral-600">Catatan: {header.note}</p>}
              </PrintLayout>
            </div>
          </Card>
        </div>

        <Modal
          open={!!confirm}
          title={confirm === 'ship' ? `Kirim barang ${NUMBER}?` : `Konfirmasi ${NUMBER} diterima?`}
          okText={confirmError ? 'Coba lagi' : confirm === 'ship' ? 'Kirim barang' : 'Konfirmasi diterima'}
          cancelText="Kembali"
          confirmLoading={busy === confirm && !!confirm}
          cancelButtonProps={{ id: backId, disabled: !!busy }}
          initialFocus={() => document.getElementById(backId)}
          maskClosable={!busy}
          keyboard={!busy}
          onOk={runConfirmed}
          onCancel={() => {
            if (busy) return;
            setConfirm(null);
            setConfirmError(null);
          }}
        >
          {confirm === 'ship' ? (
            <p className="text-sm">
              Stok {source} berkurang <strong>{qty(totalQty)} unit</strong> ({filled.length} barang), dan barang tercatat dalam perjalanan ke {destination} dengan {header.vehicle}.
            </p>
          ) : (
            <>
              <p className="text-sm">
                Stok {destination} bertambah <strong>{qty(receivedTotal)} unit</strong> ({filled.length} barang). Langkah ini tidak bisa dibatalkan.
              </p>
              {diffs.length > 0 && (
                <>
                  <p className="mt-3 text-sm font-medium">{diffs.length} baris selisih:</p>
                  <ul className="mt-1 list-disc pl-5 text-sm">
                    {diffs.map((l) => (
                      <li key={l.key}>
                        {l.code}: kirim {qty(l.qty)}, diterima {qty(l.received)} ({l.diffReason?.toLowerCase()})
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          {confirmError && <Alert type="error" showIcon className="mt-3" message="Belum berhasil" description={confirmError} />}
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
          <p className="text-sm">Isian transfer {NUMBER} belum disimpan. Simpan sebagai draf agar bisa dilanjutkan nanti, atau buang perubahannya.</p>
        </Modal>

        <ReasonModal
          open={cancelOpen}
          title={`Batalkan transfer ${NUMBER}?`}
          description={`${STATUS[stage].label}. ${CANCELLABLE.includes(stage) ? cancelEffect(stage) : ''} Pembatalan dicatat di riwayat bersama alasannya.`}
          reasons={CANCEL_REASONS}
          required
          danger
          okText="Batalkan transfer"
          onOk={cancelTransfer}
          onCancel={() => setCancelOpen(false)}
        />
      </Shell>
    </ConfigProvider>
  );
}
