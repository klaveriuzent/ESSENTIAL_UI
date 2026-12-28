/**
 * title: Galat dan wajib
 * title.en: Error and required
 * description: Di dalam Form.Item, Radio.Group dan Checkbox.Group mengikuti status item - grup dan setiap pilihan ditandai aria-invalid, pesan galat ditautkan lewat aria-describedby, dan grup wajib mendapat aria-required. Di luar Form, pakai status="error" dan aria-describedby sendiri.
 * description.en: Inside a Form.Item, Radio.Group and Checkbox.Group follow the item's status - the group and every option are marked aria-invalid, the error text is linked with aria-describedby, and a required group gets aria-required. Outside a Form, use status="error" and your own aria-describedby.
 */
import { Button, Checkbox, Form, Radio } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-6">
      <Form layout="vertical" onFinish={() => {}}>
        <Form.Item name="shipping" label="Pengiriman" rules={[{ required: true, message: 'Pilih cara pengiriman' }]}>
          <Radio.Group
            options={[
              { label: 'Ambil sendiri', value: 'pickup' },
              { label: 'Kurir', value: 'courier' },
            ]}
          />
        </Form.Item>
        <Form.Item name="docs" label="Dokumen" rules={[{ required: true, message: 'Centang minimal satu dokumen' }]}>
          <Checkbox.Group options={['Faktur', 'Surat jalan', 'Kuitansi']} />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Simpan
        </Button>
      </Form>
      <div>
        <Radio.Group
          aria-label="Prioritas"
          status="error"
          aria-describedby="priority-error"
          options={[
            { label: 'Normal', value: 'normal' },
            { label: 'Mendesak', value: 'urgent' },
          ]}
        />
        <p id="priority-error" className="mt-1 text-sm text-danger dark:text-danger-light">
          Pilih prioritas permintaan
        </p>
      </div>
    </div>
  );
}
