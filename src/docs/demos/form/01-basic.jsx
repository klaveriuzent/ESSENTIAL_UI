/**
 * title: Form lengkap dengan validasi
 * title.en: Full form with validation
 * description: Form.Item menghubungkan field lewat name dan memeriksa rules. onFinish dipanggil dengan semua nilai bila valid; field yang salah ditandai merah. Untuk Checkbox/Switch pakai valuePropName="checked". Field diperiksa saat ditinggalkan dan saat submit, tidak selama mengetik. Klik Submit tanpa mengisi: ringkasan di atas form mendaftar isian yang salah, dan tiap tautan membawa ke field-nya.
 * description.en: Form.Item connects a field through name and checks its rules. onFinish gets all values when valid; invalid fields turn red. For Checkbox/Switch use valuePropName="checked". Fields are checked when the user leaves them and on submit, not while typing. Click Submit without filling anything: a summary above the form lists the fields to fix, and each link leads to its field.
 */
import { useState } from 'react';
import { Button, Checkbox, DatePicker, Form, Input, InputNumber, Radio, Select, Switch } from '@/components';

const vendors = ['PT Alfa Jaya', 'CV Echo Bersama', 'PT Bravo Teknik', 'PT Delta Supply'].map((v) => ({ label: v, value: v }));

export default function Demo() {
  const [form] = Form.useForm();
  const [result, setResult] = useState(null);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <Form
        form={form}
        labelCol={{ span: 7 }}
        wrapperCol={{ span: 17 }}
        initialValues={{ priority: 'normal', qty: 1, notify: true }}
        onFinish={(values) => setResult(values)}
        onFinishFailed={({ errorFields }) => setResult({ errors: errorFields.map((f) => f.name) })}
      >
        <Form.Item name="title" label="PR title" rules={[{ required: true }, { min: 5, message: 'Use at least 5 characters' }]}>
          <Input placeholder="e.g. Office supplies March" />
        </Form.Item>
        <Form.Item name="requester" label="Requester email" rules={[{ required: true }, { type: 'email' }]}>
          <Input placeholder="name@company.com" />
        </Form.Item>
        <Form.Item name="vendor" label="Vendor" rules={[{ required: true, message: 'Please choose a vendor' }]}>
          <Select options={vendors} placeholder="Choose a vendor" showSearch allowClear />
        </Form.Item>
        <Form.Item name="qty" label="Quantity" rules={[{ required: true }, { type: 'number', min: 1, max: 999 }]}>
          <InputNumber min={0} className="max-w-40" />
        </Form.Item>
        <Form.Item name="needBy" label="Needed by" rules={[{ required: true }]}>
          <DatePicker className="max-w-52" />
        </Form.Item>
        <Form.Item name="priority" label="Priority">
          <Radio.Group options={[{ label: 'Low', value: 'low' }, { label: 'Normal', value: 'normal' }, { label: 'Urgent', value: 'urgent' }]} />
        </Form.Item>
        <Form.Item name="notes" label="Notes" extra="Optional, max 200 characters.">
          <Input.TextArea rows={3} maxLength={200} showCount />
        </Form.Item>
        <Form.Item name="notify" label="Email updates" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item
          name="agree"
          valuePropName="checked"
          wrapperCol={{ span: 17 }}
          labelCol={{ span: 7 }}
          rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('Please confirm first'))) }]}
        >
          <Checkbox>I confirm the budget is approved</Checkbox>
        </Form.Item>
        <Form.Item labelCol={{ span: 7 }}>
          <div className="flex gap-2">
            <Button type="primary" htmlType="submit">
              Submit
            </Button>
            <Button htmlType="reset" onClick={() => setResult(null)}>
              Reset
            </Button>
          </div>
        </Form.Item>
      </Form>
      <pre className="h-fit overflow-auto rounded-md bg-page dark:bg-page-dark p-3 text-xs">{result ? JSON.stringify(result, null, 2) : 'Submit the form to see the values here.'}</pre>
    </div>
  );
}
