/**
 * title: Aksesibilitas
 * title.en: Accessibility
 * description: Ikon hiasan (di samping teks yang sudah menjelaskan) tidak perlu apa-apa: tanpa nama ikon otomatis disembunyikan dari pembaca layar. Ikon bermakna yang berdiri sendiri diberi aria-label atau title; ikon lalu menjadi gambar bernama (role="img"), dan title juga muncul sebagai tooltip. Tombol yang hanya berisi ikon diberi nama di tombolnya (aria-label pada Button) plus Tooltip, bukan di ikonnya. Jangan andalkan warna saja: status selalu disertai teks atau bentuk ikon yang berbeda, supaya tetap terbaca oleh orang yang sulit membedakan warna.
 * description.en: A decorative icon (next to text that already says it) needs nothing: without a name it is hidden from screen readers. A meaningful icon that stands alone gets aria-label or title; it then becomes a named image (role="img"), and title also shows as a tooltip. A button with only an icon gets its name on the button (aria-label on Button) plus a Tooltip, not on the icon. Do not rely on color alone: a status always comes with text or a different icon shape, so people who find colors hard to tell apart can still read it.
 */
import { Button, CheckIcon, CircleAlertIcon, CircleXIcon, PencilIcon, Space, Tooltip, Trash2Icon } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" size="large">
      {/* decoration: the text says it all, the icon has no name */}
      <span className="inline-flex items-center gap-1.5 text-sm">
        <CheckIcon size="1.25em" className="text-success dark:text-success-light" />
        Pesanan disetujui
      </span>

      {/* meaningful on its own: a name on the icon */}
      <Space size="large" align="center">
        <CheckIcon title="Lengkap" className="text-success dark:text-success-light" />
        <CircleAlertIcon title="Perlu dicek" color="var(--fg-warning)" />
        <CircleXIcon title="Ditolak" color="var(--fg-danger)" />
      </Space>

      {/* icon buttons: the name on the button, a tooltip for mouse users */}
      <Space>
        <Tooltip title="Ubah">
          <Button aria-label="Ubah" icon={<PencilIcon />} />
        </Tooltip>
        <Tooltip title="Hapus">
          <Button danger aria-label="Hapus" icon={<Trash2Icon />} />
        </Tooltip>
      </Space>
    </Space>
  );
}
