/**
 * title: Muat bertahap & di dalam Form
 * title.en: Lazy loading & inside a Form
 * description: Untuk data besar, tiap tingkat bisa dimuat saat dibuka: beri isLeaf: false pada opsi yang punya anak, lalu loadData(selectedOptions) mengambil anaknya dan menambahkannya ke options; selama menunggu, opsi itu menampilkan ikon putar. Bila loadData mengembalikan Promise, kegagalan menampilkan "Gagal memuat" dengan tombol Coba lagi (atau Enter pada opsinya), dan hasil tanpa anak menampilkan "Tidak ada isi". Di sini Kalimantan Barat gagal pada percobaan pertama dan Bangka Belitung belum punya kota. Di dalam Form.Item, Cascader menerima value dan onChange dari form, sehingga aturan required berlaku.
 * description.en: For large data each level can load when opened: give options with children isLeaf: false, then loadData(selectedOptions) fetches the children and adds them to options; while waiting, that option shows a spinner. When loadData returns a Promise, a failure shows "Could not load" with a Try again button (or Enter on the option), and a result without children shows "No items". Here Kalimantan Barat fails on the first try and Bangka Belitung has no cities yet. Inside Form.Item, Cascader takes value and onChange from the form, so a required rule works.
 */
import { useState } from 'react';
import { Button, Cascader, Form } from '@/components';

const PROVINCES = [
  { value: 'SU', label: 'Sumatera Utara', isLeaf: false },
  { value: 'RI', label: 'Riau', isLeaf: false },
  { value: 'KB', label: 'Kalimantan Barat', isLeaf: false },
  { value: 'BB', label: 'Bangka Belitung', isLeaf: false },
];

const CITIES = {
  SU: ['Medan', 'Binjai', 'Pematangsiantar'],
  RI: ['Pekanbaru', 'Dumai'],
  KB: ['Pontianak', 'Singkawang', 'Ketapang'],
  BB: [],
};

/** Adds children to the option with `value`, wherever it is in the tree. */
const withChildren = (list, value, children) =>
  list.map((o) => (o.value === value ? { ...o, children } : o.children ? { ...o, children: withChildren(o.children, value, children) } : o));

export default function Demo() {
  const [options, setOptions] = useState(PROVINCES);
  const [result, setResult] = useState(null);
  const [form] = Form.useForm();

  // pretend server call: the cities of a province arrive after 0.8 s; Kalimantan Barat fails the first time
  const [failedOnce, setFailedOnce] = useState(false);
  const loadData = (selected) => {
    const target = selected.at(-1);
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (target.value === 'KB' && !failedOnce) {
          setFailedOnce(true);
          reject(new Error('Server tidak menjawab'));
          return;
        }
        setOptions((prev) => withChildren(prev, target.value, CITIES[target.value].map((c) => ({ value: c, label: c }))));
        resolve();
      }, 800);
    });
  };

  return (
    <div className="mx-auto max-w-md">
      <Form form={form} layout="vertical" onFinish={setResult}>
        <Form.Item name="area" label="Area pengiriman vendor" rules={[{ required: true, message: 'Pilih provinsi dan kota' }]}>
          <Cascader options={options} loadData={loadData} levelNames={['Provinsi', 'Kota']} placeholder="Provinsi / kota" />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          Simpan
        </Button>
      </Form>
      {result && <pre className="mt-4 text-xs text-ink/70 dark:text-ink-dark/70">{JSON.stringify(result)}</pre>}
    </div>
  );
}
