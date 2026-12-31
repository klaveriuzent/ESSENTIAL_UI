/**
 * title: Booking ruang rapat per jam
 * title.en: Hourly meeting room booking
 * description: Tampilan hari: ruang ke bawah, jam ke samping, dengan garis merah "sekarang". Klik slot kosong (atau seret beberapa slot dengan mouse) membuka form booking di Modal dengan ruang dan jam sudah terisi; form menolak jam yang bentrok. slotDisabled menutup slot yang sudah lewat, dan slotDisabledReason menyebut alasannya saat slot itu diklik. Jadwal yang tumpang tindih (permintaan menunggu persetujuan di Ruang Rapat B) ditumpuk dalam lajur. Keyboard: Tab masuk ke grid slot, panah berpindah ruang dan jam, Shift+panah kiri/kanan memperpanjang rentang, Enter membuka form; setiap jadwal adalah tombol dengan nama lengkap.
 * description.en: The day view: rooms down, hours across, with a red "now" line. Clicking a free slot (or dragging across slots with the mouse) opens the booking form in a Modal with the room and time filled in; the form refuses clashing times. slotDisabled closes slots that have passed, and slotDisabledReason says why when such a slot is clicked. Overlapping bookings (a pending request in Ruang Rapat B) stack in lanes. Keyboard: Tab enters the slot grid, arrows move between rooms and hours, Shift+Left/Right extends the range, Enter opens the form; every booking is a button with its full name.
 */
import { useRef, useState } from 'react';
import { Alert, Form, Input, message, Modal, Scheduler, Select } from '@/components';
import { ID_LOCALE, ROOMS, ROOM_EVENTS, dayISO } from './_data.js';

const TIMES = Array.from({ length: 21 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`); // 08:00 … 18:00
const pad = (n) => String(n).padStart(2, '0');
const nowISO = () => {
  const d = new Date();
  return `${dayISO(0)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function Demo() {
  const [events, setEvents] = useState(ROOM_EVENTS);
  const [date, setDate] = useState(dayISO(0));
  const [draft, setDraft] = useState(null); // { id, date, values: { resource, start, end, title } }
  const [form] = Form.useForm();
  const clashRef = useRef(null);

  const v = draft?.values ?? {};
  const clash = v.resource && v.start && v.end ? events.filter((e) => e.status !== 'cancelled' && e.resource === v.resource && e.start < `${draft.date}T${v.end}` && `${draft.date}T${v.start}` < e.end) : [];

  const save = (val) => {
    // the button stays active: pressing it with a clash leads to the message that says what clashes
    if (clash.length > 0) {
      clashRef.current?.focus();
      return;
    }
    setEvents((list) => [
      ...list,
      {
        key: `n${list.length}`,
        resource: val.resource,
        start: `${draft.date}T${val.start}`,
        end: `${draft.date}T${val.end}`,
        title: val.title,
        color: 'primary',
      },
    ]);
    message.success(`${ROOMS.find((r) => r.key === val.resource).title} dipesan ${val.start}–${val.end}`);
    setDraft(null);
  };

  return (
    <>
      <Scheduler
        resources={ROOMS}
        events={events}
        views={['day']}
        date={date}
        onDateChange={setDate}
        startHour={8}
        endHour={18}
        slotDisabled={({ end }) => end <= nowISO()}
        slotDisabledReason={() => 'jam ini sudah lewat'}
        onSlotClick={({ resource, start, end, date: d }) => {
          setDraft((old) => ({
            id: (old?.id ?? 0) + 1,
            date: d,
            values: {
              resource,
              start: start.slice(11),
              end: end.slice(11),
              title: '',
            },
          }));
        }}
        onEventClick={(e) => message.info(`${e.title}: ${e.start.slice(11)}–${e.end.slice(11)}`)}
        locale={ID_LOCALE}
        aria-label="Jadwal ruang rapat"
      />

      <Modal
        open={!!draft}
        title="Booking ruang"
        okText="Pesan"
        cancelText="Batal"
        onOk={() => form.submit()}
        onCancel={() => setDraft(null)}
        destroyOnHidden
      >
        {draft && (
          <Form key={draft.id} form={form} layout="vertical" initialValues={draft.values} onValuesChange={(_, all) => setDraft((d) => ({ ...d, values: all }))} onFinish={save}>
            <Form.Item name="title" label="Keperluan" rules={[{ required: true, message: 'Isi keperluan rapat' }]}>
              <Input placeholder="mis. Rapat evaluasi bulanan" maxLength={60} />
            </Form.Item>
            <Form.Item name="resource" label="Ruang" rules={[{ required: true }]}>
              <Select
                options={ROOMS.map((r) => ({
                  label: `${r.title} · ${r.capacity} orang`,
                  value: r.key,
                }))}
              />
            </Form.Item>
            <div className="grid grid-cols-2 gap-3">
              <Form.Item name="start" label="Mulai" rules={[{ required: true }]}>
                <Select
                  options={TIMES.slice(0, -1).map((t) => ({
                    label: t,
                    value: t,
                  }))}
                />
              </Form.Item>
              <Form.Item
                name="end"
                label="Selesai"
                dependencies={['start']}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator: (_, v) => (!v || v > getFieldValue('start') ? Promise.resolve() : Promise.reject(new Error('Harus setelah jam mulai'))),
                  }),
                ]}
              >
                <Select options={TIMES.slice(1).map((t) => ({ label: t, value: t }))} />
              </Form.Item>
            </div>
            {clash.length > 0 && (
              <div ref={clashRef} tabIndex={-1}>
                <Alert type="error" showIcon message={`Bentrok dengan ${clash.map((e) => `${e.title} (${e.start.slice(11)}–${e.end.slice(11)})`).join(', ')}`} />
              </div>
            )}
          </Form>
        )}
      </Modal>
    </>
  );
}
