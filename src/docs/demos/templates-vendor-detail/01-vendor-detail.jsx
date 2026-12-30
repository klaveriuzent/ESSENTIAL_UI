/**
 * title: Profil vendor
 * title.en: Vendor profile
 * description: Halaman satu vendor siap salin: kepala halaman dengan nama, status, nilai, kategori, dan aksi (buat PO, ubah data, blokir dengan alasan lewat ReasonModal, buka blokir dengan konfirmasi; keduanya tercatat di catatan evaluasi). Buat PO memperingatkan bila ada dokumen kedaluwarsa, dan saat vendor diblokir alasannya ditulis di dekat tombol. Alert dokumen legal yang sudah atau hampir habis masa berlakunya membawa tombol "Lihat dokumen" dan email kontak sebagai tautan; empat kotak KPI dengan keterangan target; lalu tab Ringkasan (Descriptions, VendorScorecard, belanja per bulan), Dokumen legal, Riwayat PO, dan Catatan evaluasi yang tersimpan di alamat halaman (?tab=). Unggah dokumen pengganti menanyakan tanggal terbit dan berlaku dari dokumen; sampai diisi statusnya "Menunggu dicek" dan peringatan tetap tampil. File lama disimpan sebagai riwayat, unggahan bisa diurungkan, dan file dengan jenis atau ukuran salah ditolak dengan pesan. Pilih keadaan untuk melihat memuat, gagal memuat, vendor tidak ditemukan, dan vendor baru tanpa PO, dokumen, atau catatan.
 * description.en: A ready-to-copy page for one vendor: a page header with the name, status, grade, categories and actions (create a purchase order, edit, block with a reason through ReasonModal, unblock after a confirmation; both are recorded in the evaluation notes). Creating an order warns when a document has expired, and while the vendor is blocked the reason is written next to the button. The Alert for legal documents that have expired or are about to has a "View documents" button and the contact email as a link; four KPI tiles with their target; then the tabs Summary (Descriptions, VendorScorecard, spend per month), Legal documents, Order history and Evaluation notes, kept in the page address (?tab=). Uploading a replacement asks for the issue and expiry dates from the document; until they are filled in the status is "Awaiting check" and the warning stays. The old file is kept as history, an upload can be undone, and a file of the wrong type or size is refused with a message. Pick a state to see loading, a failed load, a vendor that is not found, and a new vendor without orders, documents or notes.
 * iframe: 1400
 * control: keadaan = normal* | memuat | gagal memuat | tidak ditemukan | vendor baru
 */
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  BanIcon,
  Button,
  Card,
  CircleCheckIcon,
  ClipboardListIcon,
  Col,
  ConfigProvider,
  Column,
  CommentThread,
  DatePicker,
  Descriptions,
  Dropdown,
  EllipsisIcon,
  Empty,
  EyeIcon,
  Form,
  HourglassIcon,
  Input,
  Modal,
  PencilIcon,
  PlusIcon,
  ReasonModal,
  Result,
  Row,
  Select,
  Statistic,
  Table,
  Tabs,
  Tag,
  TruckIcon,
  Upload,
  UploadIcon,
  VendorScorecard,
  WalletIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import {
  DAY,
  NOW,
  PO_STATUSES,
  SCORECARD_ID,
  VENDOR,
  VENDOR_CRITERIA,
  VENDOR_DOCUMENTS,
  VENDOR_POS,
  VENDOR_SPEND,
  formatDate,
  gradeOf,
  isoDate,
  rupiah,
  shortRupiah,
} from '../templates-shared/_data.js';

const V = VENDOR['V-0027'];
// a vendor registered this month: nothing ordered, uploaded or noted yet
const NEW_V = { ...V, key: 'V-0063', name: 'CV Sinar Baru Teknik', since: 2026, scores: {}, history: [] };
const WARN_DAYS = 60;
const ON_TIME_TARGET = 85;
const HOUR = 36e5;
const MAX_MB = 5;
const TODAY = isoDate(NOW);
const TABS = ['ringkasan', 'dokumen', 'po', 'catatan'];
// document types a vendor sends; `expiring` = the document has an end date
const DOC_TYPES = VENDOR_DOCUMENTS.map((d) => ({ key: d.key, name: d.name, expiring: d.expires != null }));
const FIRST_DOCS = VENDOR_DOCUMENTS.map((d) => ({ ...d, expiring: d.expires != null, pending: false, oldFiles: [] }));

/** A picked date (YYYY-MM-DD) as a time at noon UTC, so every time zone shows that same day. */
const toTime = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12);
};
/** Days until a document expires (negative = already expired), or null without an expiry. */
const daysLeft = (doc) => (doc.expires == null ? null : Math.ceil((doc.expires - NOW) / DAY));
const docState = (doc) => {
  const d = daysLeft(doc);
  if (d === null) return { key: 'none', color: 'default', label: 'Tanpa masa berlaku' };
  if (d < 0) return { key: 'expired', color: 'error', label: `Kedaluwarsa ${-d} hari lalu` };
  if (d <= WARN_DAYS) return { key: 'near', color: 'warning', label: `Berakhir ${d} hari lagi` };
  return { key: 'valid', color: 'success', label: 'Berlaku' };
};

/** The tab named in ?tab=, or null. */
const tabFromUrl = () => {
  const tab = new URLSearchParams(window.location.search).get('tab');
  return TABS.includes(tab) ? tab : null;
};

const TERMS = [0, 14, 30, 45, 60].map((d) => ({ value: d, label: d ? `${d} hari setelah tagihan` : 'Tunai saat barang diterima' }));
const EDIT_FIELDS = ['contact', 'role', 'phone', 'email', 'terms', 'address'];

const FIRST_NOTES = [
  { key: 'a1', type: 'activity', author: 'Rina Kartika', content: `mencatat evaluasi Q3: skor ${V.history[2].score} (nilai ${gradeOf(V.history[2].score)})`, time: NOW - 66 * DAY, color: 'warning' },
  {
    key: 'c1',
    author: 'Bayu Saputra',
    content: 'Dua kiriman kabel tray bulan ini terlambat 2–4 hari, dan satu batang penyok. Barang pengganti datang cepat.',
    time: NOW - 40 * DAY,
  },
  { key: 'c2', author: 'Hadi Kusuma', content: 'Sudah dibahas dengan Pak Taufik; mereka menambah satu armada. Kita pantau ketepatan kirim kuartal ini.', time: NOW - 38 * DAY },
  { key: 'a2', type: 'activity', author: 'Rina Kartika', content: `mencatat evaluasi Q4: skor ${V.history[3].score} (nilai ${gradeOf(V.history[3].score)})`, time: NOW - 5 * DAY, color: 'success' },
  { key: 'c3', author: 'Rina Kartika', content: 'Surat keterangan domisili sudah habis; vendor diminta mengirim yang baru sebelum PO berikutnya.', time: NOW - 3 * HOUR },
];

export default function Demo({ keadaan = 'normal' }) {
  // switching the state picker starts the page over
  return <VendorPage key={keadaan} keadaan={keadaan} />;
}

function VendorPage({ keadaan }) {
  const isNew = keadaan === 'vendor baru';
  const [edits, setEdits] = useState({});
  const [editing, setEditing] = useState(false);
  const [editDirty, setEditDirty] = useState(false);
  const [editForm] = Form.useForm();
  const vendor = { ...(isNew ? NEW_V : V), ...edits };
  const pos = isNew ? [] : VENDOR_POS;
  const me = 'Rina Kartika';

  // ready | loading | error | missing; "Coba lagi" loads again
  const [load, setLoad] = useState(keadaan === 'memuat' ? 'loading' : keadaan === 'gagal memuat' ? 'error' : keadaan === 'tidak ditemukan' ? 'missing' : 'ready');
  const [docs, setDocs] = useState(isNew ? [] : FIRST_DOCS);
  const [notes, setNotes] = useState(isNew ? [] : FIRST_NOTES);
  const [blocked, setBlocked] = useState(null);
  const [blocking, setBlocking] = useState(false);
  const [tab, setTab] = useState('ringkasan');
  // the dates dialog: { docKey (null = a new document), file (null = only the dates) }
  const [dialog, setDialog] = useState(null);
  const [form] = Form.useForm();
  const seq = useRef(0);
  const tabsRef = useRef(null);

  // no state updates or timers after the page is left
  const timer = useRef(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // the tab lives in the address: a shared link or a reload opens the same tab, back / forward follow it
  useEffect(() => {
    const follow = () => setTab(tabFromUrl() ?? 'ringkasan');
    follow();
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);
  const openTab = (key) => {
    setTab(key);
    const url = new URL(window.location.href);
    if (url.searchParams.get('tab') === key) return;
    url.searchParams.set('tab', key);
    window.history.pushState(null, '', url);
  };

  const retry = () => {
    setLoad('loading');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoad('ready'), 800);
  };
  const backToList = () => message.info('Membuka daftar vendor');

  const nextKey = (p) => `${p}${++seq.current}`;
  const addNote = (note) => {
    const key = nextKey('n');
    setNotes((list) => [...list, { key, time: NOW, author: me, ...note }]);
    return key;
  };

  const expired = docs.filter((d) => docState(d).key === 'expired');
  const near = docs.filter((d) => docState(d).key === 'near');

  const active = pos.filter((p) => p.status !== 'Dibatalkan');
  const finished = pos.filter((p) => p.status === 'Selesai');
  const open = pos.filter((p) => p.status === 'Terbit' || p.status === 'Diterima sebagian');
  const spend = active.reduce((s, p) => s + p.amount, 0);
  const onTime = finished.length ? Math.round((finished.filter((p) => !p.late).length / finished.length) * 100) : null;

  // --- documents: a new file waits for its dates; the old file stays as history; Undo puts it back
  const dialogDoc = dialog?.docKey ? docs.find((d) => d.key === dialog.docKey) : null;
  const dialogType = dialogDoc ?? DOC_TYPES.find((t) => t.key === form.getFieldValue('type'));

  // every dialog starts empty
  const openDialog = (d) => {
    form.resetFields();
    setDialog(d);
  };
  // Upload itself refuses other file types and files over MAX_MB, with a message next to the button
  const pickFile = (docKey) => (file) => {
    openDialog({ docKey, file });
    return Upload.LIST_IGNORE;
  };

  /** Saves the dialog: with dates (exactly as typed from the document) or without (awaiting a check). */
  const saveDoc = (values) => {
    const { docKey, file } = dialog;
    const type = docKey ? docs.find((d) => d.key === docKey) : DOC_TYPES.find((t) => t.key === values?.type);
    if (!type) return;
    const dated = values?.expires || (values?.issued && !type.expiring);
    const before = docKey ? docs.find((d) => d.key === docKey) : null;
    const next = {
      ...(before ?? { key: type.key, name: type.name, number: '', expiring: type.expiring, issued: null, expires: null, oldFiles: [] }),
      ...(file && { file: file.name }),
      ...(file && before && { oldFiles: [{ file: before.file, issued: before.issued, expires: before.expires }, ...before.oldFiles] }),
      ...(values?.issued && { issued: toTime(values.issued) }),
      ...(values?.expires && type.expiring && { expires: toTime(values.expires) }),
      pending: !dated,
    };
    setDocs((list) => (before ? list.map((d) => (d.key === next.key ? next : d)) : [...list, next]));
    const what = file ? `mengunggah ${type.name} baru (${file.name})` : `mengecek ${type.name}`;
    const until = next.expiring && dated ? `, berlaku sampai ${formatDate(next.expires)}` : !dated ? ', menunggu dicek' : '';
    const noteKey = addNote({ type: 'activity', content: `${what}${until}`, color: dated ? 'primary' : 'warning' });
    setDialog(null);
    message.success({
      content: dated ? `${type.name} diperbarui` : `${type.name} tersimpan, menunggu dicek. Peringatan tetap tampil sampai tanggal berlaku diisi.`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setDocs((list) => (before ? list.map((d) => (d.key === next.key ? before : d)) : list.filter((d) => d.key !== next.key)));
          setNotes((list) => list.filter((n) => n.key !== noteKey));
        },
      },
    });
  };
  const submitDates = () => form.validateFields().then(saveDoc, () => {});
  const saveLater = () => {
    if (!dialog.docKey && !form.getFieldValue('type')) {
      form.validateFields(['type']).catch(() => {});
      return;
    }
    saveDoc({ type: form.getFieldValue('type') });
  };

  // --- change the contact details, with Undo
  const openEdit = () => {
    setEditDirty(false);
    setEditing(true);
  };
  const saveEdit = (values) => {
    const before = edits;
    setEdits({ ...edits, ...Object.fromEntries(EDIT_FIELDS.map((k) => [k, values[k]])) });
    const noteKey = addNote({ type: 'activity', content: 'mengubah data vendor', color: 'primary' });
    setEditing(false);
    message.success({
      content: `Data ${vendor.name} disimpan`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setEdits(before);
          setNotes((list) => list.filter((n) => n.key !== noteKey));
        },
      },
    });
  };

  // --- block / unblock, both recorded in the notes
  const unblock = () =>
    Modal.confirm({
      title: `Buka blokir ${vendor.name}?`,
      content: 'Vendor bisa dipilih lagi di PO baru. Alasan blokir sebelumnya tetap ada di catatan evaluasi.',
      okText: 'Buka blokir',
      cancelText: 'Batal',
      onOk: () => {
        setBlocked(null);
        addNote({ type: 'activity', content: 'membuka blokir vendor', color: 'success' });
        message.success(`${vendor.name} aktif kembali`);
      },
    });

  // --- create an order: warn first when a legal document has expired
  const createPo = () => {
    if (!expired.length) {
      message.info(`Membuka Buat PO untuk ${vendor.name}`);
      return;
    }
    Modal.confirm({
      title: 'Ada dokumen yang kedaluwarsa',
      content: `${expired.map((d) => d.name).join(', ')} sudah habis masa berlakunya. Sebaiknya minta dokumen baru ke ${vendor.contact} sebelum membuat PO.`,
      okText: 'Tetap buat PO',
      cancelText: 'Batal',
      onOk: () => message.info(`Membuka Buat PO untuk ${vendor.name}`),
    });
  };

  const breadcrumb = [{ title: 'Daftar vendor', href: '#/vendor' }, { title: vendor.name }];

  if (load === 'missing' || load === 'error') {
    const missing = load === 'missing';
    return (
      <Shell active="vendors" title={missing ? 'Vendor tidak ditemukan' : vendor.name} breadcrumb={breadcrumb}>
        <Card>
          <Result
            status={missing ? '404' : 'error'}
            title={missing ? 'Vendor tidak ditemukan' : 'Data vendor gagal dimuat'}
            subTitle={missing ? `Vendor ${vendor.key} mungkin sudah dihapus, atau kodenya salah ketik.` : 'Koneksi ke server terputus. Periksa koneksi, lalu coba lagi.'}
            extra={
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="primary" onClick={retry}>
                  Coba lagi
                </Button>
                <Button onClick={backToList}>Kembali ke daftar vendor</Button>
              </div>
            }
          />
        </Card>
      </Shell>
    );
  }

  if (load === 'loading') {
    return (
      <Shell active="vendors" title={vendor.name} breadcrumb={breadcrumb}>
        <div aria-busy="true">
          <p role="status" className="sr-only">
            Memuat data vendor
          </p>
          <Card loading className="mb-4" />
          <Row gutter={[16, 16]} className="mb-4">
            {['Belanja 2026', 'PO tahun ini', 'Kirim tepat waktu', 'Nilai PO terbuka'].map((t) => (
              <Col key={t} xs={24} sm={12} xl={6}>
                <Card className="h-full">
                  <Statistic variant="tile" title={t} loading />
                </Card>
              </Col>
            ))}
          </Row>
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={14}>
              <Card title="Data perusahaan">
                <Descriptions loading column={{ xs: 1, md: 2 }} items={[{ label: 'NPWP' }, { label: 'Termin standar' }, { label: 'Rekening' }, { label: 'Alamat' }]} />
              </Card>
            </Col>
            <Col xs={24} xl={10}>
              <Card title="Rapor vendor" loading />
            </Col>
          </Row>
        </div>
      </Shell>
    );
  }

  const poColumns = [
    {
      title: 'Nomor PO',
      dataIndex: 'number',
      width: 130,
      render: (v) => (
        // in your app: your router link with the same address
        <a
          href={`#/po/${v}`}
          onClick={(e) => {
            e.preventDefault();
            message.info(`Di aplikasi Anda, tautan ini membuka ${v}`);
          }}
          className="font-medium text-primary hover:underline dark:text-primary-light"
        >
          {v}
        </a>
      ),
    },
    { title: 'Tanggal', dataIndex: 'date', width: 120, render: formatDate, sorter: (a, b) => a.date - b.date },
    {
      title: 'Barang',
      dataIndex: 'title',
      width: 220,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.lines} baris</span>
        </span>
      ),
    },
    { title: 'Nilai', dataIndex: 'amount', align: 'right', width: 140, render: (v) => <span className="tabular-nums">{rupiah(v)}</span>, sorter: (a, b) => a.amount - b.amount },
    { title: 'Status', dataIndex: 'status', width: 150, render: (s) => <Tag color={PO_STATUSES[s]}>{s}</Tag> },
    {
      title: 'Pengiriman',
      dataIndex: 'late',
      width: 130,
      render: (v, r) => (r.status !== 'Selesai' ? <span className="text-ink/65 dark:text-ink-dark/65">{r.status === 'Dibatalkan' ? 'Tidak dikirim' : 'Belum selesai'}</span> : v ? <Tag color="warning">Terlambat {v} hari</Tag> : <Tag color="success">Tepat waktu</Tag>),
    },
  ];

  const docColumns = [
    {
      title: 'Dokumen',
      dataIndex: 'name',
      width: 220,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block font-medium">{v}</span>
          {r.number && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.number}</span>}
          {r.oldFiles.length > 0 && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">File sebelumnya: {r.oldFiles[0].file}</span>}
        </span>
      ),
    },
    { title: 'Berlaku sampai', dataIndex: 'expires', width: 130, render: (v) => (v == null ? <span className="text-ink/65 dark:text-ink-dark/65">-</span> : formatDate(v)) },
    {
      title: 'Status',
      key: 'state',
      width: 190,
      render: (_, r) => (
        <span className="inline-flex flex-wrap gap-1">
          {r.pending && <Tag color="processing">Menunggu dicek</Tag>}
          <Tag color={docState(r).color}>{docState(r).label}</Tag>
        </span>
      ),
    },
    {
      title: 'Aksi',
      key: 'actions',
      fixed: 'right',
      width: 200,
      render: (_, r) => (
        <span className="inline-flex flex-wrap gap-1">
          {r.pending ? (
            <Button size="small" icon={<PencilIcon />} aria-label={`Isi tanggal ${r.name}`} onClick={() => openDialog({ docKey: r.key, file: null })}>
              Isi tanggal
            </Button>
          ) : (
            <Button size="small" icon={<EyeIcon />} aria-label={`Lihat ${r.name}`} onClick={() => message.info(`Membuka ${r.file}`)}>
              Lihat
            </Button>
          )}
          <Upload accept=".pdf,image/*" maxSize={MAX_MB * 1024 * 1024} showUploadList={false} beforeUpload={pickFile(r.key)}>
            <Button size="small" icon={<UploadIcon />} aria-label={`Unggah ${r.name} baru`}>
              Unggah baru
            </Button>
          </Upload>
        </span>
      ),
    },
  ];

  const uploadNew = (label, type) => (
    <Upload accept=".pdf,image/*" maxSize={MAX_MB * 1024 * 1024} showUploadList={false} beforeUpload={pickFile(null)}>
      <Button type={type} icon={<UploadIcon />}>
        {label}
      </Button>
    </Upload>
  );

  const summaryTab = (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={14}>
        <Card title="Data perusahaan" className="h-full">
          <Descriptions
            column={{ xs: 1, md: 2 }}
            items={[
              { label: 'NPWP', children: vendor.npwp },
              { label: 'Termin standar', children: TERMS.find((t) => t.value === vendor.terms)?.label },
              { label: 'Rekening', children: vendor.bank },
              { label: 'Alamat', children: vendor.address, span: 'filled' },
              { label: 'Kontak', children: `${vendor.contact} · ${vendor.role}` },
              { label: 'Telepon', children: vendor.phone },
              {
                label: 'Email',
                children: (
                  <a href={`mailto:${vendor.email}`} className="text-primary hover:underline dark:text-primary-light">
                    {vendor.email}
                  </a>
                ),
              },
            ]}
          />
        </Card>
      </Col>
      <Col xs={24} xl={10}>
        {vendor.history.length ? (
          <VendorScorecard
            className="h-full"
            vendor={{ name: 'Rapor vendor', description: 'Evaluasi per kuartal 2026', scores: vendor.scores, history: vendor.history }}
            criteria={VENDOR_CRITERIA}
            locale={SCORECARD_ID}
          />
        ) : (
          <Card title="Rapor vendor" className="h-full">
            <Empty description="Belum dinilai. Rapor terisi setelah evaluasi kuartal pertama." />
          </Card>
        )}
      </Col>
      <Col span={24}>
        <Card title="Belanja per bulan">
          {spend ? (
            <Column data={VENDOR_SPEND} xField="month" yField="value" height={260} meta={{ value: { alias: 'Belanja', formatter: shortRupiah } }} aria-label={`Belanja ke ${vendor.name} per bulan, 2026`} />
          ) : (
            <Empty description="Belum ada belanja ke vendor ini." />
          )}
        </Card>
      </Col>
    </Row>
  );

  const docsTab = (
    <Card extra={docs.length > 0 && uploadNew('Unggah dokumen')}>
      {docs.length ? (
        <Table
          rowKey="key"
          dataSource={docs}
          columns={docColumns}
          pagination={false}
          scroll={{ x: 'max-content' }}
          size="small"
          rowClassName={(r) => (docState(r).key === 'expired' ? 'bg-danger/[0.06]' : docState(r).key === 'near' ? 'bg-warning/[0.07]' : '')}
        />
      ) : (
        <Empty description="Belum ada dokumen legal. Unggah NIB, NPWP, dan akta sebelum PO pertama.">{uploadNew('Unggah dokumen', 'primary')}</Empty>
      )}
    </Card>
  );

  const poTab = (
    <Card extra={pos.length > 0 && <span className="text-sm text-ink/65 dark:text-ink-dark/65">{pos.length} PO</span>}>
      {pos.length ? (
        <Table rowKey="key" dataSource={pos} columns={poColumns} pagination={{ pageSize: 6 }} scroll={{ x: 'max-content' }} size="small" />
      ) : (
        <Empty description="Belum ada PO untuk vendor ini.">
          <Button type="primary" icon={<PlusIcon />} disabled={!!blocked} disabledReason={blocked ? 'Vendor diblokir. Buka blokir dulu untuk membuat PO.' : undefined} onClick={createPo}>
            Buat PO
          </Button>
        </Empty>
      )}
    </Card>
  );

  const notesTab = (
    <Card>
      <CommentThread
        className="max-w-3xl"
        items={notes}
        users={['Bayu Saputra', 'Hadi Kusuma', 'Wulan Sari']}
        currentUser={me}
        placeholder="Tulis catatan, @ untuk menyebut"
        locale={{ ...idID.CommentThread, empty: 'Belum ada catatan evaluasi. Tulis catatan pertama di bawah.' }}
        onSubmit={(text) => addNote({ content: text })}
      />
    </Card>
  );

  return (
    <ConfigProvider locale={idID}>
      <Shell active="vendors" title={vendor.name} breadcrumb={breadcrumb}>
        <Card className="mb-4">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar size={56} variant="gradient">
              {initialsOf(vendor.name.replace(/^(PT|CV) /, ''))}
            </Avatar>
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold">{vendor.name}</h2>
                {blocked ? <Tag color="error">Diblokir</Tag> : <Tag color="success">Aktif</Tag>}
                {vendor.history.length > 0 && <VendorScorecard.Grade grade={gradeOf(vendor.score)} />}
              </div>
              <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">
                {vendor.key} · vendor sejak {vendor.since} · {vendor.city}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {vendor.categories.map((c) => (
                  <Tag key={c}>{c}</Tag>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <div className="flex flex-wrap gap-2">
                <Button icon={<PencilIcon />} onClick={openEdit}>
                  Ubah data
                </Button>
                <Button type="primary" icon={<PlusIcon />} disabled={!!blocked} disabledReason={blocked ? 'Vendor diblokir. Buka blokir dulu untuk membuat PO.' : undefined} onClick={createPo}>
                  Buat PO
                </Button>
                <Dropdown
                  trigger={['click']}
                  placement="bottomRight"
                  menu={{
                    items: blocked ? [{ key: 'unblock', label: 'Buka blokir', icon: <CircleCheckIcon /> }] : [{ key: 'block', label: 'Blokir vendor', icon: <BanIcon />, danger: true }],
                    onClick: ({ key }) => (key === 'block' ? setBlocking(true) : unblock()),
                  }}
                >
                  <Button icon={<EllipsisIcon />}>Aksi lain</Button>
                </Dropdown>
              </div>
              {blocked && <p className="text-sm text-danger-strong dark:text-danger-light">PO baru tidak bisa dibuat selama vendor diblokir.</p>}
            </div>
          </div>
        </Card>

        {blocked && <Alert type="error" showIcon className="mb-4" message="Vendor diblokir" description={`${blocked}. PO baru tidak bisa dibuat untuk vendor ini.`} />}
        {(expired.length > 0 || near.length > 0) && (
          <Alert
            type={expired.length ? 'error' : 'warning'}
            showIcon
            className="mb-4"
            message={[expired.length && `${expired.length} dokumen kedaluwarsa`, near.length && `${near.length} dokumen berakhir dalam ${WARN_DAYS} hari`].filter(Boolean).join(' · ')}
            description={
              <>
                {[...expired, ...near].map((d) => (d.pending ? `${d.name} (file baru menunggu dicek)` : d.name)).join(', ')}. Minta dokumen baru ke {vendor.contact} (
                <a href={`mailto:${vendor.email}`} className="underline">
                  {vendor.email}
                </a>
                ).
              </>
            }
            action={
              <Button
                size="small"
                onClick={() => {
                  openTab('dokumen');
                  tabsRef.current?.scrollIntoView?.({ block: 'start' });
                }}
              >
                Lihat dokumen
              </Button>
            }
          />
        )}

        <Row gutter={[16, 16]} className="mb-4">
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<WalletIcon />} color="primary" title="Belanja 2026" value={spend} formatter={shortRupiah} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">Tanpa PO yang dibatalkan</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<ClipboardListIcon />} color="info" title="PO tahun ini" value={active.length} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{active.length ? `Rata-rata ${shortRupiah(spend / active.length)} per PO${pos.length > active.length ? ` · ${pos.length - active.length} PO dibatalkan tidak dihitung` : ''}` : 'Belum ada PO'}</p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic
                variant="tile"
                icon={<TruckIcon />}
                color={onTime === null || onTime >= ON_TIME_TARGET ? 'success' : 'warning'}
                title="Kirim tepat waktu"
                value={onTime ?? '–'}
                suffix={onTime === null ? undefined : '%'}
              />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">
                {onTime === null
                  ? 'Belum ada PO yang selesai'
                  : `Dari ${finished.length} PO yang selesai · ${onTime >= ON_TIME_TARGET ? 'memenuhi' : 'di bawah'} target ${ON_TIME_TARGET}%`}
              </p>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <Card className="h-full">
              <Statistic variant="tile" icon={<HourglassIcon />} color="warning" title="Nilai PO terbuka" value={open.reduce((s, p) => s + p.amount, 0)} formatter={shortRupiah} />
              <p className="mt-2 text-xs text-ink/65 dark:text-ink-dark/65">{open.length} PO menunggu barang</p>
            </Card>
          </Col>
        </Row>

        <div ref={tabsRef} className="scroll-mt-4">
          <Tabs
            activeKey={tab}
            onChange={openTab}
            items={[
              { key: 'ringkasan', label: 'Ringkasan', children: summaryTab },
              { key: 'dokumen', label: `Dokumen legal (${docs.length})`, status: expired.length ? 'error' : undefined, children: docsTab },
              { key: 'po', label: `Riwayat PO (${pos.length})`, children: poTab },
              { key: 'catatan', label: 'Catatan evaluasi', children: notesTab },
            ]}
          />
        </div>

        <Modal
          open={!!dialog}
          title={dialogDoc ? `Masa berlaku ${dialogDoc.name}` : 'Unggah dokumen legal'}
          onCancel={() => setDialog(null)}
          destroyOnHidden
          footer={[
            <Button key="later" onClick={saveLater}>
              Isi nanti
            </Button>,
            <Button key="save" type="primary" onClick={submitDates}>
              Simpan
            </Button>,
          ]}
        >
          {dialog && (
            <Form form={form} layout="vertical" key={`${dialog.docKey}-${dialog.file?.name}`}>
              <p className="mb-4 text-sm">
                {dialog.file ? `File: ${dialog.file.name}. ` : ''}
                Isi tanggal persis seperti tertulis di dokumen. Pilih &quot;Isi nanti&quot; bila belum sempat dicek: statusnya &quot;Menunggu dicek&quot; dan peringatan tetap tampil.
              </p>
              {!dialog.docKey && (
                <Form.Item label="Jenis dokumen" name="type" rules={[{ required: true, message: 'Pilih jenis dokumen' }]}>
                  <Select
                    placeholder="Pilih jenis"
                    options={DOC_TYPES.filter((t) => !docs.some((d) => d.key === t.key)).map((t) => ({ value: t.key, label: t.name }))}
                    onChange={() => setDialog((d) => ({ ...d }))}
                  />
                </Form.Item>
              )}
              <Form.Item
                label="Tanggal terbit"
                name="issued"
                rules={[{ validator: (_, v) => (v && v > TODAY ? Promise.reject(new Error('Tanggal terbit belum lewat; periksa lagi dokumennya')) : Promise.resolve()) }]}
              >
                <DatePicker max={TODAY} />
              </Form.Item>
              {(dialogType?.expiring ?? true) && (
                <Form.Item
                  label="Berlaku sampai"
                  name="expires"
                  rules={[
                    { required: true, message: 'Isi tanggal berlaku dari dokumen, atau pilih Isi nanti' },
                    ({ getFieldValue }) => ({
                      validator: (_, v) =>
                        !v || v > (getFieldValue('issued') || TODAY)
                          ? Promise.resolve()
                          : Promise.reject(new Error(v <= TODAY ? 'Tanggal ini sudah lewat: dokumen sudah habis masa berlakunya' : 'Tanggal berlaku harus sesudah tanggal terbit')),
                    }),
                  ]}
                >
                  <DatePicker />
                </Form.Item>
              )}
            </Form>
          )}
        </Modal>

        <Modal
          open={editing}
          title={`Ubah data ${vendor.name}`}
          dirty={editDirty}
          destroyOnHidden
          okText="Simpan perubahan"
          cancelText="Batal"
          onOk={() => editForm.submit()}
          onCancel={() => setEditing(false)}
        >
          {editing && (
            <Form form={editForm} layout="vertical" requiredMark initialValues={Object.fromEntries(EDIT_FIELDS.map((k) => [k, vendor[k]]))} onValuesChange={() => setEditDirty(true)} onFinish={saveEdit}>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item name="contact" label="Nama kontak" rules={[{ required: true, whitespace: true, message: 'Isi nama kontak' }]}>
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="role" label="Jabatan">
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="phone" label="Telepon" rules={[{ required: true, whitespace: true, message: 'Isi nomor telepon' }]}>
                    <Input type="tel" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Isi email' }, { type: 'email', message: 'Tulis email lengkap, mis. nama@vendor.example' }]}>
                    <Input type="email" />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="terms" label="Termin standar">
                    <Select options={TERMS} />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="address" label="Alamat" rules={[{ required: true, whitespace: true, message: 'Isi alamat' }]}>
                    <Input.TextArea rows={2} />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          )}
        </Modal>

        <ReasonModal
          open={blocking}
          title={`Blokir vendor ${vendor.name}`}
          description="Vendor yang diblokir tidak bisa dipilih di PO baru. PO yang sudah terbit tetap berjalan."
          reasons={['Dokumen legal tidak lengkap', 'Kualitas barang berulang kali buruk', 'Sering terlambat kirim', 'Dalam pemeriksaan internal']}
          required
          danger
          okText="Blokir vendor"
          onOk={(text) => {
            setBlocked(text);
            setBlocking(false);
            addNote({ type: 'activity', content: `memblokir vendor: ${text}`, color: 'danger' });
            message.success(`${vendor.name} diblokir`);
          }}
          onCancel={() => setBlocking(false)}
        />
      </Shell>
    </ConfigProvider>
  );
}
