/**
 * title: Kotak masuk persetujuan
 * title.en: Approval inbox
 * description: Satu antrean persetujuan untuk semua jenis dokumen (PR, PO, cuti, penggantian biaya) siap salin: kotak ringkasan (menunggu, mendesak, lewat SLA, total nilai) yang bisa diklik untuk menyaring daftar dan memakai jam yang sama dengan daftar dan sisa SLA, chip jenis dokumen dengan jumlahnya (Tag.CheckableTag), lalu ApprovalInbox dengan tab Semua / Mendesak / Delegasi, pencarian, sisa SLA per dokumen, serta centang beberapa dokumen untuk setujui atau tolak sekaligus. Setujui satu dokumen menampilkan pesan dengan Urungkan (onUndo); selama simpan tombol terkunci, dan sesudah baris hilang tombol baris berikutnya terkunci sebentar agar klik kedua tidak ikut memutuskan dokumen lain. Klik baris membuka pratinjau di kanan (di layar sempit di Drawer): isi per jenis, lampiran, alur persetujuan, dan tautan detail, lalu Setujui, Minta revisi, atau Tolak dengan ReasonModal. Sesudah memutuskan, pratinjau menampilkan hasilnya dengan Urungkan dan "Buka berikutnya" (dokumen berikutnya tidak langsung terbuka). Gagal simpan menampilkan pesan dengan Coba lagi dan dokumen tetap di daftar. Bilah Pratinjau menampilkan keadaan memuat, gagal memuat, kosong ("Semua beres"), dan simpan gagal. Keputusan Anda tercatat di Timeline. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: One ready-to-copy approval queue for every kind of document (purchase requests, purchase orders, leave, expense claims): summary tiles (waiting, urgent, past SLA, total value) that filter the list when clicked and use the same clock as the list and the SLA left, document type chips with counts (Tag.CheckableTag), then ApprovalInbox with All / Urgent / Delegated tabs, search, the SLA left per document, and ticking several documents to approve or reject at once. Approving one document shows a message with Undo (onUndo); buttons are locked while saving, and once the row leaves, the next row's buttons stay locked for a moment so a second click does not decide another document. Clicking a row opens a preview on the right (in a Drawer on narrow screens): content per type, attachments, the approval flow and a detail link, then Approve, Ask for revision, or Reject with ReasonModal. After a decision the preview shows the result with Undo and "Open next" (the next document does not open by itself). A failed save shows a message with Try again and the document stays in the list. The Preview bar shows the loading, load failed, empty ("All done") and save failed states. Your decisions are logged in a Timeline. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 980
 */
import { useEffect, useId, useRef, useState } from 'react';
import {
  Alert,
  AlarmClockIcon,
  ApprovalInbox,
  ArrowRightIcon,
  Avatar,
  Button,
  Card,
  CheckIcon,
  Col,
  ConfigProvider,
  Descriptions,
  Drawer,
  Empty,
  FileTextIcon,
  Grid,
  HourglassIcon,
  InboxIcon,
  PaperclipIcon,
  ReasonModal,
  RotateCcwIcon,
  Row,
  Segmented,
  SlaBadge,
  Statistic,
  Table,
  Tag,
  Timeline,
  Undo2Icon,
  WalletIcon,
  XIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { CommonShell } from '../templates-common-shared/_menu.jsx';
import { APPROVALS, DOC_TYPES, HOUR, NOW, SLA_ID, formatDate, formatTime, rupiah, shortRupiah } from '../templates-common-shared/_data.js';

const REJECT_REASONS = ['Melebihi anggaran', 'Spesifikasi kurang jelas', 'Minta penawaran pembanding', 'Tidak sesuai kebutuhan', 'Tanggal bentrok dengan jadwal tim'];
const REVISE_REASONS = ['Lampiran belum lengkap', 'Jumlah perlu dicek lagi', 'Pilih vendor lain', 'Perbaiki keterangan'];
const ms = (v) => new Date(v).getTime();
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const shortDay = (v) => new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const LINK = 'font-medium text-primary hover:underline dark:text-primary-light';
// simulated server answer time
const wait = () => new Promise((r) => setTimeout(r, 600));
// after a row leaves, the buttons of the row that moves into its place stay locked this long
const LOCK_MS = 1000;
// decisions shown at first; the rest opens with "Lihat semua keputusan"
const LOG_SHOWN = 6;

const PREVIEWS = [
  { label: 'Normal', value: 'normal' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal memuat', value: 'error' },
  { label: 'Kosong', value: 'empty' },
  { label: 'Simpan gagal', value: 'fail' },
];

const DECISION = {
  approve: { label: 'disetujui', color: 'green', tone: 'success' },
  revise: { label: 'dikembalikan untuk revisi', color: 'orange', tone: 'warning' },
  reject: { label: 'ditolak', color: 'red', tone: 'error' },
};

/**
 * The sample data is dated around one fixed day. Move every time by the same amount so "now" is the real clock:
 * the tiles, the inbox tabs and the SLA badges then all judge against one time. In your app the server dates are real already.
 */
const rebase = (shift) => APPROVALS.map((d) => ({ ...d, submittedAt: new Date(ms(d.submittedAt) + shift).toISOString(), deadline: new Date(ms(d.deadline) + shift).toISOString() }));

/** Attachments per document (sample). In your app they come with the document. */
function attachmentsOf(doc) {
  if (doc.type === 'Cuti') return doc.leave.kind === 'Cuti sakit' ? [{ name: 'Surat keterangan dokter.pdf', size: '220 KB' }] : [];
  if (doc.type === 'Penggantian biaya') return doc.claims.map((c, i) => ({ name: `Nota ${c.category.toLowerCase()} ${i + 1}.jpg`, size: `${180 + i * 40} KB` }));
  if (doc.type === 'PO') return [{ name: `Penawaran ${doc.vendor}.pdf`, size: '310 KB' }];
  return [{ name: 'Penawaran harga pembanding.pdf', size: '410 KB' }];
}

/** The approval flow so far (sample): submitted, earlier approver, now you. */
function flowOf(doc) {
  const sent = ms(doc.submittedAt);
  return [
    { key: 'sent', color: 'blue', title: `${formatDate(sent)} ${formatTime(sent)}`, content: `Diajukan oleh ${doc.requester}` },
    { key: 'head', color: 'green', title: `${formatDate(sent + 2 * HOUR)} ${formatTime(sent + 2 * HOUR)}`, content: `Disetujui kepala ${doc.department}` },
    { key: 'you', color: 'gray', title: 'Sekarang', content: doc.delegatedFrom ? `Menunggu Anda (didelegasikan dari ${doc.delegatedFrom})` : 'Menunggu Anda' },
  ];
}

/** A link to another page. In your app use your router link with the same address; here a click only says where it goes. */
function Go({ to, what, children }) {
  return (
    <a
      href={to}
      className={`inline-flex min-w-0 items-center gap-1 text-sm ${LINK}`}
      onClick={(e) => {
        e.preventDefault();
        message.info(`Di aplikasi Anda, tautan ini membuka ${what}`);
      }}
    >
      {children}
    </a>
  );
}

/** The body of the preview, which depends on the kind of document. */
function DocBody({ doc }) {
  if (doc.type === 'Cuti') {
    const l = doc.leave;
    return (
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2 }}
        items={[
          { label: 'Jenis', children: l.kind },
          { label: 'Tanggal', children: `${shortDay(l.from)} – ${formatDate(l.to)}` },
          { label: 'Lama', children: `${l.days} hari kerja` },
          { label: 'Sisa saldo cuti', children: l.balance == null ? 'Tidak memotong saldo' : `${l.balance} hari → ${l.balance - l.days} hari` },
          { label: 'Pengganti selama cuti', children: l.delegate },
        ]}
      />
    );
  }
  const lines = doc.type === 'Penggantian biaya' ? doc.claims.map((c, i) => ({ key: i, ...c })) : doc.lines.map((l, i) => ({ key: i, ...l, total: l.qty * l.price }));
  const columns =
    doc.type === 'Penggantian biaya'
      ? [
          { title: 'Tanggal', dataIndex: 'date', width: 90, render: shortDay },
          { title: 'Jenis biaya', dataIndex: 'category' },
          { title: 'Nilai', dataIndex: 'amount', align: 'right', render: rupiah },
        ]
      : [
          { title: 'Barang', dataIndex: 'name' },
          { title: 'Jumlah', dataIndex: 'qty', align: 'right', width: 90, render: (v, r) => `${v} ${r.unit}` },
          { title: 'Nilai', dataIndex: 'total', align: 'right', render: rupiah },
        ];
  return (
    <div className="grid gap-3">
      {doc.vendor && (
        <p className="text-sm">
          <span className="text-ink/65 dark:text-ink-dark/65">Vendor: </span>
          {doc.vendor}
        </p>
      )}
      <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={lines}
        columns={columns}
        scroll={{ x: 'max-content' }}
        aria-label={doc.type === 'Penggantian biaya' ? 'Rincian klaim' : 'Daftar barang'}
        summary={() => (
          <Table.Summary>
            <Table.Summary.Row>
              <Table.Summary.Cell colSpan={2}>
                <span className="font-semibold">Total</span>
              </Table.Summary.Cell>
              <Table.Summary.Cell align="right">
                <span className="font-semibold tabular-nums">{rupiah(doc.amount)}</span>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </Table.Summary>
        )}
      />
    </div>
  );
}

/** Attachments, the approval flow so far and a link to the full document: enough to decide without leaving the page. */
function DocContext({ doc }) {
  const files = attachmentsOf(doc);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section aria-label="Lampiran" className="min-w-0">
        <h3 className="mb-2 text-sm font-semibold">Lampiran ({files.length})</h3>
        {files.length ? (
          <ul className="grid gap-1">
            {files.map((f) => (
              <li key={f.name} className="flex min-w-0 items-center gap-2 text-sm">
                <PaperclipIcon className="size-3.5 shrink-0 text-ink/65 dark:text-ink-dark/65" aria-hidden="true" />
                <Go to={`#/lampiran/${encodeURIComponent(f.name)}`} what={`lampiran ${f.name}`}>
                  <span className="truncate">{f.name}</span>
                </Go>
                <span className="shrink-0 text-xs text-ink/65 dark:text-ink-dark/65">{f.size}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink/65 dark:text-ink-dark/65">Tidak ada lampiran</p>
        )}
      </section>
      <section aria-label="Alur persetujuan" className="min-w-0">
        <h3 className="mb-2 text-sm font-semibold">Alur persetujuan</h3>
        <Timeline items={flowOf(doc)} />
      </section>
    </div>
  );
}

/** Preview of one document with the decision buttons. */
function Preview({ doc, busy, failed, onApprove, onRevise, onReject, onRetry }) {
  const phone = !Grid.useBreakpoint().sm;
  const buttons = [
    <Button key="reject" danger icon={<XIcon />} onClick={onReject} disabled={!!busy}>
      Tolak
    </Button>,
    <Button key="revise" icon={<RotateCcwIcon />} onClick={onRevise} disabled={!!busy}>
      Minta revisi
    </Button>,
    <Button key="approve" type="primary" icon={<CheckIcon />} onClick={onApprove} loading={busy === 'approve'} disabled={!!busy && busy !== 'approve'}>
      Setujui
    </Button>,
  ];
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tag color={DOC_TYPES[doc.type].color}>{DOC_TYPES[doc.type].label}</Tag>
        <span className="font-semibold">{doc.number}</span>
        {doc.delegatedFrom && <Tag color="processing">dari {doc.delegatedFrom}</Tag>}
        <SlaBadge className="ml-auto" start={doc.submittedAt} deadline={doc.deadline} locale={SLA_ID} />
      </div>
      <div>
        <h2 className="text-base font-semibold">{doc.title}</h2>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <Avatar size="small" variant="gradient">
            {initialsOf(doc.requester)}
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate">{doc.requester}</span>
            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
              {doc.department} · diajukan {formatDate(doc.submittedAt)} {formatTime(doc.submittedAt)}
            </span>
          </span>
          {doc.amount != null && <span className="ml-auto text-base font-semibold tabular-nums">{rupiah(doc.amount)}</span>}
        </div>
      </div>
      <DocBody doc={doc} />
      {doc.note && <p className="rounded-md border-l-4 border-primary/40 bg-black/[0.03] px-3 py-2 text-sm dark:bg-white/[0.04]">“{doc.note}”</p>}
      <DocContext doc={doc} />
      <Go to={`#/dokumen/${encodeURIComponent(doc.number)}`} what={`detail lengkap ${doc.number}`}>
        <FileTextIcon className="size-4" aria-hidden="true" />
        Buka detail lengkap {doc.number}
      </Go>
      {failed && (
        <Alert
          type="error"
          showIcon
          role="alert"
          message={`Keputusan untuk ${doc.number} belum tersimpan. Dokumen tetap menunggu Anda.`}
          action={
            <Button size="small" onClick={onRetry} disabled={!!busy}>
              Coba lagi
            </Button>
          }
        />
      )}
      <div className="grid gap-2 border-t border-line pt-4 sm:flex sm:flex-wrap sm:justify-end dark:border-line-dark">
        {/* stacked on a phone: the main choice on top, in the same order for the keyboard */}
        {phone ? buttons.reverse() : buttons}
      </div>
    </div>
  );
}

/**
 * What the preview shows after a decision: the result, Undo (approvals) and "Open next". The next document never opens
 * by itself, so a second click on the same spot cannot decide it. It takes the focus so screen readers read the result.
 */
function Outcome({ outcome, next, undoing, onUndo, onNext }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, [outcome]);
  return (
    <div ref={ref} tabIndex={-1} className="grid gap-3 outline-none">
      <Alert
        type={DECISION[outcome.decision].tone}
        showIcon
        message={`${outcome.number} ${DECISION[outcome.decision].label}`}
        description={next ? `Berikutnya: ${next.number} · ${next.title}` : 'Semua beres, tidak ada lagi yang menunggu Anda.'}
      />
      <div className="flex flex-wrap gap-2">
        {outcome.decision === 'approve' && (
          <Button icon={<Undo2Icon />} loading={undoing} onClick={onUndo}>
            Urungkan
          </Button>
        )}
        {next && (
          <Button icon={<ArrowRightIcon />} onClick={onNext}>
            Buka berikutnya
          </Button>
        )}
      </div>
    </div>
  );
}

export default function Demo() {
  const wide = Grid.useBreakpoint().xl;
  const previewId = useId();
  // one clock for the whole page: the tiles, the inbox and the SLA badges all judge against it
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const [start] = useState(() => rebase(now - NOW));
  const [mode, setMode] = useState('normal');
  const [items, setItems] = useState(start);
  const [types, setTypes] = useState([]);
  const [quick, setQuick] = useState(null); // 'urgent' | 'late': picked with a summary tile
  const [allLog, setAllLog] = useState(false);
  const [openKey, setOpenKey] = useState(start[0].key);
  const [outcome, setOutcome] = useState(null); // { key, number, decision, nextKey } after deciding in the preview
  const [busy, setBusy] = useState(null); // decision being saved from the preview
  const [failed, setFailed] = useState(null); // { decision, reason } that could not be saved
  const [drawer, setDrawer] = useState(false);
  const [asking, setAsking] = useState(null); // { mode: 'reject' | 'revise', keys }
  const [askError, setAskError] = useState(false);
  const [locked, setLocked] = useState(false);
  const [log, setLog] = useState(() => [
    { key: 'l1', time: now - 50 * 6e4, text: 'PR-2026-0416 · Oli dan filter mesin', decision: 'approve' },
    { key: 'l2', time: now - 22 * HOUR, text: 'PO-2026-000776 · Meja lipat ruang rapat', decision: 'reject', reason: 'Minta penawaran pembanding' },
    { key: 'l3', time: now - 27 * HOUR, text: 'PO-2026-000781 · Suku cadang mesin potong', decision: 'revise', reason: 'Jumlah perlu dicek lagi' },
    { key: 'l4', time: now - 46 * HOUR, text: 'CT-2026-0302 · Cuti tahunan 2 hari', decision: 'approve' },
    { key: 'l5', time: now - 49 * HOUR, text: 'RB-2026-0198 · Parkir dan tol kunjungan vendor', decision: 'approve' },
    { key: 'l6', time: now - 70 * HOUR, text: 'PR-2026-0409 · Lemari arsip ruang HRD', decision: 'reject', reason: 'Melebihi anggaran' },
    { key: 'l7', time: now - 73 * HOUR, text: 'PO-2026-000768 · Kabel data dan stop kontak', decision: 'approve' },
    { key: 'l8', time: now - 95 * HOUR, text: 'PR-2026-0401 · Sarung tangan kerja', decision: 'approve' },
  ]);
  const listRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const lockTimer = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(lockTimer.current);
    };
  }, []);

  const loading = mode === 'loading';
  const loadError = mode === 'error';
  const list = mode === 'empty' || loading || loadError ? [] : items;
  const isLate = (i) => ms(i.deadline) < now;
  // the rule of the inbox's Urgent tab: marked urgent, or the deadline is within 24 hours (or past)
  const isUrgent = (i) => i.urgent || ms(i.deadline) - now <= 24 * HOUR;
  const ofType = types.length ? list.filter((i) => types.includes(i.type)) : list;
  const passes = (i) => (!types.length || types.includes(i.type)) && (quick !== 'late' || isLate(i)) && (quick !== 'urgent' || isUrgent(i));
  const shown = list.filter(passes);
  const open = list.find((i) => i.key === openKey);

  /** Removes the decided documents, logs them and locks the row buttons for a moment. */
  const apply = (keys, decision, reason) => {
    const done = itemsRef.current.filter((i) => keys.includes(i.key));
    setItems((l) => l.filter((i) => !keys.includes(i.key)));
    setLog((l) => [...done.map((d) => ({ key: `${d.key}-${decision}-${Date.now()}`, docKey: d.key, time: Date.now(), fresh: true, text: `${d.number} · ${d.title}`, decision, reason })), ...l]);
    setLocked(true);
    clearTimeout(lockTimer.current);
    lockTimer.current = setTimeout(() => alive.current && setLocked(false), LOCK_MS);
  };
  /** The simulated server call: fails in the "Simpan gagal" preview, otherwise saves. */
  const save = async (keys, decision, reason) => {
    await wait();
    if (modeRef.current === 'fail') throw new Error('offline');
    if (alive.current) apply(keys, decision, reason);
  };
  /** Puts approved documents back in the queue and removes their log entries. */
  const restore = (keys) => {
    setItems((l) => [...l, ...start.filter((d) => keys.includes(d.key) && !l.some((x) => x.key === d.key))].sort((a, b) => a.order - b.order));
    setLog((l) => l.filter((e) => !(e.fresh && keys.includes(e.docKey) && e.decision === 'approve')));
  };
  // decisions from the inbox itself: its own message (with Undo) reports them, the preview just closes that document
  const fromInbox = (decision) => async (keys, reason) => {
    await save(keys, decision, reason);
    if (keys.includes(openKey)) {
      setOpenKey(null);
      setDrawer(false);
    }
  };

  /** Decides the open document from the preview; on failure the document stays and the preview offers Try again. */
  const decideOpen = async (decision, reason) => {
    const doc = open;
    if (!doc || busy) return false;
    setBusy(decision);
    setFailed(null);
    try {
      const rest = itemsRef.current.filter((i) => i.key !== doc.key && passes(i));
      const next = [...rest].sort((a, b) => ms(a.deadline) - ms(b.deadline))[0];
      await save([doc.key], decision, reason);
      if (!alive.current) return true;
      setOutcome({ key: doc.key, number: doc.number, decision, nextKey: next?.key ?? null });
      setOpenKey(null);
      return true;
    } catch {
      if (alive.current) setFailed({ decision, reason });
      return false;
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  const [undoing, setUndoing] = useState(false);
  const undoOutcome = async () => {
    const o = outcome;
    if (!o || undoing) return;
    setUndoing(true);
    await wait();
    if (!alive.current) return;
    setUndoing(false);
    restore([o.key]);
    setOutcome(null);
    setOpenKey(o.key);
    message.success(`${o.number} kembali menunggu persetujuan`);
  };
  const openDoc = (key) => {
    setOutcome(null);
    setFailed(null);
    setOpenKey(key);
  };
  // on narrow screens, once the drawer closes after a decision the row it came from is gone: focus the list instead
  const afterDrawer = (isOpen) => {
    if (isOpen || typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    const root = listRef.current;
    root?.querySelector('[data-slot="approval-inbox-item"][tabindex="0"]')?.focus() ?? root?.querySelector('[data-slot="approval-inbox-empty"]')?.focus();
  };

  // the tiles count the chosen document types with the same clock as the inbox; the first three also filter the list
  const tiles = [
    { title: 'Menunggu Anda', value: ofType.length, icon: <InboxIcon />, color: 'primary', filter: null, action: 'Tampilkan semua yang menunggu Anda' },
    { title: 'Mendesak', value: ofType.filter(isUrgent).length, icon: <HourglassIcon />, color: 'warning', filter: 'urgent', action: 'Saring: mendesak' },
    { title: 'Lewat SLA', value: ofType.filter(isLate).length, icon: <AlarmClockIcon />, color: 'danger', filter: 'late', action: 'Saring: lewat SLA' },
    { title: 'Total nilai', value: sum(ofType, (i) => i.amount ?? 0), icon: <WalletIcon />, color: 'info', formatter: shortRupiah },
  ];

  // keeps the number while the dialog closes
  const askingDoc = asking && list.find((i) => i.key === asking.keys[0]);
  const lastAsked = useRef('');
  if (askingDoc) lastAsked.current = askingDoc.number;
  const askingNumber = lastAsked.current;

  const nextDoc = outcome?.nextKey != null ? list.find((i) => i.key === outcome.nextKey) : undefined;
  let preview;
  if (outcome) preview = <Outcome outcome={outcome} next={nextDoc} undoing={undoing} onUndo={undoOutcome} onNext={() => openDoc(outcome.nextKey)} />;
  else if (open)
    preview = (
      <Preview
        doc={open}
        busy={busy}
        failed={failed}
        onApprove={() => decideOpen('approve')}
        onRevise={() => setAsking({ mode: 'revise', keys: [open.key] })}
        onReject={() => setAsking({ mode: 'reject', keys: [open.key] })}
        onRetry={() => (failed.decision === 'approve' ? decideOpen('approve') : (setAskError(false), setAsking({ mode: failed.decision, keys: [open.key] })))}
      />
    );
  else if (loading) preview = <p className="text-sm text-ink/65 dark:text-ink-dark/65">Memuat dokumen…</p>;
  else if (loadError) preview = <p className="text-sm text-ink/65 dark:text-ink-dark/65">Daftar belum bisa dimuat.</p>;
  else preview = <Empty image={<InboxIcon className="size-8" />} description={list.length ? 'Pilih dokumen di daftar untuk melihat isinya' : 'Semua beres, tidak ada yang menunggu Anda'} />;

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="approval-inbox" waiting={list.length} title="Persetujuan" breadcrumb={[{ title: 'Persetujuan' }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex max-w-full flex-wrap items-center gap-2">
            <span id={`${previewId}-state`}>Keadaan</span>
            <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={mode} onChange={setMode} />
          </span>
        </div>

        <Row gutter={[16, 16]} className="mb-4">
          {tiles.map((t) => (
            <Col key={t.title} xs={24} sm={12} xl={6}>
              <Card className={`relative h-full ${t.filter && quick === t.filter ? 'ring-2 ring-primary/60' : ''}`} hoverable={!!t.action}>
                <Statistic variant="tile" icon={t.icon} color={t.color} title={t.title} value={t.value} formatter={t.formatter} loading={loading} />
                {t.action && (
                  <button
                    type="button"
                    aria-pressed={quick === t.filter}
                    onClick={() => setQuick(quick === t.filter ? null : t.filter)}
                    className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span className="sr-only">{t.action}</span>
                  </button>
                )}
              </Card>
            </Col>
          ))}
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={14}>
            <Card>
              <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Jenis dokumen">
                <Tag.CheckableTag checked={!types.length} onChange={() => setTypes([])}>
                  Semua jenis ({list.length})
                </Tag.CheckableTag>
                {Object.keys(DOC_TYPES).map((t) => (
                  <Tag.CheckableTag key={t} checked={types.includes(t)} onChange={(on) => setTypes((l) => (on ? [...l, t] : l.filter((x) => x !== t)))}>
                    {DOC_TYPES[t].label} ({list.filter((i) => i.type === t).length})
                  </Tag.CheckableTag>
                ))}
              </div>
              {quick && (
                <p role="status" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  Hanya {quick === 'late' ? 'yang lewat SLA' : 'yang mendesak'}: {shown.length} dokumen
                  <Button size="small" onClick={() => setQuick(null)}>
                    Tampilkan semua
                  </Button>
                </p>
              )}
              <div ref={listRef}>
                <ApprovalInbox
                  items={shown}
                  loading={loading}
                  error={loadError || undefined}
                  onRetry={() => setMode('normal')}
                  formatter={rupiah}
                  rejectReasons={REJECT_REASONS}
                  maxHeight={520}
                  onApprove={fromInbox('approve')}
                  onReject={fromInbox('reject')}
                  onUndo={async (keys) => {
                    await wait();
                    if (alive.current) restore(keys);
                  }}
                  onOpen={(item) => {
                    openDoc(item.key);
                    if (!wide) setDrawer(true);
                  }}
                  itemRender={(item, a) => (
                    <>
                      {a.checkbox}
                      <div
                        role="button"
                        tabIndex={-1}
                        aria-current={item.key === openKey ? 'true' : undefined}
                        onClick={a.open}
                        className={`flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 border-l-2 py-3 pr-2 pl-2 ${wide && item.key === openKey ? 'border-primary bg-primary/[0.08] dark:bg-primary/20' : 'border-transparent'}`}
                      >
                        <div className="min-w-0 flex-1 basis-56">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <Tag color={DOC_TYPES[item.type].color}>{item.type}</Tag>
                            <span className="font-medium">{item.number}</span>
                            {a.urgent && <Tag color="error">Mendesak</Tag>}
                            {item.delegatedFrom && <Tag color="processing">dari {item.delegatedFrom}</Tag>}
                          </div>
                          <div className="mt-0.5 truncate text-sm text-ink/70 dark:text-ink-dark/70">
                            {item.title} <span className="text-ink/65 dark:text-ink-dark/65">· {item.requester}</span>
                          </div>
                          {a.error && <div className="mt-0.5 text-sm text-danger dark:text-danger-light">{a.error}</div>}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          {a.amount && <span className="font-medium whitespace-nowrap tabular-nums">{a.amount}</span>}
                          <SlaBadge className="sm:w-32" variant="text" start={item.submittedAt} deadline={item.deadline} locale={SLA_ID} />
                        </div>
                      </div>
                      {/* right after a row leaves, the next row's buttons ignore clicks for a moment (a double click stays on one document) */}
                      <div className={locked ? 'pointer-events-none flex opacity-50' : 'flex'}>{a.buttons}</div>
                    </>
                  )}
                />
              </div>
            </Card>
          </Col>

          <Col xs={24} xl={10}>
            <div className="grid gap-4">
              {wide && <Card title="Pratinjau dokumen">{preview}</Card>}
              <Card title="Keputusan Anda">
                <Timeline
                  items={(allLog ? log : log.slice(0, LOG_SHOWN)).map((l) => ({
                    key: l.key,
                    color: DECISION[l.decision].color,
                    title: l.fresh ? 'baru saja' : `${shortDay(l.time)} ${formatTime(l.time)}`,
                    content: (
                      <span>
                        {l.text} <span className="text-ink/65 dark:text-ink-dark/65">{DECISION[l.decision].label}</span>
                        {l.reason && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">Alasan: {l.reason}</span>}
                      </span>
                    ),
                  }))}
                />
                {log.length > LOG_SHOWN && (
                  <Button type="link" className="px-0" aria-expanded={allLog} onClick={() => setAllLog((v) => !v)}>
                    {allLog ? 'Tampilkan lebih sedikit' : `Lihat semua keputusan (${log.length})`}
                  </Button>
                )}
              </Card>
            </div>
          </Col>
        </Row>

        <Drawer
          open={!wide && drawer && (!!open || !!outcome)}
          onClose={() => setDrawer(false)}
          afterOpenChange={afterDrawer}
          title={open ? open.number : (outcome?.number ?? '')}
          width={520}
        >
          {preview}
        </Drawer>

        <ReasonModal
          open={!!asking}
          title={asking?.mode === 'revise' ? `Kembalikan ${askingNumber} untuk revisi` : `Tolak ${askingNumber}`}
          description={
            <>
              {asking?.mode === 'revise' ? 'Pemohon bisa memperbaiki lalu mengajukan lagi.' : 'Alasan ini dikirim ke pemohon lewat email dan notifikasi.'}
              {askError && (
                <span role="alert" className="mt-2 block text-danger dark:text-danger-light">
                  Keputusan belum tersimpan. Alasan Anda tetap ada, coba lagi.
                </span>
              )}
            </>
          }
          reasons={asking?.mode === 'revise' ? REVISE_REASONS : REJECT_REASONS}
          required
          danger={asking?.mode === 'reject'}
          okText={asking?.mode === 'revise' ? 'Kembalikan' : 'Tolak'}
          onOk={async (reason) => {
            setAskError(false);
            const ok = await decideOpen(asking.mode, reason);
            if (!alive.current) return;
            if (ok) setAsking(null);
            else setAskError(true);
          }}
          onCancel={() => {
            if (busy) return;
            setAsking(null);
            setAskError(false);
          }}
        />
      </CommonShell>
    </ConfigProvider>
  );
}
