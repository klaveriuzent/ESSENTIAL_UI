/**
 * title: Buat Purchase Order
 * title.en: Create a purchase order
 * description: Halaman PO siap salin: DocumentHeader dengan nomor, status, pratinjau cetak, dan "Ubah PO" untuk membuka lagi PO yang sudah terbit atau menunggu persetujuan (selama itu semua isian dan centang PR terkunci). PR yang sudah disetujui dipilih lewat Table dengan pilihan baris, lalu barangnya masuk ke LineItems (kolom PR asal lewat columns; harga dan qty masih bisa diubah sesuai penawaran vendor); melepas centang PR memberi pesan berapa barang yang dihapus dengan tombol Urungkan. Vendor dipilih dengan Select berpencarian, lalu kontak, termin standar, dan nilai vendornya tampil; termin yang sudah dipilih sendiri tidak ditimpa saat vendor diganti. Bilah aksi yang menempel di bawah berisi total, batas persetujuan, Simpan draf (dengan keadaan menyimpan dan jam tersimpan), dan Terbitkan PO. Terbitkan memeriksa isian (ringkasan galat bertautan), lalu membuka ringkasan vendor, total, dan tanggal kirim; tombolnya memuat selama mengirim dan bila gagal ada pesan dengan Coba lagi. Pratinjau cetak membuka PrintLayout bertanda DRAF di Modal dengan tombol Cetak di bawah. Pindah halaman lewat menu atau breadcrumb bertanya dulu bila ada perubahan yang belum disimpan.
 * description.en: A ready-to-copy purchase order page: DocumentHeader with the number, status, print preview and "Edit PO" to reopen an order that was issued or waits for approval (meanwhile every field and request checkbox is locked). Approved requests are picked in a Table with row selection, and their items flow into LineItems (a source request column through columns; price and quantity can still follow the vendor's quotation); unticking a request says how many items were removed and offers Undo. The vendor is picked in a searchable Select, then its contact, standard terms and grade show; a payment term the user picked is kept when the vendor changes. A bar stuck to the bottom holds the total, the approval limit, Save draft (with a saving state and the time it was saved) and Issue PO. Issue checks the fields (a linked error summary), then opens a summary of vendor, total and delivery date; the button spins while sending, and a failure shows a message with Try again. Print preview opens PrintLayout marked DRAF in a Modal with a Print button at the bottom. Leaving through the menu or the breadcrumb asks first while there are unsaved changes.
 * iframe: 1200
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AmountInWords,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Col,
  ConfigProvider,
  DatePicker,
  Descriptions,
  DocumentHeader,
  Form,
  Input,
  LineItems,
  Modal,
  PencilIcon,
  PrintLayout,
  PrinterIcon,
  Row,
  SaveIcon,
  Select,
  SendIcon,
  Table,
  Tag,
  TaxSummary,
  VendorScorecard,
  computeTax,
  idID,
  message,
} from '@/components';
import { HOME_HREF, Shell } from '../templates-shared/_shell.jsx';
import { APPROVED_PRS, DAY, NOW, TAX_PO_ID, VENDOR, VENDORS, formatDate, gradeOf, isoDate, rupiah } from '../templates-shared/_data.js';

const NUMBER = 'PO-2026-0231';
const TODAY = isoDate(NOW);
const APPROVAL_LIMIT = 50_000_000;
const UNITS = ['Pcs', 'Unit', 'Rim', 'Box', 'Pak', 'Roll', 'Batang', 'Pail', 'Set', 'Stel', 'Pasang', 'Lot'];
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  pending: { label: 'Menunggu persetujuan', color: 'warning' },
  issued: { label: 'Terbit', color: 'success' },
};
const termLabel = (d) => (d ? `${d} hari setelah tagihan` : 'Tunai saat barang diterima');
const PAYMENT_TERMS = [0, 14, 30, 45, 60].map((d) => ({ label: termLabel(d), value: d }));
const DELIVERY_TERMS = ['Franco gudang pembeli', 'Ambil di gudang vendor', 'Kirim bertahap sesuai jadwal'].map((v) => ({ label: v, value: v }));
const WAREHOUSES = [
  { value: 'Gudang Pusat', label: 'Gudang Pusat', address: 'Jl. Contoh Industri No. 1, Bekasi 17520' },
  { value: 'Gudang Cabang Surabaya', label: 'Gudang Cabang Surabaya', address: 'Jl. Contoh Raya No. 9, Surabaya 60293' },
];
const WAREHOUSE = Object.fromEntries(WAREHOUSES.map((w) => [w.value, w]));
const PR = Object.fromEntries(APPROVED_PRS.map((p) => [p.number, p]));

const FIRST_PRS = ['PR-2026-0133', 'PR-2026-0158'];
const INITIAL = {
  vendor: 'V-0012',
  payment: VENDOR['V-0012'].terms,
  delivery: DELIVERY_TERMS[0].value,
  deliveryDate: isoDate(NOW + 10 * DAY),
  warehouse: WAREHOUSES[0].value,
  note: 'Cantumkan nomor PO di surat jalan dan tagihan.\nBarang rusak atau tidak sesuai spesifikasi dikembalikan atas biaya vendor.',
  lines: APPROVED_PRS.filter((p) => FIRST_PRS.includes(p.number)).flatMap((p) => p.lines),
};

const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Pilih minimal satu PR atau tambah barang'));
    if (list.some((l) => !l.item || !(l.qty > 0) || !(l.price > 0))) return Promise.reject(new Error('Setiap baris barang perlu nama, jumlah, dan harga'));
    return Promise.resolve();
  },
};

/** Stand-in for the request that sends the order; replace it with your API call. */
const sendOrder = (fail) => new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Server tidak menjawab')) : resolve()), 1200));
const timeOf = (ms) => new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export default function Demo() {
  const [form] = Form.useForm();
  const [values, setValues] = useState(INITIAL);
  const [prKeys, setPrKeys] = useState(FIRST_PRS);
  const [status, setStatus] = useState('draft');
  const [preview, setPreview] = useState(false);
  // payment term: true once the user picked one, so a vendor change keeps it
  const [paymentPicked, setPaymentPicked] = useState(false);
  const [termNote, setTermNote] = useState(null);
  // the last unticked request: its lines (with edited prices) for Undo
  const [removed, setRemoved] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [draft, setDraft] = useState({ saving: false, savedAt: null });
  // confirm dialog before issuing: open, sending, error
  const [confirm, setConfirm] = useState({ open: false, sending: false, error: null });
  const [failDemo, setFailDemo] = useState(false);
  const sendingRef = useRef(false);
  const mounted = useRef(true);
  const previewRef = useRef(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // unsaved changes: the browser asks before the page is left
  useEffect(() => {
    if (!dirty || status !== 'draft') return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, status]);

  // the side menu, the breadcrumb, the brand and the user menu ask first too (in your app: the router's leave guard)
  const asking = useRef(false);
  const askLeave = (go) => {
    if (asking.current) return;
    asking.current = true;
    Modal.confirm({
      title: 'Buang perubahan PO ini?',
      content: draft.savedAt ? 'Perubahan sejak draf terakhir disimpan akan hilang.' : 'Isian PO ini belum disimpan dan akan hilang.',
      cancelText: 'Lanjut mengisi',
      okText: 'Buang perubahan',
      okButtonDanger: true,
      onOk: () => {
        setDirty(false);
        go();
      },
      afterClose: () => {
        asking.current = false;
      },
    });
  };
  const onNavigate = (target, e) => {
    if (target.current || !dirty || status !== 'draft') return;
    e.preventDefault();
    askLeave(target.go);
  };
  // this page draws its own breadcrumb in the DocumentHeader, so its links ask here
  const crumbs = [{ title: 'Beranda', href: HOME_HREF }, { title: 'Pesanan pembelian' }, { title: 'Daftar PO', href: '#/po' }, { title: NUMBER }].map((c) =>
    c.href
      ? {
          ...c,
          onClick: (e) => {
            if (!dirty || status !== 'draft') return;
            e.preventDefault();
            askLeave(() => {
              window.location.hash = c.href;
            });
          },
        }
      : c
  );

  const locked = status !== 'draft';
  const vendor = VENDOR[values.vendor];
  const lines = useMemo(() => values.lines ?? [], [values.lines]);
  const tax = useMemo(() => computeTax(lines, { ppnRate: 0.11 }), [lines]);
  const needsApproval = tax.total > APPROVAL_LIMIT;
  const submitLabel = needsApproval ? 'Ajukan persetujuan' : 'Terbitkan PO';
  // categories of the picked requests the vendor does not usually supply
  const otherCategories = vendor ? [...new Set(prKeys.map((k) => PR[k].category))].filter((c) => !vendor.categories.includes(c)) : [];

  const onValuesChange = (changed, all) => {
    if ('payment' in changed) {
      setPaymentPicked(true);
      setTermNote(null);
    }
    const next = VENDOR[changed.vendor];
    if (next) {
      if (!paymentPicked) {
        // the user has not picked a term: the new vendor's standard term applies, and the page says so
        form.setFieldValue('payment', next.terms);
        all = { ...all, payment: next.terms };
        setTermNote(`Termin diganti ke "${termLabel(next.terms)}" (standar ${next.name})`);
      } else if (all.payment !== next.terms) {
        setTermNote(`Standar ${next.name}: "${termLabel(next.terms)}". Termin pilihan Anda tetap dipakai.`);
      } else {
        setTermNote(null);
      }
    }
    setValues(all);
    setDirty(true);
  };

  const setLines = (next, keys) => {
    form.setFieldValue('lines', next);
    setValues((v) => ({ ...v, lines: next }));
    setPrKeys(keys);
    setDirty(true);
  };

  /** Keeps the lines of requests that stay picked (with their edits), adds the new ones, keeps lines added by hand. */
  const pickRequests = (keys) => {
    const current = form.getFieldValue('lines') ?? [];
    const kept = current.filter((l) => !l.pr || keys.includes(l.pr));
    const gone = current.filter((l) => l.pr && !keys.includes(l.pr));
    const have = new Set(kept.map((l) => l.pr));
    const added = keys.filter((k) => !have.has(k)).flatMap((k) => PR[k].lines);
    const next = [...kept, ...added];
    setLines(next, keys);
    const goneKeys = prKeys.filter((k) => !keys.includes(k));
    setRemoved(gone.length ? { before: current, after: next, keys: prKeys, lines: gone, prs: goneKeys } : null);
  };

  const undoRemove = () => {
    if (!removed) return;
    const current = form.getFieldValue('lines') ?? [];
    // nothing else changed since: back to the lines as they were; else the removed lines come back at the end
    const next = current === removed.after ? removed.before : [...current, ...removed.lines];
    setLines(next, [...new Set([...prKeys, ...removed.prs])]);
    setRemoved(null);
  };

  const saveDraft = () => {
    if (draft.saving) return;
    setDraft((d) => ({ ...d, saving: true }));
    setTimeout(() => {
      if (!mounted.current) return;
      setDraft({ saving: false, savedAt: Date.now() });
      setDirty(false);
    }, 600);
  };

  /** Runs after the form is valid: the summary dialog comes first. */
  const openConfirm = () => setConfirm({ open: true, sending: false, error: null });

  const send = async () => {
    // a second click while sending does nothing
    if (sendingRef.current) return;
    sendingRef.current = true;
    setConfirm((c) => ({ ...c, sending: true, error: null }));
    try {
      await sendOrder(failDemo);
      if (!mounted.current) return;
      setConfirm({ open: false, sending: false, error: null });
      setStatus(needsApproval ? 'pending' : 'issued');
      setDirty(false);
      setRemoved(null);
      message.success(needsApproval ? `${NUMBER} diajukan ke manajer purchasing` : `${NUMBER} terbit dan dikirim ke ${vendor.name}`);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (!mounted.current) return;
      setConfirm((c) => ({ ...c, sending: false, error: `${needsApproval ? 'PO belum terkirim ke manajer purchasing' : 'PO belum terkirim ke vendor'}: ${err.message}. Isian tidak berubah.` }));
    } finally {
      sendingRef.current = false;
    }
  };

  const reopen = () =>
    Modal.confirm({
      title: `Ubah ${NUMBER}?`,
      content:
        status === 'issued'
          ? `PO kembali menjadi Draf. ${vendor?.name ?? 'Vendor'} memakai PO lama sampai PO hasil ubahan diterbitkan lagi.`
          : 'Pengajuan ke manajer purchasing ditarik dan PO kembali menjadi Draf. Ajukan lagi setelah selesai diubah.',
      okText: 'Ubah PO',
      cancelText: 'Kembali',
      onOk: () => {
        setStatus('draft');
        message.info(`${NUMBER} kembali menjadi Draf dan bisa diubah`);
      },
    });

  const printSheet = () => PrintLayout.print(previewRef.current?.querySelector('[data-slot="print-layout-page"]'));

  const actions = [
    { key: 'preview', label: 'Pratinjau cetak', icon: <PrinterIcon />, onClick: () => setPreview(true) },
    { key: 'edit', label: 'Ubah PO', icon: <PencilIcon />, type: 'primary', statuses: ['issued', 'pending'], onClick: reopen },
  ];

  /** A category the chosen vendor does not usually supply: said in words, not only by the tag color. */
  const offCategory = (category) => !!vendor && !vendor.categories.includes(category);
  const prColumns = [
    // phones show only the title (with the number under it) and the value, so the table does not scroll sideways
    { title: 'Nomor PR', dataIndex: 'number', width: 120, responsive: ['md'], render: (v) => <span className="font-medium">{v}</span> },
    {
      title: 'Judul',
      dataIndex: 'title',
      width: 148,
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block md:truncate">{v}</span>
          <span className="block text-xs text-ink/65 md:hidden dark:text-ink-dark/65">
            {r.number} · {r.category}
            {offCategory(r.category) && ' (di luar pasokan vendor)'}
          </span>
          <span className="block text-xs text-ink/65 max-md:hidden dark:text-ink-dark/65">
            {r.department} · {r.requester} · {r.lines.length} barang
          </span>
        </span>
      ),
    },
    {
      title: 'Kategori',
      dataIndex: 'category',
      width: 140,
      responsive: ['md'],
      render: (v) => (
        <span className="block">
          <Tag color={offCategory(v) ? 'warning' : 'default'}>{v}</Tag>
          {offCategory(v) && <span className="block text-xs text-amber-800 dark:text-warning">di luar pasokan vendor</span>}
        </span>
      ),
    },
    { title: 'Nilai', dataIndex: 'amount', width: 115, align: 'right', render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
  ];

  const lockReason = status === 'issued' ? 'PO sudah terbit. Pilih "Ubah PO" untuk mengubahnya.' : 'PO menunggu persetujuan. Pilih "Ubah PO" untuk mengubahnya.';
  const approvalText = needsApproval
    ? `Di atas ${rupiah(APPROVAL_LIMIT)}: perlu persetujuan manajer purchasing sebelum dikirim ke vendor.`
    : `Sampai ${rupiah(APPROVAL_LIMIT)}: langsung terbit dan dikirim ke vendor.`;

  return (
    <ConfigProvider locale={idID}>
      {/* the page has one h1 (the PO number in DocumentHeader), so the frame gets no title, only the tab name */}
      <Shell active="po-new" documentTitle="Buat PO" onNavigate={onNavigate}>
        <DocumentHeader
          breadcrumb={<Breadcrumb items={crumbs} />}
          type="Pesanan pembelian (PO)"
          number={NUMBER}
          title={vendor ? `untuk ${vendor.name}` : 'Vendor belum dipilih'}
          status={status}
          statusTag={STATUS[status]}
          actions={actions}
          meta={[
            { label: 'Dibuat oleh', value: 'Rina Kartika' },
            { label: 'Tanggal', value: formatDate(NOW) },
            { label: 'PR asal', value: prKeys.length ? `${prKeys.length} PR` : '-' },
            { label: 'Total', value: rupiah(tax.total) },
          ]}
          className="mb-4 rounded-lg border"
        />

        {status === 'pending' && (
          <Alert
            type="warning"
            showIcon
            className="mb-4"
            message="Menunggu persetujuan manajer purchasing"
            description={`Total ${rupiah(tax.total)} di atas ${rupiah(APPROVAL_LIMIT)}. PO dikirim ke vendor setelah disetujui. Isian terkunci; pilih "Ubah PO" untuk mengubahnya.`}
          />
        )}
        {status === 'issued' && (
          <Alert
            type="success"
            showIcon
            className="mb-4"
            message={`${NUMBER} terbit`}
            description={`Dikirim ke ${vendor.contact} (${vendor.email}). Barang ditunggu di ${values.warehouse} paling lambat ${formatDate(values.deliveryDate)}. Isian terkunci; pilih "Ubah PO" untuk mengubahnya.`}
          />
        )}

        <Form form={form} layout="vertical" requiredMark initialValues={INITIAL} disabled={locked} onValuesChange={onValuesChange} onFinish={openConfirm}>
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={15}>
              <Card title="PR yang sudah disetujui" extra={<span className="text-sm text-ink/65 dark:text-ink-dark/65">{prKeys.length} dipilih</span>} className="h-full">
                <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Centang PR yang dibeli dari vendor yang sama. Barangnya langsung masuk ke daftar barang di bawah.</p>
                {removed && !locked && (
                  <div role="status" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-line bg-black/[0.03] px-3 py-2 text-sm dark:border-line-dark dark:bg-white/5">
                    <span>
                      {removed.lines.length} barang dari {removed.prs.join(', ')} dihapus dari daftar barang
                    </span>
                    <span className="ml-auto flex gap-1">
                      <Button size="small" type="link" onClick={undoRemove}>
                        Urungkan
                      </Button>
                      <Button size="small" type="text" onClick={() => setRemoved(null)}>
                        Tutup
                      </Button>
                    </span>
                  </div>
                )}
                <Table
                  rowKey="number"
                  aria-label="PR yang sudah disetujui"
                  dataSource={APPROVED_PRS}
                  columns={prColumns}
                  rowSelection={{ selectedRowKeys: prKeys, onChange: pickRequests, getCheckboxProps: () => (locked ? { disabled: true, disabledReason: lockReason } : {}) }}
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                  size="small"
                />
              </Card>
            </Col>
            <Col xs={24} xl={9}>
              <Card title="Data vendor" className="h-full">
                <Form.Item name="vendor" label="Nama vendor" rules={[{ required: true, message: 'Pilih vendor' }]}>
                  <Select showSearch placeholder="Cari nama vendor" options={VENDORS.map((v) => ({ label: `${v.name} · ${v.categories.join(', ')}`, value: v.key }))} />
                </Form.Item>
                {vendor && (
                  <>
                    <div className="mb-3 flex items-center gap-2 text-sm">
                      <VendorScorecard.Grade grade={gradeOf(vendor.score)} size="small" />
                      <span className="text-ink/75 dark:text-ink-dark/75">
                        Skor vendor <strong className="tabular-nums">{vendor.score.toLocaleString('id-ID')}</strong> dari 100
                      </span>
                    </div>
                    <Descriptions
                      size="small"
                      column={1}
                      items={[
                        { label: 'Kontak', children: `${vendor.contact} · ${vendor.role}` },
                        { label: 'Telepon', children: vendor.phone },
                        { label: 'Email', children: vendor.email },
                        { label: 'Termin standar', children: termLabel(vendor.terms) },
                      ]}
                    />
                  </>
                )}
                {otherCategories.length > 0 && (
                  <Alert
                    type="warning"
                    showIcon
                    className="mt-3"
                    message={`${vendor.name} biasanya tidak memasok ${otherCategories.join(' dan ')}`}
                    description="Pastikan barangnya ada di penawaran vendor, atau buat PO terpisah."
                  />
                )}
              </Card>
            </Col>

            <Col span={24}>
              <Card title="Barang">
                <Form.Item name="lines" label="Daftar barang" rules={[linesRule]}>
                  <LineItems
                    units={UNITS}
                    summary={false}
                    readOnly={locked}
                    columns={[
                      {
                        dataIndex: 'pr',
                        title: 'PR asal',
                        width: 130,
                        render: (v) => (v ? <Tag>{v}</Tag> : <span className="text-ink/65 dark:text-ink-dark/65">Tambahan</span>),
                      },
                    ]}
                  />
                </Form.Item>
                <div className="mt-2 w-full md:ml-auto md:max-w-md">
                  {/* the same amount written the other way: ppnRate={0.12} dpp={{ ratio: 11 / 12, label: '11/12' }} */}
                  <TaxSummary lines={lines} ppnRate={0.11} inWords="total" locale={TAX_PO_ID} />
                  <p className="mt-2 text-right text-xs text-ink/65 dark:text-ink-dark/65">PPN 11% sama nilainya dengan PPN 12% × DPP nilai lain 11/12.</p>
                </div>
              </Card>
            </Col>

            <Col span={24}>
              <Card title="Pembayaran & pengiriman">
                <Row gutter={16}>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="payment" label="Termin pembayaran" extra={termNote ?? (paymentPicked ? 'Dipilih sendiri' : 'Terisi dari termin standar vendor')}>
                      <Select options={PAYMENT_TERMS} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="delivery" label="Cara pengiriman" rules={[{ required: true, message: 'Pilih cara pengiriman' }]}>
                      <Select options={DELIVERY_TERMS} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="deliveryDate" label="Tanggal kirim paling lambat" rules={[{ required: true, message: 'Isi tanggal kirim paling lambat' }]}>
                      <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12} xl={6}>
                    <Form.Item name="warehouse" label="Kirim ke" rules={[{ required: true, message: 'Pilih gudang tujuan' }]} extra={WAREHOUSE[values.warehouse]?.address}>
                      <Select options={WAREHOUSES} />
                    </Form.Item>
                  </Col>
                  <Col span={24}>
                    <Form.Item name="note" label="Catatan untuk vendor" extra="Dicetak di bawah PO">
                      <Input.TextArea rows={3} maxLength={600} showCount />
                    </Form.Item>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>

          {/* action bar stuck to the bottom of the window while the page scrolls */}
          <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
            <div className="min-w-0 text-sm">
              <div className="text-ink/65 dark:text-ink-dark/65">
                Total PO <strong className="ml-1 text-base text-ink tabular-nums dark:text-ink-dark">{rupiah(tax.total)}</strong>
              </div>
              <div className="text-xs text-ink/65 dark:text-ink-dark/65">{locked ? lockReason : approvalText}</div>
            </div>
            <span className="ml-auto flex flex-wrap items-center gap-2">
              {locked ? (
                <Button type="primary" icon={<PencilIcon />} onClick={reopen}>
                  Ubah PO
                </Button>
              ) : (
                <>
                  <span role="status" className="text-xs text-ink/65 dark:text-ink-dark/65">
                    {draft.saving ? 'Menyimpan draf...' : draft.savedAt ? `Draf tersimpan pukul ${timeOf(draft.savedAt)}` : dirty ? 'Ada perubahan yang belum disimpan' : ''}
                  </span>
                  <Button icon={<SaveIcon />} loading={draft.saving} onClick={saveDraft}>
                    Simpan draf
                  </Button>
                  <Button type="primary" htmlType="submit" icon={<SendIcon />}>
                    {submitLabel}
                  </Button>
                </>
              )}
            </span>
          </div>
        </Form>

        <Modal
          open={confirm.open}
          title={needsApproval ? `Ajukan ${NUMBER} ke manajer purchasing?` : `Terbitkan ${NUMBER} ke ${vendor?.name ?? 'vendor'}?`}
          width={520}
          maskClosable={!confirm.sending}
          closable={!confirm.sending}
          keyboard={!confirm.sending}
          onCancel={() => !confirm.sending && setConfirm({ open: false, sending: false, error: null })}
          footer={
            <>
              <Button disabled={confirm.sending} onClick={() => setConfirm({ open: false, sending: false, error: null })}>
                Kembali
              </Button>
              <Button type="primary" icon={<SendIcon />} loading={confirm.sending} onClick={send}>
                {confirm.sending ? 'Mengirim...' : confirm.error ? 'Coba lagi' : needsApproval ? 'Ajukan' : 'Terbitkan'}
              </Button>
            </>
          }
        >
          <p className="mb-3 text-sm">
            {needsApproval ? 'PO dikirim ke vendor setelah disetujui manajer purchasing.' : `PO langsung dikirim ke ${vendor?.contact ?? 'kontak vendor'} (${vendor?.email ?? '-'}).`}
          </p>
          <Descriptions
            size="small"
            column={1}
            items={[
              { label: 'Vendor', children: vendor?.name ?? '-' },
              { label: 'Total PO', children: <strong className="tabular-nums">{rupiah(tax.total)}</strong> },
              { label: 'Barang', children: `${lines.length} baris dari ${prKeys.length} PR` },
              { label: 'Kirim paling lambat', children: values.deliveryDate ? formatDate(values.deliveryDate) : '-' },
              { label: 'Kirim ke', children: values.warehouse },
              { label: 'Termin', children: termLabel(values.payment) },
            ]}
          />
          {confirm.error && <Alert type="error" showIcon className="mt-3" message={confirm.error} />}
          {/* demo only: lets you see the failure state */}
          <Checkbox className="mt-3 text-xs" checked={failDemo} disabled={confirm.sending} onChange={(e) => setFailDemo(e.target.checked)}>
            Contoh: anggap server tidak menjawab
          </Checkbox>
        </Modal>

        <Modal
          open={preview}
          title="Pratinjau cetak"
          width={900}
          onCancel={() => setPreview(false)}
          footer={
            <>
              <Button onClick={() => setPreview(false)}>Tutup</Button>
              <Button type="primary" icon={<PrinterIcon />} onClick={printSheet}>
                Cetak
              </Button>
            </>
          }
        >
          <div ref={previewRef} className="overflow-x-auto">
            <PrintLayout
              toolbar={false}
              company={{ name: 'PT Contoh Sejahtera', address: 'Jl. Contoh Raya No. 1, Jakarta 10110', contact: 'Telp. (021) 555 0100 · purchasing@contoh.example' }}
              title="PESANAN PEMBELIAN"
              number={NUMBER}
              status={status === 'draft' ? 'DRAF' : status === 'pending' ? 'Menunggu persetujuan' : undefined}
              meta={[
                { label: 'Tanggal', value: formatDate(NOW) },
                { label: 'Termin', value: termLabel(values.payment) },
                { label: 'Kirim paling lambat', value: values.deliveryDate ? formatDate(values.deliveryDate) : '-' },
              ]}
              footerNote={status === 'issued' ? NUMBER : `${NUMBER} · DRAF`}
              signatures={[
                { role: 'Dibuat oleh', name: 'Rina Kartika', title: 'Staf Purchasing' },
                { role: 'Disetujui', title: 'Manajer Purchasing' },
                { role: 'Diterima vendor', title: vendor?.name },
              ]}
              footer="PO ini dibuat melalui sistem. Nomor PO wajib dicantumkan di surat jalan dan tagihan."
            >
              <div className="mb-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kepada</div>
                  <div className="font-semibold">{vendor?.name ?? '-'}</div>
                  {vendor && (
                    <div className="text-neutral-600">
                      {vendor.address}
                      <br />
                      Untuk perhatian: {vendor.contact} · {vendor.phone}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kirim ke</div>
                  <div className="font-semibold">{values.warehouse}</div>
                  <div className="text-neutral-600">
                    {WAREHOUSE[values.warehouse]?.address}
                    <br />
                    {values.delivery}
                  </div>
                </div>
              </div>
              <PrintLayout.Table
                columns={[
                  { key: 'no', title: 'No', align: 'center', width: '6%' },
                  { key: 'item', title: 'Barang', render: (v, r) => (r.pr ? `${v} (${r.pr})` : v) },
                  { key: 'qty', title: 'Banyaknya', align: 'right', width: '13%', render: (v, r) => `${v ?? 0} ${r.unit ?? ''}` },
                  { key: 'price', title: 'Harga satuan', align: 'right', width: '17%', render: (v) => rupiah(v ?? 0) },
                  { key: 'amount', title: 'Jumlah', align: 'right', width: '17%', render: rupiah },
                ]}
                data={lines.map((l, i) => ({ ...l, key: l.key ?? i, no: i + 1, amount: (l.qty ?? 0) * (l.price ?? 0) }))}
                summary={[
                  { label: 'Subtotal', value: rupiah(tax.subtotal) },
                  { label: 'PPN 11%', value: rupiah(tax.ppn) },
                  { label: 'Total', value: rupiah(tax.total), strong: true },
                ]}
              />
              <AmountInWords value={tax.total} lang="id" className="mt-2 text-[11px] italic" />
              <div className="mt-4 text-[11px]">
                <div className="font-semibold">Catatan</div>
                <div className="whitespace-pre-line text-neutral-600">{values.note}</div>
              </div>
            </PrintLayout>
          </div>
        </Modal>
      </Shell>
    </ConfigProvider>
  );
}
