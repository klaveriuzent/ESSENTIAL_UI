import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Alert, Anchor, Button, HistoryIcon, LoadingBar, MoonIcon, Skeleton, SparklesIcon, SunIcon } from '@/components';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Demo from './Demo.jsx';
import FrameworkUsage from './FrameworkUsage.jsx';
import { guideLoaders, guides } from './guides/index.js';
import Search from './Search.jsx';
import { demoIdsFor, loadDemosFor } from './demos.js';
import { LANGS, useLang } from './i18n.jsx';
import { jumpTo, stopJump } from './jump.js';
import { componentsOf, findPage, groups, pages } from './pages.js';
import { readTheme, saveTheme } from './theme.js';
import pkg from '../../package.json';

const UI = {
  examples: { id: 'Contoh', en: 'Examples' },
  loadingDemo: { id: 'Memuat contoh', en: 'Loading example' },
  loadingDemos: { id: 'Memuat contoh halaman ini', en: 'Loading the examples on this page' },
  demosFailed: { id: 'Contoh di halaman ini gagal dimuat.', en: 'The examples on this page could not be loaded.' },
  guideFailed: { id: 'Halaman ini gagal dimuat.', en: 'This page could not be loaded.' },
  loadingGuide: { id: 'Memuat halaman', en: 'Loading the page' },
  demosFailedHint: {
    id: 'Periksa koneksi internet, lalu coba lagi. Bila situs baru saja diperbarui, muat ulang halaman.',
    en: 'Check the internet connection and try again. If the site was just updated, reload the page.',
  },
  retry: { id: 'Coba lagi', en: 'Try again' },
  reload: { id: 'Muat ulang halaman', en: 'Reload the page' },
  onThisPage: { id: 'Di halaman ini', en: 'On this page' },
  apiHead: { id: ['Prop', 'Keterangan', 'Tipe', 'Default'], en: ['Prop', 'Description', 'Type', 'Default'] },
  language: { id: 'Bahasa', en: 'Language' },
  toDark: { id: 'Ganti ke mode gelap', en: 'Switch to dark mode' },
  toLight: { id: 'Ganti ke mode terang', en: 'Switch to light mode' },
  repo: { id: 'Buka repositori di GitHub', en: 'Open the repository on GitHub' },
  ai: { id: 'Pakai dengan AI (MCP)', en: 'Using with AI (MCP)' },
  changelog: { id: 'Catatan perubahan', en: 'Changelog' },
};

const REPO_URL = 'https://github.com/klaveriuzent/ESSENTIAL_UI';

/** The current page lives in the URL hash (#/button) so it survives refresh and can be shared. */
function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '') || pages[0].id;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      stopJump();
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

const loadedDemos = new Map(); // 'button,form' -> { button: demo[], form: demo[] }

// A file of the old build that is gone after a new deploy (the open tab still asks for it).
const isStaleFile = (err) => /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(String(err?.message ?? err));
const RELOADED = 'eui-docs-reloaded';

/** After a new deploy, reload once so the tab gets the new files; false when it just did. */
function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOADED) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(RELOADED, String(Date.now()));
  } catch {
    return false; // no storage: don't risk a reload loop
  }
  location.reload();
  return true;
}

/**
 * Demos of the given components, loaded on first use:
 * { demos (null while loading), progress (0-100), error, retry }.
 */
function usePageDemos(componentIds) {
  const key = componentIds.join(',');
  const [, rerender] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setError(null);
    if (!key || loadedDemos.has(key)) return undefined;
    let alive = true;
    setProgress(0);
    loadDemosFor(componentIds, (done, total) => alive && setProgress(total ? (done / total) * 100 : 100))
      .then((demos) => {
        loadedDemos.set(key, demos);
        if (alive) rerender((n) => n + 1);
      })
      .catch((err) => {
        if (!alive) return;
        if (isStaleFile(err) && reloadOnce()) return;
        setError(err);
      });
    return () => {
      alive = false;
    };
    // componentIds is a new array every render; key is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const demos = key ? (loadedDemos.get(key) ?? null) : {};
  return { demos, progress, error, retry: () => setAttempt((n) => n + 1) };
}

/** Failed demos: what happened and a way out, in place of the cards. */
function DemosFailed({ onRetry, message = UI.demosFailed }) {
  const { t } = useLang();
  return (
    <Alert
      type="warning"
      showIcon
      message={t(message)}
      description={t(UI.demosFailedHint)}
      action={
        <div className="flex flex-wrap gap-2">
          {onRetry && (
            <Button size="small" type="primary" onClick={onRetry}>
              {t(UI.retry)}
            </Button>
          )}
          <Button size="small" onClick={() => location.reload()}>
            {t(UI.reload)}
          </Button>
        </div>
      }
    />
  );
}

const GuideFailed = () => <DemosFailed message={UI.guideFailed} />;

// guides that load when their page opens; a failed one says so and offers a reload
const lazyGuides = Object.fromEntries(
  Object.entries(guideLoaders).map(([name, load]) => [
    name,
    lazy(() =>
      load().catch((err) => {
        if (isStaleFile(err) && reloadOnce()) return new Promise(() => {}); // the page is about to reload
        return { default: GuideFailed };
      })
    ),
  ])
);
const guideOf = (name) => guides[name] ?? lazyGuides[name];

/** Starts loading a page early (its demos or its guide), e.g. when the pointer moves over its menu item. */
const prefetch = (p, t) => {
  const task = p.guide ? guideLoaders[t(p.guide)]?.() : loadDemosFor((p.sections ?? [p]).map((s) => s.id));
  task?.catch(() => {}); // errors show when the page opens
};

/**
 * Demo cards drawn with the library's own Skeleton while the demos load: the preview area and the toolbar
 * strip in the shape of the real card, so the page does not jump much and it is clear something comes.
 */
function DemoPlaceholders({ count }) {
  const { t } = useLang();
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="mb-6 overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-white/10 dark:bg-surface-dark" role="status" aria-label={t(UI.loadingDemo)}>
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-3">
          <Skeleton.Button active />
          <Skeleton.Button active />
          <Skeleton.Input active size="small" />
        </div>
        <Skeleton active title={false} paragraph={{ rows: 2, width: ['90%', '60%'] }} />
      </div>
      <div className="flex items-center gap-3 border-t border-gray-200 bg-gray-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
        <Skeleton.Node active className="h-3 w-40 rounded" />
        <Skeleton.Node active className="ml-auto h-3 w-24 rounded" />
      </div>
    </div>
  ));
}

/** ID / EN switch. */
function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div
      role="group"
      aria-label={t(UI.language)}
      className="relative isolate grid h-8 shrink-0 auto-cols-fr grid-flow-col items-stretch rounded-md border border-gray-300 p-0.5 text-xs font-medium dark:border-white/15"
    >
      {/* the blue fill slides to the chosen language; the columns share the width evenly, so it moves by
          whole columns */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0.5 left-0.5 -z-10 rounded bg-blue-600 transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ width: `calc((100% - 4px) / ${LANGS.length})`, transform: `translateX(${Math.max(0, LANGS.indexOf(lang)) * 100}%)` }}
      />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cx(
            'flex cursor-pointer items-center justify-center rounded px-2 uppercase transition-colors duration-200',
            lang === l ? 'text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Light / dark switch for the whole docs site, demos included. */
function ThemeToggle() {
  const { t } = useLang();
  const [theme, setTheme] = useState(readTheme);
  const dark = theme === 'dark';
  const label = t(dark ? UI.toLight : UI.toDark);
  return (
    <button
      type="button"
      onClick={(e) => {
        const next = dark ? 'light' : 'dark';
        // the new theme spreads from the middle of this button (also when pressed with the keyboard)
        saveTheme(next, { from: e.currentTarget, update: () => flushSync(() => setTheme(next)) });
      }}
      aria-label={label}
      title={label}
      className={cx(ICON_BUTTON, iconButtonColors(false))}
    >
      {dark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
    </button>
  );
}

/** Header icon button look, shared by the links and the theme switch. */
const ICON_BUTTON =
  'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors';
const iconButtonColors = (active) =>
  active
    ? 'border-blue-600 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-500/15 dark:text-blue-400'
    : 'border-gray-300 text-gray-500 hover:text-gray-900 dark:border-white/15 dark:text-gray-400 dark:hover:text-gray-100';

/** Opens the guide on connecting AI assistants through the MCP server; highlighted while on that page. */
function AiLink({ active }) {
  const { t } = useLang();
  const label = t(UI.ai);
  return (
    <a href="#/ai-mcp" aria-label={label} title={label} aria-current={active ? 'page' : undefined} className={cx(ICON_BUTTON, iconButtonColors(active))}>
      <SparklesIcon className="size-4" />
    </a>
  );
}

/** Link to the changelog page, styled like the theme switch. */
function ChangelogLink({ active }) {
  const { t } = useLang();
  const label = t(UI.changelog);
  return (
    <a href="#/changelog" aria-label={label} title={label} aria-current={active ? 'page' : undefined} className={cx(ICON_BUTTON, iconButtonColors(active))}>
      <HistoryIcon className="size-4" />
    </a>
  );
}

/** Link to the source repository, styled like the theme switch. */
function RepoLink() {
  const { t } = useLang();
  const label = t(UI.repo);
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className={cx(ICON_BUTTON, iconButtonColors(false))}
    >
      <svg viewBox="0 0 16 16" fill="currentColor" className="size-4" aria-hidden="true">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
      </svg>
    </a>
  );
}

function ApiTable({ name, props }) {
  const { t } = useLang();
  return (
    <div className="mb-8">
      <h3 className="mb-3 text-lg font-semibold text-gray-900 dark:text-gray-100">{name}</h3>
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-gray-100">
            <tr>
              {t(UI.apiHead).map((h) => (
                <th key={h} className="px-4 py-2.5 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-white/10">
            {props.map(([prop, desc, type, def]) => (
              <tr key={prop}>
                <td className="px-4 py-2.5 font-mono text-[13px] text-gray-900 dark:text-gray-100">{prop}</td>
                <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">{t(desc)}</td>
                <td className="px-4 py-2.5 font-mono text-[13px] text-pink-700 dark:text-pink-300">{type}</td>
                <td className="px-4 py-2.5 font-mono text-[13px] text-gray-600 dark:text-gray-400">{t(def)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * The page outline beside the content on wide screens: each component (on a page with several), its examples
 * and its API. Built with the library's own Anchor; the hash holds the route (#/page), so links never touch it.
 */
function PageOutline({ sections, combined, demos }) {
  const { t } = useLang();
  const linksOf = (sec) => [
    ...(demos?.[sec.id] ?? []).map((d) => ({ key: d.id, href: `#${d.id}`, title: t(d.title) })),
    ...(sec.api?.length ? [{ key: `api-${sec.id}`, href: `#api-${sec.id}`, title: 'API' }] : []),
  ];
  const listRef = useRef(null);
  // a long outline scrolls by itself: keep the marked link in view (without scrolling the page)
  const follow = (href) => {
    const box = listRef.current;
    const link = href && box?.querySelector(`a[href="${CSS.escape(href)}"]`);
    if (!link) return;
    const top = link.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top < box.scrollTop + 24 || top > box.scrollTop + box.clientHeight - 48) box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3) });
  };
  const items = combined ? sections.map((sec) => ({ key: sec.id, href: `#section-${sec.id}`, title: t(sec.title), children: linksOf(sec) })) : linksOf(sections[0]);
  // jumpTo holds the target in place while examples around it are still being drawn; focus follows, as Anchor does
  const go = (e, { href }) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !jumpTo(href.slice(1))) return;
    e.preventDefault();
    const target = document.getElementById(href.slice(1));
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  if (!items.length) return null;
  return (
    <aside className="hidden w-56 shrink-0 xl:block">
      <div className="sticky top-20">
        <div className="mb-2 text-xs font-medium text-gray-500 dark:text-gray-400">{t(UI.onThisPage)}</div>
        <div ref={listRef} className="max-h-[calc(100vh-8rem)] overflow-y-auto pb-4">
          <Anchor onClick={go} onChange={follow} items={items} affix={false} targetOffset={72} updateHash={false} locale={{ label: t(UI.onThisPage) }} className="text-[13px]" />
        </div>
      </div>
    </aside>
  );
}

export default function DocsApp() {
  const { t } = useLang();
  const route = useRoute();
  const { page, sectionId } = findPage(route);
  const Content = page.guide ? guideOf(t(page.guide)) : null;
  // A plain page is one untitled section; combined pages list several components.
  const sections = page.sections ?? [{ id: page.id, api: page.api }];
  const combined = sections.length > 1;
  const { demos, progress, error: demosError, retry } = usePageDemos(Content ? [] : sections.map((s) => s.id));

  // Old links to a single component (#/inputnumber) scroll to its section, once the demos above it are in.
  const demosReady = demos !== null;
  useEffect(() => {
    if (sectionId && demosReady) jumpTo(`section-${sectionId}`);
  }, [sectionId, demosReady]);

  return (
    <div className="min-h-screen bg-white dark:bg-surface-dark text-gray-800 dark:text-gray-200">
      {/* along the top of the window while the page's demos load: real progress (demos loaded / all) */}
      <LoadingBar loading={!demos && !demosError} percent={progress} delay={150} aria-label={t(UI.loadingDemos)} />
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-gray-200 dark:border-white/10 bg-white/90 dark:bg-surface-dark/90 px-4 backdrop-blur md:gap-4 md:px-6">
        <a href="#/" className="shrink-0 font-semibold whitespace-nowrap text-gray-900 dark:text-gray-100">
          ESSENTIAL UI
        </a>
        <span className="hidden rounded bg-gray-100 dark:bg-white/10 px-1.5 text-xs text-gray-500 dark:text-gray-400 sm:inline">v{pkg.version}</span>
        {/* search; with an empty query it lists the whole menu, so it is also the menu on phones.
            From md up it is placed over the content column (sidebar width + the same padding and max
            width as <main>), so it lines up with the page title. Only the search box takes clicks. */}
        <div className="flex min-w-0 flex-1 md:pointer-events-none md:absolute md:inset-y-0 md:right-0 md:left-60 md:items-center md:px-12 xl:right-[16.5rem]">
          <div className="flex w-full min-w-0 md:mx-auto md:max-w-5xl">
            <div className="w-full min-w-0 md:pointer-events-auto md:max-w-sm">
              <Search currentPageId={page.id} />
            </div>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AiLink active={page.id === 'ai-mcp'} />
          <ChangelogLink active={page.id === 'changelog'} />
          <RepoLink />
          <ThemeToggle />
          <LangToggle />
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-gray-200 dark:border-white/10 py-4 md:block">
          {Object.entries(groups).map(([key, label]) => (
            <div key={key} className="mb-2">
              <div className="px-6 py-2 text-xs text-gray-400 dark:text-gray-500">{t(label)}</div>
              {pages
                .filter((p) => p.group === key)
                .map((p) => (
                  <a
                    key={p.id}
                    href={`#/${p.id}`}
                    onMouseEnter={() => prefetch(p, t)}
                    onFocus={() => prefetch(p, t)}
                    className={cx(
                      'mx-2 block rounded-md px-4 py-2 text-sm transition-colors',
                      p.id === page.id ? 'bg-blue-50 dark:bg-blue-500/15 font-medium text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'
                    )}
                  >
                    {t(p.title)}
                    {/* the components on this page, so each one can be found from the menu */}
                    {componentsOf(p).length > 0 && (componentsOf(p).length > 1 || componentsOf(p)[0] !== t(p.title)) && (
                      <span className={cx('mt-0.5 block text-xs leading-snug', p.id === page.id ? 'text-blue-500/80' : 'text-gray-400 dark:text-gray-500')}>
                        {componentsOf(p).join(' · ')}
                      </span>
                    )}
                  </a>
                ))}
            </div>
          ))}
        </aside>

        <main className="flex min-w-0 flex-1 gap-10 px-6 py-8 md:px-12">
          <div className="mx-auto min-w-0 max-w-5xl flex-1">
            <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">{t(page.title)}</h1>
            <p className="mt-3 text-gray-600 dark:text-gray-400">{t(page.description)}</p>

            {Content ? (
              <div className="mt-6">
                {/* Content is one of the guide components from guides/index.js, picked by language, not created here */}
                <Suspense key={page.id} fallback={<div role="status" aria-label={t(UI.loadingGuide)}><Skeleton active paragraph={{ rows: 6 }} /></div>}>
                  {/* eslint-disable-next-line react-hooks/static-components */}
                  <Content />
                </Suspense>
              </div>
            ) : (
              <>
                {combined && (
                  <nav className="mt-6 flex xl:hidden flex-wrap items-center gap-2 text-sm" aria-label={t(UI.onThisPage)}>
                    <span className="text-gray-400 dark:text-gray-500">{t(UI.onThisPage)}:</span>
                    {sections.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => jumpTo(`section-${sec.id}`)}
                        className="cursor-pointer rounded-full border border-gray-200 dark:border-white/10 px-3 py-1 text-gray-700 dark:text-gray-300 transition-colors hover:border-blue-300 dark:hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        {t(sec.title)}
                      </button>
                    ))}
                  </nav>
                )}
                {sections.map((sec) => (
                  <section key={sec.id} id={`section-${sec.id}`} className={cx('scroll-mt-20', combined && 'mt-14 first-of-type:mt-10')}>
                    {combined && (
                      <div className="mb-6 border-b border-gray-200 dark:border-white/10 pb-3">
                        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{t(sec.title)}</h2>
                        <p className="mt-2 text-gray-600 dark:text-gray-400">{t(sec.description)}</p>
                      </div>
                    )}
                    <h3 className={cx('mb-4 font-semibold text-gray-900 dark:text-gray-100', combined ? 'text-xl' : 'mt-10 text-2xl')}>{t(UI.examples)}</h3>
                    {demos ? (
                      demos[sec.id]?.map((d) => <Demo key={d.id} demo={d} />)
                    ) : demosError ? (
                      sec === sections[0] && <DemosFailed onRetry={retry} />
                    ) : (
                      <DemoPlaceholders count={demoIdsFor(sec.id).length} />
                    )}
                    <FrameworkUsage id={sec.id} />
                    {sec.api?.length > 0 && (
                      <>
                        <h3 id={`api-${sec.id}`} className={cx('mt-10 mb-4 scroll-mt-20 font-semibold text-gray-900 dark:text-gray-100', combined ? 'text-xl' : 'text-2xl')}>
                          API
                        </h3>
                        {sec.api.map((tbl) => (
                          <ApiTable key={tbl.name} {...tbl} />
                        ))}
                      </>
                    )}
                  </section>
                ))}
              </>
            )}
          </div>
          {!Content && <PageOutline sections={sections} combined={combined} demos={demos} />}
        </main>
      </div>
    </div>
  );
}
