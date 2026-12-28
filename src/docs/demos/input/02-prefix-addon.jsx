/**
 * title: Prefix, suffix, addon, dan hitungan
 * title.en: Prefix, suffix, addons, and count
 * description: prefix/suffix menaruh ikon atau teks di dalam kotak, addonBefore/addonAfter menempel kotak abu-abu di luar. showCount + maxLength menampilkan jumlah karakter; pembaca layar mendengar "4 dari 20 karakter" dan sisa karakter diumumkan saat mendekati batas.
 * description.en: prefix/suffix put an icon or text inside the box, addonBefore/addonAfter attach grey boxes outside. showCount + maxLength show the character count; screen readers hear "4 of 20 characters", and the characters left are announced near the limit.
 */
import { Input, MailIcon, UserIcon } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md grid-cols-1 gap-3">
      <Input prefix={<UserIcon />} placeholder="mis. budi.s" aria-label="Nama pengguna" autoComplete="username" />
      <Input suffix={<MailIcon />} placeholder="mis. budi@contoh.co.id" aria-label="Email" type="email" autoComplete="email" />
      <Input addonBefore="https://" addonAfter=".co.id" defaultValue="perusahaan" aria-label="Situs web" />
      <Input prefix="Rp" suffix="IDR" placeholder="0" aria-label="Jumlah" />
      <Input showCount maxLength={20} placeholder="Maksimal 20 karakter" aria-label="Catatan singkat" />
    </div>
  );
}
