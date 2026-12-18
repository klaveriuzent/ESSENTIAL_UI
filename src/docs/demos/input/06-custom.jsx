/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam isian (root, box, input, prefix, suffix, clear, count, addon-before, addon-after) tanpa menyalin komponennya. Password punya bagian toggle dan iconRender untuk mengganti ikon matanya, Search punya bagian search, TextArea punya bagian textarea dan count. allowClear={{ clearIcon }} mengganti ikon tombol hapus. Class Anda menang atas class bawaan untuk properti yang sama, dan setiap bagian bertanda data-slot (input, input-input, input-prefix, ...).
 * description.en: classNames and styles style the parts inside the field (root, box, input, prefix, suffix, clear, count, addon-before, addon-after) without copying the component. Password has a toggle part and iconRender to replace its eye icon, Search has a search part, TextArea has textarea and count parts. allowClear={{ clearIcon }} replaces the clear button icon. Your classes win over the built-in ones for the same property, and every part carries data-slot (input, input-input, input-prefix, ...).
 */
import { Input } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-3">
      <Input
        placeholder="Total amount"
        prefix="Rp"
        defaultValue="1.250.000"
        allowClear={{ clearIcon: <span className="text-xs">Clear</span> }}
        className="rounded-full"
        classNames={{ input: 'text-right font-semibold', prefix: 'font-medium text-primary dark:text-primary-light' }}
      />
      <Input
        addonBefore="PO-"
        placeholder="Order number"
        classNames={{ 'addon-before': 'bg-primary text-white border-primary', input: 'font-mono' }}
      />
      <Input.Password
        placeholder="Password"
        iconRender={(visible) => <span className="text-xs font-medium">{visible ? 'Hide' : 'Show'}</span>}
        classNames={{ toggle: 'text-primary dark:text-primary-light' }}
      />
      <Input.Search placeholder="Search item, e.g. printer toner" enterButton="Search" classNames={{ search: 'bg-success hover:bg-success/85' }} />
      <Input.TextArea
        placeholder="Notes for the vendor"
        showCount
        maxLength={200}
        rows={3}
        classNames={{ textarea: 'rounded-lg', count: 'text-left' }}
        styles={{ textarea: { lineHeight: 1.7 } }}
      />
    </div>
  );
}
