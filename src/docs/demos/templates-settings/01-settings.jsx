/**
 * title: Pengaturan
 * title.en: Settings
 * description: Halaman pengaturan siap salin: Tabs di samping (di atas pada layar sempit) untuk profil, notifikasi, aturan approval, dan keamanan. Profil, aturan approval, dan keamanan masing-masing satu Form dengan tombol Simpan yang aktif hanya bila ada perubahan; tab yang belum disimpan diberi titik, dan menutup halaman dengan perubahan yang belum disimpan meminta konfirmasi. Notifikasi memakai Switch yang langsung tersimpan, dengan pesan dan tombol Urungkan. Aturan approval berlaku untuk semua pengguna: diberi keterangan, InputNumber dengan pemisah ribuan, pengingat yang harus lebih cepat dari batas waktu, dan ringkasan perubahan sebelum disimpan.
 * description.en: A ready-to-copy settings page: side Tabs (on top on narrow screens) for profile, notifications, approval rules, and security. Profile, approval rules, and security are each one Form whose Save button turns on only after a change; a tab with unsaved changes gets a dot, and leaving the page with unsaved changes asks first. Notifications use Switches that save at once, with a message and an Undo button. Approval rules apply to every user: they say so, use an InputNumber with thousands separators, require the reminder to come before the deadline, and show a summary of the changes before saving.
 * iframe: 820
 */
import { useRef, useState } from 'react';
import { Alert, Avatar, BellIcon, Button, Card, Col, DatePicker, Form, Grid, Input, InputNumber, KeyRoundIcon, Modal, Row, Select, ShieldCheckIcon, Switch, Tabs, UserIcon, initialsOf, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS } from '../templates-shared/_data.js';

// the signed-in user may change rules that apply to everyone (set to false to see the locked state)
const CAN_EDIT_RULES = true;
const RULES_LOCKED_REASON = 'Hanya admin pengadaan yang dapat mengubah aturan approval';

/** Stands in for the save request. */
const fakeSave = () => new Promise((resolve) => setTimeout(resolve, 600));

const rupiah = (n) => (n == null ? '-' : `Rp ${Number(n).toLocaleString('id-ID')}`);

/** Save and "Discard changes"; Save shows a spinner while the request runs. */
function SaveBar({ dirty, onDiscard, disabledReason }) {
  const { submitting } = Form.useStatus();
  return (
    <div className="mt-2 flex flex-wrap gap-2 border-t border-line pt-4 dark:border-line-dark">
      <Button type="primary" htmlType="submit" loading={submitting} disabled={!dirty || !!disabledReason} disabledReason={disabledReason}>
        Simpan
      </Button>
      <Button disabled={!dirty || submitting || !!disabledReason} disabledReason={disabledReason} onClick={onDiscard}>
        Batalkan perubahan
      </Button>
    </div>
  );
}

/**
 * A Form with a Save button that only turns on once something changed. onSave(values, saved) may return a Promise;
 * resolving false cancels the save (the values stay). The saved values become what "Discard changes" goes back to.
 */
function SettingsForm({ initialValues, children, onSave, onDirtyChange, onValuesChange, successText = 'Pengaturan disimpan', resetAfterSave = false, disabledReason }) {
  const [form] = Form.useForm();
  const [dirty, setDirtyState] = useState(false);
  const saved = useRef(initialValues);
  const setDirty = (next) => {
    setDirtyState(next);
    onDirtyChange?.(next);
  };
  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues}
      disabled={!!disabledReason}
      dirtyGuard
      onValuesChange={(changed, all) => {
        setDirty(true);
        onValuesChange?.(changed, all, form);
      }}
      onFinish={(values) =>
        Promise.resolve(onSave ? onSave(values, saved.current) : fakeSave()).then((result) => {
          if (result === false) return;
          if (resetAfterSave) {
            form.resetFields();
          } else {
            saved.current = { ...saved.current, ...values };
          }
          setDirty(false);
          message.success(successText);
        })
      }
    >
      {children}
      <SaveBar
        dirty={dirty}
        disabledReason={disabledReason}
        onDiscard={() => {
          form.resetFields();
          form.setFieldsValue(saved.current);
          setDirty(false);
        }}
      />
    </Form>
  );
}

/** Notification switches: each one saves at once and offers Undo; there is no Save button here. */
function NotificationSettings() {
  const [values, setValues] = useState({ newRequest: true, slaWarning: true, mention: true, weekly: false, email: true });
  const change = (name, title, next) =>
    fakeSave().then(() => {
      setValues((v) => ({ ...v, [name]: next }));
      message.success({
        content: `Notifikasi diperbarui: ${title} ${next ? 'aktif' : 'nonaktif'}`,
        key: 'notifications',
        action: {
          label: 'Urungkan',
          onClick: () => {
            setValues((v) => ({ ...v, [name]: !next }));
            message.info({ content: `${title} dikembalikan`, key: 'notifications' });
          },
        },
      });
    });
  const rows = [
    { name: 'newRequest', title: 'PR baru menunggu persetujuan Anda', description: 'Saat ada permintaan pembelian (PR) yang perlu Anda setujui' },
    { name: 'slaWarning', title: 'Peringatan batas waktu', description: 'Saat PR mendekati batas waktu approval' },
    { name: 'mention', title: 'Disebut di diskusi', description: 'Saat seseorang menulis @nama Anda' },
    { name: 'weekly', title: 'Ringkasan mingguan', description: 'Rekap PR dan PO setiap Senin pagi' },
    { name: 'email', title: 'Kirim juga lewat email', description: 'Selain notifikasi di aplikasi' },
  ];
  return (
    <div>
      <p className="mb-2 text-sm text-ink/65 dark:text-ink-dark/65">Perubahan langsung berlaku, tanpa tombol Simpan.</p>
      {rows.map((r) => (
        <ToggleLine key={r.name} {...r} checked={values[r.name]} onChange={(next) => change(r.name, r.title, next)} />
      ))}
    </div>
  );
}

/** A setting row: text on the left, the switch on the right; the whole row toggles it. */
function ToggleLine({ name, title, description, checked, onChange }) {
  const id = `setting-${name}`;
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-4 border-b border-line py-3 last:border-b-0 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{description}</span>
      </span>
      <Switch id={id} checked={checked} onChange={onChange} />
    </label>
  );
}

const RULE_LABELS = {
  directorLimit: { label: 'Batas nilai untuk direktur', show: rupiah },
  slaHours: { label: 'Batas waktu approval', show: (v) => `${v ?? '-'} jam` },
  autoRemind: { label: 'Kirim pengingat setelah', show: (v) => `${v ?? '-'} jam` },
};

/** Rules that apply to everyone: list what changes and ask before saving. Resolves false when cancelled. */
function confirmRules(values, saved) {
  const changes = Object.keys(RULE_LABELS).filter((k) => values[k] !== saved[k]);
  return new Promise((resolve) => {
    Modal.confirm({
      title: 'Simpan aturan untuk semua pengguna?',
      content: (
        <div>
          <p className="mb-2">Perubahan ini berlaku untuk semua PR yang diajukan setelah disimpan.</p>
          <ul className="list-disc pl-5">
            {changes.map((k) => (
              <li key={k}>
                {RULE_LABELS[k].label}: {RULE_LABELS[k].show(saved[k])} → {RULE_LABELS[k].show(values[k])}
              </li>
            ))}
          </ul>
        </div>
      ),
      okText: 'Simpan aturan',
      cancelText: 'Periksa lagi',
      onOk: () => fakeSave().then(() => resolve(true)),
      onCancel: () => resolve(false),
    });
  });
}

const REMIND_OPTIONS = [12, 24, 36].map((h) => ({ label: `${h} jam`, value: h }));

export default function Demo() {
  const screens = Grid.useBreakpoint();
  const [dirty, setDirty] = useState({});
  const markDirty = (key) => (value) => setDirty((d) => (d[key] === value ? d : { ...d, [key]: value }));
  const tabLabel = (Icon, text) => (
    <span className="flex items-center gap-2">
      <Icon className="size-4" />
      {text}
    </span>
  );

  const tabs = [
    {
      key: 'profile',
      label: tabLabel(UserIcon, 'Profil'),
      labelText: 'Profil',
      children: (
        <SettingsForm
          onDirtyChange={markDirty('profile')}
          initialValues={{ name: 'Rina Kartika', email: 'rina.kartika@contoh.co.id', phone: '0812 3456 7890', department: 'Keuangan', title: 'Manajer Purchasing', delegate: undefined, delegatePeriod: undefined }}
          onValuesChange={(changed, _all, form) => {
            // clearing the delegate also clears a "pick the dates" error
            if ('delegate' in changed && form.getFieldError('delegatePeriod').length) form.validateFields(['delegatePeriod']).catch(() => {});
          }}
        >
          <div className="mb-5 flex items-center gap-4">
            <Avatar size={56} variant="gradient">
              {initialsOf('Rina Kartika')}
            </Avatar>
            <div>
              <p className="font-medium">Rina Kartika</p>
              <p className="text-sm text-ink/65 dark:text-ink-dark/65">Foto profil mengikuti akun perusahaan</p>
            </div>
          </div>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Nama lengkap" rules={[{ required: true, message: 'Nama wajib diisi' }]}>
                <Input autoComplete="name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Email wajib diisi' }, { type: 'email', message: 'Format email salah' }]}>
                <Input type="email" autoComplete="email" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="phone" label="Nomor HP">
                <Input type="tel" autoComplete="tel" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="department" label="Departemen">
                <Select options={DEPARTMENTS.map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Jabatan">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <h3 className="mb-1 mt-2 text-sm font-semibold">Delegasi saat cuti</h3>
          <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Selama rentang tanggal ini, approval Anda dialihkan ke orang yang dipilih.</p>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="delegate" label="Dialihkan ke">
                <Select allowClear placeholder="Tidak ada" options={['Sari Dewi', 'Agus Salim', 'Andi Pratama'].map((n) => ({ label: n, value: n }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="delegatePeriod"
                label="Tanggal berlaku"
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_rule, value) => {
                      if (getFieldValue('delegate') && !(value && value[0] && value[1])) throw new Error('Pilih tanggal mulai dan selesai delegasi');
                    },
                  }),
                ]}
              >
                <DatePicker.RangePicker placeholder={['Mulai', 'Selesai']} className="w-full" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
    {
      key: 'notifications',
      label: tabLabel(BellIcon, 'Notifikasi'),
      labelText: 'Notifikasi',
      children: <NotificationSettings />,
    },
    {
      key: 'approval',
      label: tabLabel(ShieldCheckIcon, 'Aturan approval'),
      labelText: 'Aturan approval',
      children: (
        <SettingsForm
          onDirtyChange={markDirty('approval')}
          initialValues={{ directorLimit: 50000000, slaHours: 48, autoRemind: 24 }}
          onSave={confirmRules}
          successText="Aturan approval disimpan"
          disabledReason={CAN_EDIT_RULES ? undefined : RULES_LOCKED_REASON}
          onValuesChange={(changed, _all, form) => {
            // a new deadline checks the reminder again once it was touched or showed an error
            if ('slaHours' in changed && (form.isFieldTouched('autoRemind') || form.getFieldError('autoRemind').length)) form.validateFields(['autoRemind']).catch(() => {});
          }}
        >
          <Alert
            className="mb-5"
            type={CAN_EDIT_RULES ? 'info' : 'warning'}
            showIcon
            title="Berlaku untuk semua pengguna"
            description={
              CAN_EDIT_RULES
                ? 'Aturan ini mengatur approval semua PR di perusahaan. Sebelum disimpan, Anda melihat ringkasan perubahannya.'
                : `${RULES_LOCKED_REASON}. Hubungi admin bila aturan perlu diubah.`
            }
          />
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="directorLimit"
                label="Batas nilai untuk direktur"
                extra="PR di atas nilai ini perlu persetujuan direktur keuangan"
                rules={[{ required: true, message: 'Isi batas nilai' }]}
              >
                <InputNumber min={0} step={1000000} controls={false} prefix="Rp" format="thousands" className="w-full" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="slaHours" label="Batas waktu approval (jam)" extra="Antara 1 dan 240 jam" rules={[{ required: true, message: 'Isi batas waktu' }]}>
                <InputNumber min={1} max={240} className="w-full" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="autoRemind"
                label="Kirim pengingat setelah"
                extra="Harus lebih cepat dari batas waktu approval"
                rules={[
                  ({ getFieldValue }) => ({
                    validator: (_rule, value) => {
                      const sla = getFieldValue('slaHours');
                      if (value != null && sla != null && value >= sla) throw new Error(`Pengingat harus lebih cepat dari batas waktu (${sla} jam)`);
                    },
                  }),
                ]}
              >
                <Select options={REMIND_OPTIONS} />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
    {
      key: 'security',
      label: tabLabel(KeyRoundIcon, 'Keamanan'),
      labelText: 'Keamanan',
      children: (
        <SettingsForm initialValues={{}} onDirtyChange={markDirty('security')} resetAfterSave successText="Kata sandi diganti. Gunakan kata sandi baru saat masuk berikutnya.">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="current" label="Kata sandi saat ini" rules={[{ required: true, message: 'Isi kata sandi saat ini' }]}>
                <Input.Password autoComplete="current-password" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="next" label="Kata sandi baru" extra="Minimal 8 karakter" rules={[{ required: true, message: 'Isi kata sandi baru' }, { min: 8, message: 'Minimal 8 karakter' }]}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
  ].map((t) => ({ ...t, status: dirty[t.key] ? 'dirty' : undefined }));

  return (
    <Shell active="settings" title="Pengaturan" breadcrumb={[{ title: 'Pengaturan' }]}>
      <Card>
        <Tabs tabPosition={screens.md ? 'left' : 'top'} items={tabs} defaultActiveKey="profile" />
      </Card>
    </Shell>
  );
}
