/**
 * title: Detail Purchase Request
 * title.en: Purchase request detail
 * description: Halaman detail siap salin: DocumentHeader dengan nomor, status, siapa yang ditunggu, total termasuk PPN, tanggal dibutuhkan, sisa SLA, dan tombol keputusan. Setujui meminta konfirmasi berisi nomor, total, dan penyetuju berikutnya; tolak dan minta revisi wajib beralasan lewat ReasonModal. Saat menyimpan tombol menunggu, dan bila gagal dialog tetap terbuka dengan isiannya. Status PR tetap Diajukan sampai langkah terakhir disetujui. Setelah memutuskan, tombol diganti catatan keputusan Anda; alasan dan jamnya juga tercatat di rantai persetujuan (ApprovalFlow) dan riwayat (Timeline). Rincian di Descriptions dengan lampiran yang bisa dibuka; barang di LineItems mode baca; diskusi di CommentThread; Cetak membuka pratinjau PrintLayout. Di layar sempit kolom kanan turun ke bawah dan bilah keputusan menempel di bawah. Pilih keadaan untuk melihat tampilan memuat, gagal simpan, PR tidak ditemukan, dan pengguna yang tidak berhak memutuskan.
 * description.en: A ready-to-copy detail page: DocumentHeader with the number, status, who is awaited, the total including VAT, the need-by date, the SLA left and the decision buttons. Approve asks for a confirmation with the number, total and next approver; reject and ask for a revision need a reason through ReasonModal. While saving the button waits, and on failure the dialog stays open with its input. The request stays Submitted until the last step approves. After deciding, the buttons give way to a note of your decision; its reason and time are also recorded in the approval chain (ApprovalFlow) and the history (Timeline). Details in Descriptions with attachments that open; items in read-only LineItems; discussion in CommentThread; Print opens a PrintLayout preview. On narrow screens the right column moves below and a decision bar sticks to the bottom. Pick a state to see loading, a failed save, a request that is not found, and a user who may not decide.
 * iframe: 900
 * control: keadaan = normal* | memuat | gagal simpan | tidak ditemukan | tidak berhak
 */
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Button,
  Card,
  CheckIcon,
  Col,
  CommentThread,
  Descriptions,
  DocumentHeader,
  FileSpreadsheetIcon,
  Image,
  LineItems,
  Modal,
  PrintLayout,
  PrinterIcon,
  ReasonModal,
  Result,
  RotateCcwIcon,
  Row,
  Skeleton,
  SlaBadge,
  Tag,
  Timeline,
  XIcon,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { NOW, STATUSES, SLA_ID, formatDate, rupiah } from '../templates-shared/_data.js';

const HOUR = 36e5;
const PR = {
  number: 'PR-2026-0158',
  title: 'Renovasi ringan ruang rapat lantai 3',
  requester: 'Budi Santoso',
  department: 'Operasional',
  costCenter: 'CC-101-20 · Operasional',
  needBy: NOW + 10 * 24 * HOUR,
  created: NOW - 26 * HOUR,
  submitted: NOW - 20 * HOUR,
  deadline: NOW + 28 * HOUR,
  priority: 'Tinggi',
  note: 'Ruang rapat lantai 3 dipakai untuk pelatihan mulai bulan depan; kabel, stop kontak, dan cat dinding perlu diganti.',
};

const LINES = [
  { key: 1, item: 'Kabel HDMI 5 m', qty: 6, unit: 'Pcs', price: 185000 },
  { key: 2, item: 'Stop kontak 6 lubang', qty: 12, unit: 'Pcs', price: 96000 },
  { key: 3, item: 'Cat dinding 20 L', qty: 4, unit: 'Pail', price: 1350000 },
  { key: 4, item: 'Jasa pemasangan', qty: 1, unit: 'Lot', price: 2500000 },
];
const SUBTOTAL = LINES.reduce((s, l) => s + l.qty * l.price, 0);
const PPN = Math.round(SUBTOTAL * 0.11);
const TOTAL = SUBTOTAL + PPN;

/** Date and time in the office time zone, so server and browser show the same text. */
const formatDateTime = (v) =>
  `${new Date(v).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;
const fileSize = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} KB`);

// real files for the attachments: a floor plan drawing and the item list as CSV
const PLAN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#fff"/><rect x="20" y="20" width="360" height="220" fill="none" stroke="#334155" stroke-width="4"/><rect x="120" y="90" width="160" height="80" fill="#e2e8f0" stroke="#64748b"/><text x="200" y="135" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#334155">Meja rapat</text><g fill="#dc2626">${[60, 140, 220, 300, 340]
  .map((x) => `<circle cx="${x}" cy="28" r="6"/>`)
  .join('')}<circle cx="28" cy="130" r="6"/><circle cx="372" cy="130" r="6"/></g><text x="200" y="230" font-family="sans-serif" font-size="12" text-anchor="middle" fill="#64748b">Titik merah: stop kontak baru (lantai 3)</text></svg>`;
const PLAN_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLAN_SVG)}`;
const CSV = ['Barang;Banyaknya;Satuan;Harga', ...LINES.map((l) => `${l.item};${l.qty};${l.unit};${l.price}`)].join('\n');
const CSV_URL = `data:text/csv;charset=utf-8,${encodeURIComponent(CSV)}`;

const FIRST_COMMENTS = [
  { key: 'a1', type: 'activity', author: 'Budi Santoso', content: 'mengajukan PR ini', time: NOW - 20 * HOUR, color: 'primary' },
  { key: 'c1', author: 'Sari Dewi', content: 'Empat pail cat cukup untuk dua lapis di semua dinding? Mohon lampirkan juga denah titik stop kontak yang baru.', time: NOW - 7 * HOUR },
  { key: 'c2', author: 'Budi Santoso', content: 'Cukup, sudah dihitung untuk dua lapis. Denah titik stop kontak sudah saya lampirkan di PR, @Sari Dewi.', time: NOW - 6.5 * HOUR },
];

const DECISION_TEXT = {
  approve: { status: 'approved', verb: 'menyetujui', color: 'green', alert: 'success' },
  reject: { status: 'rejected', verb: 'menolak', color: 'red', alert: 'error' },
  revise: { status: 'revision', verb: 'meminta revisi', color: 'orange', alert: 'warning' },
};

export default function Demo({ keadaan = 'normal' }) {
  const noAccess = keadaan === 'tidak berhak';
  const failSave = keadaan === 'gagal simpan';
  const me = 'Rina Kartika';
  const stepApprover = noAccess ? 'Hendra Wijaya' : 'Rina Kartika';

  const [decision, setDecision] = useState(null); // { type, note, time }
  const [reason, setReason] = useState(null); // 'reject' | 'revise'
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [comments, setComments] = useState(FIRST_COMMENTS);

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
  // switching the state picker starts over
  useEffect(() => {
    setDecision(null);
    setReason(null);
    setConfirming(false);
    setComments(FIRST_COMMENTS);
  }, [keadaan]);

  const steps = [
    { key: 'requester', title: 'Pemohon', approver: { name: PR.requester, description: PR.department }, status: 'approved', time: formatDateTime(PR.submitted) },
    { key: 'head', title: 'Kepala departemen', approver: { name: 'Sari Dewi' }, status: 'approved', time: formatDateTime(NOW - 6 * HOUR), comment: 'Perlu selesai sebelum pelatihan bulan depan.' },
    {
      key: 'purchasing',
      title: 'Manajer purchasing',
      approver: { name: stepApprover },
      status: decision ? DECISION_TEXT[decision.type].status : 'pending',
      waitingSince: decision ? undefined : NOW - 6 * HOUR,
      time: decision ? formatDateTime(decision.time) : undefined,
      comment: decision?.note || undefined,
    },
    {
      key: 'director',
      title: 'Direktur keuangan',
      approver: { name: 'Agus Salim' },
      status: decision?.type === 'approve' ? 'pending' : 'waiting',
      waitingSince: decision?.type === 'approve' ? decision.time : undefined,
    },
  ];
  // the request is approved only when every step is; until then it stays submitted
  const status = steps.some((s) => s.status === 'rejected') ? 'Ditolak' : steps.some((s) => s.status === 'revision') ? 'Revisi' : steps.every((s) => s.status === 'approved') ? 'Disetujui' : 'Diajukan';
  const current = steps.find((s) => s.status === 'pending');
  const canDecide = !noAccess && !decision && status === 'Diajukan';

  // simulated save: waits a moment; the "gagal simpan" state always fails
  const save = () =>
    new Promise((resolve, reject) => {
      timer.current = setTimeout(() => (failSave ? reject(new Error('offline')) : resolve()), 700);
    });

  const record = (type, note) => {
    const text = DECISION_TEXT[type];
    setDecision({ type, note, time: NOW });
    setComments((list) => [
      ...list,
      { key: `a${list.length}`, type: 'activity', author: me, content: note ? `${text.verb} PR ini: ${note}` : `${text.verb} PR ini`, time: NOW, color: text.alert === 'error' ? 'danger' : text.alert },
    ]);
    message.success(
      type === 'approve' ? `${PR.number} disetujui, diteruskan ke Agus Salim` : type === 'reject' ? `${PR.number} ditolak, ${PR.requester} diberi tahu` : `Permintaan revisi dikirim ke ${PR.requester}`
    );
  };

  const approve = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await save();
      if (!mounted.current) return;
      setConfirming(false);
      record('approve');
    } catch {
      if (mounted.current) message.error('Persetujuan belum tersimpan. Periksa koneksi lalu coba lagi.');
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  // ReasonModal keeps its input while this promise runs; on failure the dialog stays open
  const sendReason = async (text) => {
    try {
      await save();
      if (!mounted.current) return;
      const type = reason;
      setReason(null);
      record(type, text);
    } catch {
      if (mounted.current) message.error(`${reason === 'reject' ? 'Penolakan' : 'Permintaan revisi'} belum terkirim. Alasan Anda masih ada; coba kirim lagi.`);
    }
  };

  const actions = [
    { key: 'approve', label: 'Setujui', type: 'primary', icon: <CheckIcon />, hidden: !canDecide, onClick: () => setConfirming(true) },
    { key: 'revise', label: 'Minta revisi', icon: <RotateCcwIcon />, hidden: !canDecide, onClick: () => setReason('revise') },
    { key: 'reject', label: 'Tolak', danger: true, icon: <XIcon />, hidden: !canDecide, onClick: () => setReason('reject') },
    // printing is not a decision: it always sits in the menu
    { key: 'print', label: 'Pratinjau cetak', icon: <PrinterIcon />, overflow: true, onClick: () => setPrinting(true) },
  ];

  const breadcrumb = [{ title: 'Permintaan pembelian' }, { title: 'Daftar PR', href: '#/pr' }, { title: PR.number }];

  if (keadaan === 'tidak ditemukan') {
    return (
      <Shell active="pr-list" title="PR tidak ditemukan" breadcrumb={breadcrumb}>
        <Card>
          <Result
            status="404"
            title="PR tidak ditemukan"
            subTitle={`${PR.number} mungkin sudah dihapus, atau nomornya salah ketik.`}
            extra={
              <Button type="primary" onClick={() => message.info('Membuka daftar PR')}>
                Kembali ke daftar PR
              </Button>
            }
          />
        </Card>
      </Shell>
    );
  }

  if (keadaan === 'memuat') {
    return (
      <Shell active="pr-list" title={PR.number} breadcrumb={breadcrumb}>
        <div aria-busy="true" aria-label="Memuat PR">
          <Card className="mb-4">
            <Skeleton active paragraph={{ rows: 2 }} />
          </Card>
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={16}>
              <Card>
                <Skeleton active paragraph={{ rows: 5 }} />
              </Card>
            </Col>
            <Col xs={24} xl={8}>
              <Card>
                <Skeleton active paragraph={{ rows: 5 }} />
              </Card>
            </Col>
          </Row>
        </div>
      </Shell>
    );
  }

  const decidedNote = decision && (
    <Alert
      type={DECISION_TEXT[decision.type].alert}
      showIcon
      message={`Anda ${DECISION_TEXT[decision.type].verb} PR ini pada ${formatDateTime(decision.time)}${decision.type === 'approve' ? ' · diteruskan ke Agus Salim (Direktur keuangan)' : ''}`}
      description={decision.note ? `Alasan: ${decision.note}` : undefined}
    />
  );
  const noAccessNote = noAccess && (
    <Alert type="info" showIcon message={`Anda dapat melihat PR ini, tetapi tidak berhak memutuskan. Langkah ini menunggu ${stepApprover} (Manajer purchasing).`} />
  );

  return (
    // DocumentHeader below holds the page's h1 (the PR number), so the frame shows the title as plain text
    <Shell active="pr-list" title={PR.number} titleHeading={false} breadcrumb={breadcrumb}>
      <div className="mb-4 overflow-hidden rounded-lg border border-line dark:border-line-dark">
        <DocumentHeader
          type="Permintaan pembelian (PR)"
          number={PR.number}
          title={PR.title}
          status={status}
          statusTag={{ label: status, color: STATUSES[status] }}
          actions={actions}
          meta={[
            { label: 'Pemohon', value: `${PR.requester} · ${PR.department}` },
            { label: 'Total (termasuk PPN)', value: rupiah(TOTAL) },
            { label: 'Dibutuhkan', value: formatDate(PR.needBy) },
            ...(current ? [{ label: 'Menunggu', value: `${current.approver.name} · ${current.title}` }] : []),
            ...(canDecide ? [{ label: 'Sisa SLA', value: <SlaBadge variant="text" start={PR.submitted} deadline={PR.deadline} locale={SLA_ID} /> }] : []),
          ]}
          locale={{ more: 'Aksi lain', actions: 'Aksi' }}
          className="border-b-0"
        >
          {decidedNote || noAccessNote || undefined}
        </DocumentHeader>
      </div>

      {/* details and approval chain side by side; the items table gets the full width */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card title="Rincian" className="h-full">
            <Descriptions
              column={{ xs: 1, md: 2 }}
              items={[
                { label: 'Pemohon', children: PR.requester },
                { label: 'Departemen', children: PR.department },
                { label: 'Pusat biaya', children: PR.costCenter },
                { label: 'Dibutuhkan', children: formatDate(PR.needBy) },
                { label: 'Prioritas', children: <Tag color="warning">{PR.priority}</Tag> },
                { label: 'Diajukan', children: formatDateTime(PR.submitted) },
                {
                  label: 'Lampiran',
                  span: 'filled',
                  children: (
                    <ul className="grid gap-2">
                      <li className="flex items-center gap-3">
                        <Image src={PLAN_URL} alt="Denah titik stop kontak baru di ruang rapat lantai 3" width={56} height={36} className="rounded border border-line object-cover dark:border-line-dark" />
                        <div className="min-w-0">
                          <div className="font-medium [overflow-wrap:anywhere]">denah-stop-kontak-lt3.svg</div>
                          <div className="text-xs text-ink/65 dark:text-ink-dark/65">Gambar SVG · {fileSize(PLAN_SVG.length)} · klik gambar untuk pratinjau</div>
                        </div>
                      </li>
                      <li className="flex items-center gap-3">
                        <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded border border-line text-success dark:border-line-dark" aria-hidden="true">
                          <FileSpreadsheetIcon className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <a href={CSV_URL} download="rincian-barang-PR-2026-0158.csv" className="font-medium text-primary [overflow-wrap:anywhere] hover:underline dark:text-primary-light">
                            rincian-barang-PR-2026-0158.csv
                          </a>
                          <div className="text-xs text-ink/65 dark:text-ink-dark/65">Tabel CSV · {fileSize(CSV.length)} · diunduh</div>
                        </div>
                      </li>
                    </ul>
                  ),
                },
                { label: 'Catatan', children: PR.note, span: 'filled' },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Persetujuan" className="h-full">
            <ApprovalFlow items={steps} />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Barang">
            <LineItems value={LINES} readOnly units={['Pcs', 'Pail', 'Lot']} taxRate={0.11} taxLabel="PPN 11%" />
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card title="Diskusi" className="h-full">
            <CommentThread
              items={comments}
              users={['Sari Dewi', 'Budi Santoso', 'Agus Salim']}
              currentUser={me}
              placeholder="Tulis komentar, @ untuk menyebut"
              locale={idID.CommentThread}
              onSubmit={(text) => setComments((list) => [...list, { key: `c${list.length}`, author: me, content: text, time: NOW }])}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Riwayat" className="h-full">
            <Timeline
              items={[
                { color: 'gray', children: `Draf dibuat oleh ${PR.requester} · ${formatDateTime(PR.created)}` },
                { color: 'blue', children: `Diajukan oleh ${PR.requester} · ${formatDateTime(PR.submitted)}` },
                { color: 'green', children: `Disetujui Sari Dewi (Kepala departemen) · ${formatDateTime(NOW - 6 * HOUR)}` },
                ...(decision
                  ? [
                      {
                        color: DECISION_TEXT[decision.type].color,
                        children: (
                          <>
                            {decision.type === 'approve' ? 'Disetujui' : decision.type === 'reject' ? 'Ditolak' : 'Diminta revisi'} oleh {me} (Manajer purchasing) · {formatDateTime(decision.time)}
                            {decision.note && <div className="text-sm text-ink/70 dark:text-ink-dark/70">Alasan: {decision.note}</div>}
                          </>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* narrow screens: after reading the items and total, the decision stays within reach */}
      {canDecide && (
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-2 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden dark:border-line-dark dark:bg-surface-dark/95">
          <div className="mr-auto text-sm">
            <div className="text-xs text-ink/65 dark:text-ink-dark/65">Total (termasuk PPN)</div>
            <div className="font-semibold">{rupiah(TOTAL)}</div>
          </div>
          <Button icon={<RotateCcwIcon />} onClick={() => setReason('revise')}>
            Minta revisi
          </Button>
          <Button danger icon={<XIcon />} onClick={() => setReason('reject')}>
            Tolak
          </Button>
          <Button type="primary" icon={<CheckIcon />} onClick={() => setConfirming(true)}>
            Setujui
          </Button>
        </div>
      )}

      <Modal
        open={confirming}
        title={`Setujui ${PR.number}?`}
        okText="Setujui"
        cancelText="Batal"
        confirmLoading={saving}
        onOk={approve}
        onCancel={() => !saving && setConfirming(false)}
      >
        <p>
          Nilai PR <strong>{rupiah(TOTAL)}</strong> (termasuk PPN 11%). Setelah disetujui, PR diteruskan ke <strong>Agus Salim (Direktur keuangan)</strong> dan status tetap Diajukan
          sampai beliau memutuskan.
        </p>
      </Modal>

      <ReasonModal
        open={!!reason}
        title={reason === 'reject' ? `Tolak ${PR.number}` : `Minta revisi ${PR.number}`}
        description={reason === 'reject' ? `${PR.requester} menerima alasan ini dan PR berhenti di sini.` : `PR kembali ke ${PR.requester} untuk diperbaiki dan diajukan lagi.`}
        reasons={reason === 'reject' ? ['Anggaran tidak cukup', 'Bisa memakai stok', 'Bukan prioritas'] : ['Lengkapi spesifikasi', 'Tambah penawaran pembanding', 'Perbaiki pusat biaya']}
        required
        danger={reason === 'reject'}
        okText={reason === 'reject' ? 'Tolak' : 'Kirim revisi'}
        onOk={sendReason}
        onCancel={() => setReason(null)}
      />

      <Modal open={printing} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPrinting(false)}>
        <div className="overflow-x-auto">
          <PrintLayout
            company={{ name: 'PT Contoh Sejahtera', address: 'Jl. Contoh Raya No. 1, Jakarta 10110', contact: 'Telp. (021) 555 0100 · purchasing@contoh.example' }}
            title="PERMINTAAN PEMBELIAN"
            number={PR.number}
            status={status}
            meta={[
              { label: 'Tanggal', value: formatDate(PR.submitted) },
              { label: 'Dibutuhkan', value: formatDate(PR.needBy) },
            ]}
            footerNote={PR.number}
            signatures={steps.map((s) => ({ role: s.title, name: s.approver.name, date: s.status === 'approved' ? s.time : undefined }))}
          >
            <dl className="mb-4 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1">
              {[
                ['Judul', PR.title],
                ['Pemohon', `${PR.requester} (${PR.department})`],
                ['Pusat biaya', PR.costCenter],
                ['Catatan', PR.note],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-neutral-500">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <PrintLayout.Table
              caption="Barang yang diminta"
              columns={[
                { key: 'no', title: 'No', align: 'center', width: '7%' },
                { key: 'item', title: 'Barang / jasa' },
                { key: 'qty', title: 'Banyaknya', align: 'right', width: '12%', render: (v, r) => `${v} ${r.unit}` },
                { key: 'price', title: 'Harga satuan', align: 'right', width: '18%', render: rupiah },
                { key: 'amount', title: 'Jumlah', align: 'right', width: '18%', render: rupiah },
              ]}
              data={LINES.map((l, i) => ({ ...l, no: i + 1, amount: l.qty * l.price }))}
              summary={[
                { label: 'Subtotal', value: rupiah(SUBTOTAL) },
                { label: 'PPN 11%', value: rupiah(PPN) },
                { label: 'Total', value: rupiah(TOTAL), strong: true },
              ]}
            />
          </PrintLayout>
        </div>
      </Modal>
    </Shell>
  );
}
