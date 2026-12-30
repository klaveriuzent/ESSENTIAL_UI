/**
 * title: Mengirim ke server
 * title.en: Sending to the server
 * description: onFinish yang mengembalikan Promise membuat form menunggu. Selama itu submit kedua diabaikan dan tombol submit menampilkan loading sendiri; Form.useStatus() memberi submitting, misalnya untuk mengganti teks tombol. Bila Promise gagal, isian tetap ada dan pengguna bisa mencoba lagi. Reset bisa diurungkan. dirtyGuard memperingatkan sebelum halaman ditinggalkan dengan perubahan yang belum disimpan, dan Form.DraftStatus menampilkan "Perubahan belum disimpan". Centang "Server gagal" untuk mencoba jalur gagal.
 * description.en: An onFinish that returns a Promise makes the form wait. Meanwhile a second submit is ignored and the submit button shows its loading by itself; Form.useStatus() gives submitting, e.g. to change the button's text. When the Promise fails, the values stay and the user can try again. Reset can be undone. dirtyGuard warns before leaving the page with unsaved changes, and Form.DraftStatus shows "Unsaved changes". Tick "Server fails" to try the failure path.
 */
import { useState } from 'react';
import { Alert, Button, Checkbox, Flex, Form, Input, InputNumber, message } from '@/components';

/** Inside the Form: reads the submit state for the button's text (loading shows by itself). */
function SubmitButton() {
  const { submitting } = Form.useStatus();
  return (
    <Button type="primary" htmlType="submit">
      {submitting ? 'Mengirim...' : 'Kirim pesanan'}
    </Button>
  );
}

export default function Demo() {
  const [fail, setFail] = useState(false);
  const [error, setError] = useState(null);

  // pretend request: 1.5 s, then success or failure
  const send = (values) =>
    new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error('Server tidak menjawab')) : resolve(values)), 1500))
      .then((v) => {
        setError(null);
        message.success(`Pesanan ${v.item} terkirim`);
      })
      .catch((e) => {
        setError(e.message);
        throw e; // a rejected Promise tells the form the save failed: values (and a draft) stay for the next try
      });

  return (
    <div className="max-w-lg">
      <Form layout="vertical" dirtyGuard initialValues={{ qty: 1 }} onFinish={send}>
        {error && <Alert type="error" showIcon className="mb-4" message={`Pesanan belum terkirim: ${error}. Coba lagi.`} />}
        <Form.Item label="Nama barang" name="item" rules={[{ required: true }, { min: 3 }]}>
          <Input placeholder="mis. Kertas A4" />
        </Form.Item>
        <Form.Item label="Jumlah" name="qty" rules={[{ required: true }, { type: 'number', min: 1 }]}>
          <InputNumber min={0} className="w-40" />
        </Form.Item>
        <Form.Item label="Email pemesan" name="email" help="Konfirmasi dikirim ke sini" rules={[{ required: true }, { type: 'email' }]}>
          <Input placeholder="nama@kantor.co.id" />
        </Form.Item>
        <Flex align="center" gap="small" wrap>
          <SubmitButton />
          <Button htmlType="reset">Reset</Button>
          <Form.DraftStatus className="ms-auto" />
        </Flex>
      </Form>
      <Checkbox className="mt-4" checked={fail} onChange={(e) => setFail(e.target.checked)}>
        Server gagal
      </Checkbox>
    </div>
  );
}
