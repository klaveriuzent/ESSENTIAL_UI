/**
 * title: Form di dalam modal
 * title.en: Form inside a modal
 * description: Pola yang sering dipakai: tombol OK memanggil form.validateFields(); bila valid, simpan lalu tutup. form.resetFields() saat simpan maupun batal membuat form kosong lagi untuk pembukaan berikutnya. Begitu form diubah, dirty membuat klik di luar tidak menutup modal, dan Batal, ×, dan Esc menanyakan "Buang perubahan?" dulu, sehingga isian tidak hilang tanpa sengaja. Fokus langsung di field pertama.
 * description.en: A common pattern: OK calls form.validateFields(); when valid, save and close. form.resetFields() on both save and cancel gives a fresh form the next time it opens. Once the form is edited, dirty keeps a click outside from closing the modal, and Cancel, × and Esc first ask "Discard changes?", so input is not lost by accident. Focus starts in the first field.
 */
import { useState } from 'react';
import { Button, Form, Input, InputNumber, Modal, Select } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [form] = Form.useForm();

  const close = () => {
    setOpen(false);
    setDirty(false);
    form.resetFields();
  };

  const ok = async () => {
    try {
      const values = await form.validateFields();
      setSaved((list) => [...list, values]);
      close();
    } catch {
      // errors are shown under the fields
    }
  };

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        Tambah barang
      </Button>
      <ul className="mt-3 list-inside list-disc text-sm">
        {saved.map((s, i) => (
          <li key={i}>
            {s.name} · {s.qty} {s.unit}
          </li>
        ))}
      </ul>
      <Modal title="Tambah barang" open={open} onOk={ok} onCancel={close} okText="Simpan barang" cancelText="Batal" dirty={dirty}>
        <Form form={form} layout="vertical" initialValues={{ qty: 1, unit: 'pcs' }} onValuesChange={() => setDirty(true)}>
          <Form.Item name="name" label="Nama barang" rules={[{ required: true }]}>
            <Input placeholder="mis. Helm keselamatan" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="qty" label="Jumlah" rules={[{ required: true }]}>
              <InputNumber min={1} />
            </Form.Item>
            <Form.Item name="unit" label="Satuan">
              <Select options={['pcs', 'box', 'kg', 'liter'].map((u) => ({ label: u, value: u }))} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </>
  );
}
