// Keeps filters, tabs and other choices of a page in its address, so a reload or a shared link opens the same view.
import { useCallback, useEffect, useRef, useState } from 'react';

const same = (a, b) => (Array.isArray(a) ? a.join() === b.join() : a === b);

/** The values in the address; a missing or unknown value (an old or mistyped link) falls back to the default. */
function readUrl(defaults, valid) {
  const out = { ...defaults };
  if (typeof window === 'undefined') return out;
  const query = new URLSearchParams(window.location.search);
  for (const [key, fallback] of Object.entries(defaults)) {
    if (!query.has(key)) continue;
    const ok = valid[key] ?? (() => true);
    const raw = query.get(key);
    if (Array.isArray(fallback)) out[key] = raw.split(',').filter((v) => v && ok(v));
    else if (ok(raw)) out[key] = raw;
  }
  return out;
}

/** Writes the values to the address; a value equal to its default is left out, so the plain address stays short. */
function writeUrl(defaults, view, push) {
  const url = new URL(window.location.href);
  for (const [key, fallback] of Object.entries(defaults)) {
    if (same(view[key], fallback)) url.searchParams.delete(key);
    else url.searchParams.set(key, view[key]);
  }
  if (url.href === window.location.href) return;
  try {
    window.history[push ? 'pushState' : 'replaceState'](window.history.state, '', url);
  } catch {
    // some browsers limit how often the address may change; the page itself keeps working
  }
}

/**
 * const [view, change] = useUrlState({ cari: '', status: 'aktif' }, { status: (v) => STATUSES.includes(v) });
 * change({ cari: 'kertas' })               replaces the address (typing, filters)
 * change({ tab: 'peran' }, { push: true }) adds a step for Back (tabs, opening something)
 *
 * Values are strings or lists of strings; undefined goes back to the default. Keep both arguments outside the
 * component. In an app with a router, use the router's search parameters instead.
 */
export function useUrlState(defaults, valid = {}) {
  const [view, setView] = useState(() => readUrl(defaults, valid));
  const current = useRef(view);
  useEffect(() => {
    const follow = () => {
      current.current = readUrl(defaults, valid);
      setView(current.current);
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, [defaults, valid]);
  const change = useCallback(
    (patch, { push = false } = {}) => {
      const next = { ...current.current };
      for (const [key, value] of Object.entries(patch)) next[key] = value ?? defaults[key];
      current.current = next;
      setView(next);
      writeUrl(defaults, next, push);
    },
    [defaults]
  );
  return [view, change];
}
