/**
 * title: Di dalam Form
 * title.en: Inside a Form
 * description: Enter dengan nilai di luar min/max tidak mengirim form; pesan batasnya muncul di bawah isian. Supaya tombol Kirim juga menolak nilai itu, tambahkan rule { type: 'number', min, max } pada Form.Item; pesan rule tersebut menggantikan pesan bawaan CurrencyInput, jadi tidak muncul dua kali.
 * description.en: Enter with a value outside min / max does not submit the form; the limit message shows under the field. To make the Submit button refuse that value too, add a rule { type: 'number', min, max } to the Form.Item; its message then replaces the CurrencyInput one, so it does not show twice.
 */
import { useState } from 'react';
import { Button, CurrencyInput, Form } from '@/components';

export default function Demo() {
  const [sent, setSent] = useState(null);

  return (
    <div className="grid max-w-md gap-4">
      <Form layout="vertical" onFinish={(values) => setSent(values)}>
        <Form.Item
          name="budget"
          label="Anggaran pengadaan"
          rules={[{ required: true }, { type: 'number', max: 50000000, message: 'Maksimal Rp 50.000.000' }]}
        >
          <CurrencyInput max={50000000} placeholder="0" />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Kirim
        </Button>
      </Form>
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">Terkirim: {sent ? JSON.stringify(sent) : '-'}</p>
    </div>
  );
}
