/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam isian (root, box, input, prefix, suffix, clear, count, status, addon-before, addon-after) tanpa menyalin komponennya. Password punya bagian toggle dan iconRender untuk mengganti ikon matanya, Search punya bagian search, TextArea punya bagian textarea, count, dan status. Isian tanpa label yang terlihat tetap diberi nama lewat aria-label. allowClear={{ clearIcon }} mengganti ikon tombol hapus. Class Anda menang atas class bawaan untuk properti yang sama, dan setiap bagian bertanda data-slot (input, input-input, input-prefix, ...).
 * description.en: classNames and styles style the parts inside the field (root, box, input, prefix, suffix, clear, count, status, addon-before, addon-after) without copying the component. Password has a toggle part and iconRender to replace its eye icon, Search has a search part, TextArea has textarea, count, and status parts. A field without a visible label still gets a name through aria-label. allowClear={{ clearIcon }} replaces the clear button icon. Your classes win over the built-in ones for the same property, and every part carries data-slot (input, input-input, input-prefix, ...).
 */
import { Input } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-3">
      <Input
        aria-label="Total nilai"
        prefix="Rp"
        defaultValue="1.250.000"
        allowClear={{ clearIcon: <span className="text-xs">Hapus</span> }}
        className="rounded-full"
        classNames={{ input: 'text-right font-semibold', prefix: 'font-medium text-primary dark:text-primary-light' }}
      />
      <Input
        addonBefore="PO-"
        aria-label="Nomor pesanan"
        placeholder="mis. 1042"
        classNames={{ 'addon-before': 'bg-primary text-white border-primary', input: 'font-mono' }}
      />
      <Input.Password
        aria-label="Kata sandi"
        autoComplete="current-password"
        iconRender={(visible) => <span className="text-xs font-medium">{visible ? 'Sembunyikan' : 'Tampilkan'}</span>}
        classNames={{ toggle: 'text-primary dark:text-primary-light' }}
      />
      <Input.Search aria-label="Cari barang" placeholder="mis. toner printer" enterButton="Cari" classNames={{ search: 'bg-success hover:bg-success/85' }} />
      <Input.TextArea
        aria-label="Catatan untuk vendor"
        showCount
        maxLength={200}
        rows={3}
        classNames={{ textarea: 'rounded-lg', count: 'text-left' }}
        styles={{ textarea: { lineHeight: 1.7 } }}
      />
    </div>
  );
}
