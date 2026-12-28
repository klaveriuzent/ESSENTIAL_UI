/**
 * title: Dasar
 * title.en: Basic
 * description: Arahkan kursor (atau fokus dengan Tab) ke elemen untuk melihat title. Cocok untuk tombol ikon tanpa teks. Pada tombol nonaktif, pembungkusnya bisa difokus dengan Tab sehingga alasannya juga terbaca keyboard dan pembaca layar. Teks biasa perlu tabIndex={0} supaya bisa difokus.
 * description.en: Hover (or Tab-focus) an element to see the title. Great for icon-only buttons. On a disabled button the wrapper takes the Tab stop, so keyboard and screen reader users get the reason too. Plain text needs tabIndex={0} to take focus.
 */
import { Button, DownloadIcon, PencilIcon, PrinterIcon, Tooltip, Trash2Icon } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tooltip title="Ubah pesanan pembelian">
        <Button icon={<PencilIcon />} aria-label="Ubah pesanan pembelian" />
      </Tooltip>
      <Tooltip title="Unduh sebagai PDF">
        <Button icon={<DownloadIcon />} aria-label="Unduh sebagai PDF" />
      </Tooltip>
      <Tooltip title="Hapus">
        <Button danger icon={<Trash2Icon />} aria-label="Hapus" />
      </Tooltip>
      <Tooltip title="Cetak belum tersedia">
        <Button icon={<PrinterIcon />} disabled aria-label="Cetak" />
      </Tooltip>
      <Tooltip title="Tooltip bisa dipasang di elemen apa saja yang bisa difokus.">
        <span tabIndex={0} className="ml-2 cursor-help rounded-sm border-b border-dashed border-ink/40 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          Arahkan atau fokus teks ini
        </span>
      </Tooltip>
    </div>
  );
}
