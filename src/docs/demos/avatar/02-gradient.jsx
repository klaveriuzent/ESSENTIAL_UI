/**
 * title: Gradien
 * title.en: Gradient
 * description: variant="gradient" memberi latar dua warna diagonal. Warnanya dipilih otomatis dari teks (atau seed), jadi orang yang sama selalu mendapat warna yang sama di semua halaman. gradient memaksa satu preset (ocean, sunset, forest, grape, fire, lagoon, berry, slate) atau dua warna CSS sendiri. Ikon dan shape="square" juga bisa.
 * description.en: variant="gradient" gives a diagonal two-color background. The colors are picked from the text (or seed), so the same person always gets the same colors on every page. gradient forces one preset (ocean, sunset, forest, grape, fire, lagoon, berry, slate) or two CSS colors of your own. Icons and shape="square" work too.
 * control: size = small | default | large*
 */
import { AVATAR_GRADIENTS, Avatar, Building2Icon, UserIcon, initialsOf } from '@/components';

const people = ['Admin Demo', 'Budi Santoso', 'Sari Dewi', 'Andi Pratama', 'Rina Wijaya', 'Agus Setiawan'];

export default function Demo({ size = 'large' }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {people.map((name) => (
          <Avatar key={name} variant="gradient" size={size} seed={name}>
            {initialsOf(name)}
          </Avatar>
        ))}
        <Avatar variant="gradient" size={size} seed="vendor" shape="square" icon={<Building2Icon />} />
        <Avatar variant="gradient" size={size} gradient={['#15803d', '#0369a1']} icon={<UserIcon />} />
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-ink/65 dark:text-ink-dark/65">
        {Object.keys(AVATAR_GRADIENTS).map((g) => (
          <span key={g} className="flex items-center gap-1.5">
            <Avatar variant="gradient" gradient={g} size="small" />
            {g}
          </span>
        ))}
      </div>
    </div>
  );
}
