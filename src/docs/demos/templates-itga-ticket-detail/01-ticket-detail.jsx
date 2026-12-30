/**
 * title: Detail tiket helpdesk
 * title.en: Helpdesk ticket detail
 * description: Halaman detail tiket siap salin: DocumentHeader dengan nomor, status, fakta penting, dan aksi yang mengikuti status (ambil, tugaskan ulang dengan catatan untuk teknisi baru, tunggu pengguna dengan pesan ke pemohon dan SLA dijeda, selesaikan dengan catatan lewat ReasonModal, buka kembali dengan alasan, eskalasi ke vendor servis lewat formulir); ambil tiket, tunggu pengguna, dan tugaskan ulang bisa diurungkan dari pesannya, dan hanya teknisi yang memegang tiket yang bisa mengerjakannya; setelah selesai tiket menunggu penilaian pemohon lalu ditutup (otomatis setelah 3 hari). Rincian di Descriptions; percakapan di CommentThread dengan dua jenis pesan yang jelas, "Balas pemohon" dan "Catatan internal" (berlatar dan berlabel "Internal", tombol kirim menyebut tujuannya, menyebut teknisi dengan @ di balasan untuk pemohon memberi peringatan dulu), lampiran, dan batas panjang. Kirim dan simpan menunggu jawaban server; bila gagal teks tetap ada dengan "Coba lagi" (centang "Simulasi: server gagal" untuk mencobanya). Setelah aksi fokus pindah ke tombol aksi yang baru. Pindah halaman dengan balasan yang belum dikirim bertanya dulu. Di kolom kanan dua SLA dengan SlaBadge bar, aset terkait, penilaian pemohon, dan riwayat di Timeline. Di layar sempit kolom kanan turun ke bawah dan aksi dilipat menjadi satu tombol utama dan menu.
 * description.en: A ready-to-copy ticket detail page: DocumentHeader with the number, status, key facts and actions that follow the status (take, reassign with a note for the new technician, wait for the user with a message to the requester and the SLA paused, resolve with a note through ReasonModal, reopen with a reason, escalate to a service vendor through a form); take, wait and reassign can be undone from their message, and only the technician who holds the ticket can work on it; once resolved the ticket waits for the requester's rating and then closes (by itself after 3 days). Details in Descriptions; the conversation in CommentThread with two clear message kinds, "Reply to requester" and "Internal note" (shaded and labelled "Internal", the send button names where it goes, @mentioning a technician in a reply to the requester warns first), attachments and a length limit. Sending and saving wait for the server; on failure the text stays with "Try again" (tick "Simulation: server fails" to try it). After an action the focus moves to the new action button. Leaving with an unsent reply asks first. In the right column two SLAs as SlaBadge bars, the linked asset, the requester's rating, and the history in a Timeline. On narrow screens the right column moves below and the actions fold into one main button and a menu.
 * iframe: 980
 */
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ArrowRightLeftIcon,
  Button,
  Card,
  CheckIcon,
  Checkbox,
  ClockIcon,
  Col,
  CommentThread,
  Descriptions,
  DocumentHeader,
  Form,
  HandIcon,
  Input,
  InputNumber,
  LaptopIcon,
  Modal,
  PrinterIcon,
  Rate,
  ReasonModal,
  RotateCcwIcon,
  Row,
  Segmented,
  Select,
  SirenIcon,
  SlaBadge,
  Tag,
  Timeline,
  idID,
  message,
} from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { HOUR, ME, NOW, PRIORITIES, SLA_ID, TECHNICIANS, TICKET_STATUSES, dayOf, formatDate } from '../templates-itga-shared/_data.js';

const MIN = 6e4;
const DAY = 24 * HOUR;
const TICKET = {
  number: 'TK-2612-0507',
  title: 'Laptop kantor #024 lambat dan sering mati sendiri',
  requester: 'Sari Dewi',
  department: 'Keuangan',
  location: 'Kantor Pusat · Lt. 4',
  phone: 'Ekst. 4127',
  category: 'Perangkat keras',
  priority: 'Tinggi',
  channel: 'Portal layanan',
  created: NOW - 1 * HOUR - 50 * MIN,
  firstResponse: NOW - 1 * HOUR - 25 * MIN,
  description:
    'Sejak Senin laptop butuh hampir 10 menit untuk menyala dan dua kali mati sendiri saat membuka laporan besar. Bagian bawah terasa sangat panas. Saya perlu laptop ini untuk tutup buku minggu depan.',
};
const RESPONSE_SLA = 1 * HOUR;
const RESOLVE_SLA = PRIORITIES[TICKET.priority].hours * HOUR;
// a resolved ticket closes by itself when the requester does not respond
const CLOSE_DAYS = 3;
// the status list of the IT & GA app, including the closed state at the end of the ticket's life
const STATUSES = TICKET_STATUSES;

const ASSET = {
  code: 'AST-IT-0024',
  name: 'Laptop kantor #024',
  holder: 'Sari Dewi',
  purchased: '2023-03-14',
  warranty: '2026-03-14',
  tickets: 3,
};
const WARRANTY_OVER = ASSET.warranty < dayOf(NOW);
const SERVICE_VENDORS = ['PT Contoh Servis Komputer', 'CV Contoh Teknisi Laptop'];
// the ticket list page; in your app: its route
const LIST_HREF = '#tiket';

/** "04 Des 2026, 09.00 WIB": the year and the time zone are always written. */
const time = (t) => `${new Date(t).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;
const clock = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const duration = (ms) => {
  const m = Math.max(0, Math.round(ms / MIN));
  return [Math.floor(m / 60) && `${Math.floor(m / 60)} jam`, m % 60 && `${m % 60} menit`].filter(Boolean).join(' ') || '0 menit';
};
const fileSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// in your app: the API call; here a short wait, and a failure while the simulation box is ticked
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** An internal note: shaded and labelled in words, so it never reads as a message to the requester. */
function InternalNote({ children }) {
  return (
    <div className="mt-1 rounded-md border border-warning/40 bg-warning/5 px-3 py-2 dark:bg-warning/15">
      <Tag color="warning" className="mb-1">
        Internal · hanya tim IT
      </Tag>
      <p className="whitespace-pre-wrap">{children}</p>
    </div>
  );
}

const FIRST_COMMENTS = [
  { key: 'a1', type: 'activity', author: 'Sari Dewi', content: 'membuat tiket lewat portal layanan', time: TICKET.created, color: 'primary' },
  { key: 'a2', type: 'activity', author: 'Yusuf Hidayat', content: `menugaskan tiket ke ${ME}`, time: TICKET.firstResponse - 5 * MIN, color: 'info' },
  {
    key: 'c1',
    author: ME,
    content: '@Sari Dewi terima kasih laporannya. Boleh kirim foto pesan yang muncul sebelum laptop mati? Sementara itu mohon simpan pekerjaan di folder bersama.',
    time: TICKET.firstResponse,
    replies: [
      {
        key: 'c1r1',
        author: 'Sari Dewi',
        content: 'Ini fotonya, muncul sekitar 2 detik sebelum mati. Laporan sudah saya pindah ke folder bersama.',
        time: NOW - 70 * MIN,
        attachments: [
          { name: 'foto-layar-error.jpg', size: '412 KB' },
          { name: 'catatan-kejadian.pdf', size: '88 KB' },
        ],
      },
    ],
  },
  { key: 'a3', type: 'activity', author: ME, content: 'mengubah status ke Dikerjakan', time: NOW - 60 * MIN, color: 'warning' },
  {
    key: 'n1',
    internal: true,
    author: 'Yusuf Hidayat',
    content: <InternalNote>Unit ini sudah dua kali masuk servis tahun ini. Bila suhu masih tinggi setelah dibersihkan, ajukan ganti unit saja.</InternalNote>,
    time: NOW - 45 * MIN,
  },
  { key: 'c2', author: ME, content: 'Kipas pendingin tersumbat debu dan suhu prosesor mencapai 97°C. Saya bersihkan dan ganti pasta pendingin siang ini; laptop cadangan sudah disiapkan di meja IT.', time: NOW - 20 * MIN },
];

// only the technician who holds the ticket can work on it; someone else takes it over first
const ACTIONS = (on, busy, { holding, escalated }) =>
  [
    { key: 'take', label: 'Ambil tiket', type: 'primary', icon: <HandIcon />, statuses: ['Baru', 'Dikerjakan', 'Menunggu pengguna'], show: !holding, onClick: on.take, loading: busy === 'take' },
    { key: 'resolve', label: 'Selesaikan', type: 'primary', icon: <CheckIcon />, statuses: ['Dikerjakan', 'Menunggu pengguna'], show: holding, onClick: on.resolve },
    { key: 'wait', label: 'Tunggu pengguna', icon: <ClockIcon />, statuses: ['Dikerjakan'], show: holding, onClick: on.wait },
    { key: 'work', label: 'Lanjut kerjakan', icon: <HandIcon />, statuses: ['Menunggu pengguna'], show: holding, onClick: on.work, loading: busy === 'work' },
    { key: 'reassign', label: 'Tugaskan ulang', icon: <ArrowRightLeftIcon />, statuses: ['Baru', 'Dikerjakan', 'Menunggu pengguna'], onClick: on.reassign },
    { key: 'reopen', label: 'Buka kembali', icon: <RotateCcwIcon />, statuses: ['Selesai'], onClick: on.reopen },
    { key: 'escalate', label: 'Eskalasi ke vendor servis', icon: <SirenIcon />, overflow: true, statuses: ['Dikerjakan', 'Menunggu pengguna'], show: holding && !escalated, onClick: on.escalate },
    { key: 'print', label: 'Cetak', icon: <PrinterIcon />, overflow: true, onClick: () => window.print() },
  ]
    .filter((a) => a.show !== false)
    .map(({ show: _show, ...a }) => a);

// the action button that takes the focus after a status change (it replaces the one that was pressed)
const NEXT_FOCUS = { Dikerjakan: 'Selesaikan', 'Menunggu pengguna': 'Lanjut kerjakan', Selesai: 'Buka kembali' };
const focusFor = (status, holder) => (holder === ME || status === 'Selesai' ? NEXT_FOCUS[status] : 'Ambil tiket');

/** "Eskalasi ke vendor servis": which vendor, what has to be done and the expected cost. Stays open when saving fails. */
function EscalateModal({ open, onCancel, onSend, afterClose }) {
  const [form] = Form.useForm();
  const [dirty, setDirty] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const finish = async (values) => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(values);
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };
  return (
    <Modal
      open={open}
      title={`Eskalasi ${TICKET.number} ke vendor servis`}
      okText={error ? 'Coba lagi' : 'Kirim ke vendor'}
      cancelText="Batal"
      confirmLoading={sending}
      dirty={dirty && !sending}
      destroyOnHidden
      onOk={() => form.submit()}
      onCancel={() => !sending && onCancel()}
      afterClose={() => {
        setDirty(false);
        setError(null);
        afterClose?.();
      }}
    >
      <p className="mb-3 text-sm">
        {ASSET.name} ({ASSET.code}) · {WARRANTY_OVER ? `garansi habis ${formatDate(ASSET.warranty)}, jadi biaya servis ditanggung kantor.` : `garansi sampai ${formatDate(ASSET.warranty)}.`}
      </p>
      <Form form={form} name="escalate" layout="vertical" disabled={sending} onValuesChange={() => setDirty(true)} onFinish={finish}>
        <Form.Item name="vendor" label="Vendor servis" rules={[{ required: true, message: 'Pilih vendor servis' }]}>
          <Select placeholder="Pilih vendor" options={SERVICE_VENDORS.map((v) => ({ label: v, value: v }))} />
        </Form.Item>
        <Form.Item name="work" label="Yang perlu dikerjakan" rules={[{ required: true, whitespace: true, message: 'Tulis apa yang perlu dikerjakan vendor' }]}>
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="mis. periksa papan induk dan sistem pendingin" />
        </Form.Item>
        <Form.Item name="cost" label="Perkiraan biaya (boleh kosong)">
          <InputNumber min={0} precision={0} addonBefore="Rp" className="w-full" />
        </Form.Item>
      </Form>
      {error && <Alert type="error" showIcon message="Belum terkirim" description={`${error}. Isian Anda masih ada.`} />}
    </Modal>
  );
}

export default function Demo() {
  const [status, setStatus] = useState('Dikerjakan');
  const [assignee, setAssignee] = useState(ME);
  const [doneAt, setDoneAt] = useState();
  const [pausedAt, setPausedAt] = useState();
  const [rating, setRating] = useState(null);
  const [comments, setComments] = useState(FIRST_COMMENTS);
  const [history, setHistory] = useState([]);
  const [dialog, setDialog] = useState(null); // 'resolve' | 'wait' | 'reopen' | 'reassign' | 'escalate' | null
  const [nextTech, setNextTech] = useState(null);
  const [techNote, setTechNote] = useState('');
  const [assignError, setAssignError] = useState(null);
  const [escalated, setEscalated] = useState(null); // the service vendor
  const [busy, setBusy] = useState(null);
  const [fail, setFail] = useState(false);
  const [mode, setMode] = useState('reply'); // 'reply' to the requester or an 'internal' note
  const [mentionWarn, setMentionWarn] = useState(null); // { text, names } of a reply that @mentions a technician
  const [draftOnResolve, setDraftOnResolve] = useState(false);
  const [leaving, setLeaving] = useState(null); // { label, go } of the page the person was heading to
  const [focusTo, setFocusTo] = useState(null);

  const headerRef = useRef(null);
  const threadRef = useRef(null);
  const afterDialog = useRef(null);
  const failRef = useRef(fail);
  failRef.current = fail;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const server = async (what) => {
    await wait(700);
    if (failRef.current) throw new Error(`Server tidak menjawab, ${what}`);
  };

  // after a status change the pressed button is gone: the focus goes to the new action button, never to the page body
  useEffect(() => {
    if (!focusTo) return;
    const buttons = [...(headerRef.current?.querySelectorAll('[data-slot="document-header-actions"] button') ?? [])];
    (buttons.find((b) => b.textContent.trim() === focusTo) ?? buttons[0])?.focus();
    setFocusTo(null);
  }, [focusTo]);

  // text typed in a composer that was not sent yet (a reply box that only holds "@name " does not count)
  const hasDraft = () =>
    [...(threadRef.current?.querySelectorAll('textarea') ?? [])].some((el) => {
      const v = el.value.trim();
      return v && !/^@[^@]+$/.test(v);
    });

  // the side menu, the breadcrumb and the brand ask first when a reply is not sent yet (in your app: the router's leave guard)
  const onNavigate = (target, e) => {
    if (target.current || !hasDraft()) return;
    e.preventDefault();
    setLeaving({ label: target.label || 'halaman lain', go: target.go });
  };

  const toList = () => {
    window.location.hash = LIST_HREF;
  };

  // the latest state, for Undo buttons that are pressed a moment later
  const now = useRef(null);
  now.current = { status, assignee, pausedAt };

  const log = (content, color, line, author = ME) => {
    setComments((list) => [...list, { key: `a${list.length}`, type: 'activity', author, content, time: NOW, color }]);
    setHistory((h) => [...h, { color: color === 'success' ? 'green' : color === 'warning' ? 'orange' : 'blue', children: `${line} · ${time(NOW)}` }]);
  };
  const post = (text, extra = {}) => setComments((list) => [...list, { key: `c${list.length}-${Math.random().toString(36).slice(2, 6)}`, author: ME, content: text, time: NOW, ...extra }]);
  /** Changes status and technician. undo: what to say after Urungkan (left out: no Undo). */
  const move = (next, content, color, line, { holder = now.current.assignee, text = `Status tiket: ${next}`, undo } = {}) => {
    const before = now.current;
    setStatus(next);
    setAssignee(holder);
    setPausedAt(next === 'Menunggu pengguna' ? (before.pausedAt ?? NOW) : undefined);
    log(content, color, line);
    message.success({
      content: text,
      ...(undo && {
        action: {
          label: 'Urungkan',
          onClick: () => {
            if (!alive.current) return;
            if (now.current.status !== next || now.current.assignee !== holder) {
              message.info('Tidak bisa diurungkan: tiket ini sudah berubah lagi');
              return;
            }
            setStatus(before.status);
            setAssignee(before.assignee);
            setPausedAt(before.pausedAt);
            log(`mengurungkan perubahan: ${line}`, 'info', `Diurungkan: ${line}`);
            message.info(undo);
            setFocusTo(focusFor(before.status, before.assignee));
          },
        },
      }),
    });
  };
  // a status change without a dialog: the button waits, a failure says so and keeps the status
  const quickMove = async (key, args) => {
    if (busy) return;
    setBusy(key);
    try {
      await server('status belum berubah');
      if (!alive.current) return;
      move(...args);
      setFocusTo(focusFor(args[0], ME));
    } catch {
      if (alive.current) message.error('Status belum berubah karena server tidak menjawab. Coba lagi.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  // a dialog closed after a status change: focus the new action once the dialog is gone
  const closeDialog = (focus) => {
    afterDialog.current = focus;
    setDialog(null);
  };

  const actions = ACTIONS(
    {
      take: () =>
        // a ticket that waits for the user keeps waiting; a new one starts
        quickMove('take', [
          status === 'Baru' ? 'Dikerjakan' : status,
          'mengambil tiket ini',
          'info',
          `Diambil ${ME}`,
          { holder: ME, text: 'Tiket ini sekarang Anda pegang', undo: assignee ? `Tiket kembali ke ${assignee}` : 'Tiket kembali tanpa teknisi' },
        ]),
      resolve: () => {
        setDraftOnResolve(hasDraft());
        setDialog('resolve');
      },
      wait: () => setDialog('wait'),
      work: () => quickMove('work', ['Dikerjakan', 'melanjutkan pengerjaan', 'info', 'Dikerjakan lagi', { undo: 'Status kembali ke Menunggu pengguna, SLA dijeda lagi' }]),
      reassign: () => {
        setNextTech(null);
        setTechNote('');
        setAssignError(null);
        setDialog('reassign');
      },
      reopen: () => setDialog('reopen'),
      escalate: () => setDialog('escalate'),
    },
    busy,
    { holding: assignee === ME, escalated }
  );

  const internalNote = (text) => setComments((list) => [...list, { key: `n${list.length}-${Math.random().toString(36).slice(2, 6)}`, internal: true, author: ME, content: <InternalNote>{text}</InternalNote>, time: NOW }]);
  const reassign = async () => {
    if (busy || !nextTech) return;
    setBusy('reassign');
    setAssignError(null);
    try {
      await server('tiket belum dialihkan');
      if (!alive.current) return;
      const note = techNote.trim();
      if (note) internalNote(`@${nextTech} ${note}`);
      move(status, `menugaskan ulang ke ${nextTech}`, 'info', `Ditugaskan ke ${nextTech}`, {
        holder: nextTech,
        text: `Tiket ditugaskan ke ${nextTech}`,
        undo: `Tiket kembali ke ${assignee}${note ? '; catatan Anda tetap ada di Percakapan' : ''}`,
      });
      closeDialog(focusFor(status, nextTech));
    } catch (e) {
      if (alive.current) setAssignError(e.message);
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  const escalate = async ({ vendor, work, cost }) => {
    await server('eskalasi belum terkirim');
    if (!alive.current) return;
    setEscalated(vendor);
    internalNote(`Eskalasi ke ${vendor}: ${work.trim()}${cost ? ` Perkiraan biaya Rp ${cost.toLocaleString('id-ID')}.` : ''}`);
    log(`mengeskalasi tiket ke ${vendor}`, 'warning', `Dieskalasi ke ${vendor}`);
    message.success(`Tiket dieskalasi ke ${vendor}`);
    closeDialog(focusFor(status, ME));
  };
  const afterDialogClose = () => {
    if (afterDialog.current) setFocusTo(afterDialog.current);
    afterDialog.current = null;
  };

  const internal = mode === 'internal';
  const threadLocale = {
    ...idID.CommentThread,
    send: internal ? 'Simpan catatan' : `Kirim ke ${TICKET.requester}`,
    label: internal ? 'Catatan internal' : `Balasan untuk ${TICKET.requester}`,
    failed: mentionWarn ? 'Balasan belum dikirim: baca peringatan di bawah. Teks Anda masih ada.' : internal ? 'Catatan belum tersimpan. Teks Anda masih ada.' : 'Balasan belum terkirim. Teks Anda masih ada.',
    retry: mentionWarn ? 'Tetap kirim ke pemohon' : 'Coba lagi',
  };

  const submit = async (text, { mentions, replyTo, files = [] }) => {
    // a reply under an internal note stays internal
    const parent = replyTo != null ? comments.find((c) => c.key === replyTo) : null;
    const isInternal = internal || !!parent?.internal;
    const techs = mentions.filter((n) => TECHNICIANS.includes(n));
    if (!isInternal && techs.length && mentionWarn?.text !== text) {
      // stop once: the requester would see this; the warning offers to turn it into an internal note
      setMentionWarn({ text, names: techs });
      throw new Error('mention');
    }
    await server(isInternal ? 'catatan belum tersimpan' : 'balasan belum terkirim');
    if (!alive.current) return;
    setMentionWarn(null);
    const item = {
      key: `c${Math.random().toString(36).slice(2, 7)}`,
      author: ME,
      internal: isInternal,
      content: isInternal ? <InternalNote>{text}</InternalNote> : text,
      time: NOW,
      ...(files.length ? { attachments: files.map((f) => ({ name: f.name, size: fileSize(f.size) })) } : {}),
    };
    setComments((list) => (replyTo != null ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
    message.success(isInternal ? 'Catatan internal disimpan' : `Balasan terkirim ke ${TICKET.requester}`);
  };

  const closesAt = (doneAt ?? NOW) + CLOSE_DAYS * DAY;
  const slaLeft = TICKET.created + RESOLVE_SLA - (pausedAt ?? NOW);
  const paused = status === 'Menunggu pengguna' && pausedAt != null;
  const slaPaused = <span className="text-ink/70 dark:text-ink-dark/70">dijeda · sisa {duration(slaLeft)}</span>;

  return (
    <ItgaShell active="ticket-list" title={TICKET.number} titleHeading={false} onNavigate={onNavigate} breadcrumb={[{ title: 'Tiket helpdesk' }, { title: 'Semua tiket', href: LIST_HREF }, { title: TICKET.number }]}>
      <Checkbox className="mb-3" checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Simulasi: server gagal
      </Checkbox>

      <div ref={headerRef} className="mb-4 overflow-hidden rounded-lg border border-line dark:border-line-dark">
        <DocumentHeader
          type="Tiket helpdesk"
          number={TICKET.number}
          title={TICKET.title}
          status={status}
          statusTag={{ label: status, color: STATUSES[status] }}
          actions={actions}
          onBack={() => (hasDraft() ? setLeaving({ label: 'daftar tiket', go: toList }) : toList())}
          meta={[
            { label: 'Pemohon', value: `${TICKET.requester} · ${TICKET.department}` },
            { label: 'Teknisi', value: assignee === ME ? `${assignee} (saya)` : assignee },
            ...(escalated ? [{ label: 'Vendor servis', value: escalated }] : []),
            { label: 'Prioritas', value: <Tag color={PRIORITIES[TICKET.priority].color}>{TICKET.priority}</Tag> },
            { label: 'Dibuat', value: time(TICKET.created) },
            { label: 'Sisa SLA', value: paused ? slaPaused : <SlaBadge variant="text" start={TICKET.created} deadline={TICKET.created + RESOLVE_SLA} doneAt={doneAt} locale={SLA_ID} /> },
          ]}
          locale={{ back: 'Kembali', more: 'Aksi lain', actions: 'Aksi' }}
          className="border-b-0"
        >
          {assignee !== ME && status !== 'Selesai' && status !== 'Ditutup' && (
            <Alert type="info" showIcon role={null} message={`Tiket ini dipegang ${assignee}. Ambil tiket dulu bila Anda yang akan mengerjakannya.`} />
          )}
          {paused && (
            <Alert
              type="info"
              showIcon
              role={null}
              message={`SLA penyelesaian dijeda sejak ${clock(pausedAt)} WIB sambil menunggu jawaban ${TICKET.requester}. Sisa waktu ${duration(slaLeft)} berjalan lagi saat tiket dikerjakan kembali.`}
            />
          )}
          {status === 'Selesai' && (
            <Alert
              type="info"
              showIcon
              role={null}
              message={`Menunggu penilaian ${TICKET.requester}. Tiket ditutup otomatis pada $${time(closesAt)} bila tidak ada tanggapan.`}
              action={
                <Button
                  size="small"
                  onClick={() => {
                    setRating({ score: 4, comment: 'Laptop sudah normal lagi dan tidak panas. Terima kasih, hanya menunggunya agak lama.' });
                    setStatus('Ditutup');
                    log('memberi penilaian 4 dari 5 dan tiket ditutup', 'success', `Dinilai ${TICKET.requester} (4 dari 5), ditutup`, TICKET.requester);
                    message.success('Status tiket: Ditutup');
                    setFocusTo('Aksi lain');
                  }}
                >
                  Contoh: pemohon menilai
                </Button>
              }
            />
          )}
          {status === 'Ditutup' && <Alert type="success" showIcon role={null} message={`Tiket ditutup setelah ${TICKET.requester} memberi penilaian ${rating?.score} dari 5.`} />}
        </DocumentHeader>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card title="Rincian" className="mb-4">
            <Descriptions
              column={{ xs: 1, md: 2 }}
              items={[
                { label: 'Kategori', children: TICKET.category },
                { label: 'Kanal', children: TICKET.channel },
                { label: 'Lokasi', children: TICKET.location },
                { label: 'Kontak', children: TICKET.phone },
                { label: 'Respons pertama', children: time(TICKET.firstResponse) },
                { label: 'Batas selesai', children: time(TICKET.created + RESOLVE_SLA) },
                { label: 'Keluhan', children: TICKET.description, span: 'filled' },
              ]}
            />
          </Card>
          <Card title="Percakapan">
            <div ref={threadRef}>
              <CommentThread
                items={comments}
                users={['Sari Dewi', ...TECHNICIANS]}
                currentUser={ME}
                placeholder={internal ? 'Catatan untuk tim IT, @ untuk menyebut teknisi' : `Balas ${TICKET.requester}, @ untuk menyebut`}
                locale={threadLocale}
                maxLength={2000}
                attachment={{ multiple: true }}
                classNames={internal ? { editor: 'rounded-md border border-warning/40 bg-warning/10 p-3 dark:bg-warning/15' } : undefined}
                onSubmit={submit}
              />
              {/* who reads the message: picked with words, and the internal mode says so on screen */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <Segmented
                  aria-label="Jenis pesan"
                  value={mode}
                  onChange={(v) => {
                    setMode(v);
                    setMentionWarn(null);
                  }}
                  options={[
                    { value: 'reply', label: 'Balas pemohon' },
                    { value: 'internal', label: 'Catatan internal' },
                  ]}
                />
                <span className="text-xs text-ink/70 dark:text-ink-dark/70">
                  {internal ? 'Hanya tim IT yang melihat catatan ini, pemohon tidak.' : `${TICKET.requester} menerima pesan ini.`}
                </span>
              </div>
              {mentionWarn && (
                <Alert
                  className="mt-3"
                  type="warning"
                  showIcon
                  message={`Anda menyebut ${mentionWarn.names.join(', ')} di balasan untuk pemohon`}
                  description={`${TICKET.requester} akan melihat seluruh isi pesan ini. Jadikan catatan internal bila pesan ini hanya untuk tim IT, lalu simpan lagi.`}
                  action={
                    <Button
                      size="small"
                      onClick={() => {
                        setMode('internal');
                        setMentionWarn(null);
                        threadRef.current?.querySelector('[data-slot="comment-thread-editor"] textarea')?.focus();
                      }}
                    >
                      Jadikan catatan internal
                    </Button>
                  }
                />
              )}
            </div>
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Card title="SLA" className="mb-4">
            <dl className="grid gap-4 text-sm">
              <div>
                <dt className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="font-medium">Respons pertama</span>
                  <span className="text-xs text-ink/65 dark:text-ink-dark/65">target 1 jam</span>
                </dt>
                <dd>
                  <SlaBadge variant="bar" start={TICKET.created} deadline={TICKET.created + RESPONSE_SLA} doneAt={TICKET.firstResponse} locale={SLA_ID} />
                </dd>
              </div>
              <div>
                <dt className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="font-medium">Penyelesaian</span>
                  <span className="text-xs text-ink/65 dark:text-ink-dark/65">target {PRIORITIES[TICKET.priority].hours} jam · {TICKET.priority}</span>
                </dt>
                <dd>
                  {paused ? (
                    <span>
                      Dijeda sejak {clock(pausedAt)} WIB · sisa {duration(slaLeft)}
                    </span>
                  ) : (
                    <SlaBadge variant="bar" start={TICKET.created} deadline={TICKET.created + RESOLVE_SLA} doneAt={doneAt} locale={SLA_ID} />
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Aset terkait" className="mb-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light" aria-hidden="true">
                <LaptopIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{ASSET.name}</p>
                <p className="text-xs text-ink/65 dark:text-ink-dark/65">{ASSET.code}</p>
              </div>
              <Tag color={WARRANTY_OVER ? 'warning' : 'success'}>{WARRANTY_OVER ? 'Garansi habis' : 'Garansi berlaku'}</Tag>
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-ink/65 dark:text-ink-dark/65">Pemegang</dt>
              <dd>{ASSET.holder}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Dibeli</dt>
              <dd>{formatDate(ASSET.purchased)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Garansi sampai</dt>
              <dd>{formatDate(ASSET.warranty)}</dd>
              <dt className="text-ink/65 dark:text-ink-dark/65">Tiket 12 bulan terakhir</dt>
              <dd>{ASSET.tickets} tiket</dd>
            </dl>
          </Card>

          {rating && (
            <Card title="Penilaian pemohon" className="mb-4">
              <div className="flex items-center gap-2">
                <Rate value={rating.score} readOnly aria-label={`Nilai ${rating.score} dari 5`} />
                <span className="text-sm font-medium">{rating.score} dari 5</span>
              </div>
              <p className="mt-2 text-sm">“{rating.comment}”</p>
              <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">
                {TICKET.requester} · {time(NOW)}
              </p>
            </Card>
          )}

          <Card title="Riwayat">
            <Timeline
              pending={status === 'Selesai' ? `Menunggu penilaian ${TICKET.requester}` : undefined}
              items={[
                { color: 'blue', children: `Dibuat ${TICKET.requester} · ${time(TICKET.created)}` },
                { color: 'blue', children: `Ditugaskan ke ${ME} · ${time(TICKET.firstResponse - 5 * MIN)}` },
                { color: 'green', children: `Respons pertama (25 menit) · ${time(TICKET.firstResponse)}` },
                { color: 'orange', children: `Status Dikerjakan · ${time(NOW - 60 * MIN)}` },
                ...history,
              ]}
            />
          </Card>
        </Col>
      </Row>

      <ReasonModal
        open={dialog === 'resolve'}
        title={`Selesaikan ${TICKET.number}`}
        description={
          <>
            Catatan penyelesaian dikirim ke {TICKET.requester} bersama permintaan penilaian layanan. Tiket ditutup otomatis {CLOSE_DAYS} hari setelah selesai bila tidak ada tanggapan.
            {draftOnResolve && (
              <Alert className="mt-3" type="warning" showIcon role={null} message="Ada balasan yang belum dikirim di Percakapan. Balasan itu tidak ikut terkirim; kirim dulu bila masih perlu." />
            )}
          </>
        }
        reasons={['Perangkat dibersihkan', 'Komponen diganti', 'Pengaturan diperbaiki', 'Diganti unit cadangan']}
        required
        okText="Selesaikan"
        onOk={async (text) => {
          // the dialog stays open while saving and shows the failure inside, with the note kept
          await server('tiket belum diselesaikan');
          if (!alive.current) return;
          setDoneAt(NOW);
          move('Selesai', `menyelesaikan tiket: ${text}`, 'success', `Diselesaikan ${ME}`);
          closeDialog('Buka kembali');
        }}
        onCancel={() => setDialog(null)}
        afterClose={afterDialogClose}
      />

      <ReasonModal
        open={dialog === 'wait'}
        title={`Tunggu jawaban ${TICKET.requester}`}
        description={`Pesan ini dikirim ke ${TICKET.requester}. SLA penyelesaian dijeda sampai tiket dikerjakan lagi.`}
        reasons={['Mohon kirim foto pesan galat', 'Mohon kabari waktu yang cocok untuk pengecekan', 'Mohon coba lagi dan kabari hasilnya']}
        required
        okText="Kirim dan tunggu"
        locale={{ note: `Pesan untuk ${TICKET.requester}`, placeholder: 'Tulis apa yang perlu dijawab pemohon' }}
        onOk={async (text) => {
          await server('pesan belum terkirim');
          if (!alive.current) return;
          post(`@${TICKET.requester} ${text}`);
          move('Menunggu pengguna', 'menunggu jawaban pemohon, SLA dijeda', 'warning', 'Menunggu pengguna, SLA dijeda', { undo: `Status kembali ke Dikerjakan dan SLA berjalan lagi. Pesan ke ${TICKET.requester} tetap terkirim.` });
          closeDialog('Lanjut kerjakan');
        }}
        onCancel={() => setDialog(null)}
        afterClose={afterDialogClose}
      />

      <ReasonModal
        open={dialog === 'reopen'}
        title={`Buka kembali ${TICKET.number}`}
        description={`Alasannya dicatat di riwayat dan dikirim ke ${TICKET.requester}.`}
        reasons={['Masalah muncul lagi', 'Pemohon belum puas', 'Ada pekerjaan yang terlewat']}
        required
        okText="Buka kembali"
        onOk={async (text) => {
          await server('tiket belum dibuka kembali');
          if (!alive.current) return;
          setDoneAt(undefined);
          post(`@${TICKET.requester} Tiket dibuka kembali: ${text}`);
          move('Dikerjakan', `membuka kembali tiket ini: ${text}`, 'warning', `Dibuka kembali: ${text}`);
          closeDialog('Selesaikan');
        }}
        onCancel={() => setDialog(null)}
        afterClose={afterDialogClose}
      />

      <Modal
        open={dialog === 'reassign'}
        title={`Tugaskan ulang ${TICKET.number}`}
        okText="Tugaskan"
        cancelText="Batal"
        dirty={(!!nextTech || techNote.trim() !== '') && !busy}
        okButtonProps={{ disabled: !nextTech }}
        confirmLoading={busy === 'reassign'}
        afterClose={afterDialogClose}
        onOk={reassign}
        onCancel={() => busy !== 'reassign' && setDialog(null)}
      >
        <div id="reassign-tech-label" className="mb-1 text-sm font-medium">
          Teknisi baru
        </div>
        <Select id="reassign-tech" aria-labelledby="reassign-tech-label" className="w-full" placeholder="Pilih teknisi" value={nextTech} onChange={setNextTech} options={TECHNICIANS.filter((t) => t !== assignee).map((t) => ({ label: t === ME ? `${t} (saya)` : t, value: t }))} />
        <label htmlFor="reassign-note" className="mt-4 mb-1 block text-sm font-medium">
          Catatan untuk teknisi baru (boleh kosong)
        </label>
        <Input.TextArea id="reassign-note" rows={3} maxLength={500} value={techNote} onChange={(e) => setTechNote(e.target.value)} placeholder="Apa yang sudah dikerjakan dan apa yang masih perlu" />
        <p className="mt-1 text-xs text-ink/70 dark:text-ink-dark/70">Disimpan sebagai catatan internal di Percakapan; pemohon tidak melihatnya.</p>
        {assignError && <Alert className="mt-3" type="error" showIcon message={`${assignError}. Isian Anda masih ada, coba lagi.`} />}
      </Modal>

      <EscalateModal open={dialog === 'escalate'} onCancel={() => setDialog(null)} onSend={escalate} afterClose={afterDialogClose} />

      <Modal
        open={!!leaving}
        title="Tinggalkan balasan yang belum dikirim?"
        onCancel={() => setLeaving(null)}
        initialFocus={() => document.querySelector('[data-leave-stay]')}
        footer={
          <>
            <Button data-leave-stay onClick={() => setLeaving(null)}>
              Tetap di sini
            </Button>
            <Button
              danger
              onClick={() => {
                const { go } = leaving;
                setLeaving(null);
                go?.();
              }}
            >
              Buang dan keluar
            </Button>
          </>
        }
      >
        Ada teks di Percakapan yang belum dikirim. Bila Anda keluar, teks itu hilang.
      </Modal>
    </ItgaShell>
  );
}
