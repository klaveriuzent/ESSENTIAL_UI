/**
 * title: Data kosong
 * title.en: Empty data
 * description: Empty menandai bagian yang belum berisi data. Empty.PRESENTED_IMAGE_SIMPLE adalah gambar kecil untuk tempat sempit (Table memakainya saat data kosong). description mengganti teks, dan children menaruh aksi di bawahnya.
 * description.en: Empty marks a section that has no data yet. Empty.PRESENTED_IMAGE_SIMPLE is a small picture for tight places (Table uses it when there is no data). description changes the text, and children puts an action below it.
 */
import { Button, Card, Empty, PlusIcon, Table } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Default">
        <Empty />
      </Card>
      <Card title="With action">
        <Empty description="No purchase requests yet">
          <Button type="primary" icon={<PlusIcon />}>Create PR</Button>
        </Empty>
      </Card>
      <Card title="Simple">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
      </Card>
      <Card title="Empty table">
        <Table aria-label="Purchase orders" size="small" pagination={false} dataSource={[]} columns={[{ title: 'PO Number', dataIndex: 'po' }, { title: 'Vendor', dataIndex: 'vendor' }]} />
      </Card>
    </div>
  );
}
