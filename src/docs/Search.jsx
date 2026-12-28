import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeftIcon, SearchIcon } from '@/components';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useLang } from './i18n.jsx';
import { groups, pages } from './pages.js';

const UI = {
  placeholder: { id: 'Cari komponen...', en: 'Search components...' },
  empty: { id: 'Tidak ada yang cocok. Coba nama komponen atau nama prop.', en: 'No match. Try a component or prop name.' },
  prop: { id: 'prop', en: 'prop' },
};

const both = (v) => (v && typeof v === 'object' ? `${v.id} ${v.en}` : (v ?? ''));
const norm = (s) => String(s).toLowerCase();

/**
 * Search index: one entry per component section (and per guide page).
 * Each entry knows its name, the menu page it lives on, and extra words to match
 * (Indonesian + English page titles and descriptions, and every prop name).
 */
function buildIndex() {
  const index = [];
  for (const page of pages) {
    const sections = page.sections ?? [{ id: page.id, title: page.title, description: page.description, api: page.api }];
    for (const s of sections) {
      const props = (s.api ?? []).flatMap((table) => table.props.map(([name]) => name));
      index.push({
        id: s.id,
        title: s.title,
        page,
        props,
        // words that should find this entry
        haystack: norm([both(s.title), both(page.title), both(s.description), both(page.description)].join(' ')),
      });
    }
  }
  return index;
}

/** Ranks entries: name match first, then menu title, then description, then prop names. */
function search(index, query, t) {
  const q = norm(query.trim());
  if (!q) return [];
  const results = [];
  for (const entry of index) {
    const name = norm(t(entry.title));
    const alt = norm(both(entry.title));
    const pageTitle = norm(both(entry.page.title));
    let score = 0;
    let matchedProp;
    if (name.startsWith(q)) score = 100;
    else if (name.includes(q) || alt.includes(q)) score = 80;
    else if (pageTitle.includes(q)) score = 60;
    else if (entry.haystack.includes(q)) score = 40;
    else {
      matchedProp = entry.props.find((p) => norm(p).includes(q));
      if (matchedProp) score = 20;
    }
    if (score) results.push({ ...entry, score, matchedProp });
  }
  // When something matches by name, drop entries that only mention the word in their description
  // (e.g. "tombol" appears in many descriptions); prop matches stay, they point to real usage.
  const hasNameMatch = results.some((r) => r.score >= 60);
  return results
    .filter((r) => !hasNameMatch || r.score !== 40)
    .sort((a, b) => b.score - a.score || norm(t(a.title)).localeCompare(norm(t(b.title)))).slice(0, 12);
}

/** Bolds the matched part of a name. */
function Highlight({ text, query }) {
  const i = norm(text).indexOf(norm(query.trim()));
  if (!query.trim() || i < 0) return text;
  const end = i + query.trim().length;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-yellow-200/70 text-inherit">{text.slice(i, end)}</mark>
      {text.slice(end)}
    </>
  );
}

/** Header search box. Ctrl+K or "/" focuses it; with an empty query it lists the whole menu. */
export default function Search({ currentPageId }) {
  const { t } = useLang();
  const index = useMemo(() => buildIndex(), []);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const boxRef = useRef(null);
  const listRef = useRef(null);

  const results = useMemo(() => search(index, query, t), [index, query, t]);
  // empty query: the full menu, grouped, so the box also works as the menu on phones
  const menu = useMemo(
    () => Object.entries(groups).flatMap(([key, label]) => pages.filter((p) => p.group === key).map((p, i) => ({ id: p.id, title: p.title, page: p, groupLabel: i === 0 ? label : null }))),
    []
  );
  const list = query.trim() ? results : menu;

  // Ctrl+K / Cmd+K / "/" from anywhere
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !boxRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (item) => {
    if (!item) return;
    const target = `#/${item.id}`;
    if (location.hash === target) {
      // already there: just scroll to the section again
      document.getElementById(`section-${item.id}`)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      location.hash = target;
    }
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, list.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(list[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={boxRef} className="relative min-w-0 flex-1 md:max-w-sm">
      <label className="flex h-9 items-center gap-2 rounded-md border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 px-3 text-sm text-gray-400 dark:text-gray-500 transition-colors focus-within:border-blue-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:border-blue-400 dark:focus-within:bg-surface-dark dark:focus-within:ring-blue-400/30">
        <SearchIcon className="size-4 shrink-0" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t(UI.placeholder)}
          role="combobox"
          aria-expanded={open}
          aria-controls="docs-search-results"
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-gray-800 dark:text-gray-200 outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500"
        />
        <kbd className="hidden shrink-0 rounded border border-gray-200 dark:border-white/10 bg-white dark:bg-surface-dark px-1.5 font-sans text-[11px] text-gray-400 dark:text-gray-500 sm:block">Ctrl K</kbd>
      </label>

      {open && (
        // the wrapper holds the rounded corners and clips the list's scrollbar to them
        <div className="absolute top-full right-0 left-0 z-30 mt-1 min-w-72 overflow-hidden rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-surface-dark text-sm shadow-lg">
          <ul ref={listRef} id="docs-search-results" role="listbox" className="max-h-[70vh] overflow-y-auto p-1 [scrollbar-width:thin]">
            {list.length === 0 && <li className="px-3 py-6 text-center text-gray-400 dark:text-gray-500">{t(UI.empty)}</li>}
            {list.map((item, i) => {
              const name = t(item.title);
              const isMenu = !query.trim();
              const components = isMenu ? (item.page.sections ?? []).map((s) => t(s.title)) : [];
              return (
                <li key={`${item.id}-${i}`} role="presentation">
                  {item.groupLabel && <div className="px-3 pt-3 pb-1 text-xs text-gray-400 dark:text-gray-500">{t(item.groupLabel)}</div>}
                  <button
                    type="button"
                    role="option"
                    data-index={i}
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={cx(
                      'flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left',
                      i === active ? 'bg-blue-50 dark:bg-blue-500/15' : '',
                      isMenu && item.page.id === currentPageId && 'font-medium text-blue-600 dark:text-blue-400'
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-gray-900 dark:text-gray-100">
                        <Highlight text={name} query={query} />
                      </span>
                      <span className="block truncate text-xs text-gray-400 dark:text-gray-500">
                        {isMenu
                          ? components.length > 1 || (components[0] && components[0] !== name)
                            ? components.join(' · ')
                            : ''
                          : item.matchedProp
                            ? `${t(UI.prop)}: ${item.matchedProp} · ${t(item.page.title)}`
                            : `${t(groups[item.page.group] ?? '')} › ${t(item.page.title)}`}
                      </span>
                    </span>
                    {i === active && <CornerDownLeftIcon className="size-3.5 shrink-0 text-gray-400 dark:text-gray-500" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
