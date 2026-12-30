/**
 * title: Form klaim biaya
 * title.en: Reimbursement claim form
 * description: Halaman klaim biaya karyawan siap salin, dari mengisi sampai dibayar. "Klaim saya" di menu membuka daftar klaim (Table) dengan status berupa kata; nomor klaim membuka rinciannya: klaim Perlu revisi menampilkan alasan dan tombol "Perbaiki dan ajukan ulang", klaim Ditolak alasannya, klaim Dibayar tanggal transfer. Form klaim: isian per Card, baris biaya (tanggal, kategori dengan batasnya, keterangan, jumlah, jumlah malam untuk hotel, foto struk lewat Upload dengan batas ukuran) dengan peringatan lewat batas kebijakan, lewat 30 hari, dan struk yang mirip baris lain; tombol Baca struk membuka ExtractReview di Drawer (memuat, gagal + Coba lagi, menutup dengan hasil periksa bertanya dulu). Hapus baris memberi pesan dengan Urungkan. Ajukan memeriksa isian dan semua baris sekaligus (ringkasan galat bertautan), tombolnya menunggu selama mengirim, gagal memberi "Coba lagi"; setelah diajukan isian terkunci dengan "Tarik kembali". Pindah menu atau remah dengan perubahan bertanya "Simpan draf / Buang perubahan / Lanjut mengisi". Uang muka yang lebih besar dari total menampilkan jumlah yang dikembalikan. Menu hanya berisi halaman untuk karyawan. Centang "Simulasi: server gagal" untuk mencoba jalur gagal.
 * description.en: A ready-to-copy employee expense claim page, from filling in to paid. "My claims" in the menu opens a claim list (Table) with the status in words; a claim number opens its details: a claim needing revision shows the reason and "Fix and resubmit", a rejected claim its reason, a paid claim the transfer date. The claim form: fields in Cards, expense lines (date, category with its limit, description, amount, nights for a hotel, receipt photo through Upload with a size limit) with warnings for an amount over the policy limit, a cost older than 30 days and a receipt that looks like another line's; Read receipt opens ExtractReview in a Drawer (loading, failure with Try again, closing with reviewed fields asks first). Removing a line shows a message with Undo. Submit checks the fields and all lines at once (linked error summary), the button waits while sending, a failure offers "Try again"; once submitted the fields lock with "Withdraw". Leaving through the menu or breadcrumb with changes asks "Save draft / Discard changes / Keep editing". A cash advance larger than the total shows the amount to return. The menu holds only the employee's pages. Tick "Simulation: server fails" to try the failure path.
 * iframe: 1000
 */
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  ArrowLeftIcon,
  Avatar,
  Button,
  CameraIcon,
  Card,
  Checkbox,
  Col,
  CurrencyInput,
  DatePicker,
  Descriptions,
  Drawer,
  ExtractReview,
  Form,
  Input,
  InputNumber,
  Modal,
  PlusIcon,
  Radio,
  Row,
  SaveIcon,
  ScanLineIcon,
  Select,
  SendIcon,
  Table,
  Tag,
  TaxSummary,
  Trash2Icon,
  Undo2Icon,
  Upload,
  initialsOf,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, formatDate, rupiah } from '../templates-shared/_data.js';
import { EMPLOYEE, EMPLOYEE_MENU, EMPLOYEE_NOTIFICATIONS, FIN_APP } from '../templates-fin-shared/_menu.jsx';
import {
  CASH_ADVANCE,
  CLAIM_CATEGORIES,
  CLAIM_MAX_AGE_DAYS,
  CLAIM_STATUSES,
  COST_CENTERS,
  EXTRACT_ID,
  LOCATIONS,
  MY_CLAIMS,
  RECEIPT_FIELDS,
  RECEIPT_MAX_MB,
  RECEIPT_SRC,
  TODAY,
  isoDate,
} from '../templates-fin-shared/_data.js';

/** Claims above this need the finance director as well. */
const DIRECTOR_LIMIT = 5_000_000;
/** Costs dated before this are past the claim deadline. */
const OLDEST_DATE = isoDate(NOW - CLAIM_MAX_AGE_DAYS * 864e5);
/** Who still has to decide, in the order of the approval chain. */
const approvedText = (director) => (director ? 'disetujui Sari Dewi, diverifikasi keuangan, dan disetujui direktur keuangan Agus Salim' : 'disetujui Sari Dewi dan diverifikasi keuangan');
const ACCOUNT = 'Bank A ···5531';

const categoryOf = (value) => CLAIM_CATEGORIES.find((c) => c.value === value);
const limitText = (c) => (c.limit > 0 ? `${rupiah(c.limit)} per ${c.per ?? 'struk'}` : 'tanpa batas');
/** The limit of one line: per night for a hotel (0 = no limit). */
const lineLimit = (line) => {
  const c = categoryOf(line.category);
  if (!c?.limit) return 0;
  return c.per ? c.limit * Math.max(1, line.nights || 1) : c.limit;
};
const isOver = (line) => lineLimit(line) > 0 && line.amount > lineLimit(line);
const isLate = (line) => !!line.date && line.date < OLDEST_DATE;
const needsNote = (line) => isOver(line) || isLate(line);
const claimTotal = (lines) => (lines ?? []).reduce((s, l) => s + (l.amount || 0), 0);
const clock = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const joinWords = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} dan ${words[words.length - 1]}` : words[0]);
const POLICY = `Struk wajib untuk setiap baris. Batas: ${CLAIM_CATEGORIES.filter((c) => c.limit > 0)
  .map((c) => `${c.label.toLowerCase()} ${limitText(c)}`)
  .join(', ')}; ${joinWords(CLAIM_CATEGORIES.filter((c) => !c.limit).map((c) => c.label.toLowerCase()))} tanpa batas. Biaya di atas batas diganti penuh bila atasan menyetujui alasannya; bila tidak, diganti sampai batasnya. Klaim diajukan paling lambat ${CLAIM_MAX_AGE_DAYS} hari setelah tanggal biaya.`;

/** What is still missing on a line, as short texts (empty = complete). */
function problemsOf(line) {
  const out = [];
  if (!line.date) out.push('tanggal');
  if (!line.category) out.push('kategori');
  if (!line.description || line.description.trim().length < 3) out.push('keterangan');
  if (!(line.amount > 0)) out.push('jumlah');
  if (categoryOf(line.category)?.per && !(line.nights > 0)) out.push('jumlah malam');
  if (!line.receipt?.length) out.push('foto struk');
  return out;
}

/** Index of an earlier line that looks like the same receipt (same file, or same date, category and amount); -1 if none. */
function similarLine(lines, i) {
  const line = lines[i];
  const file = line.receipt?.[0]?.name;
  return lines.findIndex((o, j) => j < i && ((file && o.receipt?.[0]?.name === file) || (!!o.date && o.date === line.date && o.amount > 0 && o.amount === line.amount && o.category === line.category)));
}

/** Every line is complete; one message names each incomplete line, so all problems show after one submit. */
const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Tambahkan minimal satu baris biaya'));
    const bad = list.map((l, i) => [i, problemsOf(l)]).filter(([, p]) => p.length);
    if (bad.length) return Promise.reject(new Error(bad.map(([i, p]) => `Baris ${i + 1} belum lengkap: ${joinWords(p)}`).join('. ')));
    return Promise.resolve();
  },
};

/** The visible label of a line field, with the * of a required one; a click on it goes to the field. */
function LineLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-ink/65 dark:text-ink-dark/65">
      {children}
      <span aria-hidden="true" className="ml-0.5 text-danger-strong dark:text-danger-light">
        *
      </span>
    </label>
  );
}

/** One expense line: number and remove button on top, fields in a responsive grid, the receipt and the policy checks below. */
function ClaimLine({ line, index, similar, showErrors, locked, onChange, onRemove, canRemove }) {
  const n = index + 1;
  const set = (patch) => onChange({ ...line, ...patch });
  const problems = showErrors ? problemsOf(line) : [];
  const bad = (f) => (problems.includes(f) ? 'error' : undefined);
  const category = categoryOf(line.category);
  const id = (f) => `claim-line-${line.key}-${f}`;

  // a Form.Item of its own: the fields of this line do not take the id or the error look of the whole list
  return (
    <Form.Item noStyle>
      <li className="rounded-lg border border-line p-3 dark:border-line-dark" aria-label={`Baris biaya ${n}`}>
        <div className="mb-2 flex items-center gap-2">
          <span className="text-sm font-medium">Baris {n}</span>
          {!locked && (
            <Button size="small" type="text" danger icon={<Trash2Icon />} className="ml-auto" disabled={!canRemove} disabledReason="Klaim perlu minimal satu baris" onClick={onRemove} aria-label={`Hapus baris ${n}`} />
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <LineLabel htmlFor={id('date')}>Tanggal</LineLabel>
            <DatePicker id={id('date')} value={line.date} onChange={(v) => set({ date: v })} max={TODAY} status={bad('tanggal')} placeholder="Pilih tanggal" className="w-full" aria-label={`Tanggal baris ${n}`} />
          </div>
          <div>
            <LineLabel htmlFor={id('category')}>Kategori</LineLabel>
            <Select
              id={id('category')}
              value={line.category}
              onChange={(v) => set({ category: v, nights: categoryOf(v)?.per ? (line.nights ?? 1) : undefined })}
              options={CLAIM_CATEGORIES}
              status={bad('kategori')}
              placeholder="Pilih kategori"
              className="w-full"
              aria-label={`Kategori baris ${n}`}
              aria-required
            />
            {category && <span className="mt-1 block text-xs text-ink/65 dark:text-ink-dark/65">{category.limit > 0 ? `Batas ${limitText(category)}` : 'Tanpa batas'}</span>}
          </div>
          <div>
            <LineLabel htmlFor={id('amount')}>Jumlah</LineLabel>
            <CurrencyInput id={id('amount')} value={line.amount ?? null} onChange={(v) => set({ amount: v })} min={0} status={bad('jumlah')} className="w-full" aria-label={`Jumlah baris ${n}`} />
          </div>
          {category?.per && (
            <div>
              <LineLabel htmlFor={id('nights')}>Jumlah malam</LineLabel>
              <InputNumber id={id('nights')} value={line.nights ?? null} onChange={(v) => set({ nights: v })} min={1} max={30} status={bad('jumlah malam')} className="w-full" aria-label={`Jumlah malam baris ${n}`} />
            </div>
          )}
          <div className={category?.per ? 'sm:col-span-2' : 'sm:col-span-3'}>
            <LineLabel htmlFor={id('description')}>Keterangan</LineLabel>
            <Input
              id={id('description')}
              value={line.description}
              onChange={(e) => set({ description: e.target.value })}
              status={bad('keterangan')}
              placeholder="mis. Taksi ke kantor pelanggan"
              maxLength={80}
              aria-label={`Keterangan baris ${n}`}
              aria-required
            />
          </div>
        </div>
        <Upload
          className="mt-3"
          fileList={line.receipt}
          onChange={({ fileList }) => set({ receipt: fileList })}
          beforeUpload={() => false}
          maxCount={1}
          maxSize={RECEIPT_MAX_MB * 1024 * 1024}
          accept="image/*,.pdf"
          disabled={locked}
        >
          <Button size="small" icon={<CameraIcon />} danger={!!bad('foto struk')} disabled={locked} aria-label={`${line.receipt?.length ? 'Ganti struk' : 'Foto struk (wajib)'} baris ${n}`}>
            {line.receipt?.length ? 'Ganti struk' : 'Foto struk (wajib)'}
          </Button>
        </Upload>
        <div className="mt-2 flex flex-wrap gap-2 empty:hidden">
          {isOver(line) && (
            <Tag color="warning" className="whitespace-normal">
              Lewat batas {rupiah(lineLimit(line))}
              {category?.per ? ` (${line.nights || 1} malam)` : ''}, perlu alasan di catatan
            </Tag>
          )}
          {isLate(line) && (
            <Tag color="warning" className="whitespace-normal">
              Lewat {CLAIM_MAX_AGE_DAYS} hari dari tanggal biaya, perlu alasan di catatan
            </Tag>
          )}
          {similar >= 0 && (
            <Tag color="warning" className="whitespace-normal">
              Struk ini mirip baris {similar + 1}. Pastikan bukan struk yang sama.
            </Tag>
          )}
        </div>
        {problems.length > 0 && <p className="mt-2 text-xs text-danger-strong dark:text-danger-light">Lengkapi {joinWords(problems)}</p>}
      </li>
    </Form.Item>
  );
}

/** The expense lines as one form field (value = lines), so the form checks them together with the other fields. */
function ClaimLinesField({ value, onChange, id, showErrors, locked, onRemove }) {
  const lines = value ?? [];
  return (
    <div id={id} tabIndex={-1} className="w-full outline-none">
      <ol className="grid gap-3">
        {lines.map((line, i) => (
          <ClaimLine
            key={line.key}
            line={line}
            index={i}
            similar={similarLine(lines, i)}
            showErrors={showErrors}
            locked={locked}
            canRemove={lines.length > 1}
            onChange={(next) => onChange(lines.map((l) => (l.key === line.key ? next : l)))}
            onRemove={() => onRemove(line.key)}
          />
        ))}
      </ol>
    </div>
  );
}

/** The bar stuck to the bottom: amount to transfer, draft time, Save draft and Submit (or Withdraw once submitted). */
function ActionBar({ net, refund, locked, savedAt, onSaveDraft, onWithdraw }) {
  const { submitting } = Form.useStatus();
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">
        {refund > 0 ? 'Kembalikan' : 'Ditransfer'} <strong className="ml-1 text-base text-ink tabular-nums dark:text-ink-dark">{rupiah(refund > 0 ? refund : net)}</strong>
      </span>
      {savedAt && !locked && (
        <span className="text-xs text-ink/65 dark:text-ink-dark/65" role="status">
          Draf tersimpan {clock(savedAt)}
        </span>
      )}
      <span className="ml-auto flex flex-wrap gap-2">
        {locked ? (
          <Button icon={<Undo2Icon />} onClick={onWithdraw}>
            Tarik kembali
          </Button>
        ) : (
          <>
            <Button icon={<SaveIcon />} onClick={onSaveDraft} disabled={submitting}>
              Simpan draf
            </Button>
            <Button type="primary" htmlType="submit" icon={<SendIcon />} loading={submitting}>
              {submitting ? 'Mengajukan...' : 'Ajukan'}
            </Button>
          </>
        )}
      </span>
    </div>
  );
}

/** Approval steps of a claim, following its status and value. */
function approvalOf(claim, total) {
  const s = claim.status;
  const sent = s !== 'draft';
  const director =
    total > DIRECTOR_LIMIT
      ? { title: 'Direktur keuangan', approver: { name: 'Agus Salim' }, status: s === 'approved' || s === 'paid' ? 'approved' : 'waiting' }
      : { title: 'Direktur keuangan', approver: { name: 'Agus Salim' }, status: 'skipped', comment: `Hanya untuk klaim di atas ${rupiah(DIRECTOR_LIMIT)}` };
  const manager = { title: 'Atasan langsung', approver: { name: 'Sari Dewi', description: 'Manajer Penjualan' }, status: sent ? 'pending' : 'waiting' };
  const finance = { title: 'Verifikasi keuangan', approver: { name: 'Lestari Wulandari', description: 'Staf Keuangan' }, status: 'waiting' };
  if (s === 'rejected') Object.assign(manager, { status: 'rejected', comment: claim.reason, time: claim.reasonAt });
  if (s === 'revision' || s === 'approved' || s === 'paid') Object.assign(manager, { status: 'approved' });
  if (s === 'revision') Object.assign(finance, { status: 'revision', comment: claim.reason, time: claim.reasonAt });
  if (s === 'approved') Object.assign(finance, { status: 'pending' });
  if (s === 'paid') Object.assign(finance, { status: 'approved', time: claim.paidAt });
  return [{ title: 'Pemohon', approver: { name: EMPLOYEE.name, description: EMPLOYEE.description }, status: sent ? 'approved' : 'waiting', time: claim.submitted ?? undefined }, manager, finance, director];
}

const FLOW_ID = { approved: 'Disetujui', rejected: 'Ditolak', revision: 'Revisi', pending: 'Menunggu', waiting: 'Belum', skipped: 'Dilewati' };

/** The status as a word, with the reason or the transfer date under it. */
function StatusCell({ claim }) {
  const s = CLAIM_STATUSES[claim.status];
  return (
    <span>
      <Tag color={s.color}>{s.label}</Tag>
      {claim.status === 'paid' && <span className="mt-1 block text-xs text-ink/65 dark:text-ink-dark/65">Ditransfer {formatDate(claim.paidAt)}</span>}
      {(claim.status === 'revision' || claim.status === 'rejected') && <span className="mt-1 block text-xs text-ink/65 dark:text-ink-dark/65">{claim.reason}</span>}
    </span>
  );
}

/** "Klaim saya": every claim of the employee with its status in words. */
function ClaimList({ claims, onOpen, onNew }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);
  const columns = [
    {
      title: 'Nomor',
      dataIndex: 'number',
      width: 150,
      render: (v, r) => (
        <Button type="link" className="h-auto w-full justify-start p-0" onClick={() => onOpen(r.number)}>
          {v}
        </Button>
      ),
    },
    { title: 'Judul', dataIndex: 'title', render: (v) => v || <span className="text-ink/65 dark:text-ink-dark/65">Belum diberi judul</span> },
    { title: 'Diajukan', dataIndex: 'submitted', width: 130, filterType: 'date', responsive: ['md'], sorter: (a, b) => (a.submitted ?? '9').localeCompare(b.submitted ?? '9'), render: (v) => (v ? formatDate(v) : '-') },
    { title: 'Total', key: 'total', align: 'right', width: 140, render: (_, r) => <span className="tabular-nums">{rupiah(claimTotal(r.lines))}</span> },
    { title: 'Status', dataIndex: 'status', width: 260, render: (_, r) => <StatusCell claim={r} /> },
  ];
  return (
    <Card
      title="Klaim saya"
      extra={
        <Button size="small" type="primary" icon={<PlusIcon />} onClick={onNew}>
          Ajukan klaim
        </Button>
      }
    >
      <Table rowKey="number" dataSource={claims} columns={columns} loading={loading} pagination={false} getRowLabel={(r) => r.number} locale={{ emptyText: 'Belum ada klaim' }} />
    </Card>
  );
}

/** One claim read-only: status with what to do next, the lines and the approval chain. */
function ClaimDetail({ claim, onBack, onFix }) {
  const total = claimTotal(claim.lines);
  const s = CLAIM_STATUSES[claim.status];
  const columns = [
    { title: 'Tanggal', dataIndex: 'date', width: 120, render: (v) => formatDate(v) },
    { title: 'Kategori', dataIndex: 'category', width: 140 },
    { title: 'Keterangan', dataIndex: 'description' },
    { title: 'Jumlah', dataIndex: 'amount', align: 'right', width: 130, render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
    { title: 'Struk', key: 'receipt', width: 150, responsive: ['md'], render: (_, r) => r.receipt?.[0]?.name ?? <span className="text-danger-strong dark:text-danger-light">Belum ada</span> },
  ];
  return (
    <>
      <Button icon={<ArrowLeftIcon />} className="mb-4" onClick={onBack}>
        Kembali ke Klaim saya
      </Button>
      {claim.status === 'revision' && (
        <Alert
          type="warning"
          showIcon
          className="mb-4"
          message="Klaim perlu diperbaiki"
          description={`${claim.reason} (${claim.reasonBy}, ${formatDate(claim.reasonAt)})`}
          action={
            <Button size="small" type="primary" onClick={onFix}>
              Perbaiki dan ajukan ulang
            </Button>
          }
        />
      )}
      {claim.status === 'rejected' && <Alert type="error" showIcon className="mb-4" message="Klaim ditolak" description={`${claim.reason} (${claim.reasonBy}, ${formatDate(claim.reasonAt)})`} />}
      {claim.status === 'paid' && (
        <Alert type="success" showIcon className="mb-4" message={`Ditransfer ${formatDate(claim.paidAt)}`} description={`${rupiah(Math.max(0, total - (claim.advance || 0)))} ke rekening ${ACCOUNT}.`} />
      )}
      {claim.status === 'approved' && <Alert type="info" showIcon className="mb-4" message="Disetujui, menunggu transfer" description={`Disetujui ${claim.approvedBy}. Keuangan memverifikasi lalu mentransfer ke ${ACCOUNT}.`} />}
      {claim.status === 'submitted' && <Alert type="info" showIcon className="mb-4" message="Menunggu persetujuan atasan" />}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card
            title={
              <span className="flex flex-wrap items-center gap-2">
                {claim.title || 'Belum diberi judul'} <Tag color={s.color}>{s.label}</Tag>
              </span>
            }
            className="mb-4"
          >
            <Descriptions
              size="small"
              column={{ xs: 1, md: 2 }}
              className="mb-4"
              items={[
                { label: 'Nomor', children: claim.number },
                { label: 'Diajukan', children: claim.submitted ? formatDate(claim.submitted) : '-' },
                { label: 'Jenis klaim', children: claim.purpose },
                { label: 'Total', children: rupiah(total) },
              ]}
            />
            <Table rowKey="key" dataSource={claim.lines} columns={columns} pagination={false} size="small" />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Persetujuan">
            <ApprovalFlow items={approvalOf(claim, total)} locale={FLOW_ID} />
          </Card>
        </Col>
      </Row>
    </>
  );
}

/** The claim form; mounted fresh for each claim opened. */
function ClaimForm({ claim, formRef, savedAt, setDirty, onSaveDraft, onSubmitted, onWithdraw, onOpenList }) {
  const [form] = Form.useForm();
  formRef.current = form;
  const [lines, setLines] = useState(claim.lines);
  const [advance, setAdvance] = useState(claim.advance ?? 0);
  const [tried, setTried] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'success', net, refund, title, director } | { type: 'error', text }
  const [fail, setFail] = useState(false);
  const [reading, setReading] = useState(false);
  const [readState, setReadState] = useState('loading'); // loading | error | ready
  const [reviewTouched, setReviewTouched] = useState(false);
  const noticeRef = useRef(null);
  const alive = useRef(true);
  const timers = useRef([]);
  const undoKeys = useRef([]);

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    const keys = undoKeys.current;
    return () => {
      alive.current = false;
      pending.forEach(clearTimeout);
      // "Urungkan" of this form makes no sense once it is gone
      keys.forEach((k) => message.destroy(k));
    };
  }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(() => alive.current && fn(), ms));

  // the result takes focus, so it is read out and its button is one Tab away
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const locked = claim.status === 'submitted';
  const total = claimTotal(lines);
  const used = advance || 0;
  const net = Math.max(0, total - used);
  const refund = Math.max(0, used - total);
  const noteCount = lines.filter(needsNote).length;

  /** Lines changed by the page (add, remove, undo, receipt): the form value, the copy here, and the check if it showed an error. */
  const applyLines = (next) => {
    form.setFieldValue('lines', next);
    setLines(next);
    setDirty(true);
    if (form.getFieldError('lines').length) void form.validateField('lines');
  };
  const addLine = (patch = {}) => {
    const list = form.getFieldValue('lines') ?? [];
    applyLines([...list, { key: Math.max(0, ...list.map((l) => l.key)) + 1, date: TODAY, receipt: [], ...patch }]);
  };
  const removeLine = (key) => {
    const list = form.getFieldValue('lines') ?? [];
    const at = list.findIndex((l) => l.key === key);
    if (at < 0) return;
    const removed = list[at];
    applyLines(list.filter((l) => l.key !== key));
    const msgKey = `claim-line-removed-${key}`;
    undoKeys.current.push(msgKey);
    message.open({
      key: msgKey,
      type: 'info',
      content: `Baris ${at + 1} dihapus${removed.receipt?.length ? ' beserta foto struknya' : ''}`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          if (!alive.current) return;
          const now = form.getFieldValue('lines') ?? [];
          if (now.some((l) => l.key === key)) return;
          const next = [...now];
          next.splice(Math.min(at, next.length), 0, removed);
          applyLines(next);
        },
      },
    });
  };

  // Read receipt: a moment of reading, then the fields (or a failure with "Coba lagi")
  const loadReceipt = () => {
    setReadState('loading');
    later(() => setReadState(fail ? 'error' : 'ready'), 900);
  };
  const openReader = () => {
    setReviewTouched(false);
    setReading(true);
    loadReceipt();
  };
  const closeReader = () => {
    if (!reviewTouched) return setReading(false);
    Modal.confirm({
      title: 'Tutup tanpa memakai hasil baca?',
      content: 'Isian yang sudah Anda periksa akan hilang.',
      cancelText: 'Lanjut memeriksa',
      okText: 'Tutup',
      okButtonDanger: true,
      onOk: () => setReading(false),
    });
    return undefined;
  };
  const fromReceipt = (values) => {
    addLine({
      date: values.date ?? TODAY,
      category: values.category,
      description: [values.description, values.items].filter(Boolean).join(' · '),
      amount: Number(values.amount) || null,
      receipt: [{ uid: `scan-${Date.now()}`, name: 'struk-rumah-makan.jpg', status: 'done' }],
    });
    setReading(false);
    message.success('Baris biaya ditambahkan dari struk');
  };

  // pretend request: 1.2 s, then sent or a failure
  const submit = (values) =>
    new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Server tidak menjawab')) : resolve()), 1200)).then(
      () => {
        if (!alive.current) return;
        onSubmitted(values);
        setNotice({ type: 'success', title: values.title, net, refund, director: total > DIRECTOR_LIMIT });
        window.scrollTo({ top: 0 });
      },
      (e) => {
        if (alive.current) setNotice({ type: 'error', text: e.message });
        throw e; // tells the Form the send failed: the values stay for "Coba lagi"
      },
    );

  return (
    <>
      {claim.status === 'revision' && (
        <Alert type="warning" showIcon className="mb-4" message="Perbaiki klaim ini lalu ajukan ulang" description={`${claim.reason} (${claim.reasonBy})`} />
      )}
      {notice && (
        <div ref={noticeRef} tabIndex={-1} className="mb-4 outline-none">
          {notice.type === 'success' ? (
            <Alert
              type="success"
              showIcon
              message={`Klaim ${claim.number} "${notice.title}" diajukan`}
              description={
                notice.refund > 0
                  ? `Uang muka lebih besar dari total klaim: kembalikan ${rupiah(notice.refund)} ke keuangan setelah ${approvedText(notice.director)}.`
                  : `${rupiah(notice.net)} akan ditransfer ke ${ACCOUNT} setelah ${approvedText(notice.director)}.`
              }
              action={
                <Button size="small" onClick={onOpenList}>
                  Lihat Klaim saya
                </Button>
              }
              closable
              onClose={() => setNotice(null)}
            />
          ) : (
            <Alert
              type="error"
              showIcon
              message={`Klaim belum terkirim: ${notice.text}.`}
              description="Isian Anda masih ada. Coba lagi sebentar lagi."
              action={
                <Button size="small" onClick={() => form.submit()}>
                  Coba lagi
                </Button>
              }
            />
          )}
        </div>
      )}

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="large" variant="gradient">
            {initialsOf(EMPLOYEE.name)}
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{EMPLOYEE.name}</h2>
              <Tag color={CLAIM_STATUSES[claim.status].color}>{CLAIM_STATUSES[claim.status].label}</Tag>
            </div>
            <p className="text-sm text-ink/65 dark:text-ink-dark/65">
              {claim.number} · NIK 2019-0412 · {EMPLOYEE.description}
            </p>
          </div>
          <Descriptions
            className="w-full sm:w-auto"
            size="small"
            column={1}
            items={[
              { label: 'Rekening', children: ACCOUNT },
              { label: 'Sisa uang muka', children: rupiah(CASH_ADVANCE) },
            ]}
          />
        </div>
      </Card>

      {locked && (
        <Alert
          type="info"
          showIcon
          className="mb-4"
          message="Klaim sudah diajukan, isian terkunci"
          description='Selama atasan belum memutuskan, pilih "Tarik kembali" untuk mengubahnya.'
        />
      )}

      <Checkbox className="mb-4" checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Simulasi: server gagal
      </Checkbox>

      <Form
        form={form}
        layout="vertical"
        requiredMark
        disabled={locked}
        initialValues={{ purpose: claim.purpose, title: claim.title, costCenter: claim.costCenter, location: claim.location, advance: claim.advance ?? 0, note: claim.note, lines: claim.lines }}
        onValuesChange={(changed, all) => {
          setDirty(true);
          if ('advance' in changed) setAdvance(changed.advance ?? 0);
          if ('lines' in changed) {
            setLines(all.lines ?? []);
            if (form.getFieldError('lines').length) void form.validateField('lines');
          }
          if (notice?.type === 'error') setNotice(null);
        }}
        onFinish={submit}
        onFinishFailed={() => setTried(true)}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={16}>
            <Card title="Informasi klaim" className="mb-4">
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="purpose" label="Jenis klaim">
                    <Radio.Group options={['Perjalanan dinas', 'Operasional', 'Jamuan pelanggan']} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="title" label="Judul klaim" rules={[{ required: true, message: 'Judul wajib diisi' }, { min: 5, message: 'Judul minimal 5 karakter' }]}>
                    <Input placeholder="mis. Kunjungan pelanggan Bandung" maxLength={80} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="costCenter" label="Pusat biaya" rules={[{ required: true, message: 'Pilih pusat biaya' }]}>
                    <Select placeholder="Pilih pusat biaya" showSearch options={COST_CENTERS} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="location" label="Lokasi kerja" rules={[{ required: true, message: 'Pilih lokasi' }]}>
                    <Select placeholder="Pilih lokasi" options={LOCATIONS.map((l) => ({ label: l, value: l }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="advance" label="Uang muka yang dipakai" extra="Dikurangkan dari total klaim; bila lebih besar, sisanya dikembalikan">
                    <CurrencyInput min={0} max={CASH_ADVANCE} className="w-full" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            <Card
              title="Rincian biaya"
              className="mb-4"
              extra={
                <Button size="small" icon={<ScanLineIcon />} onClick={openReader} disabled={locked}>
                  Baca struk
                </Button>
              }
            >
              <Form.Item name="lines" rules={[linesRule]} validateTrigger="submit" className="mb-0">
                <ClaimLinesField showErrors={tried} locked={locked} onRemove={removeLine} />
              </Form.Item>
              {!locked && (
                <Button type="dashed" block icon={<PlusIcon />} className="mt-3" onClick={() => addLine()}>
                  Tambah baris
                </Button>
              )}
            </Card>

            <Card title="Catatan" className="mb-4">
              <Form.Item
                name="note"
                label="Catatan untuk atasan"
                rules={[{ required: noteCount > 0, message: 'Jelaskan biaya yang lewat batas kebijakan atau lewat 30 hari' }]}
                extra={noteCount > 0 ? `${noteCount} baris lewat batas kebijakan atau lewat ${CLAIM_MAX_AGE_DAYS} hari, jelaskan alasannya.` : undefined}
              >
                <Input.TextArea rows={3} maxLength={500} showCount placeholder="Tujuan perjalanan, pelanggan yang dikunjungi, dan lainnya" />
              </Form.Item>
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Card title="Ringkasan" className="mb-4">
              <dl className="mb-3 grid grid-cols-2 gap-2 text-sm">
                <dt className="text-ink/65 dark:text-ink-dark/65">Baris biaya</dt>
                <dd className="text-right tabular-nums">{lines.length}</dd>
                <dt className="text-ink/65 dark:text-ink-dark/65">Struk terlampir</dt>
                <dd className="text-right tabular-nums">
                  {lines.filter((l) => l.receipt?.length).length} / {lines.length}
                </dd>
              </dl>
              <TaxSummary
                lines={lines.map((l) => ({ amount: l.amount || 0 }))}
                ppnRate={0}
                discount={Math.min(used, total)}
                inWords="total"
                wordsProps={{ lang: 'id' }}
                locale={{ subtotal: 'Total klaim', discount: 'Uang muka', net: 'Setelah uang muka', total: 'Ditransfer', inWords: 'Terbilang' }}
              />
              {refund > 0 && (
                <p className="mt-3 rounded-md border border-warning/40 px-3 py-2 text-sm" role="status">
                  Uang muka lebih besar dari total klaim. Kembalikan <strong className="tabular-nums">{rupiah(refund)}</strong> ke keuangan.
                </p>
              )}
            </Card>
            <Card title="Persetujuan" className="mb-4">
              <ApprovalFlow items={approvalOf(claim, total)} locale={FLOW_ID} />
            </Card>
            <Alert type="info" showIcon message="Kebijakan klaim" description={POLICY} />
          </Col>
        </Row>

        <ActionBar net={net} refund={refund} locked={locked} savedAt={savedAt} onSaveDraft={() => onSaveDraft(form.getFieldsValue())}
          onWithdraw={() => {
            setNotice(null);
            onWithdraw();
          }}
        />
      </Form>

      <Drawer open={reading} onClose={closeReader} title="Baca struk" width={980} destroyOnHidden>
        <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Periksa hasil baca foto struk, lalu pakai isian yang benar untuk menambah satu baris biaya.</p>
        <ExtractReview
          document={{ src: RECEIPT_SRC, alt: 'Foto struk Rumah Makan Sierra' }}
          fields={RECEIPT_FIELDS}
          threshold={0.85}
          previewHeight={460}
          locale={EXTRACT_ID}
          loading={readState === 'loading'}
          error={readState === 'error' ? 'Foto struk tidak bisa dibaca. Periksa koneksi, lalu coba lagi.' : undefined}
          onRetry={loadReceipt}
          onChange={(d) => setReviewTouched(Object.keys(d ?? {}).length > 0)}
          onSubmit={fromReceipt}
        />
      </Drawer>
    </>
  );
}

const PAGES = { list: 'Klaim saya', form: 'Ajukan klaim' };

export default function Demo() {
  const [claims, setClaims] = useState(MY_CLAIMS);
  const [view, setView] = useState('form'); // list | detail | form
  const [openNo, setOpenNo] = useState(MY_CLAIMS[0].number);
  const [formKey, setFormKey] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [leaving, setLeaving] = useState(null); // { view } | { label }
  const formRef = useRef(null);
  const claim = claims.find((c) => c.number === openNo) ?? claims[0];

  const updateClaim = (number, patch) => setClaims((list) => list.map((c) => (c.number === number ? { ...c, ...patch } : c)));

  /** Opens the newest draft, or a new empty claim when every claim was sent. */
  const openNew = () => {
    const draft = claims.find((c) => c.status === 'draft');
    if (draft) return openForm(draft.number);
    const number = `RB-2026-${String(Math.max(...claims.map((c) => Number(c.number.slice(-4)))) + 1).padStart(4, '0')}`;
    setClaims((list) => [{ number, title: '', purpose: 'Perjalanan dinas', costCenter: 'CC-120', location: 'Cabang Jakarta', advance: 0, status: 'draft', submitted: null, lines: [{ key: 1, date: TODAY, receipt: [] }] }, ...list]);
    return openForm(number);
  };
  function openForm(number) {
    setOpenNo(number);
    setFormKey((k) => k + 1);
    setSavedAt(null);
    setDirty(false);
    setView('form');
  }
  const go = (target) => {
    setDirty(false);
    if (target.view === 'list') setView('list');
    else if (target.view === 'form') openNew();
    else message.info(`Di aplikasi Anda, halaman pindah ke ${target.label}`);
  };

  const saveDraft = (values) => {
    const at = Date.now();
    updateClaim(claim.number, { ...values, lines: values.lines ?? claim.lines });
    setSavedAt(at);
    setDirty(false);
    message.success(`Draf tersimpan ${clock(at)}`);
  };

  // leaving the page with unsaved changes asks the browser first
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // the side menu and the breadcrumb of the frame switch pages here, and ask first when the form has changes
  // (in your app: the router and its leave guard)
  const onNavigate = (link, e) => {
    const { key, label } = link;
    const target = key === 'reimburse-list' || label === 'Klaim saya' || label === 'Penggantian biaya' ? { view: 'list' } : key === 'reimburse-new' ? { view: 'form' } : { label: label || 'halaman lain' };
    // the demo has no router: the page switches itself instead of following the link
    e.preventDefault();
    if (target.view && target.view === view) return;
    if (!dirty) {
      go(target);
      return;
    }
    setLeaving(target);
  };

  const finishLeave = (save) => {
    const target = leaving;
    setLeaving(null);
    if (save && formRef.current) saveDraft(formRef.current.getFieldsValue());
    go(target);
  };

  const title = view === 'list' ? 'Klaim saya' : view === 'detail' ? claim.number : claim.status === 'revision' ? 'Perbaiki klaim' : PAGES.form;
  const breadcrumb =
    view === 'detail'
      ? [{ title: 'Penggantian biaya', href: '#' }, { title: 'Klaim saya', href: '#' }, { title: claim.number }]
      : [{ title: 'Penggantian biaya', href: '#' }, { title: view === 'list' ? PAGES.list : PAGES.form }];

  return (
    <Shell app={FIN_APP} menu={EMPLOYEE_MENU} user={EMPLOYEE} notifications={EMPLOYEE_NOTIFICATIONS} active={view === 'form' ? 'reimburse-new' : 'reimburse-list'} title={title} breadcrumb={breadcrumb} onNavigate={onNavigate}>
      {view === 'list' && (
        <ClaimList
          claims={claims}
          onNew={openNew}
          onOpen={(number) => {
            const c = claims.find((x) => x.number === number);
            if (c.status === 'draft') return openForm(number);
            setOpenNo(number);
            return setView('detail');
          }}
        />
      )}
      {view === 'detail' && <ClaimDetail claim={claim} onBack={() => setView('list')} onFix={() => openForm(claim.number)} />}
      {view === 'form' && (
        <ClaimForm
          key={formKey}
          claim={claim}
          formRef={formRef}
          savedAt={savedAt}
          setDirty={setDirty}
          onSaveDraft={saveDraft}
          onSubmitted={(values) => {
            updateClaim(claim.number, { ...values, status: 'submitted', submitted: TODAY, reason: undefined });
            setDirty(false);
          }}
          onWithdraw={() => {
            updateClaim(claim.number, { status: 'draft', submitted: null });
            message.info('Klaim ditarik kembali dan bisa diubah lagi');
          }}
          onOpenList={() => setView('list')}
        />
      )}

      <Modal
        open={!!leaving}
        title="Simpan perubahan klaim?"
        onCancel={() => setLeaving(null)}
        initialFocus={() => document.querySelector('[data-leave-keep]')}
        footer={
          <>
            <Button data-leave-keep onClick={() => setLeaving(null)}>
              Lanjut mengisi
            </Button>
            <Button danger onClick={() => finishLeave(false)}>
              Buang perubahan
            </Button>
            <Button type="primary" icon={<SaveIcon />} onClick={() => finishLeave(true)}>
              Simpan draf
            </Button>
          </>
        }
      >
        Perubahan pada klaim ini belum disimpan. Simpan sebagai draf supaya bisa dilanjutkan nanti, atau buang perubahannya.
      </Modal>
    </Shell>
  );
}
