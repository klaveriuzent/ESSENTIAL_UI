/**
 * title: Form Purchase Request
 * title.en: Purchase request form
 * description: Halaman form siap salin: isian dikelompokkan per Card (informasi umum, barang, lampiran), validasi bawaan Form saat field ditinggalkan dan saat Ajukan (wajib isi, minimal satu barang lengkap, pesan menyebut barisnya), lampiran lewat Upload.Dragger tanpa server dengan batas jumlah dan ukuran. Isian tersimpan sebagai draf di browser (Form draft) dan ditawarkan lagi saat halaman dibuka ulang; Simpan draf memberi tahu jam draf tersimpan. Batal, menu samping, dan breadcrumb bertanya dulu bila ada perubahan ("Lanjut mengisi" / "Buang perubahan"). Ajukan yang gagal validasi menampilkan ringkasan galat bertautan di atas form dan memindahkan fokus ke sana. Selama mengirim tombol menunggu dan klik kedua diabaikan; bila gagal isian tetap ada dengan "Coba lagi", bila berhasil muncul nomor PR dan "Lihat PR". Centang "Simulasi: server gagal" untuk mencoba jalur gagal.
 * description.en: A ready-to-copy form page: fields grouped in Cards (general, items, attachments), built-in Form validation on leaving a field and on Submit (required fields, at least one complete item line, messages naming the line), attachments through Upload.Dragger without a server with a file count and size limit. The values are kept as a draft in the browser (Form draft) and offered back when the page opens again; Save draft tells the time the draft was saved. Cancel, the side menu and the breadcrumb ask first when something changed ("Keep editing" / "Discard changes"). A Submit that fails validation shows a linked error summary above the form and moves focus to it. While sending, the button waits and a second click is ignored; on failure the values stay with "Try again", on success the request number and "View request" appear. Tick "Simulation: server fails" to try the failure path.
 * iframe: 900
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Checkbox, Col, DatePicker, Form, Input, LineItems, Modal, Radio, Row, SaveIcon, Select, SendIcon, Upload, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS, NOW, rupiah } from '../templates-shared/_data.js';

const TODAY = new Date(NOW).toISOString().slice(0, 10);
// cost centers per department: once a department is chosen, only its own are offered
const COST_CENTERS = [
  ['Produksi', 'CC-101-10 · Produksi Line 1'],
  ['Produksi', 'CC-101-20 · Produksi Line 2'],
  ['Gudang', 'CC-201-00 · Gudang Pusat'],
  ['IT', 'CC-301-00 · IT'],
  ['Keuangan', 'CC-401-00 · Keuangan'],
  ['HRD', 'CC-501-00 · HRD'],
  ['Pemeliharaan', 'CC-601-00 · Pemeliharaan'],
].map(([department, c]) => ({ department, label: c, value: c.slice(0, 9) }));
const centersOf = (department) => (department ? COST_CENTERS.filter((c) => c.department === department) : COST_CENTERS);
const ITEMS = ['Kabel HDMI 5 m', 'Stop kontak 6 lubang', 'Cat dinding 20 L', 'Kertas A4 80 gsm', 'Toner printer', 'Helm safety', 'Sarung tangan kerja'].map((v) => ({ label: v, value: v }));
const INITIAL = { priority: 'Normal', lines: [{ key: 1, qty: 1, unit: 'Pcs' }] };
const MAX_FILE_MB = 10;

// The draft lives under one browser key of this page, so the page can also remove it ("Discard changes").
const DRAFT_KEY = 'docs-template-pr-form';
const draftStorage = {
  getItem: () => {
    try {
      return window.localStorage.getItem(DRAFT_KEY);
    } catch {
      return null;
    }
  },
  setItem: (_, value) => window.localStorage.setItem(DRAFT_KEY, value),
  removeItem: () => {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // storage blocked: nothing was kept either
    }
  },
};

/** What is missing on one line: [] when the line is complete. */
const missingOf = (l) => [!l.item && 'barang', !(l.qty > 0) && 'jumlah', !(l.price > 0) && 'harga'].filter(Boolean);
const joinWords = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} dan ${words[words.length - 1]}` : words[0]);

/** At least one line, and every line has an item, a quantity and a price; the message names the first incomplete line. */
const linesRule = {
  validator: (_, lines) => {
    const list = lines ?? [];
    if (!list.length) return Promise.reject(new Error('Tambahkan minimal satu barang'));
    const at = list.findIndex((l) => missingOf(l).length);
    if (at >= 0) return Promise.reject(new Error(`Baris ${at + 1}: ${joinWords(missingOf(list[at]))} belum diisi`));
    return Promise.resolve();
  },
};

/** Messages under each empty cell, keyed by line key (shown after a submit attempt). */
const cellErrors = (lines) =>
  Object.fromEntries(
    (lines ?? []).map((l) => {
      const e = {};
      if (!l.item) e.item = 'Pilih barang';
      if (!(l.qty > 0)) e.qty = 'Isi jumlah di atas 0';
      if (!(l.price > 0)) e.price = 'Isi harga';
      return [String(l.key), e];
    }),
  );

const clock = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

/** Inside the Form: the submit button waits while the request runs. */
function SubmitButton() {
  const { submitting } = Form.useStatus();
  return (
    <Button type="primary" htmlType="submit" icon={<SendIcon />} loading={submitting}>
      {submitting ? 'Mengajukan...' : 'Ajukan'}
    </Button>
  );
}

/** Cancel and Save draft: in the sticky bar on wider screens, under it on phones. */
function SecondaryActions({ className, onCancel, onSaveDraft, saving }) {
  const { submitting } = Form.useStatus();
  return (
    <span className={className}>
      <Button onClick={onCancel} disabled={submitting}>
        Batal
      </Button>
      <Button icon={<SaveIcon />} onClick={onSaveDraft} loading={saving} disabled={submitting}>
        Simpan draf
      </Button>
    </span>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [formKey, setFormKey] = useState(0);
  const [total, setTotal] = useState(0);
  const [lines, setLines] = useState(INITIAL.lines);
  const [tried, setTried] = useState(false); // a submit failed validation: show the cell messages
  const [dirty, setDirty] = useState(false);
  const [department, setDepartment] = useState(undefined);
  const [result, setResult] = useState(null); // { type: 'success', no, title, total } | { type: 'error', text }
  const [fail, setFail] = useState(false);
  const [waitingSave, setWaitingSave] = useState(false);
  const waitingRef = useRef(false);
  const sentCount = useRef(0);
  const draft = useRef({ pending: false, savedAt: null });
  const resultRef = useRef(null);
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

  // the result Alert takes focus, so it is read out and "Lihat PR" / "Coba lagi" is one Tab away
  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  /** Empty form, no draft: what the page looks like when opened fresh. */
  const startOver = () => {
    form.resetFields();
    draftStorage.removeItem();
    draft.current = { pending: false, savedAt: null };
    setLines(INITIAL.lines);
    setDepartment(undefined);
    setTried(false);
    setDirty(false);
    waitingRef.current = false;
    setWaitingSave(false);
    setFormKey((k) => k + 1); // new Form state: the draft line under the buttons starts empty again
  };

  /** Leave the page; with unsaved changes ask first. In your app, navigate (router) in place of the message. */
  const leave = (to) => {
    const go = () => {
      startOver();
      setResult(null);
      message.info(`Di aplikasi Anda, halaman pindah ke ${to}`);
    };
    if (!dirty) return go();
    if (asking.current) return undefined;
    asking.current = true;
    Modal.confirm({
      title: 'Buang perubahan PR ini?',
      content: 'Isian yang belum diajukan akan hilang, termasuk draf di browser ini.',
      // Cancel comes first and has the focus: the safe choice, also on Esc
      cancelText: 'Lanjut mengisi',
      okText: 'Buang perubahan',
      okButtonDanger: true,
      onOk: go,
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

  // Save draft: the draft is written a moment after each change; the button says when it is really saved
  const saveDraft = () => {
    if (!dirty && !draft.current.savedAt) return message.info('Belum ada isian yang diubah');
    if (!draft.current.pending) return message.success(`Draf tersimpan ${clock(draft.current.savedAt ?? Date.now())}`);
    if (waitingRef.current) return undefined;
    waitingRef.current = true;
    setWaitingSave(true);
    later(() => {
      if (!waitingRef.current) return;
      waitingRef.current = false;
      setWaitingSave(false);
      message.error('Draf tidak bisa disimpan di browser ini');
    }, 3000);
    return undefined;
  };
  const onDraftSaved = (at) => {
    draft.current = { pending: false, savedAt: at };
    if (!waitingRef.current) return;
    waitingRef.current = false;
    setWaitingSave(false);
    message.success(`Draf tersimpan ${clock(at)}`);
  };
  const onDraftRestored = (values) => {
    setDirty(true);
    setLines(values.lines ?? INITIAL.lines);
    setDepartment(values.department);
  };

  // pretend request: 1.2 s, then a request number or a failure
  const submit = (values) =>
    new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Server tidak menjawab')) : resolve()), 1200)).then(
      () => {
        if (!alive.current) return;
        sentCount.current += 1;
        setResult({ type: 'success', no: `PR-2026-${String(152 + sentCount.current).padStart(4, '0')}`, title: values.title, total });
        // sent: the form starts empty, so the same request cannot go out twice
        form.resetFields();
        draft.current = { pending: false, savedAt: null };
        setLines(INITIAL.lines);
        setDepartment(undefined);
        setTried(false);
        setDirty(false);
        window.scrollTo({ top: 0 });
      },
      (e) => {
        if (alive.current) setResult({ type: 'error', text: e.message });
        throw e; // tells the Form the save failed: the values and the draft stay for "Coba lagi"
      },
    );

  return (
    <Shell active="pr-new" title="Buat PR" onNavigate={onNavigate} breadcrumb={[{ title: 'Permintaan pembelian' }, { title: 'Daftar PR', href: '#/pr' }, { title: 'Buat PR' }]}>
      {result && (
        <div ref={resultRef} tabIndex={-1} className="mb-4 outline-none">
          {result.type === 'success' ? (
            <Alert
              type="success"
              showIcon
              message={`${result.no} "${result.title}" diajukan`}
              description={`Total ${rupiah(result.total)} · menunggu persetujuan kepala departemen.`}
              action={
                <Button size="small" href="#" onClick={(e) => e.preventDefault()}>
                  Lihat PR
                </Button>
              }
              closable
              onClose={() => setResult(null)}
            />
          ) : (
            <Alert
              type="error"
              showIcon
              message={`PR belum terkirim: ${result.text}.`}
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

      <Checkbox className="mb-4" checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Simulasi: server gagal
      </Checkbox>

      <Form
        key={formKey}
        form={form}
        layout="vertical"
        requiredMark
        initialValues={INITIAL}
        draft={{ key: DRAFT_KEY, storage: draftStorage, exclude: ['files'], onSave: onDraftSaved, onRestore: onDraftRestored }}
        dirtyGuard
        onValuesChange={(changed, all) => {
          if ('department' in changed) {
            setDepartment(changed.department);
            // a cost center of another department does not fit any more; a department with only one gets it filled in
            const own = centersOf(changed.department);
            if (own.length === 1) form.setFieldsValue({ costCenter: own[0].value });
            else if (!own.some((c) => c.value === all.costCenter)) form.setFieldsValue({ costCenter: undefined });
          }
          draft.current.pending = true;
          setDirty(true);
          setLines(all.lines ?? []);
          if (result?.type === 'success') setResult(null);
        }}
        onFinish={submit}
        onFinishFailed={() => setTried(true)}
      >
        <Card title="Informasi umum" className="mb-4">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Judul permintaan" rules={[{ required: true, message: 'Judul wajib diisi' }, { min: 5, message: 'Judul minimal 5 karakter' }]}>
                <Input placeholder="mis. Renovasi ringan ruang rapat lantai 3" maxLength={80} showCount />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="department" label="Departemen" rules={[{ required: true, message: 'Pilih departemen' }]}>
                <Select placeholder="Pilih departemen" options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="costCenter" label="Pusat biaya" rules={[{ required: true, message: 'Pilih pusat biaya' }]} extra={department ? `Hanya pusat biaya ${department}` : 'Pilih departemen dulu agar daftarnya lebih pendek'}>
                <Select placeholder="Pilih pusat biaya" showSearch options={centersOf(department)} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="needBy" label="Dibutuhkan tanggal" rules={[{ required: true, message: 'Isi tanggal kebutuhan' }]}>
                <DatePicker min={TODAY} placeholder="Pilih tanggal" className="w-full" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="priority" label="Prioritas">
                <Radio.Group optionType="button" options={['Rendah', 'Normal', 'Tinggi', 'Mendesak']} />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Barang" className="mb-4">
          <Form.Item name="lines" rules={[linesRule]} wrapperCol={{ span: 24 }}>
            <LineItems
              itemOptions={ITEMS}
              units={['Pcs', 'Pail', 'Lot', 'Rim', 'Pasang']}
              taxRate={0.11}
              taxLabel="PPN 11%"
              errors={tried ? cellErrors(lines) : undefined}
              onTotalsChange={(t) => setTotal(t.total)}
            />
          </Form.Item>
        </Card>

        <Card title="Lampiran & catatan" className="mb-4">
          <Form.Item
            name="files"
            label="Lampiran"
            valuePropName="fileList"
            getValueFromEvent={(e) => e.fileList}
            extra={`Penawaran vendor, foto barang, atau spesifikasi. PDF, gambar, atau Excel, maks. 5 file, masing-masing maks. ${MAX_FILE_MB} MB.`}
          >
            <Upload.Dragger beforeUpload={() => false} multiple maxCount={5} maxSize={MAX_FILE_MB * 1024 * 1024} accept=".pdf,.xlsx,.xls,image/*">
              <p className="text-sm font-medium">Tarik file ke sini atau klik untuk memilih</p>
              <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">File dikirim bersama PR saat diajukan; draf tidak menyimpan lampiran</p>
            </Upload.Dragger>
          </Form.Item>
          <Form.Item name="note" label="Catatan untuk penyetuju">
            <Input.TextArea rows={3} maxLength={500} showCount placeholder="Alasan kebutuhan, vendor yang disarankan, dan lainnya" />
          </Form.Item>
        </Card>

        {/* action bar stuck to the bottom of the window while the form scrolls; one row on phones (total + Ajukan) */}
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-ink/65 dark:text-ink-dark/65">
              Total PR <strong className="ml-1 text-base text-ink tabular-nums dark:text-ink-dark">{rupiah(total)}</strong>
            </span>
            <Form.DraftStatus />
          </span>
          <span className="ml-auto flex gap-2">
            <SecondaryActions className="flex gap-2 max-sm:hidden" onCancel={() => leave('Daftar PR')} onSaveDraft={saveDraft} saving={waitingSave} />
            <SubmitButton />
          </span>
        </div>
        <SecondaryActions className="mt-3 grid grid-cols-2 gap-2 sm:hidden" onCancel={() => leave('Daftar PR')} onSaveDraft={saveDraft} saving={waitingSave} />
      </Form>
    </Shell>
  );
}
