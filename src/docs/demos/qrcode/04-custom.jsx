/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian QRCode: root (bingkai), code (SVG), icon, status (lapisan di atas kode), refresh (tombol saat kedaluwarsa).
 * description.en: classNames / styles style the QRCode parts: root (the frame), code (the SVG), icon, status (the layer over the code), refresh (the button when expired).
 */
import { QRCode } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8">
      <QRCode value="GR-2026-000874" className="rounded-2xl border-primary/40 p-3" styles={{ code: { borderRadius: 8 } }} />
      <QRCode
        value="GR-2026-000875"
        status="expired"
        onRefresh={() => {}}
        classNames={{ status: 'bg-surface/95 dark:bg-surface-dark/95 dark:text-ink-dark', refresh: 'bg-primary text-white hover:bg-primary-strong dark:text-white' }}
      />
    </div>
  );
}
