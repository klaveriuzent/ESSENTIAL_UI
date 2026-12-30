/**
 * title: Perbandingan penawaran vendor
 * title.en: Vendor quotation comparison
 * description: Halaman perbandingan siap salin untuk satu permintaan penawaran (RFQ): DocumentHeader dengan status, jumlah vendor yang sudah mengirim, dan sisa waktu; Table dengan satu kolom per vendor (kolom barang tetap di kiri saat digeser, area geser bisa difokus dan digeser dengan keyboard) berisi harga satuan dan jumlah per barang, lalu subtotal, PPN 11%, total, waktu kirim, termin bayar, garansi, masa berlaku, dan skor vendor. Nilai terbaik di setiap baris diberi latar hijau lewat onCell plus ikon dan teks, jadi artinya tidak hanya lewat warna; barang yang tidak ditawarkan dan vendor yang belum mengirim ditandai. VendorScorecard.Compare menampilkan rapor vendor. Pemenang dipilih di Form (belum ada pilihan di awal); bila bukan harga terendah, alasan wajib diisi, dan ada peringatan bila penawarannya bisa habis sebelum semua penyetuju memutuskan. Setelah diajukan, fokus pindah ke hasil, ApprovalFlow menampilkan rantai persetujuan (direktur ikut bila total di atas Rp 50 juta), dan pengajuan bisa ditarik selama manajer belum menyetujui. Keadaan sebagian vendor, belum ada penawaran, memuat, dan gagal bisa dicoba dari bilah pratinjau.
 * description.en: A ready-to-copy comparison page for one request for quotation (RFQ): DocumentHeader with the status, how many vendors have sent a quotation, and the time left; a Table with one column per vendor (the item column stays on the left while scrolling, the scroll area takes focus and scrolls with the keyboard) holding the unit price and amount per item, then the subtotal, 11% VAT, total, delivery time, payment terms, warranty, validity and vendor score. The best value in every row gets a green background through onCell plus an icon and text, so the meaning does not rely on color alone; items not offered and vendors that have not replied are marked. VendorScorecard.Compare shows the vendor scorecards. The winner is picked in a Form (nothing is chosen at first); when it is not the lowest price, a reason is required, and a warning shows when the quotation may expire before every approver has decided. Once submitted, focus moves to the result, ApprovalFlow shows the approval chain (the director joins when the total is above Rp 50 million), and the submission can be withdrawn until the manager approves. The partial, no quotations yet, loading and failed states can be tried from the preview bar.
 * iframe: 1250
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Button,
  Card,
  Checkbox,
  Col,
  ConfigProvider,
  DocumentHeader,
  DownloadIcon,
  Empty,
  Form,
  Input,
  Radio,
  Row,
  Segmented,
  SendIcon,
  SlaBadge,
  StarIcon,
  Table,
  Tag,
  UserPlusIcon,
  VendorScorecard,
  computeTax,
  idID,
  message,
} from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DAY, NOW, QUOTATIONS, RFQ, SCORECARD_ID, SLA_ID, VENDOR, VENDOR_CRITERIA, formatDate, gradeOf, rupiah } from '../templates-shared/_data.js';

const DIRECTOR_LIMIT = 50_000_000;
const STATUS = {
  open: { label: 'Penawaran masuk', color: 'processing' },
  pending: { label: 'Menunggu persetujuan', color: 'warning' },
};
// how long each approver may take at most; a quotation has to stay valid until the last one
const DAYS_PER_APPROVER = 7;
const LOWEST_PRICE = 'Harga total paling rendah';
const REASONS = ['Waktu kirim paling cepat', 'Skor vendor paling baik', 'Garansi lebih panjang', 'Termin bayar lebih longgar', LOWEST_PRICE];
const FORM_NAME = 'rfq-decision';
/** Vendors asked for a quotation, in column order. */
const INVITED = QUOTATIONS.map((q) => q.vendor);

// Preview only: lets you try the page states. Remove it in your app and use your own loading/error flags and data.
const PREVIEWS = [
  { label: 'Lengkap', value: 'data' },
  { label: 'Sebagian', value: 'partial' },
  { label: 'Kosong', value: 'empty' },
  { label: 'Memuat', value: 'loading' },
  { label: 'Gagal', value: 'error' },
];
/** Quotations per preview: "partial" = one vendor has not replied yet and another does not offer the glass board. */
const quotationsFor = (preview) => {
  if (preview === 'data') return QUOTATIONS;
  if (preview === 'partial')
    return QUOTATIONS.filter((q) => q.vendor !== 'V-0045').map((q) => (q.vendor === 'V-0031' ? { ...q, prices: Object.fromEntries(Object.entries(q.prices).filter(([k]) => k !== 'FUR-010')) } : q));
  return [];
};

/** Every quotation with its vendor, totals, score and the items it leaves out. */
const offersOf = (quotations) =>
  quotations.map((q) => {
    const missing = RFQ.items.filter((it) => !Number.isFinite(q.prices[it.key]));
    const tax = computeTax(
      RFQ.items.reduce((s, it) => s + (Number.isFinite(q.prices[it.key]) ? it.qty * q.prices[it.key] : 0), 0),
      { ppnRate: 0.11 },
    );
    const vendor = VENDOR[q.vendor];
    return { ...q, name: vendor.name, vendorInfo: vendor, subtotal: tax.subtotal, ppn: tax.ppn, total: tax.total, missing, score: vendor.score };
  });

/** Comparison rows: the items, the money lines, then the terms. best: which value wins in the row (none for subtotal and VAT). */
const rowsOf = (offers) =>
  [
    ...RFQ.items.map((it) => ({ key: it.key, kind: 'item', label: it.item, sub: `${it.qty} ${it.unit}`, value: (o) => o.prices[it.key], best: 'min' })),
    { key: 'subtotal', kind: 'money', label: 'Subtotal', sub: 'belum termasuk PPN', value: (o) => o.subtotal },
    { key: 'ppn', kind: 'money', label: 'PPN 11%', value: (o) => o.ppn },
    { key: 'total', kind: 'total', label: 'Total termasuk PPN 11%', value: (o) => o.total, best: 'min', completeOnly: true },
    { key: 'lead', kind: 'term', label: 'Waktu kirim', value: (o) => o.leadDays, best: 'min', show: (v) => `${v} hari` },
    { key: 'terms', kind: 'term', label: 'Termin bayar', value: (o) => o.terms, best: 'max', show: (v) => `${v} hari setelah tagihan` },
    { key: 'warranty', kind: 'term', label: 'Garansi', value: (o) => o.warranty, best: 'max', show: (v) => `${v} bulan` },
    { key: 'valid', kind: 'term', label: 'Penawaran berlaku s.d.', value: (o) => o.validUntil, best: 'max', show: (v) => formatDate(v) },
    { key: 'score', kind: 'score', label: 'Skor vendor', value: (o) => o.score, best: 'max' },
  ].map((row) => {
    // an offer that leaves items out cannot have the best total; a missing price is never the best
    const values = offers.filter((o) => !row.completeOnly || o.missing.length === 0).map(row.value).filter(Number.isFinite);
    const bestValue = !row.best || values.length < 2 ? undefined : row.best === 'min' ? Math.min(...values) : Math.max(...values);
    return { ...row, bestValue };
  });

/** true below the sm breakpoint; false during server render. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return narrow;
}

function Best({ children }) {
  return (
    <span className="relative inline-flex items-center gap-1 font-semibold text-success-strong dark:text-success-light">
      <StarIcon className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
      <span className="sr-only">(terbaik)</span>
    </span>
  );
}

/** A cell without a value: a dash, with the reason shown (label) or read out only (srLabel). */
function Dash({ label, srLabel }) {
  return (
    <span className="block text-ink/65 dark:text-ink-dark/65">
      <span aria-hidden="true">—</span>
      {label ? <span className="block text-xs">{label}</span> : <span className="sr-only">{srLabel}</span>}
    </span>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [preview, setPreview] = useState('data');
  const [winner, setWinner] = useState(null);
  // { vendor, reason, managerApproved } once the winner is submitted
  const [submitted, setSubmitted] = useState(null);
  const narrow = useNarrow();
  const previewId = useId();
  const resultRef = useRef(null);
  const tableRef = useRef(null);
  // where focus goes after the next render: the result after submitting, the winner group after withdrawing
  const focusNext = useRef(null);

  const offers = useMemo(() => offersOf(quotationsFor(preview)), [preview]);
  const rows = useMemo(() => rowsOf(offers), [offers]);
  const offerOf = useMemo(() => Object.fromEntries(offers.map((o) => [o.vendor, o])), [offers]);
  const complete = offers.filter((o) => o.missing.length === 0);
  const cheapest = complete.length ? complete.reduce((a, b) => (b.total < a.total ? b : a)) : null;
  const chosen = winner ? offerOf[winner] : null;
  const needsReason = !!chosen && chosen.vendor !== cheapest?.vendor;
  const reasonOptions = needsReason ? REASONS.filter((r) => r !== LOWEST_PRICE) : REASONS;
  // approvers after the purchasing staff, and the latest day the last of them may decide
  const approverCount = chosen && chosen.total > DIRECTOR_LIMIT ? 2 : 1;
  const decidedBy = NOW + approverCount * DAYS_PER_APPROVER * DAY;
  const expiresFirst = !!chosen && chosen.validUntil < decidedBy;
  const ready = preview === 'data' || preview === 'partial';

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === 'result') resultRef.current?.focus();
    if (target === 'winner' && typeof document !== 'undefined') {
      const group = document.getElementById(`${FORM_NAME}_winner`);
      (group?.querySelector('input:checked') ?? group?.querySelector('input'))?.focus();
    }
  });

  // The table scrolls sideways: its scroll area takes focus so the arrow keys can move it.
  useEffect(() => {
    const el = tableRef.current?.querySelector('[data-slot="table-scroll"]');
    if (!el) return;
    el.tabIndex = 0;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Perbandingan harga dan syarat, bisa digeser ke samping');
  });

  const changePreview = (value) => {
    setPreview(value);
    setSubmitted(null);
    setWinner(null);
    form.resetFields();
  };

  const approvers = useMemo(() => {
    const approved = !!submitted?.managerApproved;
    const steps = [
      { title: 'Staf purchasing', approver: { name: 'Rina Kartika' }, status: submitted ? 'approved' : 'pending', time: submitted ? formatDate(NOW) : undefined, comment: submitted?.reason },
      { title: 'Manajer purchasing', approver: { name: 'Hadi Kusuma' }, status: approved ? 'approved' : submitted ? 'pending' : 'waiting', time: approved ? formatDate(NOW) : undefined },
    ];
    if (chosen && chosen.total > DIRECTOR_LIMIT) steps.push({ title: 'Direktur keuangan', approver: { name: 'Agus Salim', description: `total di atas ${rupiah(DIRECTOR_LIMIT)}` }, status: approved ? 'pending' : 'waiting' });
    return steps;
  }, [chosen, submitted]);

  const submit = (values) => {
    const reason = [...(values.reasons ?? []), values.note?.trim()].filter(Boolean).join('; ');
    focusNext.current = 'result';
    setSubmitted({ vendor: values.winner, reason: reason || LOWEST_PRICE, managerApproved: false });
  };

  const withdraw = () => {
    // the form keeps its values in the form instance, so the earlier choice and reasons come back
    focusNext.current = 'winner';
    setSubmitted(null);
    message.info('Pengajuan ditarik. Pilihan dan alasan sebelumnya masih ada.');
  };

  const onValuesChange = (changed) => {
    if ('winner' in changed) {
      setWinner(changed.winner);
      const next = offerOf[changed.winner];
      // "lowest price" is not a valid reason for a dearer vendor
      if (next && next.vendor !== cheapest?.vendor) {
        const reasons = form.getFieldValue('reasons');
        if (reasons?.includes(LOWEST_PRICE)) form.setFieldValue('reasons', reasons.filter((r) => r !== LOWEST_PRICE));
      }
    }
    if (form.getFieldError('reasons').length) void form.validateField('reasons');
  };

  // the validator reads the winner from the form, so it is right even before the next render
  const reasonRule = {
    validator: () => {
      const picked = offerOf[form.getFieldValue('winner')];
      const needed = !!picked && picked.vendor !== cheapest?.vendor;
      const given = form.getFieldValue('reasons')?.length || form.getFieldValue('note')?.trim();
      return !needed || given ? Promise.resolve() : Promise.reject(new Error('Pilih minimal satu alasan atau tulis catatan'));
    },
  };

  const labelWidth = narrow ? 120 : 200;
  const columns = [
    {
      title: 'Barang / syarat',
      key: 'label',
      fixed: 'left',
      width: labelWidth,
      render: (_, r) => (
        <span className="block">
          <span className={`block ${r.kind === 'item' ? '' : 'font-semibold'}`}>{r.label}</span>
          {r.sub && <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.sub}</span>}
        </span>
      ),
    },
    ...INVITED.map((vendorKey) => {
      const o = offerOf[vendorKey];
      const vendor = VENDOR[vendorKey];
      return {
        title: (
          <span className="block">
            <span className="flex flex-wrap items-center gap-1.5">
              {vendor.name}
              {submitted?.vendor === vendorKey && <Tag color="success">Dipilih</Tag>}
              {ready && !o && <Tag>Belum mengirim</Tag>}
            </span>
            {o && <span className="block text-xs font-normal text-ink/65 dark:text-ink-dark/65">{o.number}</span>}
          </span>
        ),
        key: vendorKey,
        width: narrow ? 160 : 190,
        align: 'right',
        onCell: (r) => ({ className: o && r.bestValue !== undefined && r.value(o) === r.bestValue ? 'bg-success/10' : undefined }),
        render: (_, r) => {
          if (!o) return <Dash label={r.key === RFQ.items[0].key ? 'Belum mengirim penawaran' : undefined} srLabel="belum mengirim penawaran" />;
          const v = r.value(o);
          const best = r.bestValue !== undefined && v === r.bestValue;
          if (r.kind === 'item') {
            if (!Number.isFinite(v)) return <Dash label="Tidak ditawarkan" />;
            const item = RFQ.items.find((it) => it.key === r.key);
            const price = v === 0 ? 'Gratis' : rupiah(v);
            return (
              <span className="block">
                <span className="block tabular-nums">{best ? <Best>{price}</Best> : price}</span>
                {v > 0 && <span className="block text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">Jumlah: {rupiah(v * item.qty)}</span>}
              </span>
            );
          }
          if (r.kind === 'score')
            return (
              <span className="inline-flex items-center gap-2">
                <span className="tabular-nums">{best ? <Best>{v.toLocaleString('id-ID')}</Best> : v.toLocaleString('id-ID')}</span>
                <VendorScorecard.Grade grade={gradeOf(v)} size="small" />
              </span>
            );
          const text = r.show ? r.show(v) : rupiah(v);
          return (
            <span className="block">
              <span className={r.kind === 'total' ? 'text-base tabular-nums' : 'tabular-nums'}>{best ? <Best>{text}</Best> : text}</span>
              {r.kind === 'total' && o.missing.length > 0 && (
                <span className="block text-xs font-normal text-amber-800 dark:text-warning">belum termasuk {o.missing.map((it) => it.item).join(', ')}</span>
              )}
            </span>
          );
        },
      };
    }),
  ];

  const canWithdraw = submitted && !submitted.managerApproved;

  return (
    <ConfigProvider locale={idID}>
      <Shell active="rfq" title="Perbandingan penawaran" breadcrumb={[{ title: 'Pesanan pembelian' }, { title: 'Perbandingan penawaran' }, { title: RFQ.number }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex flex-wrap items-center gap-2">
            <span id={`${previewId}-state`}>Keadaan</span>
            <Segmented size="small" aria-labelledby={`${previewId}-state`} options={PREVIEWS} value={preview} onChange={changePreview} />
          </span>
          {submitted && (
            <Button size="small" disabled={submitted.managerApproved} onClick={() => setSubmitted((s) => s && { ...s, managerApproved: true })}>
              Manajer menyetujui
            </Button>
          )}
        </div>

        <DocumentHeader
          type="Permintaan penawaran"
          number={RFQ.number}
          title={`${RFQ.title} · ${RFQ.pr}`}
          status={submitted ? 'pending' : 'open'}
          statusTag={STATUS[submitted ? 'pending' : 'open']}
          actions={[
            { key: 'export', label: 'Ekspor perbandingan', icon: <DownloadIcon />, disabled: offers.length === 0, disabledReason: 'Belum ada penawaran untuk diekspor', onClick: () => message.success('Perbandingan diekspor ke Excel') },
            { key: 'invite', label: 'Undang vendor lain', icon: <UserPlusIcon />, overflow: true, onClick: () => message.info('Pilih vendor yang diundang') },
          ]}
          meta={[
            { label: 'Pemohon', value: `${RFQ.requester} · ${RFQ.department}` },
            { label: 'Dikirim', value: formatDate(RFQ.sent) },
            { label: 'Penawaran masuk', value: ready || preview === 'empty' ? `${offers.length} dari ${INVITED.length} vendor` : '—' },
            { label: 'Batas penawaran', value: <SlaBadge variant="text" start={RFQ.sent} deadline={RFQ.closes} locale={SLA_ID} /> },
          ]}
          className="mb-4 rounded-lg border"
        />

        <Card title="Perbandingan harga dan syarat" className="mb-4">
          {preview === 'empty' ? (
            <Empty description={`Belum ada penawaran masuk. ${INVITED.length} vendor sudah diundang; perbandingan muncul setelah penawaran pertama diterima.`}>
              <Button icon={<UserPlusIcon />} onClick={() => message.info('Pilih vendor yang diundang')}>
                Undang vendor lain
              </Button>
            </Empty>
          ) : (
            <>
              <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">
                Harga satuan dan jumlah per barang belum termasuk PPN; PPN 11% ditambahkan di baris Total.{' '}
                <StarIcon className="inline size-3.5 align-[-2px] text-success-strong dark:text-success-light" aria-hidden="true" /> Latar hijau dengan bintang = nilai terbaik di baris itu.
                <span className="block sm:hidden">Geser tabel ke samping untuk melihat vendor lain.</span>
              </p>
              <div ref={tableRef}>
                <Table
                  rowKey="key"
                  dataSource={ready ? rows : []}
                  columns={columns}
                  pagination={false}
                  // its own height, so the vendor names stay in view while scrolling down; it ends inside a row, so it is clear more follows
                  scroll={{ x: 'max-content', y: 456 }}
                  size="middle"
                  loading={preview === 'loading'}
                  error={preview === 'error' ? 'Penawaran tidak bisa dimuat. Periksa koneksi lalu coba lagi.' : false}
                  onRetry={() => changePreview('data')}
                  aria-label="Perbandingan harga dan syarat"
                  rowClassName={(r) => (r.kind === 'total' ? 'bg-black/[0.03] font-semibold dark:bg-white/[0.04]' : '')}
                />
              </div>
            </>
          )}
        </Card>

        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Card title="Rapor vendor">
              <VendorScorecard.Compare
                vendors={offers.map((o) => o.vendorInfo)}
                criteria={VENDOR_CRITERIA}
                locale={SCORECARD_ID}
                caption="Rapor vendor yang mengirim penawaran"
                rankIncomplete={false}
                loading={preview === 'loading'}
                empty={preview === 'error' ? 'Rapor vendor belum bisa ditampilkan karena penawaran gagal dimuat.' : 'Belum ada vendor yang mengirim penawaran.'}
                onSelect={(v) => message.info(`Buka profil ${v.name}`)}
              />
            </Card>
          </Col>
          <Col xs={24} xl={14}>
            <Card title="Keputusan" className="h-full">
              {!ready ? (
                <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                  {preview === 'loading' ? 'Memuat penawaran…' : preview === 'error' ? 'Pemenang bisa dipilih setelah penawaran berhasil dimuat.' : 'Pemenang bisa dipilih setelah penawaran masuk.'}
                </p>
              ) : submitted ? (
                <div ref={resultRef} tabIndex={-1} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <Alert
                    type="success"
                    showIcon
                    message={`${offerOf[submitted.vendor].name} diajukan sebagai pemenang`}
                    description={
                      <>
                        <span className="block">Alasan: {submitted.reason}. PO dibuat setelah disetujui.</span>
                        <span className="mt-1 block">
                          {submitted.managerApproved
                            ? 'Manajer purchasing sudah menyetujui, jadi pengajuan tidak bisa ditarik lagi. Hubungi Hadi Kusuma bila pemenang perlu diganti.'
                            : 'Pengajuan masih bisa ditarik selama manajer purchasing belum menyetujui.'}
                        </span>
                      </>
                    }
                    action={
                      canWithdraw && (
                        <Button size="small" onClick={withdraw}>
                          Tarik pengajuan
                        </Button>
                      )
                    }
                  />
                </div>
              ) : (
                <Form form={form} name={FORM_NAME} layout="vertical" errorSummary={false} requiredHint={false} onFinish={submit} onValuesChange={onValuesChange}>
                  <Form.Item name="winner" label="Pemenang" rules={[{ required: true, message: 'Pilih pemenang' }]}>
                    <Radio.Group
                      className="grid w-full gap-2"
                      classNames={{
                        item: 'flex w-full items-start gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:bg-black/[0.03] has-[:checked]:border-primary has-[:checked]:bg-primary/[0.06] dark:border-line-dark dark:hover:bg-white/[0.04]',
                      }}
                    >
                      {offers.map((o) => (
                        <Radio key={o.vendor} value={o.vendor}>
                          <span className="block">
                            <span className="block font-medium">{o.name}</span>
                            <span className="block text-xs text-ink/65 dark:text-ink-dark/65">
                              {rupiah(o.total)} · kirim {o.leadDays} hari · skor {o.score.toLocaleString('id-ID')}
                              {o.vendor === cheapest?.vendor && ' · harga terendah'}
                              {o.missing.length > 0 && ` · tidak menawarkan ${o.missing.map((it) => it.item).join(', ')}`}
                            </span>
                          </span>
                        </Radio>
                      ))}
                    </Radio.Group>
                  </Form.Item>
                  {needsReason && cheapest && (
                    <p className="mb-3 rounded-md bg-warning/15 px-3 py-2 text-sm text-amber-800 dark:text-warning">
                      {chosen.missing.length > 0
                        ? `Penawaran ini tidak lengkap; vendor dengan penawaran lengkap termurah adalah ${cheapest.name} (${rupiah(cheapest.total)}). Alasan wajib diisi.`
                        : `Lebih mahal ${rupiah(chosen.total - cheapest.total)} dari ${cheapest.name}; alasan wajib diisi.`}
                    </p>
                  )}
                  {expiresFirst && (
                    <Alert
                      type="warning"
                      showIcon
                      className="mb-3"
                      message={`Penawaran ini bisa habis sebelum disetujui (berlaku sampai ${formatDate(chosen.validUntil)})`}
                      description={`Persetujuan ${approverCount} orang bisa sampai ${formatDate(decidedBy)}, paling lama ${DAYS_PER_APPROVER} hari per orang. Minta ${chosen.name} memperpanjang masa berlakunya.`}
                    />
                  )}
                  <Form.Item name="reasons" label="Alasan" required={needsReason} rules={[reasonRule]} extra={needsReason ? 'Pilih minimal satu alasan atau tulis catatan di bawah.' : undefined}>
                    <Checkbox.Group options={reasonOptions} className="grid gap-1.5" />
                  </Form.Item>
                  <Form.Item name="note" label="Catatan untuk penyetuju">
                    <Input.TextArea rows={3} maxLength={500} showCount placeholder="mis. Pelatihan mulai bulan depan, butuh barang dalam dua minggu" />
                  </Form.Item>
                  <div className="flex justify-end">
                    <Button type="primary" htmlType="submit" icon={<SendIcon />}>
                      Ajukan pemenang
                    </Button>
                  </div>
                </Form>
              )}
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card title="Persetujuan" className="h-full">
              <ApprovalFlow items={approvers} locale={{ waiting: 'Belum diajukan', pending: 'Menunggu' }} />
            </Card>
          </Col>
        </Row>
      </Shell>
    </ConfigProvider>
  );
}
