/**
 * title: Booking ruang rapat & peralatan
 * title.en: Meeting room & equipment booking
 * description: Halaman booking General Affairs siap salin: Scheduler menampilkan jadwal satu minggu per ruang (atau per alat), atau per jam dalam tampilan hari, dengan navigasi, garis "sekarang", dan pemesanan milik sendiri ditandai "(saya)" dan diberi warna. Semua jam ditulis dalam WIB, dan fasilitas tiap ruang tampil di jadwal dan di pilihan ruang. Klik sel atau slot kosong (atau seret beberapa slot) membuka form pemesanan di Drawer dengan ruang, tanggal, dan jam sudah terisi; jam yang sudah lewat hari ini tidak bisa dipilih. Form memeriksa bentrok jadwal, kapasitas, dan fasilitas yang dibutuhkan saat diisi, lalu menyarankan ruang lain yang kosong. Saat Pesan ditekan tombol menampilkan "Menyimpan…" dan bentrok diperiksa ulang; bila slot baru saja dipesan orang lain atau jaringan gagal, Drawer tetap terbuka dengan isian utuh, pesan yang jelas, dan "Coba lagi". Menutup form yang sudah diubah bertanya dulu. Ruang besar atau pesanan konsumsi berstatus "Menunggu persetujuan GA". Di bawahnya daftar booking saya dengan ubah dan batalkan (Popconfirm); pembatalan bisa diurungkan. Bilah pratinjau bisa mensimulasikan slot yang direbut orang lain atau jaringan yang putus. Di HP jadwal berganti ke tampilan hari.
 * description.en: A ready-to-copy General Affairs booking page: Scheduler shows a one-week schedule per room (or per item of equipment), or hour by hour in the day view, with navigation, a "now" line, and your own bookings marked "(saya)" and colored. All times are written in WIB, and each room's facilities show in the schedule and in the room choice. A click on an empty cell or slot (or a drag across slots) opens the booking form in a Drawer with the room, date, and time filled in; times that have passed today cannot be picked. The form checks for clashes, capacity and the needed facilities while you type, and suggests other free rooms. Pressing Book shows "Menyimpan…" and checks for clashes again; when someone else just took the slot or the network fails, the Drawer stays open with the input kept, a clear message and "Coba lagi". Closing a changed form asks first. Large rooms or orders with refreshments wait for GA approval. Below sits the list of my bookings with edit and cancel (Popconfirm); a cancel can be undone. The preview bar can simulate a slot taken by someone else or a network failure. On phones the schedule switches to the day view.
 * iframe: 1000
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  CalendarPlusIcon,
  Card,
  Checkbox,
  ClockIcon,
  ConfigProvider,
  DatePicker,
  Drawer,
  Empty,
  Form,
  Grid,
  Input,
  MapPinIcon,
  Modal,
  PencilIcon,
  Popconfirm,
  Radio,
  Scheduler,
  Segmented,
  Select,
  Tag,
  TagInput,
  TimePicker,
  Trash2Icon,
  UsersIcon,
  idID,
  message,
} from '@/components';
import { ItgaShell } from '../templates-itga-shared/_menu.jsx';
import { BOOKINGS, ME, RESOURCES, TODAY, conflictsOf, dayLabel, toMinutes } from '../templates-itga-shared/_data.js';

const NEEDS = ['Proyektor', 'Konsumsi', 'Video conference', 'Papan tulis'];
// needs that a room has to have built in (refreshments are brought by GA)
const ROOM_FACILITIES = ['Proyektor', 'Video conference', 'Papan tulis'];
const TYPES = [
  { label: 'Ruang rapat', value: 'room' },
  { label: 'Peralatan', value: 'equipment' },
];
const byKey = Object.fromEntries(RESOURCES.map((r) => [r.key, r]));
const isPast = (b) => b.date < TODAY;
const NOW_TIME = '09:00'; // the fixed "now" of the sample data
const NOW = `${TODAY}T${NOW_TIME}`;
// every office of the sample company is in the same time zone
const span = (start, end) => `${start}–${end} WIB`;
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
/** The earliest start for a date: today, the current time rounded up to the next half hour. */
const earliestStart = (date) => (date === TODAY ? hhmm(Math.max(toMinutes('07:00'), Math.ceil(toMinutes(NOW_TIME) / 30) * 30)) : '07:00');
/** Large rooms and refreshments need GA's approval. */
const needsApproval = (resource, needs = []) => (byKey[resource]?.capacity ?? 0) >= 20 || needs.includes('Konsumsi');
const APPROVAL_TEXT = 'Menunggu persetujuan GA';
const missingFacilities = (resource, needs = []) => (byKey[resource]?.type === 'room' ? needs.filter((n) => ROOM_FACILITIES.includes(n) && !byKey[resource].facilities.includes(n)) : []);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const SCHEDULER_LOCALE = {
  lang: 'id',
  today: 'Hari ini',
  day: 'Hari',
  week: 'Minggu',
  view: 'Tampilan',
  prevDay: 'Hari sebelumnya',
  nextDay: 'Hari berikutnya',
  prevWeek: 'Minggu sebelumnya',
  nextWeek: 'Minggu berikutnya',
  resource: 'Ruang / alat',
  free: 'kosong',
  busy: 'terisi',
  events: (n) => `${n} booking`,
  status: { tentative: 'Sementara', pending: APPROVAL_TEXT, confirmed: 'Disetujui', cancelled: 'Dibatalkan' },
};
const SIMULATIONS = [
  { label: 'Server normal', value: 'normal' },
  { label: 'Slot direbut orang lain', value: 'taken' },
  { label: 'Jaringan putus', value: 'network' },
];

export default function Demo() {
  const [bookings, setBookings] = useState(() => BOOKINGS.map((b) => ({ ...b, status: 'approved' })));
  const [type, setType] = useState('room');
  const [date, setDate] = useState(TODAY);
  const [view, setView] = useState('week');
  const [detail, setDetail] = useState(null); // the booking whose details are open
  const [editing, setEditing] = useState(null); // { key?, values }
  const [draft, setDraft] = useState({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null); // 'taken' | 'network'
  const [cancelFailed, setCancelFailed] = useState(null); // key of the booking whose cancel failed
  const [sim, setSim] = useState('normal'); // preview only: what the next server call does
  const [form] = Form.useForm();
  const phone = !Grid.useBreakpoint().md;

  // the latest values for async work, and no state updates after unmount
  const latest = useRef(bookings);
  latest.current = bookings;
  const simRef = useRef(sim);
  simRef.current = sim;
  const busy = useRef(false);
  const asking = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // a failed save moves focus to its message
  const errorRef = useRef(null);
  useEffect(() => {
    if (saveError) errorRef.current?.focus();
  }, [saveError]);

  const resources = RESOURCES.filter((r) => r.type === type);
  const schedulerResources = resources.map((r) => ({
    key: r.key,
    title: r.name,
    description: [r.where, r.capacity && `${r.capacity} orang`, r.type === 'room' && r.facilities.join(', ')].filter(Boolean).join(' · '),
  }));
  const events = bookings.map((b) => ({
    ...b,
    title: b.organizer === ME ? `${b.title} (saya)` : b.title,
    start: `${b.date}T${b.start}`,
    end: `${b.date}T${b.end}`,
    color: b.organizer === ME ? 'primary' : 'default',
    status: b.status === 'pending' ? 'pending' : undefined,
    booking: b,
  }));
  const mine = bookings.filter((b) => b.organizer === ME && !isPast(b)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  // a new id per opening, so the form inside remounts with fresh values
  const formSeq = useRef(0);
  const openForm = (values, key) => {
    const d = date < TODAY ? TODAY : date;
    const start = earliestStart(d) > '09:00' ? earliestStart(d) : '09:00';
    const v = { attendees: [], needs: [], start, end: hhmm(toMinutes(start) + 60), date: d, resource: resources[0].key, ...values };
    setDraft(v);
    setDirty(false);
    setSaveError(null);
    formSeq.current += 1;
    setEditing({ key, values: v, id: formSeq.current });
  };
  const editBooking = (b) => openForm({ resource: b.resource, date: b.date, start: b.start, end: b.end, title: b.title, needs: b.needs, attendees: b.attendeeList ?? [], note: b.note }, b.key);

  // closing: nothing while saving; unsaved changes ask first (× and Esc ask through the Drawer itself)
  const closeForm = () => {
    if (busy.current) return;
    setEditing(null);
  };
  const cancelForm = () => {
    if (busy.current || asking.current) return;
    if (!dirty) return closeForm();
    asking.current = true;
    Modal.confirm({
      title: 'Buang perubahan?',
      content: editing?.key ? 'Perubahan pada booking ini belum disimpan dan akan hilang.' : 'Booking ini belum dipesan. Isian Anda akan hilang.',
      cancelText: 'Lanjut mengisi',
      okText: 'Buang perubahan',
      okButtonDanger: true,
      onOk: closeForm,
      afterClose: () => {
        asking.current = false;
      },
    });
  };

  // live checks while the form is filled in
  const check = useMemo(() => {
    const { resource, date, start, end, attendees = [], needs = [] } = draft;
    if (!resource || !date || !start || !end || toMinutes(end) <= toMinutes(start)) return null;
    const clash = conflictsOf(bookings, { resource, date, start, end, key: editing?.key });
    const room = byKey[resource];
    const people = attendees.length + 1;
    const fits = (r) => r.type === room.type && r.key !== resource && !conflictsOf(bookings, { resource: r.key, date, start, end, key: editing?.key }).length && (!r.capacity || r.capacity >= people);
    const free = clash.length ? RESOURCES.filter(fits) : [];
    const missing = missingFacilities(resource, needs);
    const equipped = missing.length ? RESOURCES.filter((r) => fits(r) && !missingFacilities(r.key, needs).length) : [];
    return { clash, free, tooSmall: room.capacity && people > room.capacity, people, room, missing, equipped };
  }, [draft, bookings, editing]);

  const pickResource = (key) => {
    form.setFieldsValue({ resource: key });
    setDraft((d) => ({ ...d, resource: key }));
    setSaveError(null);
  };

  // e.g. POST to the server; a short wait stands in for it. The server checks for clashes again.
  const save = async (values) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveError(null);
    const key = editing.key;
    try {
      await wait(700);
      if (!alive.current) return;
      let list = latest.current;
      const mode = simRef.current;
      if (mode !== 'normal') setSim('normal'); // a simulation happens once
      if (mode === 'network') throw new Error('network');
      if (mode === 'taken') {
        // someone else booked the same slot a moment ago
        list = [...list, { key: `BK-${900 + list.length}`, resource: values.resource, date: values.date, start: values.start, end: values.end, title: 'Rapat koordinasi proyek', organizer: 'Rina Marlina', attendees: 5, needs: [], status: 'approved' }];
        latest.current = list;
        setBookings(list);
      }
      if (conflictsOf(list, { ...values, key }).length) {
        setSaveError('taken');
        return;
      }
      const needs = values.needs ?? [];
      const status = needsApproval(values.resource, needs) ? 'pending' : 'approved';
      const entry = { ...values, organizer: ME, attendees: values.attendees?.length ? values.attendees.length + 1 : 0, attendeeList: values.attendees ?? [], needs, status };
      setBookings((cur) => (key ? cur.map((b) => (b.key === key ? { ...b, ...entry } : b)) : [...cur, { key: `BK-${400 + cur.length}`, ...entry }]));
      const name = byKey[values.resource].name;
      const done = key ? 'Booking diperbarui' : entry.attendeeList.length ? `${name} dipesan, undangan dikirim ke peserta` : `${name} dipesan`;
      message.success(status === 'pending' ? `${done}; ${APPROVAL_TEXT.toLowerCase()}` : done);
      busy.current = false; // lets closeForm run
      closeForm();
    } catch {
      if (alive.current) setSaveError('network');
    } finally {
      busy.current = false;
      if (alive.current) setSaving(false);
    }
  };

  // cancel: a rejection keeps the Popconfirm open with the reason, its button turns into "Coba lagi"
  const cancelBooking = async (b) => {
    await wait(500);
    if (!alive.current) return;
    if (simRef.current === 'network') {
      setSim('normal');
      setCancelFailed(b.key);
      throw new Error(`"${b.title}" belum dibatalkan: koneksi ke server terputus. Booking masih berlaku.`);
    }
    setCancelFailed(null);
    setBookings((list) => list.filter((x) => x.key !== b.key));
    message.success({
      content: `Booking dibatalkan: ${b.title}`,
      action: { label: 'Urungkan', onClick: () => setBookings((list) => (list.some((x) => x.key === b.key) ? list : [...list, b])) },
    });
  };

  const resourceOptions = RESOURCES.filter((r) => r.type === (byKey[draft.resource]?.type ?? type)).map((r) => ({
    label: [r.name, r.capacity && `${r.capacity} orang`, r.type === 'room' && r.facilities.join(', ')].filter(Boolean).join(' · '),
    value: r.key,
  }));
  const isRoom = byKey[draft.resource]?.type !== 'equipment';
  const startMin = earliestStart(draft.date);
  const takenNow = saveError === 'taken';

  return (
    <ConfigProvider locale={idID}>
      <ItgaShell active="booking" title="Booking ruang & peralatan" breadcrumb={[{ title: 'General Affairs' }, { title: 'Booking ruang & peralatan' }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex flex-wrap items-center gap-2">
            <span id="booking-sim-label">Simpan atau batal berikutnya</span>
            <Segmented size="small" aria-labelledby="booking-sim-label" options={SIMULATIONS} value={sim} onChange={setSim} />
          </span>
        </div>

        <Card className="mb-4">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Radio.Group optionType="button" options={TYPES} value={type} onChange={(e) => setType(e.target.value)} aria-label="Jenis yang dipesan" />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65 dark:text-ink-dark/65">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-primary/30 dark:bg-primary/50" aria-hidden="true" />
                Booking saya, ditandai “(saya)”
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-sm bg-black/10 dark:bg-white/20" aria-hidden="true" />
                Booking orang lain
              </span>
              <span>Semua jam dalam WIB.</span>
              <span className="hidden md:inline">Klik slot kosong untuk memesan.</span>
            </div>
            <Button type="primary" icon={<CalendarPlusIcon />} className="ml-auto" onClick={() => openForm({ resource: resources[0].key })}>
              Pesan {type === 'room' ? 'ruang' : 'alat'}
            </Button>
          </div>

          {/* wide screens: week (resources x weekdays) or day (resources x hours); phones: the day view, scrolling sideways */}
          <Scheduler
            resources={schedulerResources}
            events={events}
            view={phone ? 'day' : view}
            views={phone ? ['day'] : ['week', 'day']}
            onViewChange={setView}
            date={date}
            onDateChange={setDate}
            weekDays={5}
            startHour={7}
            endHour={18}
            now={NOW}
            slotDisabled={({ end }) => end <= NOW}
            onSlotClick={({ resource, date: d, start, end }) => openForm({ resource, date: d, start: start.slice(11), end: end.slice(11) })}
            onEventClick={(e) => setDetail(e.booking)}
            locale={SCHEDULER_LOCALE}
            aria-label={`Jadwal ${type === 'room' ? 'ruang rapat' : 'peralatan'}`}
          />
        </Card>

        <Card title="Booking saya" extra={<span className="text-sm text-ink/65 dark:text-ink-dark/65">{mine.length} akan datang</span>}>
          {mine.length === 0 ? (
            <Empty description="Belum ada booking" />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {mine.map((b) => {
                const r = byKey[b.resource];
                return (
                  <li key={b.key} className="flex gap-3 rounded-lg border border-line p-3 dark:border-line-dark">
                    <div className="grid w-14 shrink-0 place-content-center rounded-md bg-primary/10 text-center text-primary-strong dark:bg-primary/20 dark:text-primary-light">
                      <span className="text-xs uppercase">{dayLabel(b.date, { weekday: 'short' })}</span>
                      <span className="text-xl leading-tight font-semibold">{dayLabel(b.date, { day: 'numeric' })}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{b.title}</p>
                      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                        {span(b.start, b.end)} · {r.name}
                      </p>
                      {(b.status === 'pending' || b.needs.length > 0 || b.attendees > 0) && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {b.status === 'pending' && <Tag color="warning">{APPROVAL_TEXT}</Tag>}
                          {b.attendees > 0 && <Tag icon={<UsersIcon />}>{b.attendees} orang</Tag>}
                          {b.needs.map((n) => (
                            <Tag key={n}>{n}</Tag>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <Button size="small" type="text" icon={<PencilIcon />} aria-label={`Ubah ${b.title}`} onClick={() => editBooking(b)} />
                      <Popconfirm
                        title="Batalkan booking ini?"
                        description={`${r.name}, ${dayLabel(b.date)} ${b.start} WIB`}
                        okText={cancelFailed === b.key ? 'Coba lagi' : 'Batalkan booking'}
                        cancelText="Tidak"
                        okButtonProps={{ danger: true }}
                        onOpenChange={(open) => !open && cancelFailed === b.key && setCancelFailed(null)}
                        onConfirm={() => cancelBooking(b)}
                      >
                        <Button size="small" type="text" danger icon={<Trash2Icon />} aria-label={`Batalkan ${b.title}`} />
                      </Popconfirm>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Modal
          open={!!detail}
          title={detail?.title}
          onCancel={() => setDetail(null)}
          footer={
            <div className="flex justify-end gap-2">
              {detail && detail.organizer === ME && !isPast(detail) && (
                <Button
                  icon={<PencilIcon />}
                  onClick={() => {
                    editBooking(detail);
                    setDetail(null);
                  }}
                >
                  Ubah
                </Button>
              )}
              <Button type="primary" onClick={() => setDetail(null)}>
                Tutup
              </Button>
            </div>
          }
        >
          {detail && (
            <div className="grid gap-2">
              {detail.status === 'pending' && (
                <div>
                  <Tag color="warning">{APPROVAL_TEXT}</Tag>
                </div>
              )}
              <span className="flex items-center gap-2">
                <ClockIcon className="size-4 shrink-0" aria-hidden="true" />
                {dayLabel(detail.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {span(detail.start, detail.end)}
              </span>
              <span className="flex items-center gap-2">
                <MapPinIcon className="size-4 shrink-0" aria-hidden="true" />
                {byKey[detail.resource].name} · {byKey[detail.resource].where}
              </span>
              <span className="flex items-center gap-2">
                <UsersIcon className="size-4 shrink-0" aria-hidden="true" />
                {detail.organizer === ME ? `${detail.organizer} (saya)` : detail.organizer}
                {detail.attendees > 0 && ` · ${detail.attendees} orang`}
              </span>
              {detail.needs?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {detail.needs.map((n) => (
                    <Tag key={n}>{n}</Tag>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>

        <Drawer
          open={!!editing}
          title={editing?.key ? 'Ubah booking' : 'Booking baru'}
          width={480}
          dirty={dirty}
          onClose={closeForm}
          footer={
            <div className="flex justify-end gap-2">
              <Button onClick={cancelForm} disabled={saving}>
                Batal
              </Button>
              <Button type="primary" loading={saving} disabled={!saving && !!check?.clash.length} onClick={() => form.submit()}>
                {saving ? 'Menyimpan…' : editing?.key ? 'Simpan' : 'Pesan'}
              </Button>
            </div>
          }
        >
          {editing && (
            <Form
              key={editing.id}
              form={form}
              layout="vertical"
              requiredMark
              disabled={saving}
              initialValues={editing.values}
              onValuesChange={(_, all) => {
                setDraft(all);
                setDirty(true);
                setSaveError(null);
              }}
              onFinish={save}
            >
              {saveError === 'network' && (
                <div ref={errorRef} tabIndex={-1} className="mb-4 outline-none">
                  <Alert
                    type="error"
                    showIcon
                    message={editing.key ? 'Perubahan booking belum tersimpan' : 'Booking belum tersimpan'}
                    description="Koneksi ke server terputus. Isian Anda masih di sini dan jadwal tidak berubah."
                    action={
                      <Button size="small" onClick={() => form.submit()}>
                        Coba lagi
                      </Button>
                    }
                  />
                </div>
              )}
              <Form.Item name="title" label="Keperluan" rules={[{ required: true, message: 'Isi keperluan booking' }]}>
                <Input placeholder="mis. Rapat evaluasi bulanan" maxLength={60} />
              </Form.Item>
              <Form.Item name="resource" label={isRoom ? 'Ruang' : 'Alat'} rules={[{ required: true, message: 'Pilih ruang atau alat' }]}>
                <Select options={resourceOptions} />
              </Form.Item>
              <Form.Item name="date" label="Tanggal" rules={[{ required: true, message: 'Pilih tanggal' }]}>
                <DatePicker min={TODAY} className="w-full" placeholder="Pilih tanggal" />
              </Form.Item>
              <div className="grid grid-cols-2 gap-3">
                <Form.Item
                  name="start"
                  label="Mulai (WIB)"
                  dependencies={['date']}
                  rules={[
                    { required: true, message: 'Pilih jam mulai' },
                    ({ getFieldValue }) => ({
                      validator: (_, v) => (!v || v >= earliestStart(getFieldValue('date')) ? Promise.resolve() : Promise.reject(new Error(`Jam ini sudah lewat; paling awal ${earliestStart(getFieldValue('date'))}`))),
                    }),
                  ]}
                >
                  <TimePicker minuteStep={30} min={startMin} max="17:30" placeholder="Jam mulai" />
                </Form.Item>
                <Form.Item
                  name="end"
                  label="Selesai (WIB)"
                  dependencies={['start']}
                  rules={[
                    { required: true, message: 'Pilih jam selesai' },
                    ({ getFieldValue }) => ({
                      validator: (_, v) => (!v || !getFieldValue('start') || toMinutes(v) > toMinutes(getFieldValue('start')) ? Promise.resolve() : Promise.reject(new Error('Harus setelah jam mulai'))),
                    }),
                  ]}
                >
                  <TimePicker minuteStep={30} min={hhmm(toMinutes(startMin) + 30)} max="18:00" placeholder="Jam selesai" />
                </Form.Item>
              </div>

              {check && (
                <div className="mb-4 grid gap-2" aria-live="polite">
                  {check.clash.length > 0 ? (
                    <div ref={takenNow ? errorRef : undefined} tabIndex={takenNow ? -1 : undefined} className="outline-none">
                      <Alert
                        type="error"
                        showIcon
                        message={takenNow ? 'Slot ini baru saja dipesan orang lain' : `Bentrok dengan ${check.clash.length} booking`}
                        description={
                          <div className="grid gap-2">
                            {takenNow && <span>Booking Anda belum tersimpan; isian Anda masih di sini. Pilih ruang lain atau jam lain.</span>}
                            <ul className="list-disc pl-5">
                              {check.clash.map((b) => (
                                <li key={b.key}>
                                  {span(b.start, b.end)} · {b.title} ({b.organizer})
                                </li>
                              ))}
                            </ul>
                            {check.free.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>Kosong di jam itu:</span>
                                {check.free.map((r) => (
                                  <Button key={r.key} size="small" onClick={() => pickResource(r.key)}>
                                    {r.name}
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              <span>Tidak ada {isRoom ? 'ruang' : 'alat'} lain yang kosong; coba jam lain.</span>
                            )}
                          </div>
                        }
                      />
                    </div>
                  ) : (
                    <>
                      {check.tooSmall && (
                        <Alert type="warning" showIcon message={`${check.room.name} hanya untuk ${check.room.capacity} orang`} description={`Peserta termasuk Anda: ${check.people} orang. Pilih ruang yang lebih besar.`} />
                      )}
                      {check.missing.length > 0 && (
                        <Alert
                          type="warning"
                          showIcon
                          message={`${check.room.name} tidak punya ${check.missing.join(' dan ')}`}
                          description={
                            check.equipped.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>Ruang yang punya dan kosong di jam itu:</span>
                                {check.equipped.map((r) => (
                                  <Button key={r.key} size="small" onClick={() => pickResource(r.key)}>
                                    {r.name}
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              'Tidak ada ruang lain yang punya dan kosong di jam itu; tulis kebutuhan Anda di catatan untuk GA.'
                            )
                          }
                        />
                      )}
                      {!check.tooSmall && check.missing.length === 0 && <Alert type="success" showIcon message={`${check.room.name} tersedia ${span(draft.start, draft.end)}`} />}
                    </>
                  )}
                  {check.clash.length === 0 && needsApproval(draft.resource, draft.needs) && (
                    <Alert type="info" showIcon message={`Perlu persetujuan GA: booking berstatus "${APPROVAL_TEXT}" sampai disetujui.`} />
                  )}
                </div>
              )}

              {isRoom && (
                <>
                  <Form.Item name="attendees" label="Peserta" extra="Ketik nama atau email lalu Enter; undangan dikirim ke semua peserta.">
                    <TagInput tokenSeparators={[',', ';']} maxCount={40} placeholder="nama@contoh.co.id" locale={{ duplicate: (t) => `${t} sudah ada`, max: (n) => `Maksimal ${n} peserta` }} />
                  </Form.Item>
                  <Form.Item name="needs" label="Kebutuhan">
                    <Checkbox.Group options={NEEDS} className="grid grid-cols-2 gap-2" />
                  </Form.Item>
                </>
              )}
              <Form.Item name="note" label="Catatan untuk GA">
                <Input.TextArea rows={2} maxLength={200} placeholder={isRoom ? 'mis. jumlah konsumsi, tata letak meja' : 'mis. diambil di meja GA pukul 08.30'} />
              </Form.Item>
            </Form>
          )}
        </Drawer>
      </ItgaShell>
    </ConfigProvider>
  );
}
