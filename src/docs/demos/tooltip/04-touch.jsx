/**
 * title: Layar sentuh dan info penting
 * title.en: Touch screens and important information
 * description: Di layar sentuh tidak ada kursor: ketukan pada tombol ikon langsung menjalankan aksinya, jadi tooltip tidak sempat terbaca. Pakai tooltip hanya untuk keterangan tambahan. Info penting (alasan tombol nonaktif, syarat pengisian) tulis sebagai teks yang terlihat atau di label tombol. Tombol dengan disabledReason tetap bisa difokus dan alasannya dibacakan.
 * description.en: Touch screens have no pointer: a tap on an icon button runs its action at once, so the tooltip is never read. Use tooltips only for extra notes. Write important information (why a button is disabled, what a field needs) as visible text or in the button label. A Button with disabledReason stays focusable and its reason is read out.
 */
import { Button, PrinterIcon, Tooltip } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Tooltip title="Cetak dokumen ini dalam format A4">
          <Button icon={<PrinterIcon />}>Cetak</Button>
        </Tooltip>
        <Button disabled disabledReason="Dokumen belum disetujui">
          Kirim ke pemasok
        </Button>
      </div>
      <p className="text-sm text-ink/70 dark:text-ink-dark/70">Kirim ke pemasok bisa dipakai setelah dokumen disetujui.</p>
    </div>
  );
}
