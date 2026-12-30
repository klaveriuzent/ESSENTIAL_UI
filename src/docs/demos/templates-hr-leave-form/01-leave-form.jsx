/**
 * title: Form pengajuan cuti
 * title.en: Leave request form
 * description: Halaman karyawan siap salin: jenis cuti, rentang tanggal (DatePicker.RangePicker) dengan hitungan hari kerja yang melewati akhir pekan dan hari libur, saldo cuti tahunan yang berubah langsung (sisa sekarang dan sesudah pengajuan, per tahun bila cuti melewati tahun baru), pengganti (Select dengan pencarian, rekan yang juga cuti ditandai), alasan, dan surat dokter (Upload.Dragger, maks. 5 MB per file) yang hanya muncul untuk cuti sakit. Di kalender hari libur diberi titik dan akhir pekan tidak bisa dipilih sebagai awal atau akhir cuti; pembaca layar mendengar nama hari liburnya. Cuti satu hari bisa diambil setengah hari (pagi atau siang), dan 0,5 hari ikut ke saldo dan penyetuju. Cuti melahirkan baru bisa dimulai 30 hari dari hari ini. Teks bantu tanggal menyebut sisa saldo setelah pengajuan, jadi di layar sempit tidak perlu menggulir ke kotak saldo. Bila saldo kurang, halaman menawarkan tanggal yang lebih pendek atau cuti tanpa upah. Surat dokter tidak ikut terkirim bila jenisnya diganti, dan kembali bila cuti sakit dipilih lagi. Kolom kanan menunjukkan siapa yang akan menyetujui: resolveApprovalMatrix memilih urutan penyetuju dari jenis cuti dan jumlah hari, lalu ApprovalFlow menampilkannya. Isian tersimpan sebagai draf di browser (Form draft, keterangannya di kepala kartu Detail cuti). Ajukan yang gagal validasi menampilkan ringkasan galat bertautan di atas form dan memindahkan fokus ke sana. Selama mengirim tombol menunggu dan klik kedua diabaikan; bila gagal isian dan lampiran tetap ada dengan "Coba lagi", bila berhasil pesannya menyebut penyetuju pertama. Batal kembali ke daftar cuti dan bertanya dulu bila ada isian ("Buang isian?"). Centang "Simulasi: server gagal" untuk mencoba jalur gagal.
 * description.en: A ready-to-copy employee page: leave type, date range (DatePicker.RangePicker) with a working-day count that skips weekends and holidays, the annual leave balance updating live (left now and after the request, per year when the leave crosses New Year), a delegate (searchable Select, colleagues on leave are marked), the reason, and a doctor's note (Upload.Dragger, 5 MB per file at most) that only shows for sick leave. In the calendar holidays carry a dot and weekends cannot start or end the leave; screen readers hear the holiday's name. One-day leave can be taken as half a day (morning or afternoon), and the 0.5 day counts in the balance and the approvers. Maternity leave can start 30 days from today at the earliest. The date help text tells the balance left after the request, so on a narrow screen there is no need to scroll to the balance card. When the balance is too low the page offers shorter dates or unpaid leave. The doctor's note is not sent when the type changes, and comes back when sick leave is picked again. The right column shows who will approve: resolveApprovalMatrix picks the approval chain from the leave type and number of days, and ApprovalFlow shows it. The values are kept as a draft in the browser (Form draft, its status in the header of the leave details card). A submit that fails validation shows a linked error summary above the form and moves focus to it. While sending, the button waits and a second click is ignored; on failure the values and attachments stay with "Try again", on success the message names the first approver. Cancel goes back to the leave list and asks first when something was filled in ("Discard input?"). Tick "Simulation: server fails" to try the failure path.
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
import {
  COLLECTIVE_LEAVE,
  COLLECTIVE_LEAVE_NOTE,
  EMPLOYEES,
  HOLIDAYS,
  LEAVES,
  LEAVE_MATRIX,
  LEAVE_TYPES,
  LEAVE_TYPE_OPTIONS,
  TODAY,
  addDays,
  annualBalance,
  datesBetween,
  daysByYear,
  employeeOf,
  formatRange,
  isWorkingDay,
  leaveDuring,
  workingDays,
} from '../templates-hr-shared/_data.js';

const ME = employeeOf(HR_EMPLOYEE.name);
const THIS_YEAR = TODAY.slice(0, 4);
const COLLEAGUES = EMPLOYEES.filter((e) => e.name !== ME.name);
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

/**
 * The annual balance of every year the request takes days from, as each year has its own leave:
 * [{ year, quota, used, booked, left, days, after }]. Without dates: this year. Leave taken, waiting and
 * approved-but-not-taken already count in `left`.
 */
const balancesOf = (type, range, half) => {
  const [s, e] = range ?? [];
  const perYear = s && e ? Object.entries(daysByYear(s, e)).filter(([, n]) => n > 0) : [];
  const total = countDays(type, range, half);
  return (perYear.length ? perYear : [[THIS_YEAR, 0]]).map(([year, n]) => {
    const balance = annualBalance(ME.name, year, LEAVES);
    const days = LEAVE_TYPES[type]?.balance ? (total === 0.5 ? 0.5 : n) : 0;
    return { ...balance, days, after: balance.left - days };
  });
};
/** The longest leave from the same start that the balance allows; null when not even one day fits. */
const shorterRange = (type, [s, e]) => {
  const ends = datesBetween(s, e).filter(isWorkingDay).reverse();
  const end = ends.find((d) => balancesOf(type, [s, d]).every((b) => b.after >= 0));
  return end ? [s, end] : null;
};
/** Colleagues for the delegate list; who is on leave in the range is marked and comes last. */
const delegatesFor = (range) => {
  const [s, e] = range ?? [];
  const list = COLLEAGUES.map((c) => {
    const leave = s && e ? leaveDuring(LEAVES, c.name, s, e) : undefined;
    const away = leave && `${leave.status === 'Menunggu' ? 'mengajukan cuti' : 'cuti'} ${formatRange(leave.start, leave.end)}`;
    return { label: `${c.name} · ${c.department}${away ? ` · ${away}` : ''}`, value: c.name, away };
  });
  return [...list.filter((c) => !c.away), ...list.filter((c) => c.away)];
};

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
  const suggestedRef = useRef(null);
  const asking = useRef(false);
  const alive = useRef(true);
  const note = useRef(null); // doctor's note set aside while another leave type is chosen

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
  const balances = balancesOf(type, values.range, values.half);
  const short = rule.balance && balances.some((b) => b.after < 0);
  const shorter = short ? shorterRange(type, values.range) : null;
  const delegates = useMemo(() => delegatesFor(values.range), [values.range]);
  const delegateAway = delegates.find((d) => d.value === values.delegate)?.away;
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
      const over = LEAVE_TYPES[t]?.balance && balancesOf(t, range, form.getFieldValue('half')).find((b) => b.after < 0);
      if (over) return Promise.reject(new Error(`Melebihi saldo cuti ${over.year}: ${fmt(over.days)} hari diajukan, sisa ${fmt(over.left)} hari`));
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

  /** Fills in a suggestion (shorter dates, another type) and checks the dates again. */
  const suggest = (patch) => {
    form.setFieldsValue(patch);
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
    setTimeout(() => {
      if (!alive.current) return;
      form.validateFields(['range']).catch(() => {});
      suggestedRef.current?.focus(); // the pressed button is gone now
    });
  };

  /** Empty form, no draft: what the page looks like when opened fresh. */
  const startOver = () => {
    form.resetFields();
    draftStorage.removeItem();
    note.current = null;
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
        note.current = null;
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
    days && rule.balance
      ? `Sisa saldo ${balances.map((b) => `${balances.length > 1 || b.year !== THIS_YEAR ? `${b.year} ` : ''}jadi ${fmt(b.after)} hari`).join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <HrShell active="leave-new" title="Ajukan cuti" user={HR_EMPLOYEE} breadcrumb={[{ title: 'Cuti' }, { title: 'Ajukan cuti' }]}>
      {result && (
        <div ref={resultRef} tabIndex={-1} className="mb-4 outline-none">
          {result.status === 'success' ? (
            <Alert
              type="success"
              showIcon
              message={`Cuti ${result.leaveType.toLowerCase()} ${formatRange(result.range[0], result.range[1])} diajukan`}
              description={`${fmt(result.days)} hari kerja · menunggu persetujuan ${result.first ? `${result.first.approver.name} (${result.first.title.toLowerCase()})` : 'atasan'}. Pengganti: ${result.delegate}.`}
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
          // a doctor's note only goes with sick leave: set it aside on another type, bring it back with sick leave
          if ('type' in changed && changed.type !== 'Sakit' && all.files?.length) {
            note.current = all.files;
            form.setFieldsValue({ files: undefined });
            setValues({ ...all, files: undefined });
            message.info(`Surat dokter tidak ikut dikirim untuk cuti ${changed.type.toLowerCase()}`);
          } else if (changed.type === 'Sakit' && note.current) {
            const files = note.current;
            note.current = null;
            form.setFieldsValue({ files });
            setValues({ ...all, files });
          } else setValues(all);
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
                {/* focus lands here after a suggestion was taken: its button is gone then */}
                <Col span={24}>
                  <div ref={suggestedRef} tabIndex={-1} className="outline-none">
                    {short && (
                      <Alert
                        type="warning"
                        showIcon
                        className="mb-5"
                        message="Saldo cuti tahunan tidak cukup"
                        description={
                          <>
                            <span className="block">
                              {balances
                                .filter((b) => b.after < 0)
                                .map((b) => `Kurang ${fmt(-b.after)} hari untuk ${b.year}`)
                                .join(', ')}
                              . Anda bisa memilih salah satu:
                            </span>
                            <span className="mt-2 flex flex-wrap gap-2">
                              {shorter && (
                                <Button size="small" onClick={() => suggest({ range: shorter })}>
                                  Pendekkan jadi {formatRange(...shorter)} ({fmt(workingDays(...shorter))} hari)
                                </Button>
                              )}
                              <Button size="small" onClick={() => suggest({ type: 'Tanpa upah' })}>
                                Ajukan sebagai cuti tanpa upah
                              </Button>
                            </span>
                          </>
                        }
                      />
                    )}
                  </div>
                </Col>
                {holidays.length > 0 && (
                  <Col span={24}>
                    <Alert type="info" showIcon className="mb-5" message={`Hari libur dalam rentang: ${holidays.map((d) => `${HOLIDAYS[d]} (${formatRange(d, d)})`).join(', ')}`} description={holidays.some((d) => COLLECTIVE_LEAVE.includes(d)) ? COLLECTIVE_LEAVE_NOTE : undefined} />
                  </Col>
                )}
                <Col xs={24} md={12}>
                  <Form.Item name="delegate" label="Pengganti selama cuti" rules={[{ required: true, message: 'Pilih rekan yang menggantikan' }]} extra={delegateAway ? `${values.delegate} ${delegateAway}. Sebaiknya pilih rekan lain.` : 'Rekan yang menangani pekerjaan Anda selama cuti'}>
                    <Select showSearch options={delegates} placeholder="Cari nama rekan" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="contact" label="Kontak selama cuti" rules={[{ pattern: /^[0-9+\- ]{8,16}$/, message: 'Isi 8–16 karakter: hanya angka, spasi, + dan -' }]}>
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
              <div className="grid gap-5">
                {balances.map((b) => (
                  <section key={b.year} aria-label={`Saldo cuti ${b.year}`}>
                    <Statistic
                      variant="tile"
                      icon={<CalendarCheckIcon />}
                      color={b.after < 0 ? 'danger' : 'primary'}
                      title={balances.length > 1 ? `Sisa ${b.year} setelah pengajuan ini` : 'Sisa setelah pengajuan ini'}
                      value={fmt(b.after)}
                      suffix="hari"
                    />
                    <Progress
                      percent={Math.max(0, (b.after / b.quota) * 100)}
                      showInfo={false}
                      size="small"
                      status={b.after < 0 ? 'exception' : 'normal'}
                      className="mt-4"
                      aria-label={`Sisa saldo ${b.year}: ${fmt(b.after)} dari ${b.quota} hari`}
                    />
                    {/* a small sum: quota, what is gone, what is left now, and this request */}
                    <dl className="mt-3 text-sm">
                      {[
                        [`Jatah ${b.year}`, b.quota],
                        ['Terpakai', -b.used],
                        ['Sudah diajukan', -b.booked],
                        ['Sisa sekarang', b.left, true],
                        ['Pengajuan ini', -b.days],
                      ].map(([label, n, strong]) => (
                        <div key={label} className={`flex items-baseline justify-between gap-3 py-1 ${strong ? 'border-t border-line font-semibold dark:border-line-dark' : ''}`}>
                          <dt className={strong ? '' : 'text-ink/65 dark:text-ink-dark/65'}>{label}</dt>
                          <dd className="tabular-nums">{fmt(n || 0)} hari</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
              {!rule.balance && type && <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">Cuti {type.toLowerCase()} tidak memotong saldo tahunan.</p>}
              <p className="mt-3 text-xs text-ink/65 dark:text-ink-dark/65">{COLLECTIVE_LEAVE_NOTE}</p>
            </Card>

            <Card title="Yang akan menyetujui" extra={days ? <Tag color="processing">{fmt(days)} hari kerja</Tag> : null}>
              {approvers.length ? <ApprovalFlow items={approvers} locale={{ waiting: 'Menunggu' }} /> : <Empty description="Pilih jenis dan tanggal cuti dulu" />}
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
