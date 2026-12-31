/**
 * title: Semua ikon
 * title.en: Every icon
 * description: Ikon bawaan ESSENTIAL UI. Klik salah satu untuk menyalin kodenya, mis. <CheckIcon />. Impor dari '@/components' seperti komponen lain.
 * description.en: The icons that come with ESSENTIAL UI. Click one to copy its code, e.g. <CheckIcon />. Import them from '@/components' like any component.
 */
import * as kit from '@/components';
import { message } from '@/components';

// every export whose name ends in Icon (createIcon is the builder, not an icon)
const icons = Object.entries(kit).filter(([name]) => name.endsWith('Icon') && name !== 'createIcon');

export default function Demo() {
  const copy = async (name) => {
    try {
      await navigator.clipboard.writeText(`<${name} />`);
      message.success(`<${name} /> tersalin`);
    } catch {
      message.error('Tidak bisa menyalin di sini. Ketik nama ikonnya di kode Anda.');
    }
  };

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
      {icons.map(([name, Icon]) => (
        <li key={name}>
          <button
            type="button"
            onClick={() => copy(name)}
            className="flex w-full flex-col items-center gap-2 rounded-md border border-transparent px-2 py-3 text-ink/70 hover:border-line hover:bg-black/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:border-line-dark dark:hover:bg-white/5 dark:hover:text-primary"
          >
            <Icon className="size-6" />
            <span className="w-full text-center text-xs [overflow-wrap:anywhere]">{name.replace(/Icon$/, '').replace(/([a-z])([A-Z0-9])/g, '$1\u200b$2')}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
