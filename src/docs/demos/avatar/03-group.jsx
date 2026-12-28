/**
 * title: Grup
 * title.en: Group
 * description: Avatar.Group menyusun avatar bertumpuk, mis. daftar approver atau anggota tim. max.count membatasi jumlah yang tampil; sisanya menjadi tombol "+N" ("3 orang lainnya") yang menampilkan daftar lengkapnya saat disorot, atau dengan Tab lalu Enter/Spasi; Esc menutupnya (max.popover). name memberi nama tiap avatar untuk pembaca layar dan membuat inisialnya. size dan shape berlaku untuk avatar yang tidak mengatur sendiri.
 * description.en: Avatar.Group stacks avatars, e.g. a list of approvers or team members. max.count limits how many show; the rest fold into a "+N" button ("3 more people") that lists them on hover, or with Tab then Enter / Space; Esc closes it (max.popover). name gives each avatar a name for screen readers and makes its initials. size and shape apply to avatars that don't set their own.
 * control: count = 2 | 3* | 6
 * control: size = small | default* | large
 * control: gradient = boolean on
 */
import { Avatar } from '@/components';

const team = ['Admin Demo', 'Budi Santoso', 'Sari Dewi', 'Andi Pratama', 'Rina Wijaya', 'Agus Setiawan'];

export default function Demo({ count = '3', size = 'default', gradient = true }) {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Avatar.Group max={{ count: Number(count) }} size={size}>
        {team.map((name) => (
          <Avatar key={name} name={name} variant={gradient ? 'gradient' : 'solid'} />
        ))}
      </Avatar.Group>
      <span className="text-sm text-ink/65 dark:text-ink-dark/65">6 approvers on PR-2026-0042</span>
    </div>
  );
}
