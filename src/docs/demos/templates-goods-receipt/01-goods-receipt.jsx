/**
 * title: Penerimaan barang
 * title.en: Goods receipt
 * description: Halaman penerimaan barang atas PO siap salin: DocumentHeader dengan nomor, status, keterangan draf (ada perubahan / disimpan pukul …), dan aksi (cetak bukti terima, simpan draf, posting, tolak seluruh kiriman lewat ReasonModal); data pengiriman (surat jalan, tanggal) diisi lebih dulu; lalu EditableGrid berisi jumlah diterima sekarang, ditolak, alasan, dan sisa yang belum datang, dengan kolom Barang dan Terima sekarang paling kiri agar tetap terlihat di HP. Kelebihan kirim boleh dicatat asal kelebihannya ditolak, barang yang ditolak wajib diberi alasan (required berupa fungsi), dan sisa ditulis "Lengkap" / "Kurang 8" selain diwarnai lewat cellStatus. Selama posting belum bisa, daftar penyebab di atas tabel membawa ke sel atau isian yang perlu dibereskan. Posting meminta konfirmasi berisi ringkasan dengan "Kembali" sebagai fokus awal, tombol memuat selama diproses, dan bila gagal pesan dengan "Coba lagi" tanpa kehilangan isian. Pindah halaman lewat breadcrumb atau menu saat ada perubahan menawarkan Simpan draf / Buang / Kembali. Foto bukti lewat Upload picture-card (setiap foto dipasangkan ke barangnya; barang yang ditolak wajib punya foto), daftar sisa dengan pengingat ke vendor yang bisa dibaca dan diubah sebelum dikirim, riwayat penerimaan sebagian di Timeline, dan ThreeWayMatch untuk melihat PO, penerimaan, dan invoice berdampingan.
 * description.en: A ready-to-copy goods receipt page against a purchase order: DocumentHeader with the number, status, a draft note (unsaved changes / saved at …) and actions (print the receipt, save draft, post, reject the whole delivery through ReasonModal); the delivery data (delivery note, date) comes first; then an EditableGrid with the quantity received now, rejected, the reason and what is still to come, with Item and Received now leftmost so both stay in view on a phone. An over-delivery can be recorded as long as the extra is rejected, rejected goods need a reason (required as a function), and what is still to come reads "Lengkap" / "Kurang 8" besides its cellStatus color. While posting is not possible yet, a list above the grid names each cause and takes you to the cell or field. Posting asks first in a summary dialog with "Kembali" focused, the button loads while it runs, and a failure shows a message with "Coba lagi" and keeps every input. Leaving through the breadcrumb or menu with unsaved changes offers Save draft / Discard / Go back. Photo proof through a picture-card Upload (each photo is tied to its item; a rejected item needs one), a list of what is still to come with a reminder to the vendor that can be read and changed before it is sent, the history of partial receipts in a Timeline, and ThreeWayMatch to see the order, receipts and invoice side by side.
 * iframe: 1300
 * control: keadaan = normal* | gagal posting
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BellRingIcon,
  Button,
  Card,
  CircleCheckIcon,
  CircleXIcon,
  Col,
  ConfigProvider,
  DatePicker,
  DocumentHeader,
  EditableGrid,
  Empty,
  Form,
  Image,
  Input,
  Modal,
  PackageCheckIcon,
  PlusIcon,
  PrinterIcon,
  Progress,
  ReasonModal,
  Row,
  SaveIcon,
  Select,
  SendIcon,
  Statistic,
  Tag,
  ThreeWayMatch,
  Timeline,
  TruckIcon,
  Upload,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DAY, MATCH_ID, NOW, RECEIPTS, RECEIVING_PO, VENDOR, formatDate, isoDate, rupiah } from '../templates-shared/_data.js';

const DOC = { number: 'GR-2026-0418', receiver: 'Bayu Saputra' };
const PO = RECEIVING_PO;
const VENDOR_INFO = VENDOR[PO.vendor];
const REASONS = ['Rusak atau penyok', 'Tidak sesuai spesifikasi', 'Lebih dari PO', 'Kemasan basah', 'Lainnya'];
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  posted: { label: 'Diposting', color: 'success' },
  rejected: { label: 'Kiriman ditolak', color: 'error' },
};
const TOLERANCE = { qtyPercent: 0, pricePercent: 2 };
const FORM_NAME = 'gr';
const FIRST_FORM = { deliveryNote: 'SJ/LT/1213', date: isoDate(NOW), driver: 'Ahmad · B 9123 KXA' };

// a small drawn photo so the sample works without a server
const photo = (bg, box) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${bg}"/><rect x="14" y="30" width="52" height="36" rx="2" fill="${box}"/><path d="M14 30l10-12h32l10 12z" fill="#b45309" opacity=".55"/><rect x="34" y="30" width="12" height="36" fill="#fef3c7" opacity=".6"/></svg>`,
  );
const FIRST_PHOTOS = [
  { uid: 'f1', name: 'kiriman-tiba.jpg', status: 'done', url: photo('#dbeafe', '#d97706'), type: 'image/svg+xml' },
  { uid: 'f2', name: 'kabel-tray-penyok.jpg', status: 'done', url: photo('#fee2e2', '#b45309'), type: 'image/svg+xml' },
];

// which grid line a photo proves; ALL = the delivery as a whole
const ALL = 'all';
const FIRST_LINKS = { f1: ALL, f2: 'ELK-011' };
const linkOf = (links, file) => links[file.uid] ?? ALL;

/** Whole days past the delivery date (0 = today, negative = still to go). */
const LATE_DAYS = Math.floor((NOW - PO.due) / DAY);
const DUE_TEXT = LATE_DAYS > 0 ? `lewat ${LATE_DAYS} hari` : LATE_DAYS === 0 ? 'hari ini' : `${-LATE_DAYS} hari lagi`;

/** Open on the order before this receipt, accepted now, and what is still to come after it. */
const withRest = (row) => {
  const open = row.ordered - row.before;
  const accepted = Math.max(0, (row.now ?? 0) - (row.rejected ?? 0));
  return { ...row, open, accepted, remaining: open - accepted };
};

// this delivery: four cable rolls, fourteen trays of which two are dented, ten of fifteen packs of clamps
const FIRST_NOW = { 'ELK-005': 4, 'ELK-011': 14, 'ELK-018': 0, 'ELK-023': 10 };
const FIRST_ROWS = PO.lines.map((l) =>
  withRest({
    key: l.key,
    code: l.code,
    item: l.item,
    unit: l.unit,
    price: l.price,
    ordered: l.ordered,
    before: l.received,
    now: FIRST_NOW[l.key],
    rejected: l.key === 'ELK-011' ? 2 : 0,
    reason: l.key === 'ELK-011' ? 'Rusak atau penyok' : null,
    note: l.key === 'ELK-011' ? 'Dua batang penyok di ujung' : null,
  }),
);
// what a saved draft keeps of a row (the rest is computed)
const EDITABLE = ['now', 'rejected', 'reason', 'note'];
const sameRows = (a, b) => a.length === b.length && a.every((r, i) => EDITABLE.every((k) => (r[k] ?? null) === (b[i][k] ?? null)));
const sameForm = (a, b) => ['deliveryNote', 'date', 'driver'].every((k) => (a[k] ?? '') === (b[k] ?? ''));
const timeNow = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

// the extra of an over-delivery may come in when it is rejected (reason "Lebih dari PO"), so only what is accepted counts
const overOpen = (v, row) => (Number(v) || 0) - (Number(row.rejected) || 0) > row.ordered - row.before;
const restText = (v) => (v === 0 ? 'Lengkap' : v > 0 ? `Kurang ${v}` : `Lebih ${-v}`);
const columns = [
  // the fields to fill come first, so a phone shows the item and "Terima sekarang" side by side
  { key: 'item', title: 'Barang', width: 150, readOnly: true },
  {
    key: 'now',
    title: 'Terima sekarang',
    type: 'number',
    width: 100,
    min: 0,
    precision: 0,
    validate: (v, row) => (overOpen(v, row) ? `Lebih dari sisa PO (${row.ordered - row.before}). Catat kelebihannya di Ditolak` : null),
  },
  {
    key: 'rejected',
    title: 'Ditolak',
    type: 'number',
    width: 90,
    min: 0,
    precision: 0,
    validate: (v, row) => (v > (row.now ?? 0) ? 'Lebih dari yang diterima sekarang' : null),
  },
  { key: 'reason', title: 'Alasan ditolak', type: 'select', width: 170, options: REASONS, required: (row) => (row.rejected > 0 ? 'Barang ditolak perlu alasan' : false) },
  // the text says it too ("Lengkap", "Kurang 8"), so the color is not the only sign
  { key: 'remaining', title: 'Sisa', width: 100, readOnly: true, align: 'right', format: restText, cellStatus: (v) => (v > 0 ? 'warning' : v === 0 ? 'success' : 'error') },
  { key: 'unit', title: 'Sat.', width: 70, readOnly: true },
  { key: 'ordered', title: 'Dipesan', type: 'number', width: 90, readOnly: true },
  { key: 'before', title: 'Sebelumnya', type: 'number', width: 100, readOnly: true },
  { key: 'code', title: 'Kode', width: 90, readOnly: true },
  { key: 'note', title: 'Catatan', width: 180 },
];
const COLUMN_TITLE = Object.fromEntries(columns.map((c) => [c.key, c.title]));

/** What stops a row from being posted, with the cell to go to. */
const rowProblems = (row, r) => {
  const list = [];
  const now = columns.find((c) => c.key === 'now');
  const rejected = columns.find((c) => c.key === 'rejected');
  const nowMsg = row.now != null && now.validate(row.now, row);
  if (nowMsg) list.push({ key: `${r}:now`, row: r, column: 'now', text: `${row.code} ${row.item}: ${nowMsg.charAt(0).toLowerCase()}${nowMsg.slice(1)}` });
  const rejectedMsg = row.rejected != null && rejected.validate(row.rejected, row);
  if (rejectedMsg) list.push({ key: `${r}:rejected`, row: r, column: 'rejected', text: `${row.code} ${row.item}: jumlah ditolak lebih dari yang diterima sekarang` });
  if (row.rejected > 0 && !row.reason) list.push({ key: `${r}:reason`, row: r, column: 'reason', text: `${row.code} ${row.item}: alasan ditolak belum diisi` });
  return list;
};

export default function Demo({ keadaan = 'normal' }) {
  const failPosting = keadaan === 'gagal posting';
  const [rows, setRows] = useState(FIRST_ROWS);
  const [gridErrors, setGridErrors] = useState(() => new Map());
  const [photos, setPhotos] = useState(FIRST_PHOTOS);
  const [links, setLinks] = useState(FIRST_LINKS);
  const [reminder, setReminder] = useState(null); // text of the reminder to the vendor while its preview is open
  const [formValues, setFormValues] = useState(FIRST_FORM);
  const [saved, setSaved] = useState({ rows: FIRST_ROWS, photos: FIRST_PHOTOS, links: FIRST_LINKS, form: FIRST_FORM, at: null });
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState('draft');
  const [rejectAll, setRejectAll] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [form] = Form.useForm();
  const locked = status !== 'draft';
  const ids = useId();
  const backId = `${ids}-back`;
  const stayId = `${ids}-stay`;
  const photoId = `${ids}-photos`;

  const pageRef = useRef(null);
  const gridRef = useRef(null);
  const resultRef = useRef(null);
  const blockersRef = useRef(null);
  const leaveTarget = useRef(null);
  const postingRef = useRef(false);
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

  // after a whole delivery is rejected nothing comes in: every quantity of this delivery counts as rejected
  const view = useMemo(() => (status === 'rejected' ? rows.map((r) => ({ ...r, accepted: 0, rejected: r.now ?? 0, remaining: r.open })) : rows), [rows, status]);
  const received = view.filter((r) => r.accepted > 0);
  const rejectedRows = view.filter((r) => r.rejected > 0);
  const acceptedValue = view.reduce((s, r) => s + r.accepted * r.price, 0);
  const rejectedValue = rejectedRows.reduce((s, r) => s + r.rejected * r.price, 0);
  const complete = view.filter((r) => r.remaining === 0).length;
  const toCome = view.filter((r) => r.remaining > 0);
  // every rejected line needs a photo of its own
  const unproven = useMemo(() => rows.filter((r) => r.rejected > 0 && !photos.some((p) => linkOf(links, p) === r.key)), [rows, photos, links]);

  // everything that keeps "Posting penerimaan" off, each with the cell or field to go to
  const blockers = useMemo(() => {
    if (locked) return [];
    const list = [];
    if (!String(formValues.deliveryNote ?? '').trim()) list.push({ key: 'deliveryNote', field: 'deliveryNote', text: 'No. surat jalan belum diisi' });
    if (!formValues.date) list.push({ key: 'date', field: 'date', text: 'Tanggal terima belum diisi' });
    const own = rows.flatMap(rowProblems);
    const known = new Set(own.map((p) => p.key));
    // other problems the grid found (e.g. text in a number cell)
    gridErrors.forEach((p, key) => {
      if (known.has(key)) return;
      const [r, column] = key.split(':');
      const row = rows[Number(r)];
      if (row) own.push({ key, row: Number(r), column, text: `${row.code} ${row.item}: ${String(COLUMN_TITLE[column] ?? column).toLowerCase()} belum benar` });
    });
    list.push(...own);
    if (!rows.some((r) => r.now > 0)) list.push({ key: 'none', row: 0, column: 'now', text: 'Belum ada barang yang diisi di kolom Terima sekarang' });
    for (const r of unproven) list.push({ key: `photo:${r.key}`, photo: true, text: `${r.code} ${r.item}: belum ada foto bukti barang yang ditolak` });
    return list;
  }, [locked, formValues, rows, gridErrors, unproven]);
  const ready = blockers.length === 0;

  const dirty = !locked && (!sameRows(rows, saved.rows) || photos !== saved.photos || links !== saved.links || !sameForm(formValues, saved.form));

  const goTo = (b) => {
    if (b.field) {
      const el = document.getElementById(`${FORM_NAME}_${b.field}`);
      el?.focus();
      el?.scrollIntoView?.({ block: 'center' });
    } else if (b.photo) {
      document.getElementById(photoId)?.querySelector('button, [role="button"], [tabindex="0"], input')?.focus();
    } else {
      gridRef.current?.focusCell(b.row, b.column);
    }
  };

  const matchLines = useMemo(
    () =>
      view.map((r) => {
        const line = PO.lines.find((l) => l.key === r.key);
        const got = r.before + r.accepted;
        return { key: r.key, item: r.item, code: r.code, uom: r.unit, po: { qty: r.ordered, price: r.price }, gr: got ? { qty: got } : null, invoice: line.billed };
      }),
    [view],
  );

  const change = (next, info) => {
    setRows(next.map(withRest));
    setGridErrors(info?.errors ?? new Map());
  };

  // a new photo goes to the first rejected line that has none yet, else to the whole delivery; it can be changed below it
  const changePhotos = (fileList) => {
    const known = new Set(photos.map((p) => p.uid));
    const open = unproven.map((r) => r.key);
    const added = fileList.filter((p) => !known.has(p.uid)).map((p) => [p.uid, open.shift() ?? ALL]);
    setPhotos(fileList);
    if (added.length) setLinks((l) => ({ ...l, ...Object.fromEntries(added) }));
  };
  const photoOptions = [{ value: ALL, label: 'Seluruh kiriman' }, ...rows.map((r) => ({ value: r.key, label: `${r.code} ${r.item}` }))];

  const askReminder = () =>
    setReminder(
      `Yth. ${VENDOR_INFO.contact},\n\nBarang ${PO.number} berikut belum kami terima (batas kirim ${formatDate(PO.due)}, ${DUE_TEXT}):\n${toCome.map((r) => `- ${r.item}: ${r.remaining} ${r.unit}`).join('\n')}\n\nMohon kabari tanggal kirimnya. Terima kasih.`,
    );

  const saveDraft = () => {
    const at = timeNow();
    setSaved({ rows, photos, links, form: formValues, at });
    message.success(`Draf ${DOC.number} disimpan pukul ${at}`);
  };
  const discard = () => {
    setRows(saved.rows);
    setPhotos(saved.photos);
    setLinks(saved.links);
    setFormValues(saved.form);
    form.setFieldsValue(saved.form);
    setGridErrors(new Map());
  };

  // after posting or rejecting, the buttons are gone: focus goes to the result instead of falling to the page
  useEffect(() => {
    if (status === 'draft') return undefined;
    const frame = requestAnimationFrame(() => resultRef.current?.focus());
    resultRef.current?.focus();
    return () => cancelAnimationFrame(frame);
  }, [status]);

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

  const askPost = async () => {
    if (!ready) {
      blockersRef.current?.focus();
      return;
    }
    try {
      await form.validateFields();
    } catch {
      // the Form lists its errors and focuses the first one
      return;
    }
    if (!mounted.current) return;
    setPostError(null);
    setConfirming(true);
  };

  // simulated server: waits a moment; "gagal posting" always fails
  const send = () =>
    new Promise((resolve, reject) => {
      timer.current = setTimeout(() => (failPosting ? reject(new Error('offline')) : resolve()), 700);
    });

  const post = async () => {
    if (postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    setPostError(null);
    try {
      await send();
      if (!mounted.current) return;
      setConfirming(false);
      setStatus('posted');
      setSaved((s) => ({ ...s, rows, photos, links, form: formValues }));
      message.success(`${DOC.number} diposting · stok ${PO.warehouse} bertambah`);
    } catch {
      if (mounted.current) setPostError('Server tidak menjawab, jadi stok belum bertambah. Semua isian Anda masih ada; periksa koneksi lalu coba lagi.');
    } finally {
      postingRef.current = false;
      if (mounted.current) setPosting(false);
    }
  };

  const actions = [
    { key: 'print', label: 'Cetak bukti terima', icon: <PrinterIcon />, onClick: () => message.info(`Bukti terima ${DOC.number} dicetak`) },
    { key: 'draft', label: 'Simpan draf', icon: <SaveIcon />, statuses: ['draft'], onClick: saveDraft },
    { key: 'reject', label: 'Tolak seluruh kiriman', icon: <CircleXIcon />, danger: true, overflow: true, statuses: ['draft'], onClick: () => setRejectAll(true) },
    {
      key: 'post',
      label: 'Posting penerimaan',
      type: 'primary',
      icon: <SendIcon />,
      statuses: ['draft'],
      disabled: !ready,
      disabledReason: ready ? undefined : `Belum bisa diposting: ${blockers.length} hal perlu dibereskan, lihat daftar di atas tabel barang`,
      loading: posting,
      onClick: askPost,
    },
  ];

  const history = [
    ...RECEIPTS.map((g) => ({
      color: 'green',
      label: formatDate(g.date),
      children: (
        <div className="text-sm">
          <div className="font-medium">
            {g.number} · surat jalan {g.note}
          </div>
          <div className="text-ink/75 dark:text-ink-dark/75">{g.lines.map(([item, qty, unit]) => `${item} ${qty} ${unit}`).join(', ')}</div>
          {g.rejected.map(([item, qty, unit, why]) => (
            <div key={item} className="text-danger-strong dark:text-danger-light">
              Ditolak: {item} {qty} {unit} ({why})
            </div>
          ))}
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">Diterima {g.by}</div>
        </div>
      ),
    })),
    {
      color: status === 'posted' ? 'green' : status === 'rejected' ? 'red' : 'blue',
      label: formatDate(NOW),
      children: (
        <div className="text-sm">
          <div className="font-medium">
            {DOC.number} · {STATUS[status].label.toLowerCase()}
          </div>
          {status === 'rejected' ? (
            <div className="text-danger-strong dark:text-danger-light">Seluruh kiriman ditolak: {rejectNote}</div>
          ) : (
            <div className="text-ink/75 dark:text-ink-dark/75">{received.map((r) => `${r.item} ${r.accepted} ${r.unit}`).join(', ') || 'Belum ada barang'}</div>
          )}
          <div className="text-xs text-ink/65 dark:text-ink-dark/65">{status === 'draft' ? `Sedang diperiksa ${DOC.receiver}` : `Oleh ${DOC.receiver}`}</div>
        </div>
      ),
    },
  ];

  const draftNote = locked ? null : (
    <span role="status" className="text-sm text-ink/75 dark:text-ink-dark/75">
      {dirty ? 'Ada perubahan yang belum disimpan' : saved.at ? `Draf disimpan pukul ${saved.at}` : 'Belum ada perubahan'}
    </span>
  );

  return (
    <ConfigProvider locale={idID}>
      <Shell active="gr" title="Penerimaan barang" onNavigate={onNavigate} breadcrumb={[{ title: 'Pesanan pembelian' }, { title: 'Daftar PO', href: '#/po' }, { title: 'Penerimaan barang' }, { title: DOC.number }]}>
        <div ref={pageRef}>
          <DocumentHeader
            type="Penerimaan barang"
            number={DOC.number}
            title={`atas ${PO.number} · ${VENDOR_INFO.name}`}
            status={status}
            statusTag={STATUS[status]}
            actions={actions}
            extra={draftNote}
            meta={[
              { label: 'Nomor PO', value: PO.number },
              { label: 'Gudang', value: PO.warehouse },
              { label: 'Batas kirim', value: `${formatDate(PO.due)} (${DUE_TEXT})` },
              { label: 'Penerima', value: DOC.receiver },
            ]}
            className="mb-4 rounded-lg border"
          />

          {locked && (
            <div ref={resultRef} tabIndex={-1} className="mb-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {status === 'posted' ? (
                <Alert
                  type="success"
                  showIcon
                  message={`${DOC.number} diposting`}
                  description={toCome.length ? `${toCome.length} jenis barang masih ditunggu dari ${VENDOR_INFO.name}; PO tetap terbuka.` : `Semua barang ${PO.number} sudah diterima; PO selesai.`}
                />
              ) : (
                <Alert type="error" showIcon message="Seluruh kiriman ditolak" description={`${rejectNote}. Vendor diberi tahu untuk mengirim ulang.`} />
              )}
            </div>
          )}

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={<PackageCheckIcon />} color="success" title="Nilai diterima kali ini" value={rupiah(acceptedValue)} />
                <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{received.length} baris barang</p>
              </Card>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={<CircleXIcon />} color="danger" title="Nilai ditolak" value={rupiah(rejectedValue)} />
                <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{rejectedRows.length ? rejectedRows.map((r) => `${r.rejected} ${r.unit} ${r.item}`).join(', ') : 'Tidak ada'}</p>
              </Card>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={<CircleCheckIcon />} color="primary" title="Baris lengkap" value={complete} suffix={`/ ${rows.length}`} />
                <Progress percent={Math.round((complete / rows.length) * 100)} size="small" className="mt-3" aria-label="Baris PO yang sudah lengkap" />
              </Card>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Card className="h-full">
                <Statistic variant="tile" icon={<TruckIcon />} color="warning" title="Masih ditunggu" value={toCome.length} suffix="jenis barang" />
                <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Termasuk pengganti barang yang ditolak</p>
              </Card>
            </Col>
          </Row>

          {/* the delivery note and date are checked first at the dock, so they come before the item lines */}
          <Card title="Data pengiriman" className="mb-4">
            <Form
              form={form}
              name={FORM_NAME}
              layout="vertical"
              requiredMark
              disabled={locked}
              initialValues={FIRST_FORM}
              onValuesChange={(_, all) => setFormValues((v) => ({ ...v, ...all }))}
            >
              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item name="deliveryNote" label="No. surat jalan" rules={[{ required: true, message: 'Isi nomor surat jalan' }]}>
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="date" label="Tanggal terima" rules={[{ required: true, message: 'Isi tanggal terima' }]}>
                    <DatePicker className="w-full" max={isoDate(NOW)} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item name="driver" label="Pengemudi / kendaraan">
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </Card>

          <Card className="mb-4" title="Barang diterima">
            <div aria-live="polite">
              {blockers.length > 0 && (
                <div ref={blockersRef} tabIndex={-1} className="mb-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <Alert
                    type="warning"
                    showIcon
                    role={null}
                    message={`Belum bisa diposting: ${blockers.length} hal perlu dibereskan`}
                    description={
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">
                        {blockers.map((b) => (
                          <li key={b.key}>
                            <Button type="link" size="small" className="h-auto p-0 text-left whitespace-normal" onClick={() => goTo(b)}>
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
              Isi jumlah yang datang hari ini (Terima sekarang) dan yang ditolak. Kolom Sisa dihitung sendiri: &quot;Kurang&quot; berarti masih ada yang ditunggu, &quot;Lengkap&quot; berarti
              sudah datang semua. Barang yang ditolak tetap ditunggu sebagai pengganti. Kelebihan kirim dicatat di Ditolak dengan alasan &quot;Lebih dari PO&quot;.
            </p>
            <EditableGrid
              ref={gridRef}
              columns={columns}
              value={rows}
              onChange={change}
              allowAddRow={false}
              allowDeleteRow={false}
              showRowNumbers={false}
              rowLabel={(r) => r.code}
              readOnly={locked}
              height={260}
              size="small"
              aria-label={`Barang diterima ${DOC.number}`}
            />
          </Card>

          <Row gutter={[16, 16]} className="mb-4">
            <Col xs={24} xl={14}>
              <Card title="Foto bukti" className="h-full">
                <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
                  Foto kiriman saat tiba dan barang yang ditolak. Gambar, maks. 6 file.{rows.some((r) => r.rejected > 0) && ' Setiap barang yang ditolak wajib punya minimal satu foto.'}
                </p>
                <div id={photoId}>
                  <Upload
                    listType="picture-card"
                    accept="image/*"
                    multiple
                    maxCount={6}
                    beforeUpload={() => false}
                    fileList={photos}
                    onChange={({ fileList }) => changePhotos(fileList)}
                    onPreview={(file) => setPreview({ src: file.url ?? file.thumbUrl, alt: file.name })}
                    disabled={locked}
                  >
                    <PlusIcon className="size-5 text-ink/65 dark:text-ink-dark/65" />
                    <span className="text-ink/70 dark:text-ink-dark/70">Tambah foto</span>
                  </Upload>
                </div>
                {photos.length > 0 && (
                  <ul className="mt-4 grid gap-2" aria-label="Barang di setiap foto">
                    {photos.map((p) => (
                      <li key={p.uid} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="min-w-0 flex-1 basis-40 truncate">{p.name}</span>
                        <Select
                          size="small"
                          className="w-full sm:w-64"
                          aria-label={`Barang di foto ${p.name}`}
                          options={photoOptions}
                          value={linkOf(links, p)}
                          disabled={locked}
                          onChange={(v) => setLinks((l) => ({ ...l, [p.uid]: v }))}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Col>
            <Col xs={24} xl={10}>
              <Card
                title="Sisa yang belum datang"
                className="h-full"
                extra={
                  toCome.length > 0 && (
                    <Button size="small" icon={<BellRingIcon />} onClick={askReminder}>
                      Ingatkan vendor
                    </Button>
                  )
                }
              >
                {toCome.length ? (
                  <ul className="divide-y divide-line dark:divide-line-dark">
                    {toCome.map((r) => (
                      <li key={r.key} className="flex items-start gap-3 py-2 text-sm">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{r.item}</span>
                          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                            {r.code} · dipesan {r.ordered} {r.unit}
                            {r.rejected > 0 && ` · termasuk ${r.rejected} pengganti barang ditolak`}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block font-semibold tabular-nums">
                            {r.remaining} {r.unit}
                          </span>
                          <Tag color={LATE_DAYS > 0 ? 'warning' : 'default'} className="mt-1">
                            {LATE_DAYS > 0 ? `Lewat ${LATE_DAYS} hari` : `Batas kirim ${DUE_TEXT}`}
                          </Tag>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty description="Semua barang PO sudah datang" />
                )}
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} xl={14}>
              <Card title="Pencocokan PO, penerimaan, dan invoice" className="h-full">
                {status === 'draft' && (
                  <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Kolom penerimaan sudah termasuk {DOC.number} yang masih draf dan belum diposting.</p>
                )}
                <ThreeWayMatch title={`${PO.number} · ${VENDOR_INFO.name}`} lines={matchLines} tolerance={TOLERANCE} view="compact" formatter={rupiah} locale={MATCH_ID} />
              </Card>
            </Col>
            <Col xs={24} xl={10}>
              <Card title="Riwayat penerimaan" className="h-full">
                <Timeline items={history} />
              </Card>
            </Col>
          </Row>
        </div>

        {preview && <Image src={preview.src} alt={preview.alt} rootClassName="hidden" preview={{ open: true, onOpenChange: (open) => !open && setPreview(null) }} />}

        <Modal
          open={confirming}
          title={`Posting ${DOC.number}?`}
          okText={postError ? 'Coba lagi' : 'Posting'}
          cancelText="Kembali"
          confirmLoading={posting}
          cancelButtonProps={{ id: backId, disabled: posting }}
          initialFocus={() => document.getElementById(backId)}
          maskClosable={!posting}
          keyboard={!posting}
          onOk={post}
          onCancel={() => {
            if (posting) return;
            setConfirming(false);
            setPostError(null);
          }}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink/65 dark:text-ink-dark/65">Baris diterima</dt>
            <dd className="font-medium">{received.length} baris barang</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Nilai diterima</dt>
            <dd className="font-medium tabular-nums">{rupiah(acceptedValue)}</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Nilai ditolak</dt>
            <dd className="font-medium tabular-nums">{rupiah(rejectedValue)}</dd>
            <dt className="text-ink/65 dark:text-ink-dark/65">Gudang</dt>
            <dd className="font-medium">{PO.warehouse}</dd>
          </dl>
          <p className="mt-3 text-sm">Stok {PO.warehouse} langsung bertambah dan penerimaan ini tidak bisa diubah lagi.</p>
          {postError && <Alert type="error" showIcon className="mt-3" message="Posting gagal" description={postError} />}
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
          <p className="text-sm">Isian penerimaan {DOC.number} belum disimpan. Simpan sebagai draf agar bisa dilanjutkan nanti, atau buang perubahannya.</p>
        </Modal>

        <Modal
          open={reminder !== null}
          title={`Ingatkan ${VENDOR_INFO.name}`}
          okText="Kirim pengingat"
          cancelText="Batal"
          okButtonProps={{ disabled: !reminder?.trim() }}
          onOk={() => {
            setReminder(null);
            message.success(`Pengingat dikirim ke ${VENDOR_INFO.contact} (${VENDOR_INFO.email})`);
          }}
          onCancel={() => setReminder(null)}
        >
          <p className="mb-3 text-sm">
            Dikirim lewat email ke {VENDOR_INFO.contact} ({VENDOR_INFO.email}). Email yang sudah terkirim tidak bisa ditarik.
          </p>
          <label htmlFor={`${ids}-reminder`} className="mb-1 block text-sm font-medium">
            Isi pesan
          </label>
          <Input.TextArea id={`${ids}-reminder`} rows={9} value={reminder ?? ''} onChange={(e) => setReminder(e.target.value)} />
        </Modal>

        <ReasonModal
          open={rejectAll}
          title={`Tolak seluruh kiriman ${DOC.number}`}
          description="Tidak ada barang yang masuk stok. Vendor diminta mengirim ulang."
          reasons={['Barang tidak sesuai PO', 'Kemasan rusak semua', 'Surat jalan tidak cocok', 'Dikirim ke gudang yang salah']}
          required
          danger
          okText="Tolak kiriman"
          onOk={(text) => {
            setRejectNote(text);
            setStatus('rejected');
            setRejectAll(false);
            message.success('Kiriman ditolak dan vendor diberi tahu');
          }}
          onCancel={() => setRejectAll(false)}
        />
      </Shell>
    </ConfigProvider>
  );
}
