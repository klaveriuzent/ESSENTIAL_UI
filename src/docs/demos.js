/*
 * Collects every demo file in src/docs/demos/<page>/<name>.jsx automatically.
 *
 * Each demo file starts with a comment like this:
 *   /**
 *    * title: Judul demo              <- Indonesian
 *    * title.en: Demo title           <- English
 *    * description: Penjelasan singkat
 *    * description.en: Short explanation
 *    * iframe: 480                    <- optional: render inside a 480px-high iframe
 *    * control: status = success | error   <- optional, repeatable: a preview control (see below)
 *    *\/
 * Preview controls switch between variants of an example. They are shown in the example's action
 * band (next to Reload) and their values reach the demo as props, so the demo code stays plain:
 *   control: status = success | info | error    -> buttons, first option selected; prop "status"
 *   control: code = 403 | 404* | 500            -> the starred option is selected at the start
 *   control: reverse = boolean                  -> switch, off at the start; prop "reverse"
 *   control: loading = boolean on               -> switch, on at the start
 * Demos are ordered by file name, so prefix them with a number: 01-basic.jsx, 02-sizes.jsx
 *
 * Demos load lazily: each file (and its source text) becomes its own chunk, fetched the first time
 * its page is opened, so the docs start fast and an iframe preview loads only the demo it shows.
 */
import { bilingual, localImports, parse, parseControl } from './demoMeta.js';

// Files starting with _ (e.g. _data.js) are helpers, not demos; their source is shown as extra tabs
// in the code view of every demo that imports them (see loadHelpers).
const modules = import.meta.glob(['./demos/*/*.jsx', '!./demos/*/_*.jsx']);
const sources = import.meta.glob(['./demos/*/*.jsx', '!./demos/*/_*.jsx'], { query: '?raw', import: 'default' });
// Helper files' source, shown next to the demos that import them.
const helperSources = import.meta.glob(['./demos/*/_*.js', './demos/*/_*.jsx'], { query: '?raw', import: 'default' });

const pathOf = (id) => `./demos/${id}.jsx`;
const idOf = (path) => path.match(/\.\/demos\/(.+)\.jsx$/)[1];

/** Every demo id ('button/01-type', ...), sorted, known without loading anything. */
const ids = Object.keys(modules).map(idOf).sort();

const cache = new Map(); // demo id -> Promise<demo>

/**
 * Source of the helper files a demo imports (and the helpers those import), in import order:
 * [{ name: 'adminlayout/_pages.jsx', code }, ...].
 */
async function loadHelpers(code, folder) {
  const files = [];
  const queue = localImports(code, folder);
  while (queue.length) {
    const id = queue.shift();
    const load = helperSources[`./demos/${id}`];
    if (!load || files.some((f) => f.name === id)) continue;
    const raw = (await load()).trimEnd();
    files.push({ name: id, code: raw });
    queue.push(...localImports(raw, id.split('/')[0]));
  }
  return files;
}

/** Loads one demo: its component, title, description, iframe height and source code. */
export function loadDemo(id) {
  const path = pathOf(id);
  if (!modules[path]) return Promise.resolve(undefined);
  if (!cache.has(id)) {
    cache.set(
      id,
      Promise.all([modules[path](), sources[path]()]).then(async ([mod, raw]) => {
        const { meta, code } = parse(raw);
        const [page, file] = id.split('/');
        const files = [{ name: `${file}.jsx`, code }, ...(await loadHelpers(code, page))];
        return {
          id,
          page,
          title: bilingual(meta, 'title') ?? file,
          description: bilingual(meta, 'description'),
          iframe: meta.iframe ? Number(meta.iframe) : null,
          controls: (meta.controls ?? []).map(parseControl).filter(Boolean),
          code,
          files,
          Component: mod.default,
        };
      })
    );
    // a failed load (offline, or a file gone after a new deploy) is not kept: the next try loads again
    cache.get(id).catch(() => cache.delete(id));
  }
  return cache.get(id);
}

/** Demo ids of one component (demo folder), in file-name order. */
export const demoIdsFor = (page) => ids.filter((id) => id.startsWith(`${page}/`));

/**
 * Loads all demos of several components at once: { [component]: demo[] }.
 * onProgress(done, total) is called as each demo arrives (for a progress bar).
 */
export async function loadDemosFor(pageIds, onProgress) {
  const total = pageIds.reduce((n, p) => n + demoIdsFor(p).length, 0);
  let done = 0;
  onProgress?.(0, total);
  const one = (id) =>
    loadDemo(id).then((demo) => {
      onProgress?.(++done, total);
      return demo;
    });
  const entries = await Promise.all(pageIds.map(async (p) => [p, await Promise.all(demoIdsFor(p).map(one))]));
  return Object.fromEntries(entries);
}
