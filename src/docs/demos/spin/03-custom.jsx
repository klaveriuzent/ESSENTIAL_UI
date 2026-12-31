/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian Spin (root, indicator, tip, mask = lapisan di atas konten, container = konten yang dibungkus). Misalnya konten dibuat lebih pudar dan teks diberi latar.
 * description.en: classNames and styles style the parts of Spin (root, indicator, tip, mask = the layer over the content, container = the wrapped content). For example the content fades more and the text gets a background.
 */
import { Card, Spin } from '@/components';

export default function Demo() {
  return (
    <Spin
      tip="Memuat pesanan pembelian"
      classNames={{
        indicator: 'text-success',
        tip: 'rounded bg-surface px-2 py-0.5 text-ink shadow-sm dark:bg-surface-dark dark:text-ink-dark',
        container: 'opacity-20 blur-none',
      }}
    >
      <Card title="PO-0451">Helm keselamatan, 40 pcs, PT Alfa Jaya</Card>
    </Spin>
  );
}
