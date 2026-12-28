/**
 * title: Ukuran, warna, dan tebal garis
 * title.en: Size, color, and stroke
 * description: Ukuran bisa lewat size atau class Tailwind (size-4). Warna mengikuti warna teks di sekitarnya, jadi cukup class text-success; di mode gelap pasangkan dengan dark:text-success-light (versi lebih terang yang tetap terbaca). Untuk warna inline, color="var(--fg-danger)" berganti sendiri di mode gelap. Untuk warna kuning pakai var(--fg-warning): kuning terang terlalu pudar di atas latar putih. strokeWidth mengatur tebal garis. Tombol yang hanya berisi ikon diberi nama di tombolnya (aria-label pada Button, plus Tooltip untuk yang memakai mouse), bukan di ikonnya.
 * description.en: Set the size with size or a Tailwind class (size-4). The color follows the surrounding text, so a text-success class is enough; in dark mode pair it with dark:text-success-light (a lighter shade that stays readable). For an inline color, color="var(--fg-danger)" switches by itself in dark mode. For yellow use var(--fg-warning): bright yellow is too faint on a white background. strokeWidth sets the line weight. A button with only an icon gets its name on the button (aria-label on Button, plus a Tooltip for mouse users), not on the icon.
 */
import { Button, CheckIcon, CircleAlertIcon, InfoIcon, SearchIcon, Space, Tooltip, Trash2Icon } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" size="large">
      <Space size="large" align="center">
        <CheckIcon size={16} />
        <CheckIcon />
        <CheckIcon size={32} />
        <CheckIcon className="size-10" />
      </Space>

      <Space size="large" align="center">
        <CheckIcon className="text-success dark:text-success-light" />
        <CircleAlertIcon color="var(--fg-warning)" />
        <InfoIcon className="text-primary dark:text-primary-light" />
        <Trash2Icon color="var(--fg-danger)" />
      </Space>

      <Space size="large" align="center">
        <SearchIcon strokeWidth={1} />
        <SearchIcon strokeWidth={1.5} />
        <SearchIcon />
        <SearchIcon strokeWidth={3} />
      </Space>

      <Space>
        <Button icon={<SearchIcon />}>Cari</Button>
        <Tooltip title="Hapus">
          <Button danger aria-label="Hapus" icon={<Trash2Icon />} />
        </Tooltip>
      </Space>
    </Space>
  );
}
