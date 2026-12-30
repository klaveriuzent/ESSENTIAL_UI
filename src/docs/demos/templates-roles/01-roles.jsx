/**
 * title: Pengguna & hak akses
 * title.en: Users & permissions
 * description: Halaman administrasi siap salin dengan dua Tabs. Pengguna: pencarian, filter peran dan status, Table berisi pengguna dengan peran (Tag), departemen, status (aktif, diundang, nonaktif), dan waktu terakhir masuk, serta menu per baris untuk ganti peran, kirim ulang undangan, dan nonaktifkan dengan konfirmasi; item yang tidak bisa dipakai menyebut alasannya. Ganti peran menyebut hak yang didapat dan memperingatkan bila hak berisiko bertambah (misalnya menjadi Administrator); sesudahnya ada Urungkan. Tombol Undang pengguna membuka Modal berisi Form (email wajib, belum terdaftar, dan berformat benar; peran dan departemen wajib). Peran & hak akses: daftar peran di kiri (Select di layar sempit), jumlah anggota yang membuka tab Pengguna tersaring, catatan siapa yang terakhir mengubah, lalu matriks modul × aksi (lihat, buat, ubah, hapus, setujui) dengan Checkbox; setiap sel bisa diklik penuh, kolom dan baris punya centang semua, aksi selain lihat otomatis mencentang lihat, aksi yang tidak berlaku ditandai strip, dan hak berisiko (hapus, setujui, dan pengaturan pengguna) diberi tanda peringatan. Simpan meringkas hak yang ditambah dan dicabut serta jumlah pengguna terdampak, bisa gagal dengan Coba lagi tanpa kehilangan perubahan, dan bisa diurungkan; Buang perubahan mengembalikan isian. Pindah halaman lewat menu atau remah selagi ada perubahan menanyakan Simpan / Buang / Tetap di sini. Peran Administrator terkunci. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy admin page with two Tabs. Users: search, role and status filters, a Table of users with their role (Tag), department, status (active, invited, inactive) and last sign-in, and a row menu to change the role, resend the invitation, and deactivate with a confirmation; items that cannot be used say why. Changing a role lists the rights gained and warns when risky rights are added (for example becoming Administrator); afterwards there is Undo. The Invite user button opens a Modal with a Form (email required, not registered yet and well formed; role and department required). Roles & permissions: the roles on the left (a Select on narrow screens), a member count that opens the Users tab filtered, a note of who changed the role last, then a module × action matrix (view, create, edit, delete, approve) with Checkboxes; every cell is fully clickable, columns and rows have a select-all, actions other than view tick view for you, actions that do not apply show a dash, and risky rights (delete, approve, and user management) carry a warning mark. Save sums up the rights added and removed and how many users are affected, can fail with Try again without losing the changes, and can be undone; Discard changes resets the edits. Leaving through the menu or the breadcrumb while there are changes asks Save / Discard / Stay here. The Administrator role is locked. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 900
 * control: keadaan = normal* | memuat | gagal memuat | gagal simpan
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  Dropdown,
  EllipsisIcon,
  Form,
  HistoryIcon,
  Input,
  LockIcon,
  MailIcon,
  Modal,
  PowerIcon,
  SearchIcon,
  Select,
  ShieldCheckIcon,
  Table,
  Tabs,
  Tag,
  TriangleAlertIcon,
  UserCogIcon,
  UserPlusIcon,
  UsersIcon,
  idID,
  initialsOf,
  message,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { ACTIONS, DAY, DEPARTMENTS, HOUR, MODULES, NOW, PERMISSIONS, ROLES, USERS, USER_STATUSES, formatDateTime } from '../templates-common-shared/_data.js';
import { useUrlState } from '../templates-shared/_url.js';

// the address keeps the open tab and the chosen role: ?tab=peran&peran=finance
const VIEW = { tab: 'pengguna', peran: 'purchasing' };
const VALID = { tab: (v) => v === 'pengguna' || v === 'peran', peran: (v) => ROLES.some((r) => r.key === v) };

const roleOf = (key) => ROLES.find((r) => r.key === key);
const roleOptions = ROLES.map((r) => ({ label: r.label, value: r.key }));
const option = (v) => ({ label: v, value: v });
const clone = (perms) => JSON.parse(JSON.stringify(perms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const actionLabel = (key) => ACTIONS.find((a) => a.key === key).label;
const LINK = 'font-medium text-primary-strong hover:underline dark:text-primary-light';
const MUTED = 'text-ink/65 dark:text-ink-dark/65';

/** Rights that can do harm: deleting, approving, and anything on users and rights (it can give access to yourself). */
const isRisky = (moduleKey, action) => action === 'delete' || action === 'approve' || moduleKey === 'users';
const RISK_TEXT = 'Hak berisiko: menghapus data, menyetujui dokumen, dan semua aksi pada Pengguna & hak akses (bisa memberi akses ke diri sendiri).';

/** Rights added and removed between two permission sets of one role. */
function diff(before, after) {
  const added = [];
  const removed = [];
  for (const m of MODULES) {
    for (const a of m.actions) {
      const was = before[m.key].includes(a);
      const now = after[m.key].includes(a);
      if (now && !was) added.push({ module: m, action: a });
      if (was && !now) removed.push({ module: m, action: a });
    }
  }
  return { added, removed };
}

/** Rights grouped per module: "Permintaan pembelian: Hapus, Setujui", with a warning mark on the risky ones. */
function RightsList({ items }) {
  const groups = MODULES.map((m) => ({ module: m, actions: items.filter((i) => i.module.key === m.key).map((i) => i.action) })).filter((g) => g.actions.length);
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
      {groups.map(({ module: m, actions }) => (
        <li key={m.key}>
          <span className="font-medium">{m.label}:</span>{' '}
          {actions.map((a, i) => (
            <span key={a}>
              {i > 0 && ', '}
              {actionLabel(a)}
              {isRisky(m.key, a) && <RiskMark />}
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** Warning mark of a risky right; screen readers hear "(berisiko)". */
function RiskMark({ className = '' }) {
  return (
    <span className={`inline-flex align-middle text-amber-700 dark:text-amber-400 ${className}`}>
      <TriangleAlertIcon className="ml-0.5 size-3.5" aria-hidden="true" />
      <span className="sr-only"> (berisiko)</span>
    </span>
  );
}

/** A link to another page. In your app use your router link with the same address; here a click only says where it goes. */
function Go({ to, what, children }) {
  return (
    <a
      href={to}
      className={`inline-flex items-center gap-1 ${LINK}`}
      onClick={(e) => {
        e.preventDefault();
        message.info(`Di aplikasi Anda, tautan ini membuka ${what}`);
      }}
    >
      {children}
    </a>
  );
}

/** Rough "time since" text for the last sign-in. */
function since(t) {
  if (!t) return 'Belum pernah';
  const h = Math.round((NOW - t) / 36e5);
  if (h < 1) return 'Baru saja';
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} hari lalu` : formatDateTime(t);
}

/** ---------- Users tab ---------- */
function UsersTab({ users, setUsers, role, setRole, rights }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState();
  const [inviting, setInviting] = useState(false);
  const [inviteDirty, setInviteDirty] = useState(false);
  const [inviteRole, setInviteRole] = useState('purchasing');
  const [changing, setChanging] = useState(null); // user whose role is being changed
  const [nextRole, setNextRole] = useState(null);
  const [inviteForm] = Form.useForm();
  const [roleForm] = Form.useForm();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => (!role || u.role === role) && (!status || u.status === status) && (!q || u.name.toLowerCase().includes(q) || u.email.includes(q)));
  }, [users, search, role, status]);

  const patch = (key, p) => setUsers((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));
  const toggle = (u) => {
    const off = u.status !== 'inactive';
    Modal.confirm({
      title: off ? `Nonaktifkan ${u.name}?` : `Aktifkan lagi ${u.name}?`,
      content: off ? 'Pengguna ini tidak bisa masuk lagi. Data dan riwayat yang dibuatnya tetap tersimpan.' : 'Pengguna ini bisa masuk lagi dengan peran sebelumnya.',
      okText: off ? 'Nonaktifkan' : 'Aktifkan',
      cancelText: 'Batal',
      okButtonDanger: off,
      onOk: () => {
        patch(u.key, { status: off ? 'inactive' : 'active' });
        message.success(off ? `${u.name} dinonaktifkan` : `${u.name} aktif lagi`);
      },
    });
  };

  const openRoleChange = (u) => {
    setNextRole(u.role);
    setChanging(u);
  };
  // what the person gains or loses with the role picked in the dialog
  const roleChange = changing && nextRole && nextRole !== changing.role ? diff(rights[changing.role], rights[nextRole]) : null;
  const riskyGain = roleChange ? roleChange.added.filter((i) => isRisky(i.module.key, i.action)) : [];
  const toAdmin = nextRole === 'admin' && changing?.role !== 'admin';

  const columns = [
    {
      title: 'Pengguna',
      dataIndex: 'name',
      width: 260,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name, u) => (
        <span className="flex items-center gap-2">
          <Avatar size="small" variant="gradient">
            {initialsOf(name)}
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate font-medium">
              {name}
              {name === COMMON_USER.name && <span className={`font-normal ${MUTED}`}> (Anda)</span>}
            </span>
            <span className={`block truncate text-xs ${MUTED}`}>{u.email}</span>
          </span>
        </span>
      ),
    },
    { title: 'Peran', dataIndex: 'role', width: 150, render: (r) => <Tag color={roleOf(r).color}>{roleOf(r).label}</Tag> },
    { title: 'Departemen', dataIndex: 'department', width: 120 },
    { title: 'Status', dataIndex: 'status', width: 110, render: (s) => <Tag variant="dot" color={USER_STATUSES[s].color}>{USER_STATUSES[s].label}</Tag> },
    { title: 'Terakhir masuk', dataIndex: 'lastLogin', width: 140, sorter: (a, b) => (a.lastLogin ?? 0) - (b.lastLogin ?? 0), render: (t) => <span className={t ? '' : MUTED}>{since(t)}</span> },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      render: (_, u) => {
        const self = u.name === COMMON_USER.name;
        return (
          <Dropdown
            trigger={['click']}
            placement="bottomRight"
            menu={{
              items: [
                { key: 'role', label: 'Ganti peran', icon: <UserCogIcon />, disabled: self, disabledReason: 'Anda tidak bisa mengubah peran sendiri' },
                { key: 'resend', label: 'Kirim ulang undangan', icon: <MailIcon />, disabled: u.status !== 'invited', disabledReason: 'Hanya untuk pengguna yang belum menerima undangan' },
                { type: 'divider' },
                u.status === 'inactive'
                  ? { key: 'toggle', label: 'Aktifkan lagi', icon: <PowerIcon /> }
                  : { key: 'toggle', label: 'Nonaktifkan', icon: <PowerIcon />, danger: true, disabled: self, disabledReason: 'Anda tidak bisa menonaktifkan akun sendiri' },
              ],
              onClick: ({ key }) => {
                if (key === 'role') openRoleChange(u);
                if (key === 'resend') message.success(`Undangan dikirim ulang ke ${u.email}`);
                if (key === 'toggle') toggle(u);
              },
            }}
          >
            <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${u.name}`} />
          </Dropdown>
        );
      },
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari nama atau email" aria-label="Cari nama atau email" className="w-full sm:w-64" />
        <Select value={role} onChange={setRole} allowClear placeholder="Semua peran" aria-label="Peran" options={roleOptions} className="w-full sm:w-48" />
        <Select value={status} onChange={setStatus} allowClear placeholder="Semua status" aria-label="Status" options={Object.entries(USER_STATUSES).map(([value, s]) => ({ label: s.label, value }))} className="w-full sm:w-40" />
        <Button
          type="primary"
          icon={<UserPlusIcon />}
          className="sm:ml-auto"
          onClick={() => {
            setInviteRole('purchasing');
            setInviteDirty(false);
            setInviting(true);
          }}
        >
          Undang pengguna
        </Button>
      </div>
      <Table
        className="mt-4"
        rowKey="key"
        dataSource={shown}
        columns={columns}
        pagination={{ pageSize: 8, showTotal: (t) => `${t} pengguna` }}
        scroll={{ x: 'max-content' }}
        size="middle"
        aria-label="Daftar pengguna"
        locale={{ emptyText: 'Tidak ada pengguna yang cocok' }}
      />

      <Modal open={inviting} dirty={inviteDirty} title="Undang pengguna baru" okText="Kirim undangan" cancelText="Batal" onOk={() => inviteForm.submit()} onCancel={() => setInviting(false)} destroyOnHidden>
        <Form
          form={inviteForm}
          layout="vertical"
          initialValues={{ role: 'purchasing' }}
          onValuesChange={(changed) => {
            setInviteDirty(true);
            if ('role' in changed) setInviteRole(changed.role);
          }}
          onFinish={(v) => {
            setUsers((list) => [{ key: `U-${String(list.length + 1).padStart(3, '0')}`, name: v.name.trim(), email: v.email.trim().toLowerCase(), role: v.role, department: v.department, status: 'invited', lastLogin: null }, ...list]);
            setInviting(false);
            message.success(`Undangan dikirim ke ${v.email}`);
          }}
        >
          <Form.Item
            name="email"
            label="Email kantor"
            rules={[
              { required: true, message: 'Email wajib diisi' },
              { type: 'email', message: 'Format email salah' },
              { validator: (_, v) => (v && users.some((u) => u.email === v.trim().toLowerCase()) ? Promise.reject(new Error('Email ini sudah terdaftar')) : Promise.resolve()) },
            ]}
          >
            <Input placeholder="nama@contoh.example" autoComplete="off" />
          </Form.Item>
          <Form.Item name="name" label="Nama lengkap" rules={[{ required: true, whitespace: true, message: 'Nama wajib diisi' }]}>
            <Input />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="role" label="Peran" rules={[{ required: true, message: 'Pilih peran' }]}>
              <Select options={roleOptions} />
            </Form.Item>
            <Form.Item name="department" label="Departemen" rules={[{ required: true, message: 'Pilih departemen' }]}>
              <Select options={DEPARTMENTS.map(option)} placeholder="Pilih departemen" />
            </Form.Item>
          </div>
          {roleOf(inviteRole) && (
            <Alert
              type={inviteRole === 'admin' ? 'warning' : 'info'}
              showIcon
              message={`${roleOf(inviteRole).label}: ${roleOf(inviteRole).description}`}
              description={inviteRole === 'admin' ? 'Peran ini bisa mengatur semua pengguna dan hak akses. Tautan undangan berlaku 7 hari.' : 'Tautan undangan berlaku 7 hari.'}
            />
          )}
        </Form>
      </Modal>

      <Modal
        open={!!changing}
        dirty={!!roleChange}
        title={`Ganti peran ${changing?.name ?? ''}`}
        okText={toAdmin ? 'Jadikan Administrator' : 'Simpan'}
        okButtonProps={{ danger: riskyGain.length > 0 }}
        cancelText="Batal"
        onOk={() => roleForm.submit()}
        onCancel={() => setChanging(null)}
        destroyOnHidden
      >
        {changing && (
          <Form
            form={roleForm}
            layout="vertical"
            initialValues={{ role: changing.role }}
            onValuesChange={(changed) => 'role' in changed && setNextRole(changed.role)}
            onFinish={(v) => {
              const u = changing;
              const before = u.role;
              setChanging(null);
              if (v.role === before) return;
              patch(u.key, { role: v.role });
              message.success({
                content: `${u.name} sekarang ${roleOf(v.role).label}`,
                action: {
                  label: 'Urungkan',
                  onClick: () => {
                    patch(u.key, { role: before });
                    message.info(`${u.name} kembali menjadi ${roleOf(before).label}`);
                  },
                },
              });
            }}
          >
            <Form.Item name="role" label="Peran baru" extra="Hak akses berubah saat pengguna membuka halaman berikutnya." rules={[{ required: true, message: 'Pilih peran' }]}>
              <Select options={roleOptions} />
            </Form.Item>
            {roleChange && (riskyGain.length > 0 || toAdmin) && (
              <Alert
                type="warning"
                showIcon
                message={toAdmin ? `${changing.name} akan bisa mengatur semua pengguna dan hak akses, termasuk menaikkan hak dirinya sendiri.` : `${changing.name} mendapat hak berisiko.`}
                description={
                  <>
                    <p>Hak yang didapat ({roleChange.added.length}):</p>
                    <RightsList items={roleChange.added} />
                  </>
                }
              />
            )}
            {roleChange && !riskyGain.length && !toAdmin && (
              <Alert
                type="info"
                showIcon
                message={`${roleChange.added.length} hak ditambah, ${roleChange.removed.length} hak dicabut.`}
                description={roleChange.added.length > 0 && <RightsList items={roleChange.added} />}
              />
            )}
          </Form>
        )}
      </Modal>
    </>
  );
}

/** One matrix cell: the checkbox label fills the whole cell, so the hover and click area is the cell. */
function CheckCell({ checked, indeterminate, disabled, onChange, label }) {
  return (
    <Checkbox
      className={`flex h-full min-h-11 w-full justify-center px-3 py-2 ${disabled ? '' : 'hover:bg-primary/[0.06] dark:hover:bg-primary/15'}`}
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
    />
  );
}

/** Who changed each role last (the audit log has the details). */
const FIRST_CHANGES = {
  admin: { by: 'Rizky Maulana', at: NOW - 41 * DAY },
  manager: { by: 'Hana Puspita', at: NOW - 12 * DAY - 3 * HOUR },
  purchasing: { by: 'Hana Puspita', at: NOW - 2 * DAY - 5 * HOUR },
  warehouse: { by: 'Rizky Maulana', at: NOW - 20 * DAY },
  finance: { by: 'Hana Puspita', at: NOW - 6 * DAY - 2 * HOUR },
  auditor: { by: 'Rizky Maulana', at: NOW - 60 * DAY },
};

/** ---------- Roles & permissions tab ---------- */
function RolesTab({ roleKey, onRoleChange, users, saved, draft, setDraft, changes: lastChanges, load, onRetryLoad, onSave, onShowMembers }) {
  // what a tick changed besides itself, said next to the unsaved count (also to screen readers)
  const [sideEffect, setSideEffect] = useState('');
  const setRoleKey = (key) => {
    setSideEffect('');
    onRoleChange(key);
  };
  const role = roleOf(roleKey);
  const perms = draft[roleKey];
  const locked = !!role.locked;
  const dirty = !same(perms, saved[roleKey]);
  const changes = MODULES.reduce((n, m) => n + ACTIONS.filter((a) => perms[m.key].includes(a.key) !== saved[roleKey][m.key].includes(a.key)).length, 0);
  const memberCount = (key) => users.filter((u) => u.role === key && u.status !== 'inactive').length;
  const last = lastChanges[roleKey];

  /** Set one action of one module, keeping "view" consistent with the rest. */
  const setAction = (list, mod, action, on) => {
    let next = on ? [...new Set([...list, action])] : list.filter((a) => a !== action);
    if (on && action !== 'view') next = [...new Set([...next, 'view'])];
    if (!on && action === 'view') next = [];
    return mod.actions.filter((a) => next.includes(a));
  };
  const update = (fn) => setDraft((d) => ({ ...d, [roleKey]: fn(d[roleKey]) }));
  const setCell = (mod, action, on) => {
    const before = perms[mod.key];
    const lost = before.filter((a) => a !== 'view');
    if (!on && action === 'view' && lost.length) setSideEffect(`${mod.label}: ${lost.map((a) => actionLabel(a).toLowerCase()).join(', ')} ikut dilepas, karena butuh hak lihat.`);
    else if (on && action !== 'view' && !before.includes('view')) setSideEffect(`${mod.label}: lihat ikut dicentang.`);
    else setSideEffect('');
    update((p) => ({ ...p, [mod.key]: setAction(p[mod.key], mod, action, on) }));
  };
  const setRow = (mod, on) => {
    setSideEffect('');
    update((p) => ({ ...p, [mod.key]: on ? [...mod.actions] : [] }));
  };
  const setColumn = (action, on) => {
    const others = MODULES.reduce((n, m) => n + perms[m.key].filter((a) => a !== 'view').length, 0);
    const added = MODULES.filter((m) => m.actions.includes(action) && !perms[m.key].includes('view')).length;
    if (!on && action === 'view' && others) setSideEffect(`${others} hak lain di semua modul ikut dilepas, karena butuh hak lihat.`);
    else if (on && action !== 'view' && added) setSideEffect(`Lihat ikut dicentang di ${added} modul.`);
    else setSideEffect('');
    update((p) => Object.fromEntries(MODULES.map((m) => [m.key, m.actions.includes(action) ? setAction(p[m.key], m, action, on) : p[m.key]])));
  };

  const columnState = (action) => {
    const mods = MODULES.filter((m) => m.actions.includes(action));
    const n = mods.filter((m) => perms[m.key].includes(action)).length;
    return { checked: n === mods.length, indeterminate: n > 0 && n < mods.length };
  };
  const ready = load === 'ready';

  const columns = [
    {
      title: 'Modul',
      dataIndex: 'label',
      width: 190,
      fixed: 'left',
      render: (v, m) => (
        <span className="font-medium">
          {v}
          {m.key === 'users' && <RiskMark />}
        </span>
      ),
    },
    ...ACTIONS.map((a) => {
      const s = columnState(a.key);
      const riskyColumn = a.key === 'delete' || a.key === 'approve';
      return {
        title: (
          <span className="flex flex-col items-center gap-1">
            <span className="inline-flex items-center">
              {a.label}
              {riskyColumn && <RiskMark />}
            </span>
            <Checkbox checked={s.checked} indeterminate={s.indeterminate} disabled={locked || !ready} onChange={(e) => setColumn(a.key, e.target.checked)} aria-label={`${a.label}: semua modul${riskyColumn ? ' (berisiko)' : ''}`} />
          </span>
        ),
        key: a.key,
        width: 82,
        align: 'center',
        onCell: () => ({ className: 'p-0' }),
        render: (_, m) =>
          m.actions.includes(a.key) ? (
            <CheckCell checked={perms[m.key].includes(a.key)} disabled={locked} onChange={(on) => setCell(m, a.key, on)} label={`${m.label}: ${a.label}${isRisky(m.key, a.key) ? ' (berisiko)' : ''}`} />
          ) : (
            <span className={`block ${MUTED}`} title="Tidak berlaku untuk modul ini">
              <span aria-hidden="true">–</span>
              <span className="sr-only">Tidak berlaku</span>
            </span>
          ),
      };
    }),
    {
      title: 'Semua',
      key: 'all',
      width: 78,
      align: 'center',
      onCell: () => ({ className: 'p-0' }),
      render: (_, m) => {
        const n = perms[m.key].length;
        return <CheckCell checked={n === m.actions.length} indeterminate={n > 0 && n < m.actions.length} disabled={locked} onChange={(on) => setRow(m, on)} label={`${m.label}: semua aksi`} />;
      },
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)]">
      {/* narrow screens: the roles as a Select, so the matrix keeps the width */}
      <Select
        className="w-full lg:hidden"
        aria-label="Peran"
        value={roleKey}
        onChange={setRoleKey}
        options={ROLES.map((r) => ({ value: r.key, label: `${r.label} · ${memberCount(r.key)} pengguna${!same(draft[r.key], saved[r.key]) ? ' · belum disimpan' : ''}${r.locked ? ' · terkunci' : ''}` }))}
      />
      <nav aria-label="Peran" className="hidden content-start gap-1 lg:grid">
        {ROLES.map((r) => {
          const unsaved = !same(draft[r.key], saved[r.key]);
          const active = r.key === roleKey;
          return (
            <button
              key={r.key}
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => setRoleKey(r.key)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${active ? 'border-primary/40 bg-primary/[0.07] dark:bg-primary/15' : 'border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'}`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-medium">
                  {r.label}
                  {r.locked && (
                    <>
                      <LockIcon className={`size-3.5 ${MUTED}`} aria-hidden="true" />
                      <span className="sr-only">(terkunci)</span>
                    </>
                  )}
                  {unsaved && (
                    <>
                      <span className="size-2 rounded-full bg-warning" title="Belum disimpan" aria-hidden="true" />
                      <span className="sr-only">(belum disimpan)</span>
                    </>
                  )}
                </span>
                <span className={`block text-xs ${MUTED}`}>{memberCount(r.key)} pengguna</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="min-w-0">
        <div className="mb-3">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheckIcon className="size-4" aria-hidden="true" />
            {role.label}
          </h2>
          <p className={`text-sm ${MUTED}`}>{role.description}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <button type="button" className={`cursor-pointer ${LINK}`} onClick={() => onShowMembers(roleKey)}>
              Lihat {memberCount(roleKey)} pengguna
            </button>
            {last && (
              <span className={MUTED}>
                Terakhir diubah oleh {last.by} pada {formatDateTime(last.at)}
              </span>
            )}
            <Go to={`/admin/riwayat-aktivitas?modul=hak-akses&peran=${roleKey}`} what={`riwayat aktivitas hak akses ${role.label}`}>
              <HistoryIcon className="size-3.5" aria-hidden="true" />
              Riwayat aktivitas
            </Go>
          </p>
        </div>
        {locked && <Alert className="mb-3" type="warning" showIcon message="Peran Administrator selalu punya semua akses dan tidak bisa diubah, agar selalu ada orang yang bisa mengatur pengguna." />}
        <Table
          rowKey="key"
          dataSource={ready ? MODULES : []}
          loading={load === 'loading'}
          error={load === 'error' ? 'Hak akses tidak bisa dimuat. Perubahan yang belum disimpan tetap ada.' : false}
          onRetry={onRetryLoad}
          columns={columns}
          pagination={false}
          bordered
          size="small"
          scroll={{ x: 'max-content' }}
          aria-label={`Hak akses ${role.label}`}
        />
        <p className={`mt-2 text-xs ${MUTED}`}>Mencentang buat, ubah, hapus, atau setujui ikut mencentang lihat. Menghapus centang lihat menghapus semua aksi modul itu. Strip berarti aksi itu tidak ada di modul tersebut.</p>
        <p className="mt-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-400">
          <TriangleAlertIcon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span>{RISK_TEXT}</span>
        </p>

        {!locked && (
          <div className="sticky bottom-0 z-10 -mx-1 mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white px-1 py-3 dark:border-line-dark dark:bg-surface-dark">
            <span role="status" className="mr-auto text-sm text-ink/75 dark:text-ink-dark/75">
              {dirty && sideEffect && <span className="block">{sideEffect}</span>}
              <span className="block">{dirty ? `${changes} perubahan belum disimpan` : ''}</span>
            </span>
            <Button disabled={!dirty} onClick={() => {
                setSideEffect('');
                setDraft((d) => ({ ...d, [roleKey]: clone(saved[roleKey]) }));
              }}
            >
              Buang perubahan
            </Button>
            <Button type="primary" disabled={!dirty || !ready} onClick={() => onSave(roleKey)}>
              Simpan
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Simulated server: answers after a short wait; `fail` makes this call fail. */
function useServer() {
  const timers = useRef(new Set());
  useEffect(() => {
    const set = timers.current;
    return () => {
      for (const t of set) clearTimeout(t);
      set.clear();
    };
  }, []);
  return (fail, ms = 700) =>
    new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        timers.current.delete(t);
        if (fail) reject(new Error('Server tidak menjawab'));
        else resolve();
      }, ms);
      timers.current.add(t);
    });
}

export default function Demo({ keadaan = 'normal' }) {
  const [users, setUsers] = useState(USERS);
  const [saved, setSaved] = useState(() => clone(PERMISSIONS));
  const [draft, setDraft] = useState(() => clone(PERMISSIONS));
  const [lastChanges, setLastChanges] = useState(FIRST_CHANGES);
  const [{ tab, peran: roleKey }, changeView] = useUrlState(VIEW, VALID);
  const setTab = (key) => changeView({ tab: key }, { push: true });
  const [roleFilter, setRoleFilter] = useState();
  const [load, setLoad] = useState(keadaan === 'memuat' ? 'loading' : keadaan === 'gagal memuat' ? 'error' : 'ready');
  const [saving, setSaving] = useState(null); // { keys, error, busy } of the save dialog
  const [leaving, setLeaving] = useState(null); // { error, busy } of the leave dialog
  const server = useServer();
  const failNext = useRef(keadaan === 'gagal simpan');
  const alive = useRef(true);
  const pageRef = useRef(null);
  const leaveTarget = useRef(null);
  const ids = useId();
  const stayId = `${ids}-stay`;
  const cancelId = `${ids}-cancel`;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // the state control of the docs page
  useEffect(() => {
    setLoad(keadaan === 'memuat' ? 'loading' : keadaan === 'gagal memuat' ? 'error' : 'ready');
    failNext.current = keadaan === 'gagal simpan';
  }, [keadaan]);

  const dirtyKeys = ROLES.filter((r) => !same(draft[r.key], saved[r.key])).map((r) => r.key);
  const dirty = dirtyKeys.length > 0;
  const memberCount = (key) => users.filter((u) => u.role === key && u.status !== 'inactive').length;

  const retryLoad = () => {
    setLoad('loading');
    server(false).then(() => alive.current && setLoad('ready'));
  };

  /** Sends the drafts of these roles; the first call fails when the docs control says so. */
  const persist = async (keys) => {
    const fail = failNext.current;
    failNext.current = false;
    await server(fail);
    if (!alive.current) return;
    const before = Object.fromEntries(keys.map((k) => [k, saved[k]]));
    const beforeChanges = Object.fromEntries(keys.map((k) => [k, lastChanges[k]]));
    const after = Object.fromEntries(keys.map((k) => [k, clone(draft[k])]));
    setSaved((s) => ({ ...s, ...after }));
    setLastChanges((c) => ({ ...c, ...Object.fromEntries(keys.map((k) => [k, { by: COMMON_USER.name, at: Date.now() }])) }));
    const names = keys.map((k) => roleOf(k).label).join(', ');
    const affected = keys.reduce((n, k) => n + memberCount(k), 0);
    message.success({
      content: `Hak akses ${names} disimpan · berlaku untuk ${affected} pengguna`,
      action: {
        label: 'Urungkan',
        onClick: () => {
          setSaved((s) => ({ ...s, ...before }));
          setDraft((d) => ({ ...d, ...clone(before) }));
          setLastChanges((c) => ({ ...c, ...beforeChanges }));
          message.info(`Hak akses ${names} dikembalikan`);
        },
      },
    });
  };

  const confirmSave = async () => {
    if (!saving || saving.busy) return;
    setSaving((s) => ({ ...s, busy: true, error: null }));
    try {
      await persist(saving.keys);
      if (alive.current) setSaving(null);
    } catch {
      if (alive.current) setSaving((s) => s && { ...s, busy: false, error: 'Gagal menyimpan: server tidak menjawab. Perubahan Anda masih ada; coba lagi.' });
    }
  };

  // leaving with unsaved changes asks first: the frame's menu, breadcrumb, brand and user menu, and closing the tab
  const onNavigate = (target, e) => {
    if (!dirty || target.current) return;
    e.preventDefault();
    leaveTarget.current = target;
    setLeaving({ error: null, busy: false });
  };
  useEffect(() => {
    if (!dirty) return undefined;
    const onUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  const goOn = () => {
    const target = leaveTarget.current;
    leaveTarget.current = null;
    target?.go();
  };
  const leave = async (choice) => {
    if (leaving?.busy) return;
    if (choice === 'stay') {
      leaveTarget.current = null;
      setLeaving(null);
      return;
    }
    if (choice === 'discard') {
      setDraft(clone(saved));
      setLeaving(null);
      goOn();
      return;
    }
    setLeaving({ busy: true, error: null });
    try {
      await persist(dirtyKeys);
      if (!alive.current) return;
      setLeaving(null);
      goOn();
    } catch {
      if (alive.current) setLeaving({ busy: false, error: 'Gagal menyimpan: server tidak menjawab. Perubahan Anda masih ada; coba lagi atau tetap di sini.' });
    }
  };

  const savingKey = saving?.keys[0];
  const savingDiff = savingKey ? diff(saved[savingKey], draft[savingKey]) : null;

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="users" title="Pengguna & hak akses" onNavigate={onNavigate} breadcrumb={[{ title: 'Administrasi' }, { title: 'Pengguna & hak akses' }]}>
        <div ref={pageRef}>
          <Card>
            <Tabs
              activeKey={tab}
              onChange={setTab}
              items={[
                {
                  key: 'pengguna',
                  label: (
                    <span className="flex items-center gap-2">
                      <UsersIcon className="size-4" aria-hidden="true" />
                      Pengguna
                    </span>
                  ),
                  children: <UsersTab users={users} setUsers={setUsers} role={roleFilter} setRole={setRoleFilter} rights={saved} />,
                },
                {
                  key: 'peran',
                  label: (
                    <span className="flex items-center gap-2">
                      <ShieldCheckIcon className="size-4" aria-hidden="true" />
                      Peran & hak akses
                      {dirty && <span className="sr-only">(belum disimpan)</span>}
                    </span>
                  ),
                  children: (
                    <RolesTab
                      roleKey={roleKey}
                      onRoleChange={(key) => changeView({ peran: key }, { push: true })}
                      users={users}
                      saved={saved}
                      draft={draft}
                      setDraft={setDraft}
                      changes={lastChanges}
                      load={load}
                      onRetryLoad={retryLoad}
                      onSave={(key) => setSaving({ keys: [key], busy: false, error: null })}
                      onShowMembers={(key) => {
                        setRoleFilter(key);
                        setTab('pengguna');
                      }}
                    />
                  ),
                },
              ]}
            />
          </Card>
        </div>

        <Modal
          open={!!saving}
          title={savingKey ? `Simpan hak akses ${roleOf(savingKey).label}?` : ''}
          initialFocus={() => document.getElementById(cancelId)}
          maskClosable={false}
          onCancel={() => !saving?.busy && setSaving(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button id={cancelId} disabled={saving?.busy} onClick={() => setSaving(null)}>
                Batal
              </Button>
              <Button type="primary" danger={!!savingDiff?.added.some((i) => isRisky(i.module.key, i.action))} loading={saving?.busy} onClick={confirmSave}>
                {saving?.error ? 'Coba lagi' : 'Simpan'}
              </Button>
            </div>
          }
        >
          {savingKey && savingDiff && (
            <div className="text-sm">
              <p className="font-medium">
                +{savingDiff.added.length} hak, −{savingDiff.removed.length} hak, berlaku untuk {memberCount(savingKey)} pengguna
              </p>
              {savingDiff.added.length > 0 && (
                <div className="mt-3">
                  <p>Ditambah:</p>
                  <RightsList items={savingDiff.added} />
                </div>
              )}
              {savingDiff.removed.length > 0 && (
                <div className="mt-3">
                  <p>Dicabut:</p>
                  <RightsList items={savingDiff.removed} />
                </div>
              )}
              {savingDiff.added.some((i) => isRisky(i.module.key, i.action)) && <Alert className="mt-3" type="warning" showIcon message="Ada hak berisiko yang ditambah. Pastikan semua anggota peran ini memang membutuhkannya." />}
              <p className={`mt-3 ${MUTED}`}>Hak baru berlaku saat pengguna membuka halaman berikutnya. Sesudah disimpan, Anda masih bisa mengurungkannya.</p>
              <div role="alert" className="mt-3 text-danger-strong empty:hidden dark:text-danger-light">
                {saving.error}
              </div>
            </div>
          )}
        </Modal>

        <Modal
          open={!!leaving}
          title="Simpan perubahan hak akses sebelum pindah?"
          initialFocus={() => document.getElementById(stayId)}
          maskClosable={false}
          onCancel={() => leave('stay')}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button id={stayId} disabled={leaving?.busy} onClick={() => leave('stay')}>
                Tetap di sini
              </Button>
              <Button danger disabled={leaving?.busy} onClick={() => leave('discard')}>
                Buang perubahan
              </Button>
              <Button type="primary" loading={leaving?.busy} onClick={() => leave('save')}>
                {leaving?.error ? 'Coba lagi' : 'Simpan'}
              </Button>
            </div>
          }
        >
          <div className="text-sm">
            <p>Ada perubahan yang belum disimpan pada:</p>
            <ul className="mt-1 list-disc pl-5">
              {dirtyKeys.map((k) => {
                const d = diff(saved[k], draft[k]);
                return (
                  <li key={k}>
                    {roleOf(k).label}: +{d.added.length} hak, −{d.removed.length} hak, berlaku untuk {memberCount(k)} pengguna
                  </li>
                );
              })}
            </ul>
            <div role="alert" className="mt-3 text-danger-strong empty:hidden dark:text-danger-light">
              {leaving?.error}
            </div>
          </div>
        </Modal>
      </CommonShell>
    </ConfigProvider>
  );
}
