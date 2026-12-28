// "Use in other frameworks" block on a component page: the same component as Web Components (HTML), Vue
// and Blazor, from the snippets in frameworks.js. Renders nothing for components without such a version.
import { useState } from 'react';
import { CodeBlock } from '@/components';
import { SNIPPETS, blazorOf, elementsOf, vueOf } from './frameworks.js';
import { useLang } from './i18n.jsx';

const UI = {
  title: { id: 'Pakai di framework lain', en: 'Use in other frameworks' },
  intro: {
    id: 'Komponen ini juga ada sebagai Web Component (HTML biasa, ASP.NET Razor Pages / MVC, Angular, Svelte, Laravel, Django), sebagai komponen Vue (paket Vue, ikut rilis berikutnya), dan sebagai komponen Blazor, dengan nama prop dan bagian yang sama.',
    en: 'This component is also available as a Web Component (plain HTML, ASP.NET Razor Pages / MVC, Angular, Svelte, Laravel, Django), as a Vue component (the Vue package, shipping in the next release) and as a Blazor component, with the same prop and part names.',
  },
  guide: { id: 'Cara memasang dan aturan tiap framework', en: 'Install steps and per-framework rules' },
  tabs: { id: 'Framework', en: 'Framework' },
};

export default function FrameworkUsage({ id }) {
  const { t } = useLang();
  const [tab, setTab] = useState('html');
  const s = SNIPPETS[id];
  if (!s) return null;
  const tabs = [
    { key: 'html', label: `HTML / Web Components (${elementsOf(id).map((x) => `<${x}>`).join(' ')})` },
    { key: 'vue', label: `Vue (${vueOf(id).join(', ')})` },
    { key: 'blazor', label: `Blazor (${blazorOf(id).join(', ')})` },
  ].filter((x) => ({ html: elementsOf, vue: vueOf, blazor: blazorOf })[x.key](id).length && (x.key !== 'vue' || s.vue));
  // one tab per library; the JavaScript part of the HTML version gets its own tab
  const code = { html: s.html, js: s.js, vue: s.vue, blazor: s.blazor };
  const language = { html: 'html', js: 'js', vue: 'vue', blazor: 'razor' };
  const items = tabs.flatMap((x) => [
    { key: x.key, label: x.label, language: language[x.key], code: code[x.key] },
    ...(x.key === 'html' && s.js ? [{ key: 'js', label: 'JavaScript', language: 'js', code: s.js }] : []),
  ]);
  const active = items.some((x) => x.key === tab) ? tab : items[0].key;

  return (
    <div className="mt-8">
      <h4 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">{t(UI.title)}</h4>
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
        {t(UI.intro)}{' '}
        <a href="#/frameworks" className="text-blue-600 hover:underline dark:text-blue-400">
          {t(UI.guide)}
        </a>
        .
      </p>
      <CodeBlock
        items={items}
        activeKey={active}
        onChange={setTab}
        locale={{ tabs: t(UI.tabs), copy: t({ id: 'Salin kode', en: 'Copy code' }), copied: t({ id: 'Tersalin', en: 'Copied' }), copyFailed: t({ id: 'Gagal menyalin', en: 'Could not copy' }), copyFailedHelp: t({ id: 'Gagal menyalin. Pilih kode lalu tekan Ctrl+C.', en: 'Could not copy. Select the code and press Ctrl+C.' }), region: t({ id: 'Kode', en: 'Code' }) }}
      />
    </div>
  );
}
