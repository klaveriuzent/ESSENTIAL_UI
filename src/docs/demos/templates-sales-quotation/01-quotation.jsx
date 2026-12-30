/**
 * title: Form penawaran harga
 * title.en: Quotation form
 * description: Halaman penawaran siap salin: DocumentHeader dengan nomor, revisi, status, dan aksi; pelanggan lewat Select dengan pencarian lalu kontak dan termin bayarnya tampil (deal yang bukan milik pelanggan baru dikosongkan, termin yang dipilih sendiri tidak ditimpa); pelanggan dan deal bisa dibawa dari halaman Pipeline lewat alamat; tanggal berlaku; LineItems yang mengisi harga daftar saat produk dipilih; diskon persen; TaxSummary dengan PPN 11% dan terbilang; serta syarat dan ketentuan. Diskon di atas batas matriks (10%) butuh persetujuan: resolveApprovalMatrix memilih penyetuju dari matriks diskon dan ApprovalFlow menampilkannya, tombol Kirim berubah menjadi Ajukan persetujuan. Kirim yang gagal validasi menampilkan ringkasan galat bertautan di atas form dan memindahkan fokus ke sana; isian yang valid membuka dialog berisi penerima, total, dan tanggal berlaku, baru terkirim setelah "Kirim penawaran". Selama mengirim tombol menunggu; bila gagal dialog tetap terbuka dengan "Coba lagi". Penawaran yang terkirim atau diajukan terkunci (baca saja) dan hanya bisa diubah lewat "Buat revisi" (nomor revisi naik) atau "Tarik pengajuan"; riwayat versi ada di header. Menu samping dan breadcrumb bertanya dulu bila ada perubahan yang belum disimpan. Pratinjau cetak membuka PrintLayout di Modal dengan tombol cetak. Centang "Simulasi: server gagal" untuk mencoba jalur gagal.
 * description.en: A ready-to-copy quotation page: DocumentHeader with the number, revision, status and actions; the customer through a searchable Select, then its contact and payment terms show (a deal that does not belong to the new customer is cleared, a payment term picked by hand is not overwritten); the customer and deal can come from the Pipeline page through the address; a validity date; LineItems that fills the list price when a product is picked; a percent discount; TaxSummary with PPN 11% and the amount in words; and terms and conditions. A discount above the limit of the matrix (10%) needs approval: resolveApprovalMatrix picks the approvers from the discount matrix and ApprovalFlow shows them, and Send becomes Submit for approval. A Send that fails validation shows a linked error summary above the form and moves focus to it; valid values open a dialog with the recipient, total and validity date, and the quotation goes out only after "Send quotation". While sending the button waits; on failure the dialog stays open with "Try again". A sent or submitted quotation is locked (read only) and changes only through "Create revision" (the revision number goes up) or "Withdraw submission"; the version history sits in the header. The side menu and the breadcrumb ask first when there are unsaved changes. Print preview opens PrintLayout in a Modal with a print button. Tick "Simulation: server fails" to try the failure path.
 * iframe: 1100
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AmountInWords,
  ApprovalFlow,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Descriptions,
  DocumentHeader,
  Empty,
  Form,
  Input,
  InputNumber,
  LineItems,
  Modal,
  PrintLayout,
  PrinterIcon,
  Row,
  SaveIcon,
  Select,
  SendIcon,
  TaxSummary,
  computeTax,
  message,
  resolveApprovalMatrix,
} from '@/components';
import { SALES_USER, SalesShell } from '../templates-sales-shared/_menu.jsx';
import { CUSTOMERS, DEALS, DISCOUNT_FREE, DISCOUNT_MATRIX, DISCOUNT_MAX, PRODUCTS } from '../templates-sales-shared/_data.js';
import { NOW, formatDate, rupiah } from '../templates-shared/_data.js';

const DAY = 864e5;
const TODAY = new Date(NOW).toISOString().slice(0, 10);
const NUMBER = 'QUO-2026-0087';
const PRODUCT = Object.fromEntries(PRODUCTS.map((p) => [p.name, p]));
const CUSTOMER = Object.fromEntries(CUSTOMERS.map((c) => [c.name, c]));
const STATUS = {
  draft: { label: 'Draf', color: 'default' },
  pending: { label: 'Menunggu persetujuan', color: 'warning' },
  sent: { label: 'Terkirim', color: 'success' },
};
const TERMS = [
  'Harga dalam Rupiah, belum termasuk PPN 11%.',
  'Pengiriman 14 hari kerja setelah pesanan pembelian (PO) diterima.',
  'Garansi produk 12 bulan sejak serah terima.',
  'Penawaran berlaku sampai tanggal yang tercantum.',
].join('\n');
const LINE_UNITS = ['Unit', 'Box', 'Paket', 'Lot', 'Tahun', 'Sesi'];
/** One text per payment term, used by the form and the printed document alike. */
const paymentLabel = (days) => (days ? `${days} hari setelah invoice` : 'Tunai di muka');

const INITIAL = {
  customer: 'PT Alfa Komputer',
  deal: 'DL-0310',
  validUntil: new Date(NOW + 30 * DAY).toISOString().slice(0, 10),
  payment: 30,
  discount: 12,
  terms: TERMS,
  lines: [
    { key: 1, item: 'Produk A', qty: 8, unit: 'Unit', price: 4_250_000 },
    { key: 2, item: 'Jasa Instalasi', qty: 1, unit: 'Lot', price: 3_500_000 },
    { key: 3, item: 'Kontrak Perawatan Tahunan', qty: 1, unit: 'Tahun', price: 9_600_000 },
  ],
};

/** A deal opened from the Pipeline page (?pelanggan=…&deal=…) starts a new quotation for that customer; else the sample. */
function startValues() {
  const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const c = CUSTOMER[query.get('pelanggan')];
  if (!c) return INITIAL;
  const deal = DEALS.find((d) => d.key === query.get('deal') && d.customer === c.name);
  return { ...INITIAL, customer: c.name, deal: deal?.key, payment: c.terms, discount: 0, lines: [{ key: 1, qty: 1 }] };
}

/** Lines with a known product but no price yet get the list price and unit. */
const withListPrices = (lines) => (lines ?? []).map((l) => (PRODUCT[l.item] && l.price == null ? { ...l, price: PRODUCT[l.item].price, unit: PRODUCT[l.item].unit } : l));

/** What is missing on one line: [] when the line is complete. */
const missingOf = (l) => [!l.item && 'produk', !(l.qty > 0) && 'kuantitas', !(l.price > 0) && 'harga'].filter(Boolean);
const joinWords = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} dan ${words[words.length - 1]}` : words[0]);

/** At least one line, and every line complete; the message names the first incomplete line. */
const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Tambahkan minimal satu produk'));
    const at = list.findIndex((l) => missingOf(l).length);
    if (at >= 0) return Promise.reject(new Error(`Baris ${at + 1}: ${joinWords(missingOf(list[at]))} belum diisi`));
    return Promise.resolve();
  },
};

const TAX_LOCALE = { subtotal: 'Subtotal', discount: 'Diskon', ppn: 'PPN', total: 'Total penawaran', inWords: 'Terbilang' };
const clock = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const stamp = (t) => `${formatDate(t)} ${clock(t)}`;

export default function Demo() {
  const [form] = Form.useForm();
  const [initial] = useState(startValues);
  const [values, setValues] = useState(initial);
  const [ownPayment, setOwnPayment] = useState(false); // the payment term was picked by hand
  const [status, setStatus] = useState('draft');
  const [revision, setRevision] = useState(0);
  const [history, setHistory] = useState([{ key: 0, rev: 0, text: 'Dibuat sebagai draf', at: NOW }]);
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState(false); // the send dialog
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null); // a failed draft save: { text }
  const [dirty, setDirty] = useState(false);
  const [fail, setFail] = useState(false);
  const [focusKey, setFocusKey] = useState(0); // bump to move focus to the status message
  const busy = useRef(false);
  const failRef = useRef(fail);
  failRef.current = fail;
  const sentNow = useRef(false);
  const statusRef = useRef(null);
  const noticeRef = useRef(null);
  const paymentRef = useRef(null);
  const asking = useRef(false);
  const alive = useRef(true);
  const timers = useRef([]);

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      pending.forEach(clearTimeout);
    };
  }, []);
  const later = (fn, ms) => timers.current.push(setTimeout(() => alive.current && fn(), ms));

  // after send, revise or withdraw the status message takes focus, so it is read out (the button that was clicked is gone)
  useEffect(() => {
    if (focusKey) statusRef.current?.focus();
  }, [focusKey]);
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  // closing the tab with unsaved changes asks first. The page tracks this itself, since saving a draft to the server also counts as saved.
  useEffect(() => {
    if (!dirty || typeof window === 'undefined') return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const locked = status !== 'draft';
  const customer = CUSTOMER[values.customer];
  const discount = values.discount ?? 0;
  const tax = useMemo(() => computeTax(values.lines ?? [], { ppnRate: 0.11, discount: discount / 100, discountType: 'percent' }), [values.lines, discount]);
  const approvers = useMemo(
    () =>
      resolveApprovalMatrix(DISCOUNT_MATRIX, { amount: discount }, { anyJoin: ' atau ' }).map((it) => ({
        ...it,
        status: status === 'pending' ? undefined : 'waiting',
        approver: { ...it.approver, description: it.mode === 'any' ? 'cukup salah satu' : undefined },
      })),
    [discount, status]
  );
  const needsApproval = approvers.length > 0;
  const number = revision ? `${NUMBER} Rev. ${revision}` : NUMBER;
  const addHistory = (text) => setHistory((h) => [...h, { key: h.length, rev: revision, text, at: Date.now() }]);

  const onValuesChange = (changed, all) => {
    let next = all;
    if (changed.lines) {
      const filled = withListPrices(changed.lines);
      if (filled.some((l, i) => l !== changed.lines[i])) form.setFieldValue('lines', filled);
      next = { ...next, lines: filled };
    }
    if (changed.customer !== undefined) {
      const c = CUSTOMER[changed.customer];
      // a term picked by hand stays; the field then offers the customer's usual term
      if (c && !ownPayment) {
        form.setFieldValue('payment', c.terms);
        next = { ...next, payment: c.terms };
      }
      // a deal of the previous customer must not stay selected
      if (next.deal && !DEALS.some((d) => d.key === next.deal && d.customer === changed.customer)) {
        form.setFieldValue('deal', undefined);
        next = { ...next, deal: undefined };
      }
    }
    if (changed.payment !== undefined) setOwnPayment(changed.payment !== CUSTOMER[next.customer]?.terms);
    setValues(next);
    setDirty(true);
  };
  const useUsualPayment = () => {
    form.setFieldValue('payment', customer.terms);
    setValues((v) => ({ ...v, payment: customer.terms }));
    setOwnPayment(false);
    setDirty(true);
    paymentRef.current?.querySelector('[role="combobox"]')?.focus(); // the pressed button is gone now
  };

  /** Leave the page; with unsaved changes ask first. In your app, navigate (router) in place of the message. */
  const leave = (to) => {
    const go = () => message.info(`Di aplikasi Anda, halaman pindah ke ${to}`);
    if (!dirty) return go();
    if (asking.current) return undefined;
    asking.current = true;
    Modal.confirm({
      title: 'Tinggalkan penawaran ini?',
      content: 'Perubahan yang belum disimpan sebagai draf akan hilang.',
      cancelText: 'Lanjut mengisi',
      okText: 'Buang perubahan',
      okButtonDanger: true,
      onOk: () => {
        form.resetFields();
        setValues(initial);
        setOwnPayment(false);
        setDirty(false);
        go();
      },
      afterClose: () => {
        asking.current = false;
      },
    });
    return undefined;
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;

  // the side menu, the breadcrumb and the brand of the frame also ask before leaving (in your app: the router's leave guard)
  const onNavigate = (target, e) => {
    if (target.current) return;
    e.preventDefault();
    leaveRef.current(target.label || 'halaman lain');
  };

  // Save draft: a pretend server request of 0.7 s
  const saveDraft = () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setNotice(null);
    later(() => {
      busy.current = false;
      setSaving(false);
      if (failRef.current) {
        setNotice({ text: 'Draf belum tersimpan: server tidak menjawab.' });
        return;
      }
      setDirty(false);
      message.success(`Draf tersimpan ${clock(Date.now())}`);
    }, 700);
  };

  // Send / submit: the dialog says what goes out; the pretend request takes 1 s
  const sendNow = () => {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    setSendError(null);
    later(() => {
      busy.current = false;
      setSending(false);
      if (failRef.current) {
        setSendError('Server tidak menjawab');
        return;
      }
      setStatus(needsApproval ? 'pending' : 'sent');
      addHistory(needsApproval ? `Diskon ${discount}% diajukan ke ${approvers[0].approver.name}` : `Dikirim ke ${customer?.contact ?? values.customer}`);
      setDirty(false);
      setNotice(null);
      sentNow.current = true;
      setConfirm(false);
    }, 1000);
  };

  const closeConfirm = () => {
    if (sending) return;
    setConfirm(false);
    setSendError(null);
  };

  const revise = () => {
    setStatus('draft');
    setRevision((r) => r + 1);
    setHistory((h) => [...h, { key: h.length, rev: revision + 1, text: `Revisi dibuat dari ${revision ? `Rev. ${revision}` : 'versi asli'}`, at: Date.now() }]);
    setFocusKey((k) => k + 1);
  };
  const withdraw = () => {
    setStatus('draft');
    addHistory('Pengajuan persetujuan ditarik');
    setFocusKey((k) => k + 1);
  };

  const actions = [
    { key: 'preview', label: 'Pratinjau cetak', icon: <PrinterIcon />, onClick: () => setPreview(true) },
    { key: 'draft', label: 'Simpan draf', icon: <SaveIcon />, statuses: ['draft'], loading: saving, disabled: sending, onClick: saveDraft },
    {
      key: 'send',
      label: needsApproval ? 'Ajukan persetujuan' : 'Kirim ke pelanggan',
      type: 'primary',
      icon: <SendIcon />,
      statuses: ['draft'],
      disabled: saving,
      disabledReason: 'Tunggu draf selesai disimpan',
      onClick: () => form.submit(),
    },
    {
      key: 'withdraw',
      label: 'Tarik pengajuan',
      statuses: ['pending'],
      onClick: withdraw,
      confirm: {
        title: `Tarik pengajuan ${number}?`,
        content: 'Penawaran kembali menjadi draf dan bisa diubah. Penyetuju tidak lagi diminta menyetujui diskon ini.',
        okText: 'Tarik pengajuan',
        cancelText: 'Batal',
      },
    },
    {
      key: 'revise',
      label: 'Buat revisi',
      type: 'primary',
      statuses: ['sent'],
      onClick: revise,
      confirm: {
        title: `Buat revisi ${NUMBER}?`,
        content: `Rev. ${revision + 1} dibuka sebagai draf yang bisa diubah. Versi yang sudah terkirim tetap tersimpan di riwayat.`,
        okText: 'Buat revisi',
        cancelText: 'Batal',
      },
    },
  ];

  const statusMessage =
    status === 'pending' ? (
      <Alert
        type="warning"
        showIcon
        message="Menunggu persetujuan diskon"
        description={`Penawaran dikirim ke pelanggan setelah diskon ${discount}% disetujui. Isian dikunci; untuk mengubahnya, tarik pengajuan.`}
      />
    ) : status === 'sent' ? (
      <Alert
        type="success"
        showIcon
        message={`Penawaran terkirim ke ${values.customer}`}
        description={`Ke ${customer?.contact ?? 'kontak pelanggan'} · berlaku sampai ${formatDate(values.validUntil)}. Isian dikunci; untuk mengubahnya, buat revisi.`}
      />
    ) : revision > 0 ? (
      <Alert type="info" showIcon message={`Rev. ${revision} sedang disusun`} description="Ubah isian lalu kirim lagi. Versi sebelumnya tetap tersimpan di riwayat versi." />
    ) : null;

  return (
    <SalesShell active="quotation-new" title="Buat penawaran" onNavigate={onNavigate} breadcrumb={[{ title: 'Penawaran' }, { title: number }]}>
      <DocumentHeader
        type="Penawaran harga"
        number={number}
        title={values.customer ? `untuk ${values.customer}` : 'Pelanggan belum dipilih'}
        status={status}
        statusTag={STATUS[status]}
        actions={actions}
        meta={[
          { label: 'Dibuat oleh', value: SALES_USER.name },
          { label: 'Tanggal', value: formatDate(NOW) },
          { label: 'Berlaku sampai', value: values.validUntil ? formatDate(values.validUntil) : '-' },
          { label: 'Total', value: rupiah(tax.total) },
        ]}
        className="mb-4 rounded-lg border"
      >
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">Riwayat versi ({history.length})</summary>
          <ol className="mt-2 space-y-1">
            {[...history].reverse().map((h) => (
              <li key={h.key} className="text-ink/75 dark:text-ink-dark/75">
                <span className="font-medium text-ink dark:text-ink-dark">{h.rev ? `Rev. ${h.rev}` : 'Asli'}</span> · {h.text} · <span className="tabular-nums">{stamp(h.at)}</span>
              </li>
            ))}
          </ol>
        </details>
      </DocumentHeader>

      {statusMessage && (
        <div ref={statusRef} tabIndex={-1} className="mb-4 outline-none">
          {statusMessage}
        </div>
      )}
      {notice && (
        <div ref={noticeRef} tabIndex={-1} className="mb-4 outline-none">
          <Alert
            type="error"
            showIcon
            message={notice.text}
            description="Isian Anda masih ada. Coba lagi sebentar lagi."
            action={
              <Button size="small" onClick={saveDraft} loading={saving}>
                Coba lagi
              </Button>
            }
          />
        </div>
      )}

      <Checkbox className="mb-4" checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Simulasi: server gagal
      </Checkbox>

      <Form form={form} layout="vertical" requiredMark initialValues={initial} disabled={locked} onValuesChange={onValuesChange} onFinish={() => setConfirm(true)}>
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={{ span: 16, order: 1 }}>
            <Card title="Pelanggan" className="h-full">
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="customer" label="Pelanggan" rules={[{ required: true, message: 'Pilih pelanggan' }]}>
                    <Select showSearch placeholder="Cari nama pelanggan" options={CUSTOMERS.map((c) => ({ label: c.name, value: c.name }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="deal" label="Deal terkait" extra="Opsional, menghubungkan penawaran ke pipeline">
                    <Select allowClear placeholder="Pilih deal" options={DEALS.filter((d) => d.customer === values.customer).map((d) => ({ label: `${d.key} · ${d.title}`, value: d.key }))} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="validUntil" label="Berlaku sampai" rules={[{ required: true, message: 'Isi tanggal berlaku' }]}>
                    <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <div ref={paymentRef}>
                    <Form.Item
                      name="payment"
                      label="Termin pembayaran"
                      extra={
                        ownPayment && customer && values.payment !== customer.terms ? (
                          <>
                            Dipilih sendiri. Termin biasa {customer.name}: {paymentLabel(customer.terms)}.{' '}
                            {!locked && (
                              <Button type="link" size="small" onClick={useUsualPayment}>
                                Pakai termin biasa
                              </Button>
                            )}
                          </>
                        ) : undefined
                      }
                    >
                      <Select options={[0, 14, 30, 45, 60].map((d) => ({ label: paymentLabel(d), value: d }))} />
                    </Form.Item>
                  </div>
                </Col>
              </Row>
              {customer && (
                <Descriptions
                  size="small"
                  column={{ xs: 1, sm: 3 }}
                  items={[
                    { label: 'Kontak', children: customer.contact },
                    { label: 'Segmen', children: customer.segment },
                    { label: 'Kota', children: customer.city },
                  ]}
                />
              )}
            </Card>
          </Col>
          <Col xs={24} xl={{ span: 24, order: 3 }}>
            <Card title="Produk & layanan">
              <Form.Item name="lines" label="Daftar produk" required rules={[linesRule]} extra="Produk, kuantitas, dan harga wajib diisi di setiap baris">
                <LineItems itemOptions={PRODUCTS.map((p) => ({ label: p.name, value: p.name }))} units={LINE_UNITS} summary={false} readOnly={locked} />
              </Form.Item>
              <div className="mt-2 grid gap-6 md:grid-cols-[14rem_minmax(0,1fr)]">
                <Form.Item name="discount" label="Diskon" extra={`Paling besar ${DISCOUNT_MAX}%. Di atas ${DISCOUNT_FREE}% perlu persetujuan${needsApproval ? `: ${approvers.map((a) => a.approver.name).join(', ')}` : ''}.`}>
                  <InputNumber min={0} max={DISCOUNT_MAX} step={1} addonAfter="%" className="w-full" />
                </Form.Item>
                <div className="w-full md:ml-auto md:max-w-md">
                  <TaxSummary lines={values.lines ?? []} ppnRate={0.11} discount={discount / 100} discountType="percent" inWords="total" locale={TAX_LOCALE} />
                </div>
              </div>
            </Card>
          </Col>
          {/* right after the discount field on a narrow screen; from xl on beside the customer (it holds nothing to focus) */}
          <Col xs={24} xl={{ span: 8, order: 2 }}>
            <Card title="Persetujuan diskon" className="h-full">
              {needsApproval ? (
                <>
                  <p className="mb-4 text-sm text-ink/75 dark:text-ink-dark/75">
                    Diskon <strong className="tabular-nums">{discount}%</strong> ({rupiah(tax.discount)}) melewati batas {DISCOUNT_FREE}%. Penawaran dikirim setelah disetujui:
                  </p>
                  <ApprovalFlow items={approvers} locale={{ waiting: 'Belum diajukan', pending: 'Menunggu' }} />
                </>
              ) : (
                <Empty description={`Diskon ${discount}% tidak perlu persetujuan`} />
              )}
            </Card>
          </Col>
          <Col xs={24} xl={{ span: 24, order: 4 }}>
            <Card title="Syarat & ketentuan">
              <Form.Item name="terms" label="Ditampilkan di bawah penawaran">
                <Input.TextArea rows={5} maxLength={800} showCount />
              </Form.Item>
              <Form.Item name="note" label="Catatan internal" extra="Tidak dicetak, hanya terlihat oleh tim penjualan">
                <Input.TextArea rows={2} maxLength={300} placeholder="mis. pelanggan minta pengiriman bertahap" />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>

      <Modal
        open={confirm}
        title={needsApproval ? `Ajukan persetujuan diskon ${discount}%?` : `Kirim ${number} ke pelanggan?`}
        okText={sendError ? 'Coba lagi' : needsApproval ? 'Ajukan persetujuan' : 'Kirim penawaran'}
        cancelText="Batal"
        confirmLoading={sending}
        cancelButtonProps={{ disabled: sending }}
        maskClosable={!sending}
        onOk={sendNow}
        onCancel={closeConfirm}
        afterClose={() => {
          if (!sentNow.current) return;
          sentNow.current = false;
          setFocusKey((k) => k + 1);
        }}
      >
        <Descriptions
          size="small"
          column={1}
          items={[
            needsApproval
              ? { label: 'Diajukan ke', children: approvers.map((a) => a.approver.name).join(', ') }
              : { label: 'Kepada', children: `${customer?.contact ?? 'Kontak pelanggan'}, ${values.customer}` },
            { label: 'Total penawaran', children: <strong className="tabular-nums">{rupiah(tax.total)}</strong> },
            { label: 'Berlaku sampai', children: values.validUntil ? formatDate(values.validUntil) : '-' },
            { label: 'Termin', children: paymentLabel(values.payment) },
          ]}
        />
        <p className="mt-3 text-sm text-ink/75 dark:text-ink-dark/75">
          {needsApproval
            ? `Setelah disetujui, penawaran dikirim ke ${customer?.contact ?? 'pelanggan'}. Selama menunggu, isian dikunci.`
            : 'Setelah terkirim, isian dikunci. Perubahan berikutnya dibuat sebagai revisi.'}
        </p>
        {sendError && (
          <Alert
            className="mt-3"
            type="error"
            showIcon
            message={needsApproval ? `Pengajuan belum terkirim: ${sendError}.` : `Penawaran belum terkirim: ${sendError}.`}
            description="Isian Anda masih ada. Coba lagi sebentar lagi."
          />
        )}
      </Modal>

      <Modal open={preview} title="Pratinjau cetak" width={900} footer={null} onCancel={() => setPreview(false)}>
        <PrintLayout
          company={{ name: 'PT Contoh Sejahtera', address: 'Jl. Contoh Raya No. 1, Jakarta 10110', contact: 'Telp. (021) 555 0100 · sales@contoh.example' }}
          title="PENAWARAN HARGA"
          number={number}
          status={status === 'draft' ? 'DRAF' : undefined}
          locale={{ print: 'Cetak / simpan PDF' }}
          meta={[
            { label: 'Tanggal', value: formatDate(NOW) },
            { label: 'Berlaku sampai', value: values.validUntil ? formatDate(values.validUntil) : '-' },
            { label: 'Termin', value: paymentLabel(values.payment) },
          ]}
          footerNote={number}
          signatures={[
            { role: 'Hormat kami', name: SALES_USER.name, title: 'Account Manager' },
            { role: 'Disetujui pelanggan', title: values.customer },
          ]}
          footer="Penawaran ini dibuat melalui sistem dan sah tanpa tanda tangan basah."
        >
          <div className="mb-4">
            <div className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Kepada</div>
            <div className="font-semibold">{values.customer}</div>
            {customer && (
              <div className="text-neutral-600">
                Untuk perhatian {customer.contact} · {customer.city}
              </div>
            )}
          </div>
          <PrintLayout.Table
            columns={[
              { key: 'no', title: 'No', align: 'center', width: '7%' },
              { key: 'item', title: 'Produk / layanan' },
              { key: 'qty', title: 'Kuantitas', align: 'right', width: '14%', render: (v, r) => `${v ?? 0} ${r.unit ?? ''}` },
              { key: 'price', title: 'Harga satuan', align: 'right', width: '18%', render: (v) => rupiah(v ?? 0) },
              { key: 'amount', title: 'Jumlah', align: 'right', width: '18%', render: rupiah },
            ]}
            data={(values.lines ?? []).map((l, i) => ({ ...l, key: l.key ?? i, no: i + 1, amount: (l.qty ?? 0) * (l.price ?? 0) }))}
            summary={[
              { label: 'Subtotal', value: rupiah(tax.subtotal) },
              ...(tax.discount ? [{ label: `Diskon ${discount}%`, value: `− ${rupiah(tax.discount)}` }] : []),
              { label: 'PPN 11%', value: rupiah(tax.ppn) },
              { label: 'Total penawaran', value: rupiah(tax.total), strong: true },
            ]}
          />
          <AmountInWords value={tax.total} lang="id" className="mt-2 text-[11px] italic" />
          <div className="mt-4 text-[11px]">
            <div className="font-semibold">Syarat & ketentuan</div>
            <div className="whitespace-pre-line text-neutral-600">{values.terms}</div>
          </div>
        </PrintLayout>
      </Modal>
    </SalesShell>
  );
}
