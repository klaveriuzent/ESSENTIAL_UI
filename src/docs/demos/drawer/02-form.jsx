/**
 * title: Form di drawer, extra, dan footer
 * title.en: Form in a drawer, extra, and footer
 * description: Drawer cocok untuk form yang panjang. Simpan dan Batal ada di footer, yang selalu terlihat, sehingga Tab dari field terakhir langsung sampai ke Simpan. extra di kanan judul untuk aksi sekunder (di sini Kosongkan). Begitu form diubah, dirty membuat klik di luar tidak menutup drawer, dan ×, Esc, serta Batal menanyakan "Buang perubahan?" dulu. Batal ikut bertanya karena footer ditulis sebagai fungsi dan tombolnya memakai requestClose. size="large" membuat lebar 736px (atau atur width sendiri).
 * description.en: Drawers suit long forms. Save and Cancel sit in the footer, which stays in view, so Tab from the last field goes straight to Save. extra on the right of the title is for secondary actions (here Clear). Once the form is edited, dirty keeps a click outside from closing the drawer, and ×, Esc and Cancel first ask "Discard changes?". Cancel asks too because footer is a function and the button uses its requestClose. size="large" makes it 736px wide (or set width yourself).
 */
import { useState } from 'react';
import { Button, DatePicker, Drawer, Form, Input, Select } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [form] = Form.useForm();

  const close = () => {
    setOpen(false);
    setDirty(false);
    form.resetFields();
  };

  const clear = () => {
    form.resetFields();
    setDirty(false);
  };

  const save = async () => {
    try {
      await form.validateFields();
      close();
    } catch {
      // the errors show under the fields
    }
  };

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        Tambah vendor
      </Button>
      <Drawer
        title="Vendor baru"
        size="large"
        open={open}
        dirty={dirty}
        onClose={close}
        extra={
          <Button type="text" onClick={clear}>
            Kosongkan
          </Button>
        }
        footer={(requestClose) => (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="primary" onClick={save}>
              Simpan vendor
            </Button>
            <Button onClick={requestClose}>Batal</Button>
            <span className="ml-auto text-ink/65 dark:text-ink-dark/65">Isian bertanda * wajib diisi.</span>
          </div>
        )}
      >
        <Form form={form} layout="vertical" onValuesChange={() => setDirty(true)}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="name" label="Nama perusahaan" rules={[{ required: true }]}>
              <Input placeholder="PT ..." />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
              <Input placeholder="sales@vendor.example" />
            </Form.Item>
            <Form.Item name="category" label="Kategori" rules={[{ required: true }]}>
              <Select
                placeholder="Pilih kategori"
                options={['Alat tulis kantor', 'Suku cadang', 'Bahan kimia', 'Perangkat IT'].map((c) => ({ label: c, value: c }))}
              />
            </Form.Item>
            <Form.Item name="since" label="Mitra sejak">
              <DatePicker />
            </Form.Item>
          </div>
          <Form.Item name="address" label="Alamat">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
