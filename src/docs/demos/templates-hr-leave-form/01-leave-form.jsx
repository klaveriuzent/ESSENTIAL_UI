/**
 * title: Form pengajuan cuti
 * title.en: Leave request form
 * description: Halaman karyawan siap salin: jenis cuti, rentang tanggal (DatePicker.RangePicker) dengan hitungan hari kerja yang melewati akhir pekan dan hari libur, saldo cuti tahunan yang berubah langsung (Statistic + Progress), delegasi (Select dengan pencarian), alasan, dan surat dokter (Upload.Dragger, maks. 5 MB per file) yang hanya muncul untuk cuti sakit. Di kalender hari libur diberi titik dan akhir pekan tidak bisa dipilih sebagai awal atau akhir cuti; pembaca layar mendengar nama hari liburnya. Cuti satu hari bisa diambil setengah hari (pagi atau siang), dan 0,5 hari ikut ke saldo dan penyetuju. Cuti melahirkan baru bisa dimulai 30 hari dari hari ini. Teks bantu tanggal menyebut sisa saldo setelah pengajuan, jadi di layar sempit tidak perlu menggulir ke kotak saldo. Kolom kanan menunjukkan siapa yang akan menyetujui: resolveApprovalMatrix memilih rantai approval dari jenis cuti dan jumlah hari, lalu ApprovalFlow menampilkannya. Isian tersimpan sebagai draf di browser (Form draft, keterangannya di kepala kartu Detail cuti). Ajukan yang gagal validasi menampilkan ringkasan galat bertautan di atas form dan memindahkan fokus ke sana. Selama mengirim tombol menunggu dan klik kedua diabaikan; bila gagal isian dan lampiran tetap ada dengan "Coba lagi", bila berhasil pesannya menyebut penyetuju pertama. Batal kembali ke daftar cuti dan bertanya dulu bila ada isian ("Buang isian?"). Centang "Simulasi: server gagal" untuk mencoba jalur gagal.
 * description.en: A ready-to-copy employee page: leave type, date range (DatePicker.RangePicker) with a working-day count that skips weekends and holidays, the annual leave balance updating live (Statistic + Progress), a delegate (searchable Select), the reason, and a doctor's note (Upload.Dragger, 5 MB per file at most) that only shows for sick leave. In the calendar holidays carry a dot and weekends cannot start or end the leave; screen readers hear the holiday's name. One-day leave can be taken as half a day (morning or afternoon), and the 0.5 day counts in the balance and the approvers. Maternity leave can start 30 days from today at the earliest. The date help text tells the balance left after the request, so on a narrow screen there is no need to scroll to the balance card. The right column shows who will approve: resolveApprovalMatrix picks the approval chain from the leave type and number of days, and ApprovalFlow shows it. The values are kept as a draft in the browser (Form draft, its status in the header of the leave details card). A submit that fails validation shows a linked error summary above the form and moves focus to it. While sending, the button waits and a second click is ignored; on failure the values and attachments stay with "Try again", on success the message names the first approver. Cancel goes back to the leave list and asks first when something was filled in ("Discard input?"). Tick "Simulation: server fails" to try the failure path.
 * iframe: 960
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Button,
  CalendarCheckIcon,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Radio,
  Row,
  Select,
  SendIcon,
  Statistic,
  Tag,
  Upload,
  message,
  resolveApprovalMatrix,
} from '@/components';
import { HR_EMPLOYEE, HrShell } from '../templates-hr-shared/_menu.jsx';
import { ANNUAL_QUOTA, EMPLOYEES, HOLIDAYS, LEAVE_MATRIX, LEAVE_TYPES, LEAVE_TYPE_OPTIONS, TODAY, addDays, availableBalance, datesBetween, employeeOf, formatRange, isWorkingDay, workingDays } from '../templates-hr-shared/_data.js';

const ME = employeeOf(HR_EMPLOYEE.name);
/** Balance left now: leave taken, waiting and approved-but-not-taken already count. */
const BALANCE = availableBalance(ME.name);
const BOOKED = ANNUAL_QUOTA - ME.used - BALANCE;
const DELEGATES = EMPLOYEES.filter((e) => e.name !== ME.name).map((e) => ({ label: `${e.name} · ${e.department}`, value: e.name }));
const INITIAL = { type: 'Tahunan', range: [addDays(TODAY, 10), addDays(TODAY, 12)], half: 'full' };
const HALF_OPTIONS = [
  { label: 'Sehari penuh', value: 'full' },
  { label: 'Setengah hari (pagi)', value: 'am' },
  { label: 'Setengah hari (siang)', value: 'pm' },
];
const MAX_FILE_MB = 5;

/** Days ahead a type must be filed (maternity leave: 30). */
const noticeOf = (type) => LEAVE_TYPES[type]?.noticeDays ?? 0;
/** Earliest start: sick leave up to 7 days afterwards, maternity leave 30 days ahead, other types from today. */
const earliestOf = (type) => (type === 'Sakit' ? addDays(TODAY, -7) : noticeOf(type) ? addDays(TODAY, noticeOf(type)) : TODAY);
const tooEarlyText = (type) => `Cuti ${type.toLowerCase()} diajukan paling lambat ${noticeOf(type)} hari sebelumnya: mulai paling awal ${formatRange(earliestOf(type), earliestOf(type))}`;

/** Half a day only for a single working day, and not for maternity leave. */
const halfAllowed = (type, start, end) => Boolean(start && start === end && isWorkingDay(start) && type !== 'Melahirkan');
/** Working days of the request; a half day counts as 0.5. */
const countDays = (type, range, half) => {
  const [s, e] = range ?? [];
  const n = workingDays(s, e);
  return n === 1 && halfAllowed(type, s, e) && (half === 'am' || half === 'pm') ? 0.5 : n;
};
/** "0,5", "3": numbers the Indonesian way. */
const fmt = (n) => n.toLocaleString('id-ID');

// The draft lives under one browser key of this page, so "Buang isian" can remove it too.
const DRAFT_KEY = 'docs-template-hr-leave-form';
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

/** Inside the Form: the submit button waits while the request runs. */
function SubmitButton() {
  const { submitting } = Form.useStatus();
  return (
    <Button type="primary" htmlType="submit" icon={<SendIcon />} loading={submitting}>
      {submitting ? 'Mengirim...' : 'Ajukan'}
    </Button>
  );
}

function CancelButton({ onClick }) {
  const { submitting } = Form.useStatus();
  return (
    <Button onClick={onClick} disabled={submitting}>
      Batal
    </Button>
  );
}

export default function Demo() {
  const [form] = Form.useForm();
  const [formKey, setFormKey] = useState(0);
  const [values, setValues] = useState(INITIAL);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState(null); // { status: 'success', leaveType, range, days, delegate, first } | { status: 'error', text }
  const [fail, setFail] = useState(false);
  const resultRef = useRef(null);
  const asking = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // the result Alert takes focus, so it is read out and its button is one Tab away
  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  const type = values.type;
  const rule = LEAVE_TYPES[type] ?? {};
  const [start, end] = values.range ?? [];
  const showHalf = halfAllowed(type, start, end);
  const days = countDays(type, values.range, values.half);
  const after = rule.balance ? BALANCE - days : BALANCE;
  const offDays = start && end ? datesBetween(start, end).filter((d) => !isWorkingDay(d)) : [];
  const holidays = offDays.filter((d) => HOLIDAYS[d]);
  const needsNote = type === 'Sakit' && days > 1;

  const approvers = useMemo(
    () =>
      days
        ? resolveApprovalMatrix(LEAVE_MATRIX, { type, amount: days }, { anyJoin: ' atau ' }).map((it) => ({
            ...it,
            status: 'waiting',
            approver: { ...it.approver, description: it.mode === 'any' ? 'cukup salah satu' : it.approver.description },
          }))
        : [],
    [type, days]
  );

  const rangeRule = {
    validator: (_, range) => {
      const [s, e] = range ?? [];
      if (!s || !e) return Promise.reject(new Error('Pilih tanggal mulai dan selesai'));
      const t = form.getFieldValue('type');
      const n = countDays(t, range, form.getFieldValue('half'));
      if (!n) return Promise.reject(new Error('Rentang ini hanya berisi akhir pekan atau hari libur'));
      if (noticeOf(t) && s < earliestOf(t)) return Promise.reject(new Error(tooEarlyText(t)));
      if (LEAVE_TYPES[t]?.balance && n > BALANCE) return Promise.reject(new Error(`Melebihi saldo cuti: ${fmt(n)} hari diajukan, sisa ${fmt(BALANCE)} hari`));
      if (LEAVE_TYPES[t]?.max && n > LEAVE_TYPES[t].max) return Promise.reject(new Error(`Cuti ${t.toLowerCase()} paling lama ${LEAVE_TYPES[t].max} hari kerja`));
      return Promise.resolve();
    },
  };

  // start and end must be working days: the calendar says why a day cannot be picked (also read out)
  const disabledDate = (d) => {
    if (HOLIDAYS[d]) return `${HOLIDAYS[d]}: hari libur, tidak perlu cuti`;
    if (!isWorkingDay(d)) return 'Akhir pekan, tidak perlu cuti';
    if (noticeOf(type) && d < earliestOf(type)) return tooEarlyText(type);
    return false;
  };
  const cellRender = (iso, info) =>
    HOLIDAYS[iso] ? (
      <span className="relative" title={HOLIDAYS[iso]}>
        {info.date.getDate()}
        <span aria-hidden="true" className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-danger" />
      </span>
    ) : (
      info.date.getDate()
    );

  const restored = (v) => {
    setValues({ ...INITIAL, ...v });
    setDirty(true);
  };

  /** Empty form, no draft: what the page looks like when opened fresh. */
  const startOver = () => {
    form.resetFields();
    draftStorage.removeItem();
    setValues(INITIAL);
    setDirty(false);
    setFormKey((k) => k + 1); // new Form state: the draft status starts empty again
  };

  /** Back to the leave list; with input filled in ask first. In your app, navigate (router) in place of the message. */
  const cancel = () => {
    const go = () => {
      startOver();
      setResult(null);
      message.info('Di aplikasi Anda, halaman kembali ke daftar Pengajuan cuti');
    };
    if (!dirty) return go();
    if (asking.current) return undefined;
    asking.current = true;
    Modal.confirm({
      title: 'Buang isian?',
      content: 'Isian pengajuan cuti yang belum dikirim akan hilang, termasuk draf di browser ini.',
      // Cancel comes first and has the focus: the safe choice, also on Esc
      cancelText: 'Tidak, lanjut mengisi',
      okText: 'Buang isian',
      okButtonDanger: true,
      onOk: go,
      afterClose: () => {
        asking.current = false;
      },
    });
    return undefined;
  };

  // pretend request: 1.2 s, then sent or a failure
  const submit = (v) => {
    const sent = { leaveType: v.type, range: v.range, days, delegate: v.delegate, first: approvers[0] };
    return new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Server tidak menjawab')) : resolve()), 1200)).then(
      () => {
        if (!alive.current) return;
        setResult({ status: 'success', ...sent });
        // sent: the form starts over, so the same request cannot go out twice
        form.resetFields();
        setValues(INITIAL);
        setDirty(false);
        window.scrollTo({ top: 0 });
      },
      (e) => {
        if (alive.current) setResult({ status: 'error', text: e.message });
        throw e; // tells the Form the save failed: the values, attachments and draft stay for "Coba lagi"
      }
    );
  };

  const rangeHelp = [
    noticeOf(type) && `Mulai paling awal ${formatRange(earliestOf(type), earliestOf(type))} (${noticeOf(type)} hari dari hari ini).`,
    days ? `${fmt(days)} hari kerja${offDays.length ? `, ${offDays.length} hari libur / akhir pekan tidak dihitung` : ''}.` : 'Akhir pekan dan hari libur tidak dihitung.',
    days && rule.balance ? `Sisa saldo jadi ${fmt(after)} hari.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <HrShell active="leave-new" title="Ajukan cuti" user={HR_EMPLOYEE} breadcrumb={[{ title: 'Cuti', href: '#' }, { title: 'Ajukan cuti' }]}>
      {result && (
        <div ref={resultRef} tabIndex={-1} className="mb-4 outline-none">
          {result.status === 'success' ? (
            <Alert
              type="success"
              showIcon
              message={`Cuti ${result.leaveType.toLowerCase()} ${formatRange(result.range[0], result.range[1])} diajukan`}
              description={`${fmt(result.days)} hari kerja · menunggu persetujuan ${result.first ? `${result.first.approver.name} (${result.first.title.toLowerCase()})` : 'atasan'}. Delegasi: ${result.delegate}.`}
              action={
                <Button size="small" href="#" onClick={(e) => e.preventDefault()}>
                  Lihat pengajuan
                </Button>
              }
              closable
              onClose={() => setResult(null)}
            />
          ) : (
            <Alert
              type="error"
              showIcon
              message={`Pengajuan belum terkirim: ${result.text}.`}
              description="Isian dan lampiran Anda masih ada. Coba lagi sebentar lagi."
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
        draft={{ key: DRAFT_KEY, storage: draftStorage, exclude: ['files'], onRestore: restored }}
        dirtyGuard
        onValuesChange={(changed, all) => {
          setValues(all);
          setDirty(true);
          if (result?.status === 'success') setResult(null);
          // the date rules depend on the type and on half a day
          if (('type' in changed || 'half' in changed) && all.range) form.validateFields(['range']).catch(() => {});
        }}
        onFinish={submit}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={15}>
            <Card title="Detail cuti" className="mb-4" extra={<Form.DraftStatus />}>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="type" label="Jenis cuti" rules={[{ required: true, message: 'Pilih jenis cuti' }]} extra={rule.note}>
                    <Select options={LEAVE_TYPE_OPTIONS} placeholder="Pilih jenis cuti" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="range" label="Tanggal cuti" rules={[rangeRule]} extra={rangeHelp}>
                    <DatePicker.RangePicker min={type === 'Sakit' ? earliestOf(type) : TODAY} disabledDate={disabledDate} cellRender={cellRender} placeholder={['Mulai', 'Selesai']} className="w-full" />
                  </Form.Item>
                </Col>
                {showHalf && (
                  <Col span={24}>
                    <Form.Item name="half" label="Lama cuti" extra="Setengah hari memotong 0,5 hari saldo.">
                      <Radio.Group options={HALF_OPTIONS} />
                    </Form.Item>
                  </Col>
                )}
                {holidays.length > 0 && (
                  <Col span={24}>
                    <Alert type="info" showIcon className="mb-5" message={`Hari libur dalam rentang: ${holidays.map((d) => `${HOLIDAYS[d]} (${formatRange(d, d)})`).join(', ')}`} />
                  </Col>
                )}
                <Col xs={24} md={12}>
                  <Form.Item name="delegate" label="Delegasi tugas" rules={[{ required: true, message: 'Pilih rekan yang menggantikan' }]} extra="Rekan yang menangani pekerjaan Anda selama cuti">
                    <Select showSearch options={DELEGATES} placeholder="Cari nama rekan" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="contact" label="Kontak selama cuti" rules={[{ pattern: /^[0-9+\- ]{8,16}$/, message: 'Nomor telepon 8-16 digit' }]}>
                    <Input inputMode="tel" placeholder="mis. 0812 3456 7890" />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="reason" label="Alasan" rules={[{ required: true, message: 'Tulis alasan cuti' }, { min: 10, message: 'Alasan minimal 10 karakter' }]}>
                    <Input.TextArea rows={3} maxLength={300} showCount placeholder="mis. Acara keluarga di luar kota" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {type === 'Sakit' && (
              <Card title="Surat dokter" className="mb-4">
                <Form.Item
                  name="files"
                  label="Lampiran"
                  valuePropName="fileList"
                  getValueFromEvent={(e) => e.fileList}
                  rules={needsNote ? [{ required: true, message: 'Surat dokter wajib untuk cuti sakit lebih dari 1 hari' }] : []}
                  extra={`Foto atau PDF surat keterangan dokter, maks. 2 file, masing-masing maks. ${MAX_FILE_MB} MB.`}
                >
                  <Upload.Dragger beforeUpload={() => false} multiple maxCount={2} maxSize={MAX_FILE_MB * 1024 * 1024} accept=".pdf,image/*">
                    <p className="text-sm font-medium">Tarik file ke sini atau klik untuk memilih</p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-ink-dark/65">{needsNote ? 'Wajib untuk cuti sakit lebih dari 1 hari kerja' : 'Opsional untuk cuti sakit 1 hari'}</p>
                  </Upload.Dragger>
                </Form.Item>
              </Card>
            )}
          </Col>

          <Col xs={24} lg={9}>
            <Card title="Saldo cuti tahunan" className="mb-4">
              <Statistic variant="tile" icon={<CalendarCheckIcon />} color={after < 0 ? 'danger' : 'primary'} title="Sisa setelah pengajuan ini" value={fmt(after)} suffix="hari" />
              <Progress percent={Math.max(0, (after / ANNUAL_QUOTA) * 100)} showInfo={false} size="small" status={after < 0 ? 'exception' : 'normal'} className="mt-4" aria-label={`Sisa saldo ${fmt(after)} dari ${ANNUAL_QUOTA} hari`} />
              <dl className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Jatah 2026</dt>
                  <dd className="text-sm font-semibold tabular-nums">{ANNUAL_QUOTA}</dd>
                </div>
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Terpakai</dt>
                  <dd className="text-sm font-semibold tabular-nums">{ME.used}</dd>
                </div>
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Sudah diajukan</dt>
                  <dd className="text-sm font-semibold tabular-nums">{fmt(BOOKED)}</dd>
                </div>
                <div className="rounded-md bg-black/[0.04] px-2 py-1.5 dark:bg-white/[0.06]">
                  <dt className="text-ink/65 dark:text-ink-dark/65">Pengajuan ini</dt>
                  <dd className="text-sm font-semibold tabular-nums">{fmt(rule.balance ? days : 0)}</dd>
                </div>
              </dl>
              {!rule.balance && type && <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">Cuti {type.toLowerCase()} tidak memotong saldo tahunan.</p>}
            </Card>

            <Card title="Yang akan menyetujui" extra={days ? <Tag color="processing">{fmt(days)} hari kerja</Tag> : null}>
              {approvers.length ? <ApprovalFlow items={approvers} locale={{ waiting: 'Belum' }} /> : <Empty description="Pilih jenis dan tanggal cuti dulu" />}
            </Card>
          </Col>
        </Row>

        {/* action bar stuck to the bottom of the window while the form scrolls; one line on a phone */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur dark:border-line-dark dark:bg-surface-dark/95">
          <span className="min-w-0 text-sm text-ink/65 dark:text-ink-dark/65">
            <span className="hidden sm:inline">{start && end ? formatRange(start, end) : 'Belum ada tanggal'}</span>
            <strong className="text-base text-ink tabular-nums sm:ml-2 dark:text-ink-dark">{fmt(days)} hari kerja</strong>
          </span>
          <span className="ml-auto flex shrink-0 gap-2">
            <CancelButton onClick={cancel} />
            <SubmitButton />
          </span>
        </div>
      </Form>
    </HrShell>
  );
}
