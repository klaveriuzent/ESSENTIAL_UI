/**
 * title: Master barang
 * title.en: Item master
 * description: Halaman master data siap salin (contoh: barang): pencarian, filter kategori, dan pilihan status Aktif / Nonaktif / Semua dengan jumlahnya, lalu Table dengan status aktif, tanggal dan pengubah terakhir, ekspor Excel, menu aksi per baris, dan pilihan baris untuk menonaktifkan, mengaktifkan, atau mengekspor banyak barang sekaligus. Di layar sempit kolom Satuan, Stok min., dan Diubah disembunyikan dan kolom aksi tetap terlihat. Tambah dan ubah memakai Form di Drawer dengan validasi (kode wajib berformat BRG-1234 dan belum dipakai, nama tidak boleh dobel, harga lewat CurrencyInput); kode terkunci saat mengubah. Drawer tidak tertutup oleh klik di luar; bila isian sudah diubah, Batal, ×, dan Esc bertanya dulu ("Lanjut mengisi" / "Buang perubahan"). Selama menyimpan tombol menunggu; bila gagal Drawer tetap terbuka dengan pesan dan isian utuh (centang "Simulasi: server gagal" untuk mencobanya). Barang yang baru disimpan ditandai; bila tersembunyi oleh filter, pesannya memberi tombol "Lihat". Nonaktifkan dan aktifkan lagi meminta konfirmasi Modal.confirm, lalu fokus pindah ke baris tetangga bila baris itu hilang dari daftar. Tabel kosong membedakan "tidak ada yang cocok" (dengan Hapus filter) dari master yang masih kosong (dengan Tambah barang dan Impor Excel); keadaan kosong bisa dicoba dari bilah pratinjau. Impor dari Excel membuka ImportWizard di Modal: petakan kolom, perbaiki baris bermasalah (kode atau nama dobel atau sudah ada di master, kategori salah), lalu impor baris yang benar; menutup modal setelah file dipilih bertanya dulu. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: A ready-to-copy master data page (example: items): search, a category filter, and an Active / Inactive / All choice with counts, then a Table with the active status, the last change date and who made it, Excel export, an action menu per row, and row selection to deactivate, activate or export many items at once. On narrow screens the Unit, Min. stock and Changed columns are hidden and the action column stays in view. Add and edit use a Form in a Drawer with validation (the code is required, shaped BRG-1234 and not taken yet, names cannot repeat, the price goes through CurrencyInput); the code is locked when editing. A click outside does not close the Drawer; once a field was changed, Cancel, × and Esc ask first ("Keep editing" / "Discard changes"). While saving the button waits; when saving fails the Drawer stays open with a message and the input kept (tick "Simulate: server fails" to try it). A freshly saved item is highlighted; when the filters hide it, the message offers a "Show" button. Deactivating and activating again ask for a Modal.confirm, and focus moves to the next row when that row leaves the list. An empty table tells "nothing matches" (with Clear filters) apart from a master that is still empty (with Add item and Import Excel); the empty state can be tried from the preview bar. Import from Excel opens ImportWizard in a Modal: map the columns, fix rows with problems (a repeated code or name, or one already in the master, a wrong category), then import the correct rows; closing the modal after a file was chosen asks first. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * iframe: 860
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  CopyIcon,
  CurrencyInput,
  DownloadIcon,
  Drawer,
  Dropdown,
  EllipsisIcon,
  Empty,
  FileSpreadsheetIcon,
  Form,
  ImportWizard,
  Input,
  InputNumber,
  Modal,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  Radio,
  SearchIcon,
  Segmented,
  Select,
  Switch,
  Table,
  Tag,
  Trash2Icon,
  downloadBytes,
  idID,
  initialsOf,
  message,
  writeXlsx,
} from '@/components';
import { CommonShell, COMMON_USER } from '../templates-common-shared/_menu.jsx';
import { CATEGORIES, ITEMS, NOW, UNITS, formatDate, qty, rupiah } from '../templates-common-shared/_data.js';
import { useUrlState } from '../templates-shared/_url.js';

const option = (v) => ({ label: v, value: v });
const CODE_PATTERN = /^BRG-\d{4}$/;
const nextCode = (rows) => `BRG-${Math.max(1000, ...rows.map((r) => Number(r.code.slice(4)) || 0)) + 1}`;
const sameName = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
const STATUS_WORD = { active: 'aktif', inactive: 'nonaktif', all: '' };
const PAGE_SIZE = 10;
// the address keeps the filters: ?cari=kertas&kategori=ATK&status=semua
const STATUS_PARAM = { active: 'aktif', inactive: 'nonaktif', all: 'semua' };
const statusOf = (param) => Object.keys(STATUS_PARAM).find((k) => STATUS_PARAM[k] === param);
const VIEW = { cari: '', kategori: '', status: STATUS_PARAM.active };
const VALID = { kategori: (v) => CATEGORIES.includes(v), status: (v) => !!statusOf(v) };

/** The code field: letters turn into capitals while typing, so "brg-1027" is fine too. */
const CodeInput = ({ onChange, ...props }) => <Input {...props} onChange={(e) => onChange?.(e.target.value.toUpperCase())} />;

/** Whether an item passes the search, the category and the status choice. */
const matches = (r, { q, category, status }) =>
  (!category || r.category === category) && (!q || r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)) && (status === 'all' || r.active === (status === 'active'));

/** A sample file to try the import with: a title row, other header names, and a few rows with problems. */
function sampleRows() {
  return [
    ['Daftar barang baru — tim pengadaan, Desember 2026'],
    [],
    ['Kode Barang', 'Nama', 'Kategori', 'Satuan', 'Harga (Rp)', 'Min. stok'],
    ['BRG-1101', 'Amplop cokelat folio', 'ATK', 'Box', 45000, 10],
    ['BRG-1102', 'Gunting kertas', 'ATK', 'Pcs', 15500, 20],
    ['BRG-1103', 'Masker kain', 'Alat keselamatan', 'Box', 60000, 15],
    ['BRG-1101', 'Amplop putih', 'ATK', 'Box', 38000, 10],
    ['BRG-1001', 'Kertas HVS A4 70 g', 'ATK', 'Rim', 48000, 50],
    ['BRG-1104', 'Obeng set', 'Perkakas', 'Set', 120000, 5],
    ['BRG-1105', 'Kabel data USB-C', 'Elektronik', 'Pcs', 'tiga puluh ribu', 10],
    ['BRG-1106', 'Helm keselamatan', 'Alat keselamatan', 'Pcs', 95000, 10],
  ];
}

/** Rows of an .xlsx file with the given items (export of the selected rows). */
const sheetOf = (list) => [
  ['Kode', 'Nama barang', 'Kategori', 'Satuan', 'Harga standar', 'Stok min.', 'Status'],
  ...list.map((r) => [r.code, r.name, r.category, r.unit, r.price, r.minStock, r.active ? 'Aktif' : 'Nonaktif']),
];

/**
 * Add / edit form in a Drawer. The code stays locked when editing. A click outside does not close it; after a
 * change, Cancel, × and Esc ask first. onSave returns a Promise: the button waits, and a rejection keeps the Drawer
 * open with the message and the input.
 */
function ItemDrawer({ editing, rows, onClose, onSave }) {
  const [form] = Form.useForm();
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const asking = useRef(false);
  const alive = useRef(true);
  // keeps the title while the Drawer slides out
  const last = useRef(editing);
  if (editing) last.current = editing;
  const isNew = last.current?.mode === 'add';
  const item = last.current?.item;
  const others = rows.filter((r) => r.code !== item?.code);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // every opening starts clean
  useEffect(() => {
    setDirty(false);
    setSaveError('');
  }, [editing]);

  const requestClose = () => {
    if (saving || asking.current) return;
    if (!dirty) {
      onClose();
      return;
    }
    asking.current = true;
    Modal.confirm({
      title: 'Buang perubahan?',
      content: isNew ? 'Barang ini belum disimpan. Isian Anda akan hilang.' : `Perubahan pada ${item?.code ?? 'barang ini'} belum disimpan dan akan hilang.`,
      // Cancel comes first and has the focus: the safe choice, also on Esc
      cancelText: 'Lanjut mengisi',
      okText: 'Buang perubahan',
      okButtonDanger: true,
      onOk: onClose,
      afterClose: () => {
        asking.current = false;
      },
    });
  };

  const finish = async (values) => {
    setSaving(true);
    setSaveError('');
    try {
      await onSave({ ...item, ...values, name: values.name.trim() }, isNew);
    } catch (err) {
      if (alive.current) setSaveError(err?.message || 'Barang belum tersimpan.');
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  return (
    <Drawer
      open={!!editing}
      onClose={requestClose}
      maskClosable={false}
      title={isNew ? 'Tambah barang' : `Ubah ${item?.code ?? ''}`}
      width={460}
      destroyOnHidden
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={requestClose} disabled={saving}>
            Batal
          </Button>
          <Button type="primary" loading={saving} onClick={() => form.submit()}>
            {isNew ? 'Simpan barang' : 'Simpan perubahan'}
          </Button>
        </div>
      }
    >
      {editing && (
        <Form
          form={form}
          layout="vertical"
          initialValues={item ?? { code: nextCode(rows), unit: 'Pcs', minStock: 0, active: true }}
          onValuesChange={() => setDirty(true)}
          onFinish={finish}
        >
          {saveError && <Alert type="error" showIcon className="mb-4" message="Barang belum tersimpan" description={`${saveError} Isian Anda masih di sini; coba simpan lagi.`} />}
          <Form.Item
            name="code"
            label="Kode barang"
            extra={isNew ? 'Format BRG-1234. Kode tidak bisa diubah setelah disimpan.' : 'Kode tidak bisa diubah setelah disimpan.'}
            rules={[
              { required: true, message: 'Kode wajib diisi' },
              { pattern: CODE_PATTERN, message: 'Gunakan format BRG-1234' },
              {
                validator: (_, v) => {
                  const owner = isNew && rows.find((r) => r.code === v);
                  return owner ? Promise.reject(new Error(`Kode ini sudah dipakai ${owner.name}. Kode berikutnya yang kosong: ${nextCode(rows)}`)) : Promise.resolve();
                },
              },
            ]}
          >
            <CodeInput disabled={!isNew} maxLength={8} />
          </Form.Item>
          <Form.Item
            name="name"
            label="Nama barang"
            rules={[
              { required: true, whitespace: true, message: 'Nama wajib diisi' },
              { min: 3, message: 'Minimal 3 huruf' },
              { validator: (_, v) => (v && others.some((r) => sameName(r.name, v)) ? Promise.reject(new Error('Nama ini sudah ada di master')) : Promise.resolve()) },
            ]}
          >
            <Input maxLength={80} placeholder="mis. Kertas HVS A4 80 g" />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="category" label="Kategori" rules={[{ required: true, message: 'Pilih kategori' }]}>
              <Select options={CATEGORIES.map(option)} placeholder="Pilih kategori" />
            </Form.Item>
            <Form.Item name="unit" label="Satuan" rules={[{ required: true, message: 'Pilih satuan' }]}>
              <Select options={UNITS.map(option)} />
            </Form.Item>
            <Form.Item name="price" label="Harga standar" rules={[{ required: true, message: 'Isi harga standar' }, { type: 'number', min: 1, message: 'Harga harus lebih dari 0' }]}>
              <CurrencyInput min={0} placeholder="0" />
            </Form.Item>
            <Form.Item name="minStock" label="Stok minimum" rules={[{ required: true, message: 'Isi stok minimum' }]}>
              <InputNumber min={0} max={100000} className="w-full" />
            </Form.Item>
          </div>
          <Form.Item name="description" label="Keterangan">
            <Input.TextArea rows={3} maxLength={200} showCount placeholder="mis. ukuran, warna, atau bahan" />
          </Form.Item>
          <Form.Item name="active" label="Status" valuePropName="checked" extra="Barang nonaktif tidak bisa dipilih di permintaan (PR) dan pesanan pembelian (PO) baru, tetapi tetap ada di dokumen lama.">
            <Switch checkedChildren="Aktif" unCheckedChildren="Nonaktif" />
          </Form.Item>
        </Form>
      )}
    </Drawer>
  );
}

export default function Demo() {
  const [rows, setRows] = useState(ITEMS);
  const [view, changeView] = useUrlState(VIEW, VALID);
  const search = view.cari;
  const category = view.kategori || undefined;
  const status = statusOf(view.status);
  const setSearch = (v) => changeView({ cari: v });
  const setCategory = (v) => changeView({ kategori: v });
  const setStatus = (v) => changeView({ status: STATUS_PARAM[v] });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [editing, setEditing] = useState(null); // { mode: 'add' | 'edit', item? }
  const [importing, setImporting] = useState(false);
  // a file was chosen in the import and not imported yet: closing the modal asks first
  const [importDirty, setImportDirty] = useState(false);
  const [failSave, setFailSave] = useState(false);
  const [flash, setFlash] = useState(null); // code of the row just saved, highlighted for a moment
  const stash = useRef(null);
  const tableRef = useRef(null);
  const alive = useRef(true);
  const timers = useRef(new Set());
  const searchId = useId();
  const previewId = useId();

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);
  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);

  /** Runs fn after the current overlay has closed and handed focus back. */
  const later = (fn, ms = 0) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      if (alive.current) fn();
    }, ms);
    timers.current.add(t);
  };
  const searchEl = () => document.getElementById(searchId);
  const codeButton = (code) => tableRef.current?.querySelector(`[data-code="${code}"]`);
  const actionButton = (code) => tableRef.current?.querySelector(`[aria-label="Aksi untuk ${code}"]`);

  const q = search.trim().toLowerCase();
  const filters = { q, category, status };
  const matching = useMemo(() => rows.filter((r) => matches(r, { q, category, status: 'all' })), [rows, q, category]);
  const shown = status === 'all' ? matching : matching.filter((r) => r.active === (status === 'active'));
  const count = (s) => (s === 'all' ? matching.length : matching.filter((r) => r.active === (s === 'active')).length);
  const filtering = !!q || !!category || status !== 'all';

  // selected rows the filters now hide leave the selection, so bulk actions only touch what is on screen
  useEffect(() => {
    setSelected((keys) => {
      const keep = keys.filter((k) => shown.some((r) => r.code === k));
      return keep.length === keys.length ? keys : keep;
    });
  }, [shown]);
  const picked = shown.filter((r) => selected.includes(r.code));

  const changeSearch = (v) => {
    setSearch(v);
    setPage(1);
  };
  const changeCategory = (v) => {
    setCategory(v);
    setPage(1);
  };
  const changeStatus = (v) => {
    setStatus(v);
    setPage(1);
  };
  const clearFilters = () => {
    setSearch('');
    setCategory(undefined);
    // the status choice alone may still leave nothing: then show every item
    if (!rows.some((r) => matches(r, { q: '', category: undefined, status }))) setStatus('all');
    setPage(1);
    later(() => searchEl()?.focus());
  };

  /** Shows one item whatever the filters were: its code in the search, its status picked, then focus on it. */
  const showItem = (item) => {
    setSearch(item.code);
    setCategory(undefined);
    setStatus(item.active ? 'active' : 'inactive');
    setPage(1);
    setFlash(item.code);
    later(() => codeButton(item.code)?.focus(), 50);
  };

  const save = async (item, isNew) => {
    // e.g. POST to the server; a short wait stands in for it
    await new Promise((r) => setTimeout(r, 600));
    if (!alive.current) return;
    if (failSave) throw new Error('Server tidak menjawab.');
    const stamped = { ...item, key: item.code, updatedAt: NOW, updatedBy: COMMON_USER.name };
    setRows((list) => (isNew ? [stamped, ...list] : list.map((r) => (r.code === item.code ? stamped : r))));
    setEditing(null);
    setFlash(item.code);
    const done = isNew ? `${item.code} ditambahkan` : `${item.code} disimpan`;
    if (matches(stamped, filters)) {
      if (isNew) setPage(1);
      message.success(done);
      later(() => codeButton(item.code)?.focus(), 50);
    } else {
      message.success({ content: `${done}, tetapi tersembunyi oleh filter`, action: { label: 'Lihat', onClick: () => showItem(stamped) } });
      later(() => searchEl()?.focus(), 50);
    }
  };

  /** Sets the active state of some items. */
  const setActive = (codes, active) =>
    setRows((list) => list.map((x) => (codes.includes(x.code) ? { ...x, active, updatedAt: NOW, updatedBy: COMMON_USER.name } : x)));

  /** A message with Undo that puts these items back as they were (and leaves later changes to other items alone). */
  const sayWithUndo = (content, before, undone) =>
    message.success({
      content,
      action: {
        label: 'Urungkan',
        onClick: () => {
          const old = new Map(before.map((r) => [r.code, r]));
          setRows((list) => list.map((r) => old.get(r.code) ?? r));
          message.info(undone);
        },
      },
    });

  /** Only for an item no document uses, e.g. one entered by mistake. */
  const remove = (r) => {
    Modal.confirm({
      title: `Hapus ${r.name}?`,
      content: `${r.code} belum dipakai di dokumen mana pun, jadi aman dihapus.`,
      okText: 'Hapus',
      cancelText: 'Batal',
      okButtonDanger: true,
      onOk: () => {
        const at = rows.findIndex((x) => x.code === r.code);
        setRows((list) => list.filter((x) => x.code !== r.code));
        message.success({
          content: `${r.code} dihapus`,
          action: {
            label: 'Urungkan',
            onClick: () => {
              setRows((list) => (list.some((x) => x.code === r.code) ? list : [...list.slice(0, at), r, ...list.slice(at)]));
              message.info(`${r.code} dikembalikan`);
            },
          },
        });
      },
      afterClose: () => later(() => searchEl()?.focus()),
    });
  };

  const toggleActive = (r) => {
    const deactivate = r.active;
    // where focus goes afterwards: the same row when it stays in the list, else the next (or previous) row, else the search
    let focusCode = null;
    Modal.confirm({
      title: deactivate ? `Nonaktifkan ${r.name}?` : `Aktifkan lagi ${r.name}?`,
      content: deactivate
        ? 'Barang ini tidak bisa dipilih lagi di permintaan (PR) dan pesanan pembelian (PO) baru. Dokumen lama yang memakainya tidak berubah, dan Anda bisa mengaktifkannya lagi kapan saja.'
        : 'Barang ini bisa dipilih lagi di permintaan (PR) dan pesanan pembelian (PO) baru.',
      okText: deactivate ? 'Nonaktifkan' : 'Aktifkan',
      cancelText: 'Batal',
      okButtonDanger: deactivate,
      onOk: () => {
        if (status === 'all') focusCode = r.code;
        else {
          const tr = codeButton(r.code)?.closest('tr');
          const near = tr?.nextElementSibling?.querySelector('[data-code]') ?? tr?.previousElementSibling?.querySelector('[data-code]');
          focusCode = near?.getAttribute('data-code') ?? null;
        }
        setActive([r.code], !deactivate);
        sayWithUndo(deactivate ? `${r.code} dinonaktifkan` : `${r.code} aktif lagi`, [r], `${r.code} ${deactivate ? 'aktif lagi' : 'kembali nonaktif'}`);
      },
      afterClose: () => later(() => (focusCode ? actionButton(focusCode) : searchEl())?.focus()),
    });
  };

  const importFields = [
    {
      key: 'code',
      title: 'Kode barang',
      required: true,
      unique: true,
      width: 110,
      synonyms: ['kode', 'kode barang', 'item code', 'sku'],
      validate: (v) => (!CODE_PATTERN.test(v) ? 'Format BRG-1234' : rows.some((r) => r.code === v) ? 'Kode sudah ada di master' : null),
    },
    {
      key: 'name',
      title: 'Nama barang',
      required: true,
      unique: true,
      width: 200,
      synonyms: ['nama', 'item name', 'deskripsi'],
      // the same rule as the form: a name already in the master is refused
      validate: (v) => (rows.some((r) => sameName(r.name, v)) ? 'Nama sudah ada di master' : null),
    },
    { key: 'category', title: 'Kategori', type: 'select', required: true, width: 150, options: CATEGORIES, synonyms: ['category', 'jenis'] },
    { key: 'unit', title: 'Satuan', type: 'select', required: true, width: 90, options: UNITS, synonyms: ['unit', 'uom'] },
    { key: 'price', title: 'Harga standar', type: 'currency', required: true, min: 1, width: 140, synonyms: ['harga', 'harga (rp)', 'price'] },
    { key: 'minStock', title: 'Stok minimum', type: 'number', min: 0, width: 110, synonyms: ['min. stok', 'min stok', 'minimum'] },
  ];

  const columns = [
    {
      title: 'Kode',
      dataIndex: 'code',
      width: 110,
      sorter: (a, b) => a.code.localeCompare(b.code),
      render: (v, r) => (
        <button
          type="button"
          data-code={v}
          onClick={() => setEditing({ mode: 'edit', item: r })}
          className="cursor-pointer font-medium text-primary hover:underline focus-visible:underline dark:text-primary-light"
          aria-label={`Ubah ${v} ${r.name}`}
        >
          {v}
        </button>
      ),
    },
    {
      title: 'Nama barang',
      dataIndex: 'name',
      width: 230,
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (v, r) => (
        <span className="block min-w-0">
          <span className="block truncate">{v}</span>
          <span className="block text-xs text-ink/65 dark:text-ink-dark/65">{r.category}</span>
        </span>
      ),
    },
    { title: 'Satuan', dataIndex: 'unit', width: 80, responsive: ['sm'] },
    { title: 'Harga standar', dataIndex: 'price', align: 'right', width: 140, sorter: (a, b) => a.price - b.price, render: (v) => <span className="tabular-nums">{rupiah(v)}</span> },
    { title: 'Stok min.', dataIndex: 'minStock', align: 'right', width: 90, render: qty, responsive: ['sm'] },
    {
      title: 'Status',
      dataIndex: 'active',
      width: 100,
      render: (v) => (
        <Tag variant="dot" color={v ? 'success' : 'default'}>
          {v ? 'Aktif' : 'Nonaktif'}
        </Tag>
      ),
    },
    {
      title: 'Diubah',
      dataIndex: 'updatedAt',
      width: 170,
      responsive: ['md'],
      sorter: (a, b) => a.updatedAt - b.updatedAt,
      render: (v, r) => (
        <span className="flex items-center gap-2">
          <Avatar size={24} variant="gradient">
            {initialsOf(r.updatedBy)}
          </Avatar>
          <span className="min-w-0">
            <span className="block tabular-nums">{formatDate(v)}</span>
            <span className="block truncate text-xs text-ink/65 dark:text-ink-dark/65">{r.updatedBy}</span>
          </span>
        </span>
      ),
    },
    {
      title: <span className="sr-only">Aksi</span>,
      key: 'actions',
      width: 56,
      align: 'center',
      fixed: 'right',
      render: (_, r) => (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'edit', label: 'Ubah', icon: <PencilIcon /> },
              { key: 'copy', label: 'Duplikat jadi barang baru', icon: <CopyIcon /> },
              { type: 'divider' },
              r.active ? { key: 'toggle', label: 'Nonaktifkan', icon: <PowerIcon />, danger: true } : { key: 'toggle', label: 'Aktifkan lagi', icon: <PowerIcon /> },
              { key: 'delete', label: 'Hapus', icon: <Trash2Icon />, danger: true, disabled: r.used, disabledReason: 'Sudah dipakai di dokumen, hanya bisa dinonaktifkan' },
            ],
            onClick: ({ key }) => {
              if (key === 'edit') setEditing({ mode: 'edit', item: r });
              if (key === 'copy') setEditing({ mode: 'add', item: { ...r, code: nextCode(rows), name: `${r.name} (salinan)`, active: true, used: false } });
              if (key === 'toggle') toggleActive(r);
              if (key === 'delete') remove(r);
            },
          }}
        >
          <Button type="text" size="small" icon={<EllipsisIcon />} aria-label={`Aksi untuk ${r.code}`} />
        </Dropdown>
      ),
    },
  ];

  const pickedActive = picked.filter((r) => r.active);
  const pickedInactive = picked.filter((r) => !r.active);
  const bulk = (list, active) => {
    setActive(
      list.map((r) => r.code),
      active
    );
    setSelected([]);
    sayWithUndo(active ? `${list.length} barang aktif lagi` : `${list.length} barang dinonaktifkan`, list, `${list.length} barang ${active ? 'kembali nonaktif' : 'aktif lagi'}`);
  };
  const bulkActions = [
    {
      key: 'export',
      label: `Ekspor (${picked.length})`,
      icon: <DownloadIcon />,
      onClick: async () => {
        downloadBytes(await writeXlsx([{ name: 'Barang', rows: sheetOf(picked) }]), 'master-barang-terpilih.xlsx');
        if (alive.current) message.success(`${picked.length} barang diekspor`);
      },
    },
    { key: 'activate', label: `Aktifkan lagi (${pickedInactive.length})`, icon: <PowerIcon />, disabled: !pickedInactive.length, onClick: () => bulk(pickedInactive, true) },
    {
      key: 'deactivate',
      label: `Nonaktifkan (${pickedActive.length})`,
      icon: <PowerIcon />,
      danger: true,
      disabled: !pickedActive.length,
      confirm: {
        title: `Nonaktifkan ${pickedActive.length} barang?`,
        description: 'Barang ini tidak bisa dipilih lagi di permintaan (PR) dan pesanan pembelian (PO) baru. Dokumen lama tidak berubah.',
        okText: 'Nonaktifkan',
      },
      onClick: () => bulk(pickedActive, false),
    },
  ];

  const [exporting, setExporting] = useState(false);
  const exportShown = async () => {
    setExporting(true);
    try {
      downloadBytes(await writeXlsx([{ name: 'Barang', rows: sheetOf(shown) }]), 'master-barang.xlsx');
      message.success(`${shown.length} barang diekspor`);
    } catch {
      message.error('File gagal dibuat. Coba lagi.');
    } finally {
      if (alive.current) setExporting(false);
    }
  };
  const openAdd = () => setEditing({ mode: 'add' });
  const openImport = () => setImporting(true);
  const closeImport = () => {
    setImporting(false);
    setImportDirty(false);
  };

  // the master is empty, or the filters leave nothing: two different ways out
  const emptyState =
    shown.length > 0 ? null : rows.length === 0 ? (
      <Empty description="Belum ada barang. Tambahkan barang pertama, atau impor daftar barang dari Excel.">
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="primary" icon={<PlusIcon />} onClick={openAdd}>
            Tambah barang
          </Button>
          <Button icon={<FileSpreadsheetIcon />} onClick={openImport}>
            Impor Excel
          </Button>
        </div>
      </Empty>
    ) : (
      <Empty
        description={
          q
            ? `Tidak ada barang${STATUS_WORD[status] ? ` ${STATUS_WORD[status]}` : ''}${category ? ` di kategori ${category}` : ''} untuk «${search.trim()}»`
            : `Tidak ada barang${STATUS_WORD[status] ? ` ${STATUS_WORD[status]}` : ''}${category ? ` di kategori ${category}` : ''}`
        }
      >
        {filtering && <Button onClick={clearFilters}>Hapus filter</Button>}
      </Empty>
    );

  const previewMaster = (v) => {
    if (v === 'empty') {
      stash.current = rows;
      setRows([]);
    } else setRows((cur) => (cur.length ? cur : (stash.current ?? ITEMS)));
    setSelected([]);
    setPage(1);
  };

  return (
    <ConfigProvider locale={idID}>
      <CommonShell active="master-items" title="Master barang" breadcrumb={[{ title: 'Master data' }, { title: 'Barang' }]}>
        {/* Preview only: remove this bar in your app */}
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm dark:border-white/20">
          <span className="text-ink/65 dark:text-ink-dark/65">Pratinjau</span>
          <span className="flex items-center gap-2">
            <span id={`${previewId}-state`}>Keadaan</span>
            <Segmented
              size="small"
              aria-labelledby={`${previewId}-state`}
              options={[
                { label: 'Berisi data', value: 'data' },
                { label: 'Master kosong', value: 'empty' },
              ]}
              value={rows.length ? 'data' : 'empty'}
              onChange={previewMaster}
            />
          </span>
          <Checkbox checked={failSave} onChange={(e) => setFailSave(e.target.checked)}>
            Simulasi: server gagal saat simpan
          </Checkbox>
        </div>

        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              id={searchId}
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              prefix={<SearchIcon />}
              allowClear
              placeholder="Cari kode atau nama barang"
              aria-label="Cari kode atau nama barang"
              className="w-full sm:w-64"
            />
            <Select value={category} onChange={changeCategory} allowClear placeholder="Semua kategori" aria-label="Kategori" options={CATEGORIES.map(option)} className="w-full sm:w-52" />
            <Radio.Group
              optionType="button"
              value={status}
              onChange={(e) => changeStatus(e.target.value)}
              aria-label="Status barang"
              options={[
                { label: `Aktif (${count('active')})`, value: 'active' },
                { label: `Nonaktif (${count('inactive')})`, value: 'inactive' },
                { label: `Semua (${count('all')})`, value: 'all' },
              ]}
            />
            <span className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
              <Button icon={<FileSpreadsheetIcon />} onClick={openImport}>
                Impor Excel
              </Button>
              <Button icon={<DownloadIcon />} loading={exporting} disabled={!shown.length} disabledReason="Tidak ada barang untuk diekspor" onClick={exportShown}>
                Ekspor Excel
              </Button>
              <Button type="primary" icon={<PlusIcon />} onClick={openAdd}>
                Tambah barang
              </Button>
            </span>
          </div>

          {emptyState ? (
            <div className="mt-4 py-8" role="status">
              {emptyState}
            </div>
          ) : (
            <div ref={tableRef}>
              <Table
                className="mt-4"
                rowKey="code"
                dataSource={shown}
                columns={columns}
                pagination={{ pageSize: PAGE_SIZE, current: page, onChange: setPage, showTotal: (t) => `${t} barang` }}
                rowSelection={{ selectedRowKeys: selected, onChange: setSelected, getRowLabel: (r) => `${r.code} ${r.name}`, actions: bulkActions }}
                rowClassName={(r) => (r.code === flash ? 'bg-primary/10 dark:bg-primary/20' : '')}
                scroll={{ x: 'max-content' }}
                size="middle"
                aria-label="Daftar barang"
              />
            </div>
          )}
        </Card>

        <ItemDrawer editing={editing} rows={rows} onClose={() => setEditing(null)} onSave={save} />

        <Modal
          open={importing}
          title="Impor barang dari Excel"
          width={960}
          footer={null}
          dirty={importDirty}
          locale={{ discardTitle: 'Buang impor ini?', discardContent: 'Pencocokan kolom dan sel yang sudah Anda perbaiki akan hilang.', discardOk: 'Buang', discardCancel: 'Lanjut mengimpor' }}
          onCancel={closeImport}
          destroyOnHidden
        >
          {/* a chosen or dropped file starts work that closing the modal would throw away */}
          <div
            onChangeCapture={(e) => {
              if (e.target instanceof HTMLInputElement && e.target.type === 'file' && e.target.files?.length) setImportDirty(true);
            }}
            onDropCapture={(e) => {
              if (e.dataTransfer?.files?.length) setImportDirty(true);
            }}
          >
            <ImportWizard
              fields={importFields}
              templateRows={[{ code: 'BRG-2001', name: 'Contoh nama barang', category: 'ATK', unit: 'Pcs', price: 25000, minStock: 10 }]}
              templateName="template-master-barang"
              gridHeight={300}
              onImport={async (list) => {
                // e.g. POST to the server; a short wait stands in for it
                await new Promise((r) => setTimeout(r, 600));
                if (!alive.current) return;
                const added = list.map((r) => ({ ...r, key: r.code, minStock: r.minStock ?? 0, description: '', active: true, updatedAt: NOW, updatedBy: COMMON_USER.name }));
                setRows((current) => [...added, ...current]);
                setImportDirty(false);
                setPage(1);
                message.success(`${added.length} barang diimpor`);
              }}
              resultExtra={
                <Button type="primary" onClick={closeImport}>
                  Lihat daftar barang
                </Button>
              }
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">
            Belum punya file? Coba dengan contoh berisi beberapa baris bermasalah:
            <Button size="small" icon={<DownloadIcon />} onClick={async () => downloadBytes(await writeXlsx([{ name: 'Barang', rows: sampleRows() }]), 'contoh-barang.xlsx')}>
              contoh-barang.xlsx
            </Button>
          </div>
        </Modal>
      </CommonShell>
    </ConfigProvider>
  );
}
