/**
 * title: Prefix, suffix, addon, dan hitungan
 * title.en: Prefix, suffix, addons, and count
 * description: prefix/suffix menaruh ikon atau teks di dalam kotak, addonBefore/addonAfter menempel kotak abu-abu di luar. showCount + maxLength menampilkan jumlah karakter.
 * description.en: prefix/suffix put an icon or text inside the box, addonBefore/addonAfter attach grey boxes outside. showCount + maxLength show the character count.
 */
import { Input, MailIcon, UserIcon } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md grid-cols-1 gap-3">
      <Input prefix={<UserIcon />} placeholder="Username" aria-label="Username" />
      <Input suffix={<MailIcon />} placeholder="Email" aria-label="Email" />
      <Input addonBefore="https://" addonAfter=".co.id" defaultValue="company" aria-label="Website" />
      <Input prefix="Rp" suffix="IDR" placeholder="Amount" aria-label="Amount" />
      <Input showCount maxLength={20} placeholder="Max 20 characters" aria-label="Short note" />
    </div>
  );
}
