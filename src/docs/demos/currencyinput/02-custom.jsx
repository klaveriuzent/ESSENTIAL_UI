/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: CurrencyInput dibangun di atas Input, jadi classNames dan styles memakai bagian Input (root, box, input, prefix, suffix, clear, addon-before, addon-after) dan bagiannya bertanda data-slot input-*. Contoh ini meratakan angka ke kanan dan menebalkan simbol mata uang.
 * description.en: CurrencyInput is built on Input, so classNames and styles use the Input parts (root, box, input, prefix, suffix, clear, addon-before, addon-after) and the parts carry data-slot input-*. This example aligns the number to the right and makes the currency symbol bold.
 */
import { CurrencyInput } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-xs gap-4">
      <CurrencyInput
        aria-label="Harga satuan (rupiah)"
        defaultValue={1250000}
        allowClear
        classNames={{ input: 'text-right tabular-nums', prefix: 'font-semibold' }}
        styles={{ input: { fontSize: 16 } }}
      />
      <CurrencyInput aria-label="Ongkos kirim (rupiah)" defaultValue={75000} addonAfter="/ kirim" className="w-60" classNames={{ 'addon-after': 'bg-primary/10' }} />
    </div>
  );
}
