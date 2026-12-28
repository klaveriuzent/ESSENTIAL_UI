/**
 * title: Form di drawer, extra, dan footer
 * title.en: Form in a drawer, extra, and footer
 * description: Drawer cocok untuk form yang panjang. Simpan dan Batal ada di footer, yang selalu terlihat, sehingga Tab dari field terakhir langsung sampai ke Simpan. extra di kanan judul untuk aksi sekunder (di sini Kosongkan). Begitu form diubah, dirty membuat klik di luar tidak menutup drawer, dan × serta Esc menanyakan "Buang perubahan?" dulu. size="large" membuat lebar 736px (atau atur width sendiri).
 * description.en: Drawers suit long forms. Save and Cancel sit in the footer, which stays in view, so Tab from the last field goes straight to Save. extra on the right of the title is for secondary actions (here Clear). Once the form is edited, dirty keeps a click outside from closing the drawer, and × and Esc first ask "Discard changes?". size="large" makes it 736px wide (or set width yourself).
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
      // errors are shown under the fields
    }
  };

  return (
    <>
      <Button type="primary" onClick={() => setOpen(true)}>
        New vendor
      </Button>
      <Drawer
        title="New vendor"
        size="large"
        open={open}
        dirty={dirty}
        onClose={close}
        extra={
          <Button type="text" onClick={clear}>
            Clear
          </Button>
        }
        footer={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="primary" onClick={save}>
              Save vendor
            </Button>
            <Button onClick={close}>Cancel</Button>
            <span className="ml-auto text-ink/65 dark:text-ink-dark/65">Fields marked * are required.</span>
          </div>
        }
      >
        <Form form={form} layout="vertical" onValuesChange={() => setDirty(true)}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item name="name" label="Company name" rules={[{ required: true }]}>
              <Input placeholder="PT ..." />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}>
              <Input placeholder="sales@vendor.co.id" />
            </Form.Item>
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select
                placeholder="Choose a category"
                options={['Office supplies', 'Spare parts', 'Chemicals', 'IT equipment'].map((c) => ({ label: c, value: c }))}
              />
            </Form.Item>
            <Form.Item name="since" label="Partner since">
              <DatePicker />
            </Form.Item>
          </div>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}
