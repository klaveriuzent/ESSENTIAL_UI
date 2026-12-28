/**
 * title: Kirim bersama form
 * title.en: Submit together with a form
 * description: beforeUpload yang mengembalikan false menahan upload, jadi file baru dikirim saat form disubmit. Di Form.Item pakai valuePropName="fileList"; maxCount={1} membuat file baru menggantikan yang lama. maxSize membatasi ukuran file: file yang terlalu besar ditolak dengan pesan tepat di bawah tombol, tanpa jendela modal.
 * description.en: A beforeUpload that returns false holds the upload, so files are sent when the form is submitted. In a Form.Item use valuePropName="fileList"; maxCount={1} makes a new file replace the old one. maxSize limits the file size: a file that is too large is refused with a message right under the button, without a modal.
 */
import { useState } from 'react';
import { Button, Form, Input, Upload, UploadIcon } from '@/components';

const MAX_MB = 2;

export default function Demo() {
  const [result, setResult] = useState(null);

  return (
    <Form layout="vertical" className="max-w-md" onFinish={(values) => setResult({ ...values, quotation: values.quotation?.map((f) => f.name) })}>
      <Form.Item name="vendor" label="Vendor" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item
        name="quotation"
        label="File penawaran"
        valuePropName="fileList"
        extra={`PDF, maksimal ${MAX_MB} MB.`}
        rules={[{ required: true, message: 'Lampirkan file penawaran' }]}
      >
        {/* false = keep the file in the list and send it later with the form */}
        <Upload accept=".pdf" maxCount={1} maxSize={MAX_MB * 1024 * 1024} beforeUpload={() => false}>
          <Button icon={<UploadIcon />}>Pilih file</Button>
        </Upload>
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Kirim
      </Button>
      {result && <pre className="mt-3 rounded bg-page dark:bg-page-dark p-2 text-xs">{JSON.stringify(result, null, 2)}</pre>}
    </Form>
  );
}
