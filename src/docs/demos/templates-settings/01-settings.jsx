/**
 * title: Pengaturan
 * title.en: Settings
 * description: Halaman pengaturan siap salin: Tabs di samping (di atas pada layar sempit) untuk profil, notifikasi, aturan persetujuan, dan keamanan; tab yang terbuka tersimpan di alamat (?tab=). Profil, aturan persetujuan, dan keamanan masing-masing satu Form dengan tombol Simpan yang aktif hanya selama isian berbeda dari yang tersimpan; tab yang belum disimpan diberi titik, dan menutup halaman dengan perubahan yang belum disimpan meminta konfirmasi. Notifikasi memakai Switch yang langsung tersimpan, dengan pesan dan tombol Urungkan. Notifikasi dan aturan persetujuan bisa dikembalikan ke bawaan, dengan Urungkan. Aturan persetujuan berlaku untuk semua pengguna: diberi keterangan, InputNumber dengan pemisah ribuan, pengingat yang harus lebih cepat dari batas waktu, dan ringkasan perubahan sebelum disimpan.
 * description.en: A ready-to-copy settings page: side Tabs (on top on narrow screens) for profile, notifications, approval rules, and security; the open tab is kept in the address (?tab=). Profile, approval rules, and security are each one Form whose Save button is on only while the fields differ from the saved values; a tab with unsaved changes gets a dot, and leaving the page with unsaved changes asks first. Notifications use Switches that save at once, with a message and an Undo button. Notifications and approval rules can go back to the defaults, with Undo. Approval rules apply to every user: they say so, use an InputNumber with thousands separators, require the reminder to come before the deadline, and show a summary of the changes before saving.
 * iframe: 820
 */
import { useRef, useState } from 'react';
import { Alert, Avatar, BellIcon, Button, Card, Col, DatePicker, Form, Grid, Input, InputNumber, KeyRoundIcon, Modal, Row, Select, ShieldCheckIcon, Switch, Tabs, UserIcon, initialsOf, message } from '@/components';
import { Shell } from '../templates-shared/_shell.jsx';
import { DEPARTMENTS } from '../templates-shared/_data.js';
import { useUrlState } from '../templates-shared/_url.js';

// the signed-in user may change rules that apply to everyone (set to false to see the locked state)
const CAN_EDIT_RULES = true;
const RULES_LOCKED_REASON = 'Hanya admin pengadaan yang dapat mengubah aturan persetujuan';

/** Stands in for the save request. */
const fakeSave = () => new Promise((resolve) => setTimeout(resolve, 600));

const rupiah = (n) => (n == null ? '-' : `Rp ${Number(n).toLocaleString('id-ID')}`);

// ?tab= opens a tab directly, e.g. a link to "Keamanan"
const TABS = ['profil', 'notifikasi', 'persetujuan', 'keamanan'];
const VIEW = { tab: 'profil' };
const VALID = { tab: (v) => TABS.includes(v) };

/** Whether two sets of values are the same; an emptied field counts as "not filled in". */
const sameValues = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => JSON.stringify(a[k] || a[k] === 0 ? a[k] : null) === JSON.stringify(b[k] || b[k] === 0 ? b[k] : null));

/** The heading and one sentence at the top of a tab. */
function PanelIntro({ title, children }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">{children}</p>
    </div>
  );
}

/** Save and "Discard changes"; Save shows a spinner while the request runs. */
function SaveBar({ dirty, onDiscard, disabledReason, onDefaults, atDefaults }) {
  const { submitting } = Form.useStatus();
  return (
    <div className="mt-2 flex flex-wrap gap-2 border-t border-line pt-4 dark:border-line-dark">
      <Button type="primary" htmlType="submit" loading={submitting} disabled={!dirty || !!disabledReason} disabledReason={disabledReason}>
        Simpan
      </Button>
      <Button disabled={!dirty || submitting || !!disabledReason} disabledReason={disabledReason} onClick={onDiscard}>
        Batalkan perubahan
      </Button>
      {onDefaults && (
        <Button type="text" className="sm:ml-auto" disabled={submitting || atDefaults || !!disabledReason} disabledReason={disabledReason ?? (atDefaults ? 'Isian sudah sama dengan bawaan' : undefined)} onClick={onDefaults}>
          Kembalikan ke bawaan
        </Button>
      )}
    </div>
  );
}

/**
 * A Form with a Save button that is on only while the values differ from the saved ones. onSave(values, saved) may
 * return a Promise; resolving false cancels the save (the values stay). The saved values become what "Discard changes"
 * goes back to. With `defaults` there is "Kembalikan ke bawaan": it fills them in, still to be saved, with Undo.
 */
function SettingsForm({ initialValues, defaults, children, onSave, onDirtyChange, onValuesChange, onDiscard, successText = 'Pengaturan disimpan', resetAfterSave = false, disabledReason }) {
  const [form] = Form.useForm();
  const [dirty, setDirtyState] = useState(false);
  const [atDefaults, setAtDefaults] = useState(!!defaults && sameValues(initialValues, defaults));
  const saved = useRef(initialValues);
  const setDirty = (next) => {
    setDirtyState(next);
    onDirtyChange?.(next);
  };
  /** Compares the fields with the saved and the default values: typing the old value back is not a change. */
  const track = (values) => {
    setDirty(!sameValues(values, saved.current));
    if (defaults) setAtDefaults(sameValues(values, defaults));
  };
  const fill = (values) => {
    form.setFieldsValue(values);
    track(values);
    form.validateFields().catch(() => {});
  };
  const toDefaults = () => {
    const before = form.getFieldsValue();
    fill(defaults);
    message.info({
      content: 'Nilai bawaan sudah diisikan. Tekan Simpan agar berlaku.',
      key: 'defaults',
      action: { label: 'Urungkan', onClick: () => fill(before) },
    });
  };
  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialValues}
      disabled={!!disabledReason}
      dirtyGuard={dirty}
      onValuesChange={(changed, all) => {
        track(all);
        onValuesChange?.(changed, all, form);
      }}
      onFinish={(values) => {
        const before = saved.current;
        return Promise.resolve(onSave ? onSave(values, saved.current) : fakeSave()).then((result) => {
          if (result === false) return;
          if (resetAfterSave) {
            form.resetFields();
          } else {
            saved.current = { ...saved.current, ...values };
          }
          setDirty(false);
          message.destroy('defaults');
          message.success(typeof successText === 'function' ? successText(values, before) : successText);
        });
      }}
    >
      {children}
      <SaveBar
        dirty={dirty}
        disabledReason={disabledReason}
        onDefaults={defaults && toDefaults}
        atDefaults={atDefaults}
        onDiscard={() => {
          form.resetFields();
          form.setFieldsValue(saved.current);
          track(saved.current);
          onDiscard?.();
        }}
      />
    </Form>
  );
}

const NOTIFICATION_DEFAULTS = { newRequest: true, slaWarning: true, mention: true, weekly: false, email: true };

/** Notification switches: each one saves at once and offers Undo; there is no Save button here. */
function NotificationSettings() {
  const [values, setValues] = useState(NOTIFICATION_DEFAULTS);
  const [resetting, setResetting] = useState(false);
  const toDefaults = async () => {
    const before = values;
    setResetting(true);
    await fakeSave();
    setResetting(false);
    setValues(NOTIFICATION_DEFAULTS);
    message.success({
      content: 'Notifikasi kembali ke bawaan',
      key: 'notifications',
      action: {
        label: 'Urungkan',
        onClick: () => {
          setValues(before);
          message.info({ content: 'Pilihan notifikasi Anda dikembalikan', key: 'notifications' });
        },
      },
    });
  };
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
    { name: 'slaWarning', title: 'Peringatan batas waktu', description: 'Saat PR mendekati batas waktu persetujuan' },
    { name: 'mention', title: 'Disebut di diskusi', description: 'Saat seseorang menulis @nama Anda' },
    { name: 'weekly', title: 'Ringkasan mingguan', description: 'Rekap permintaan (PR) dan pesanan pembelian (PO) setiap Senin pagi' },
    { name: 'email', title: 'Kirim juga lewat email', description: 'Selain notifikasi di aplikasi' },
  ];
  return (
    <div>
      <PanelIntro title="Notifikasi">Pilih kabar yang ingin Anda terima. Perubahan langsung berlaku, tanpa tombol Simpan.</PanelIntro>
      {rows.map((r) => (
        <ToggleLine key={r.name} {...r} checked={values[r.name]} onChange={(next) => change(r.name, r.title, next)} />
      ))}
      <div className="mt-3 flex">
        <Button type="text" className="sm:ml-auto" loading={resetting} disabled={sameValues(values, NOTIFICATION_DEFAULTS)} disabledReason="Pilihan sudah sama dengan bawaan" onClick={toDefaults}>
          Kembalikan ke bawaan
        </Button>
      </div>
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
  slaHours: { label: 'Batas waktu persetujuan', show: (v) => `${v ?? '-'} jam` },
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
          <p className="mb-2">Perubahan ini berlaku untuk semua permintaan pembelian (PR) yang diajukan setelah disimpan.</p>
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

const RULE_DEFAULTS = { directorLimit: 50000000, slaHours: 48, autoRemind: 24 };
const PROFILE = { name: 'Rina Kartika', email: 'rina.kartika@contoh.example', phone: '0812 3456 7890', department: 'Pembelian', title: 'Manajer Pembelian', delegate: undefined, delegatePeriod: undefined };
const REMIND_OPTIONS = [12, 24, 36].map((h) => ({ label: `${h} jam`, value: h }));

export default function Demo() {
  const screens = Grid.useBreakpoint();
  const [{ tab }, changeView] = useUrlState(VIEW, VALID);
  const [dirty, setDirty] = useState({});
  const [savedEmail, setSavedEmail] = useState(PROFILE.email);
  const [newEmail, setNewEmail] = useState(false); // the email field differs from the saved address
  const markDirty = (key) => (value) => setDirty((d) => (d[key] === value ? d : { ...d, [key]: value }));
  const tabLabel = (Icon, text) => (
    <span className="flex items-center gap-2">
      <Icon className="size-4" />
      {text}
    </span>
  );

  const tabs = [
    {
      key: 'profil',
      label: tabLabel(UserIcon, 'Profil'),
      labelText: 'Profil',
      children: (
        <SettingsForm
          onDirtyChange={markDirty('profil')}
          initialValues={PROFILE}
          successText={(values, before) => (values.email === before.email ? 'Profil disimpan' : `Profil disimpan. Tautan konfirmasi dikirim ke ${values.email}`)}
          onSave={async (values) => {
            await fakeSave();
            setSavedEmail(values.email);
            setNewEmail(false);
          }}
          onDiscard={() => setNewEmail(false)}
          onValuesChange={(changed, all, form) => {
            if ('email' in changed) setNewEmail(all.email !== savedEmail);
            // clearing the delegate also clears a "pick the dates" error
            if ('delegate' in changed && form.getFieldError('delegatePeriod').length) form.validateFields(['delegatePeriod']).catch(() => {});
          }}
        >
          <PanelIntro title="Profil">Data ini tampil di dokumen dan riwayat yang Anda buat.</PanelIntro>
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
              <Form.Item
                name="email"
                label="Email"
                extra={newEmail ? `Kami kirim tautan konfirmasi ke alamat baru. Sampai Anda membukanya, ${savedEmail} tetap dipakai.` : undefined}
                rules={[{ required: true, message: 'Email wajib diisi' }, { type: 'email', message: 'Format email salah' }]}
              >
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
                <Select options={[...DEPARTMENTS, 'Pembelian'].map((d) => ({ label: d, value: d }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="title" label="Jabatan">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <h3 className="mt-2 mb-1 text-sm font-semibold">Delegasi saat cuti</h3>
          <p className="mb-3 text-sm text-ink/65 dark:text-ink-dark/65">Selama rentang tanggal ini, dokumen yang menunggu persetujuan Anda dialihkan ke orang yang dipilih.</p>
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
      key: 'notifikasi',
      label: tabLabel(BellIcon, 'Notifikasi'),
      labelText: 'Notifikasi',
      children: <NotificationSettings />,
    },
    {
      key: 'persetujuan',
      label: tabLabel(ShieldCheckIcon, 'Aturan persetujuan'),
      labelText: 'Aturan persetujuan',
      children: (
        <SettingsForm
          onDirtyChange={markDirty('persetujuan')}
          initialValues={RULE_DEFAULTS}
          defaults={RULE_DEFAULTS}
          onSave={confirmRules}
          successText="Aturan persetujuan disimpan"
          disabledReason={CAN_EDIT_RULES ? undefined : RULES_LOCKED_REASON}
          onValuesChange={(changed, _all, form) => {
            // a new deadline checks the reminder again once it was touched or showed an error
            if ('slaHours' in changed && (form.isFieldTouched('autoRemind') || form.getFieldError('autoRemind').length)) form.validateFields(['autoRemind']).catch(() => {});
          }}
        >
          <PanelIntro title="Aturan persetujuan">Mengatur siapa yang harus menyetujui permintaan pembelian (PR) dan berapa lama waktunya.</PanelIntro>
          <Alert
            className="mb-5"
            type={CAN_EDIT_RULES ? 'info' : 'warning'}
            showIcon
            title="Berlaku untuk semua pengguna"
            description={
              CAN_EDIT_RULES
                ? 'Aturan ini dipakai untuk semua PR di perusahaan. Sebelum disimpan, Anda melihat ringkasan perubahannya.'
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
              <Form.Item name="slaHours" label="Batas waktu persetujuan (jam)" extra="Antara 1 dan 240 jam" rules={[{ required: true, message: 'Isi batas waktu' }]}>
                <InputNumber min={1} max={240} className="w-full" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="autoRemind"
                label="Kirim pengingat setelah"
                extra="Harus lebih cepat dari batas waktu persetujuan"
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
      key: 'keamanan',
      label: tabLabel(KeyRoundIcon, 'Keamanan'),
      labelText: 'Keamanan',
      children: (
        <SettingsForm initialValues={{}} onDirtyChange={markDirty('keamanan')} resetAfterSave successText="Kata sandi diganti. Gunakan kata sandi baru saat masuk berikutnya.">
          <PanelIntro title="Keamanan">Ganti kata sandi akun Anda. Isi dulu kata sandi yang sekarang.</PanelIntro>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="current" label="Kata sandi saat ini" rules={[{ required: true, message: 'Isi kata sandi saat ini' }]}>
                <Input.Password autoComplete="current-password" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="next" label="Kata sandi baru" extra="Minimal 12 karakter. Beberapa kata yang mudah Anda ingat lebih baik daripada satu kata rumit." rules={[{ required: true, message: 'Isi kata sandi baru' }, { min: 12, message: 'Minimal 12 karakter' }]}>
                <Input.Password autoComplete="new-password" />
              </Form.Item>
            </Col>
          </Row>
        </SettingsForm>
      ),
    },
  ].map((t) => ({ ...t, status: dirty[t.key] ? 'dirty' : undefined }));

  return (
    <Shell active="settings" userRole="Manajer Pembelian" title="Pengaturan" breadcrumb={[{ title: 'Pengaturan' }]}>
      <Card>
        <Tabs tabPosition={screens.md ? 'left' : 'top'} items={tabs} activeKey={tab} onChange={(key) => changeView({ tab: key }, { push: true })} />
      </Card>
    </Shell>
  );
}
