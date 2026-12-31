// Sample pages for the "Full page" Admin Shell demo: each menu item opens a page built from a
// different mix of components, so the shell can be seen with real content.
import { useMemo, useState } from 'react';
import {
  Alert,
  ApprovalFlow,
  Avatar,
  Bar,
  Building2Icon,
  Button,
  Card,
  CircleCheckIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  Col,
  Column,
  CommentThread,
  DatePicker,
  Descriptions,
  Drawer,
  FileCheck2Icon,
  FilterBar,
  FlowDiagram,
  Form,
  GitBranchIcon,
  HourglassIcon,
  Input,
  InputNumber,
  Line,
  LineItems,
  Modal,
  Pie,
  PlusIcon,
  Popconfirm,
  Progress,
  Radio,
  Row,
  Select,
  SendIcon,
  Skeleton,
  SlaBadge,
  Statistic,
  Steps,
  Switch,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tiny,
  TruckIcon,
  UserCheckIcon,
  UsersIcon,
  applyFilters,
  initialsOf,
  message,
} from '@/components';
import { poValue, requestsByDept, requestsByStatus, rupiah, spendByVendor, weeklyLate, weeklyRequests } from '../column/_data.js';
import { formatDate, formatRupiah, orders } from '../table/_data.js';

const STATUS_COLORS = { Approved: 'success', Pending: 'warning', Rejected: 'error', Draft: 'default' };
const STATUS_LABELS = { Approved: 'Disetujui', Pending: 'Menunggu', Rejected: 'Ditolak', Draft: 'Draf' };
const statusTag = (status) => <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>;
const VENDORS = ['PT Alfa Jaya', 'CV Echo Bersama', 'PT Bravo Teknik', 'PT Delta Supply', 'CV Mike Mandiri', 'PT Kilo Indah'];

/** Dashboard: Statistic tiles, charts, and the latest orders. */
function Dashboard() {
  return (
    <Row gutter={[16, 16]}>
      {[
        ['Permintaan pembelian', 150, <ClipboardListIcon className="text-primary dark:text-primary-light" />, undefined, weeklyRequests],
        ['PO selesai', 53, <CircleCheckIcon className="text-success dark:text-success-light" />, '%'],
        ['Vendor aktif', 44, <TruckIcon className="text-warning" />],
        ['Menunggu persetujuan', 12, <HourglassIcon className="text-danger dark:text-danger-light" />, undefined, weeklyLate],
      ].map(([title, value, icon, suffix, trend]) => (
        <Col key={title} xs={12} lg={6}>
          <Card className="h-full">
            <Statistic title={title} value={value} prefix={icon} suffix={suffix} />
            {trend && <Tiny.Area data={trend} height={32} className="mt-2" aria-label={`${title}, 12 minggu terakhir`} />}
          </Card>
        </Col>
      ))}
      <Col xs={24} lg={16}>
        <Card title="Permintaan per departemen" tools={['collapse', 'maximize']}>
          <Column data={requestsByDept} xField="month" yField="requests" colorField="dept" stack height={240} aria-label="Permintaan per departemen" />
        </Card>
      </Col>
      <Col xs={24} lg={8}>
        <Card title="Status bulan ini" tools={['collapse', 'maximize']}>
          <Pie data={requestsByStatus} angleField="count" colorField="status" innerRadius={0.6} height={240} legend={{ position: 'bottom' }} aria-label="Permintaan per status" />
        </Card>
      </Col>
      <Col span={24}>
        <Card title="PO terbaru" extra={<a href="#" className="text-primary dark:text-primary-light">Lihat semua</a>}>
          <Table
            size="small"
            pagination={false}
            dataSource={orders.slice(0, 5)}
            scroll={{ x: 'max-content' }}
            columns={[
              { title: 'Nomor PO', dataIndex: 'poNumber' },
              { title: 'Vendor', dataIndex: 'vendor' },
              { title: 'Nilai', dataIndex: 'amount', align: 'right', render: formatRupiah },
              { title: 'Status', dataIndex: 'status', render: statusTag },
            ]}
          />
        </Card>
      </Col>
    </Row>
  );
}

const ITEMS = ['Kertas A4', 'Helm keselamatan', 'Oli hidrolik', 'Laptop', 'Toner printer', 'Pipa baja', 'Sarung tangan kerja', 'Rak kabel'].map((name, i) => ({
  key: i + 1,
  code: `ITM-${String(101 + i)}`,
  name,
  category: ['Kantor', 'Keselamatan', 'Pemeliharaan', 'IT', 'Kantor', 'Pemeliharaan', 'Keselamatan', 'Pemeliharaan'][i],
  unit: ['Rim', 'Pcs', 'Liter', 'Unit', 'Pcs', 'Meter', 'Pasang', 'Meter'][i],
  stock: [120, 8, 45, 3, 14, 60, 0, 22][i],
}));

/** Items: search + filter toolbar, Table, and a Modal form to add an item. */
function Items() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const rows = ITEMS.filter((it) => it.name.toLowerCase().includes(query.toLowerCase()) && (!category || it.category === category));

  return (
    <Card
      title="Barang"
      extra={
        <Button type="primary" size="small" icon={<PlusIcon />} onClick={() => setOpen(true)}>
          Tambah barang
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        <Input.Search placeholder="Cari barang" allowClear onSearch={setQuery} onChange={(e) => setQuery(e.target.value)} className="max-w-60" />
        <Select
          placeholder="Semua kategori"
          allowClear
          value={category}
          onChange={setCategory}
          options={['Kantor', 'Keselamatan', 'Pemeliharaan', 'IT'].map((c) => ({ label: c, value: c }))}
          className="max-w-44"
        />
      </div>
      <Table
        dataSource={rows}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Kode', dataIndex: 'code', width: 110 },
          { title: 'Nama', dataIndex: 'name' },
          { title: 'Kategori', dataIndex: 'category', render: (c) => <Tag>{c}</Tag> },
          {
            title: 'Stok',
            dataIndex: 'stock',
            align: 'right',
            render: (s, r) => (s === 0 ? <Tag color="error">Habis</Tag> : s < 10 ? <Tag color="warning">{`${s} ${r.unit}`}</Tag> : `${s} ${r.unit}`),
          },
        ]}
      />
      <Modal
        title="Tambah barang"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() =>
          form.validateFields().then((v) => {
            message.success(`${v.name} ditambahkan`);
            form.resetFields();
            setOpen(false);
          })
        }
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Nama" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="stock" label="Stok awal" rules={[{ required: true }]}>
            <InputNumber min={0} className="max-w-40" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

/** Vendors: clickable Table rows open a Drawer with Descriptions and a Timeline. */
function Vendors() {
  const [vendor, setVendor] = useState(null);
  const data = VENDORS.map((name, i) => ({
    key: name,
    name,
    city: ['Bekasi', 'Jakarta', 'Karawang', 'Tangerang', 'Bogor', 'Cikarang'][i],
    orders: orders.filter((o) => o.vendor === name).length,
    contact: ['Budi', 'Sari', 'Andi', 'Rina', 'Dewi', 'Agus'][i],
  }));
  const recent = vendor ? orders.filter((o) => o.vendor === vendor.name).slice(0, 4) : [];

  return (
    <Card title="Vendor">
      <Table
        dataSource={data}
        pagination={false}
        scroll={{ x: 'max-content' }}
        onRow={(record) => ({ onClick: () => setVendor(record), title: `Buka ${record.name}` })}
        columns={[
          {
            title: 'Vendor',
            dataIndex: 'name',
            render: (name) => (
              <span className="flex items-center gap-2">
                <Avatar size="small">{initialsOf(name)}</Avatar>
                {name}
              </span>
            ),
          },
          { title: 'Kota', dataIndex: 'city' },
          { title: 'Pesanan', dataIndex: 'orders', align: 'right' },
        ]}
      />
      <Drawer title={vendor?.name} open={!!vendor} onClose={() => setVendor(null)}>
        {vendor && (
          <>
            <Descriptions
              column={1}
              size="small"
              items={[
                { label: 'Kota', children: vendor.city },
                { label: 'Kontak', children: vendor.contact },
                { label: 'Jumlah pesanan', children: vendor.orders },
              ]}
            />
            <h3 className="mt-6 mb-3 font-semibold">Pesanan terakhir</h3>
            <Timeline items={recent.map((o) => ({ color: o.status === 'Rejected' ? 'red' : o.status === 'Approved' ? 'green' : 'gray', children: `${o.poNumber} · ${formatDate(o.date)} · ${STATUS_LABELS[o.status]}` }))} />
          </>
        )}
      </Drawer>
    </Card>
  );
}

/** Purchase Request: Steps above a validated Form; after submitting, the approval SLA and a discussion. */
function PurchaseRequest() {
  const [step, setStep] = useState(0);
  const [submittedAt, setSubmittedAt] = useState(null);
  const [comments, setComments] = useState([]);
  const [form] = Form.useForm();
  return (
    <div className="space-y-4">
      <Card>
        <Steps
          className="mb-6"
          current={step}
          items={[{ title: 'Permintaan' }, { title: 'Persetujuan' }, { title: 'Pesanan pembelian' }, { title: 'Diterima' }]}
        />
        {step > 0 && (
          <>
            <Alert
              className="mb-4"
              type="success"
              variant="accent"
              showIcon
              message="Permintaan terkirim dan menunggu persetujuan."
              action={<SlaBadge start={submittedAt} deadline={submittedAt + 24 * 36e5} />}
            />
            <ApprovalFlow
              orientation="horizontal"
              className="mb-6"
              items={[
                { title: 'Pemohon', approver: { name: 'Admin Demo' }, status: 'approved', time: 'Baru saja' },
                { title: 'Supervisor', approver: { name: 'Budi Santoso' } },
                { title: 'Manajer pembelian', approver: { name: 'Sari Dewi' } },
                { title: 'Keuangan', approver: { name: 'Andi Pratama' } },
              ]}
            />
          </>
        )}
        <Form
          form={form}
          labelCol={{ span: 6 }}
          wrapperCol={{ span: 18 }}
          initialValues={{ priority: 'normal', lines: [{ key: 'first', item: '', qty: 1, unit: 'Pcs', price: null }] }}
          onFinish={() => {
            message.success('Permintaan pembelian terkirim');
            const now = Date.now();
            setSubmittedAt(now);
            setComments([
              { key: 'sent', type: 'activity', author: 'Admin Demo', content: 'mengirim permintaan ini untuk disetujui', time: now, icon: <SendIcon />, color: 'info' },
            ]);
            setStep(1);
          }}
        >
          <div className="max-w-2xl">
            <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
              <Input placeholder="mis. Alat keselamatan untuk lini 2" />
            </Form.Item>
            <Form.Item name="vendor" label="Vendor" rules={[{ required: true }]}>
              <Select showSearch placeholder="Pilih vendor" options={VENDORS.map((v) => ({ label: v, value: v }))} />
            </Form.Item>
            <Form.Item name="needBy" label="Dibutuhkan tanggal" rules={[{ required: true }]}>
              <DatePicker className="max-w-52" />
            </Form.Item>
            <Form.Item name="priority" label="Prioritas">
              <Radio.Group optionType="button" options={[{ label: 'Rendah', value: 'low' }, { label: 'Normal', value: 'normal' }, { label: 'Mendesak', value: 'urgent' }]} />
            </Form.Item>
            <Form.Item name="notes" label="Catatan">
              <Input.TextArea rows={3} />
            </Form.Item>
          </div>
          <div className="mb-2 text-sm font-medium">Barang</div>
          <Form.Item name="lines" noStyle>
            <LineItems units={['Pcs', 'Dus', 'Pasang', 'Unit', 'Liter']} taxRate={0.11} taxLabel="PPN 11%" />
          </Form.Item>
          <Form.Item wrapperCol={{ span: 24 }} className="mt-5">
            <div className="flex gap-2">
              <Button type="primary" htmlType="submit">
                Kirim permintaan
              </Button>
              <Button
                onClick={() => {
                  form.resetFields();
                  setStep(0);
                  setComments([]);
                }}
              >
                Kosongkan formulir
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Card>
      {step > 0 && (
        <Card title="Diskusi">
          <CommentThread
            items={comments}
            users={['Budi Santoso', 'Sari Dewi', 'Andi Pratama']}
            currentUser="Admin Demo"
            onSubmit={(text, { replyTo }) => {
              const item = { key: `c${Date.now()}`, author: 'Admin Demo', content: text, time: Date.now() };
              setComments((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
            }}
          />
        </Card>
      )}
    </div>
  );
}

const PO_FIELDS = [
  { key: 'poNumber', label: 'Nomor PO', type: 'text' },
  { key: 'vendor', label: 'Vendor', type: 'select', options: VENDORS.map((v) => ({ label: v, value: v })) },
  { key: 'amount', label: 'Nilai', type: 'number' },
  { key: 'date', label: 'Tanggal', type: 'date' },
];

/** Purchase Order: Tabs per status, FilterBar, approval SLA, Progress for goods received, Popconfirm on cancel. */
function PurchaseOrder() {
  const [tab, setTab] = useState('all');
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState('');
  const [cancelled, setCancelled] = useState(() => new Set());
  const [now] = useState(() => Date.now());
  const rows = useMemo(
    () => applyFilters(orders, filters, PO_FIELDS, search).filter((o) => !cancelled.has(o.key) && (tab === 'all' || o.status.toLowerCase() === tab)).slice(0, 8),
    [tab, cancelled, filters, search]
  );
  return (
    <Card>
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={['all', 'pending', 'approved', 'rejected'].map((key) => ({ key, label: { all: 'Semua', pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }[key] }))}
      />
      <FilterBar className="mt-4" fields={PO_FIELDS} value={filters} onChange={setFilters} searchValue={search} onSearch={setSearch} />
      <Table
        className="mt-4"
        resizable
        dataSource={rows}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Nomor PO', dataIndex: 'poNumber' },
          { title: 'Vendor', dataIndex: 'vendor' },
          { title: 'Nilai', dataIndex: 'amount', align: 'right', render: formatRupiah },
          { title: 'Status', dataIndex: 'status', render: statusTag },
          {
            title: 'SLA persetujuan',
            key: 'sla',
            render: (_, r) =>
              r.status === 'Pending' ? <SlaBadge variant="text" start={now - 24 * 36e5} deadline={now + (((r.key * 7) % 30) - 6) * 36e5} /> : <span className="text-ink/65 dark:text-ink-dark/65">-</span>,
          },
          {
            title: 'Diterima',
            key: 'received',
            width: 160,
            minWidth: 90,
            render: (_, r) => <Progress size="small" percent={r.status === 'Approved' ? (r.key * 37) % 101 : 0} />,
          },
          {
            title: '',
            key: 'action',
            render: (_, r) => (
              <Popconfirm
                title="Batalkan PO ini?"
                description={r.poNumber}
                okText="Batalkan PO"
                cancelText="Jangan batalkan"
                onConfirm={() => {
                  setCancelled((prev) => new Set(prev).add(r.key));
                  message.info(`${r.poNumber} dibatalkan`);
                }}
              >
                <Button type="link" danger size="small">
                  Batalkan
                </Button>
              </Popconfirm>
            ),
          },
        ]}
      />
    </Card>
  );
}

/** Reports: a period switch above trend and comparison charts. */
function Reports() {
  const [period, setPeriod] = useState('6m');
  const months = period === '3m' ? 3 : 6;
  return (
    <div className="space-y-4">
      <Radio.Group
        optionType="button"
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
        options={[
          { label: '3 bulan terakhir', value: '3m' },
          { label: '6 bulan terakhir', value: '6m' },
        ]}
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Nilai PO">
            <Line data={poValue.slice(-months)} xField="month" yField="value" area point meta={{ value: { alias: 'Nilai PO', formatter: rupiah } }} height={240} aria-label="Nilai PO" />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Permintaan per departemen">
            <Column data={requestsByDept.slice(-months * 4)} xField="month" yField="requests" colorField="dept" height={240} aria-label="Permintaan per departemen" />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Belanja per vendor">
            <Bar data={spendByVendor} xField="spend" yField="vendor" label meta={{ spend: { alias: 'Belanja', formatter: rupiah } }} aria-label="Belanja per vendor" />
          </Card>
        </Col>
        <Col span={24}>
          <Card title="Pesanan per vendor" tools={['collapse', 'maximize']}>
            <Table
              size="small"
              dataSource={orders}
              groupBy="vendor"
              columnChooser
              exportable={{ filename: 'pesanan-per-vendor', separator: ';' }}
              printable={{ title: 'Pesanan per vendor' }}
              pagination={{ pageSize: 12 }}
              columns={[
                { title: 'Nomor PO', dataIndex: 'poNumber' },
                { title: 'Vendor', dataIndex: 'vendor', hidden: true },
                { title: 'Barang', dataIndex: 'item' },
                { title: 'Qty', dataIndex: 'qty', align: 'right', aggregate: 'sum' },
                { title: 'Nilai', dataIndex: 'amount', align: 'right', render: formatRupiah, aggregate: 'sum', aggregateRender: formatRupiah },
                { title: 'Tanggal', dataIndex: 'date', render: formatDate },
              ]}
            />
          </Card>
        </Col>
      </Row>
      <Alert type="info" showIcon message="Laporan diperbarui setiap malam pukul 01.00." />
    </div>
  );
}

/** Approval route shown (and editable) under Settings. */
const APPROVAL_ROUTE = {
  nodes: [
    { key: 'submit', title: 'Permintaan', description: 'oleh pemohon', icon: <SendIcon /> },
    { key: 'amount', title: 'Nilai', description: 'di atas 10 jt?', icon: <GitBranchIcon />, color: 'warning', outputs: ['ya', 'tidak'] },
    { key: 'manager', title: 'Manajer', description: 'kepala departemen', icon: <UserCheckIcon /> },
    { key: 'director', title: 'Direktur', description: 'persetujuan akhir', icon: <Building2Icon />, color: 'info' },
    { key: 'supervisor', title: 'Supervisor', description: 'ketua tim', icon: <UsersIcon />, color: 'secondary' },
    { key: 'purchasing', title: 'Pembelian', description: 'penawaran harga', icon: <ClipboardCheckIcon />, color: 'success' },
    { key: 'po', title: 'PO', description: 'dikirim ke vendor', icon: <FileCheck2Icon />, color: 'success' },
  ],
  edges: [
    { from: 'submit', to: 'amount' },
    { from: 'amount', to: 'manager', fromPort: 'ya' },
    { from: 'amount', to: 'supervisor', fromPort: 'tidak' },
    { from: 'manager', to: 'director' },
    { from: 'director', to: 'purchasing' },
    { from: 'supervisor', to: 'purchasing' },
    { from: 'purchasing', to: 'po' },
  ],
};
const ROUTE_STEPS = [
  { type: 'approver', title: 'Penyetuju', description: 'satu orang menyetujui', icon: <UserCheckIcon /> },
  { type: 'condition', title: 'Kondisi', description: 'membagi alur', icon: <GitBranchIcon />, color: 'warning', outputs: ['ya', 'tidak'] },
  { type: 'purchasing', title: 'Pembelian', description: 'penawaran harga', icon: <ClipboardCheckIcon />, color: 'success' },
];

/** Settings: Tabs with a profile Form, the approval route editor, and notification Switches. */
function Settings() {
  const [route, setRoute] = useState(APPROVAL_ROUTE);
  return (
    <Card>
      <Tabs
        items={[
          {
            key: 'profile',
            label: 'Profil',
            children: (
              <Form layout="vertical" initialValues={{ name: 'Admin Demo', email: 'admin@example.com', dept: 'Pembelian' }} onFinish={() => message.success('Profil disimpan')} className="mt-4 max-w-md">
                <div className="mb-4 flex items-center gap-3">
                  <Avatar size="large">AD</Avatar>
                  <Button size="small">Ganti foto</Button>
                </div>
                <Form.Item name="name" label="Nama" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="dept" label="Departemen">
                  <Select options={['Pembelian', 'Keuangan', 'Gudang'].map((d) => ({ label: d, value: d }))} />
                </Form.Item>
                <Button type="primary" htmlType="submit">
                  Simpan profil
                </Button>
              </Form>
            ),
          },
          {
            key: 'approval',
            label: 'Alur persetujuan',
            children: (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-ink/65 dark:text-ink-dark/65">
                  Permintaan di atas Rp 10.000.000 ke manajer lalu direktur; yang lebih kecil cukup ke supervisor. Tarik dari titik untuk menghubungkan langkah, + menambah langkah, Delete menghapus yang dipilih.
                </p>
                <FlowDiagram
                  editable
                  height={320}
                  aria-label="Alur persetujuan"
                  nodes={route.nodes}
                  edges={route.edges}
                  nodeTemplates={ROUTE_STEPS}
                  onChange={(next) => setRoute(next)}
                />
                <Button type="primary" onClick={() => message.success(`Alur disimpan: ${route.nodes.length} langkah`)}>
                  Simpan alur
                </Button>
              </div>
            ),
          },
          {
            key: 'notifications',
            label: 'Notifikasi',
            children: (
              <ul className="mt-4 max-w-md divide-y divide-line dark:divide-line-dark">
                {[
                  ['Permintaan persetujuan baru', true],
                  ['PO disetujui atau ditolak', true],
                  ['Pengingat pengiriman', false],
                  ['Email ringkasan mingguan', false],
                ].map(([label, on]) => (
                  <li key={label} className="flex items-center justify-between py-3 text-sm">
                    {label}
                    <Switch defaultChecked={on} aria-label={label} />
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
    </Card>
  );
}

/**
 * Placeholder while a page's data loads: the dashboard gets tiles and chart boxes, the other pages a
 * card with table-like rows, so the layout doesn't jump when the data arrives.
 */
export function PageSkeleton({ page }) {
  if (page === 'dashboard') {
    return (
      <Row gutter={[16, 16]}>
        {[1, 2, 3, 4].map((i) => (
          <Col key={i} xs={12} lg={6}>
            <Card>
              <Skeleton active title={{ width: '50%' }} paragraph={{ rows: 1, width: '30%' }} />
            </Card>
          </Col>
        ))}
        <Col xs={24} lg={16}>
          <Card>
            <Skeleton active paragraph={{ rows: 7 }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card>
            <div className="flex justify-center py-4">
              <Skeleton.Avatar active size={180} />
            </div>
          </Card>
        </Col>
      </Row>
    );
  }
  return (
    <Card>
      <div className="mb-5 flex gap-2">
        <Skeleton.Input active />
        <Skeleton.Button active />
      </div>
      <Skeleton active title={false} paragraph={{ rows: 8 }} />
    </Card>
  );
}

/** Page component per menu key. */
export const PAGES = {
  dashboard: Dashboard,
  items: Items,
  vendors: Vendors,
  pr: PurchaseRequest,
  po: PurchaseOrder,
  reports: Reports,
  settings: Settings,
};
