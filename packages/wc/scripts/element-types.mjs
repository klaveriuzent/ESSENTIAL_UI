// After `node scripts/build-ts.mjs wc` (npm run build in packages/wc runs both, see npm run build:wc), for packages/wc/lib:
//   1. checks every element's props: each `static props` entry must be declared on the class
//      (`declare loading: boolean;`, see packages/wc/src/button.ts) with the type the entry gives:
//      its tsType, else boolean / string / number / unknown (json), plus `| undefined` when it has no
//      default; entries that are HTMLElement members (title, ...) keep the DOM's type. The check is a
//      generated type test (node_modules/.cache/essential-ui-wc-types/props-check.ts) that tsc
//      compiles against the built declarations in lib.
//   2. checks every element's events: `static events` ({ 'event-name': 'detail type' }, see EventDefs in
//      packages/wc/src/base.ts) must list each event its code fires with emit('name', ...), and each listed
//      event must be fired somewhere; each detail type must compile (a line in the same type test).
//   3. writes elements.d.ts: the tag names in HTMLElementTagNameMap, so document.querySelector('eui-button')
//      is an EuiButton, and references it from index.d.ts.
// Plain node: the element modules load without a DOM.
//   node scripts/run-source.mjs packages/wc/scripts/element-types.mjs [file ...]
// With file names (button.ts or button), only those files' props are checked; elements.d.ts is
// always written for every element.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const src = join(root, 'packages/wc/src');
const lib = join(root, 'packages/wc/lib');
const cache = join(root, 'node_modules/.cache/essential-ui-wc-types');
// the generated test imports the built declarations from here
const LIB_FROM_CACHE = '../../../packages/wc/lib';

const only = process.argv.slice(2).map((f) => (f.endsWith('.ts') ? f : `${f}.ts`));

const TS = { boolean: 'boolean', string: 'string', number: 'number', json: 'unknown' };
// props that are also HTMLElement members keep the DOM's type (an element prop cannot narrow it)
const DOM_MEMBERS = { title: 'string', lang: 'string', dir: 'string', id: 'string', slot: 'string', hidden: 'boolean', translate: 'boolean', accessKey: 'string', inputMode: 'string', nonce: 'string', role: 'string | null' };
// HTMLElement methods and read-only members: a prop with one of these names would replace them at
// runtime (element.scroll() would stop working) and cannot be typed, so it needs another property name
// (keep the attribute: { attribute: 'scroll' }).
const RESERVED = new Set(['scroll', 'scrollTo', 'scrollBy', 'prefix', 'part', 'children', 'attributes', 'closest', 'matches', 'animate', 'append', 'prepend', 'before', 'after', 'remove', 'replaceWith', 'click', 'focus', 'blur', 'style', 'className', 'classList', 'dataset', 'shadowRoot', 'localName', 'tagName', 'innerHTML', 'outerHTML', 'textContent', 'contains', 'parentElement', 'popover']);

// tsType may name a type of another module: import('./table.js').TableColumn (./table.ts works too)
const fromCache = (type) => type.replace(/import\((['"])\.\/([\w-]+)\.(?:js|ts)\1\)/g, (_, q, name) => `import(${q}${LIB_FROM_CACHE}/${name}.js${q})`);
const expected = (name, d) => (DOM_MEMBERS[name] ? DOM_MEMBERS[name] : (d.default === undefined ? `(${d.tsType ?? TS[d.type] ?? 'unknown'}) | undefined` : (d.tsType ?? TS[d.type] ?? 'unknown')));

const failures = [];
const tags = [];
/** the element files, for the events check: { file, text, mod, classes: [class name] } */
const elementFiles = [];
const imports = [];
/** lines of the type test; checks[i] says which prop line i of the test is about */
const lines = [];
const checks = new Map();
const files = readdirSync(src).filter((f) => f.endsWith('.ts')).sort();
for (const f of only) if (!files.includes(f)) failures.push(`${f}: no such file in packages/wc/src`);
for (const file of files) {
  const text = readFileSync(join(src, file), 'utf8');
  // elements without EuiElement's props (eui-config-provider) register themselves directly: tag map only
  for (const [, tag, cls] of text.matchAll(/customElements\.define\('(eui-[a-z0-9-]+)', (\w+)\)/g)) {
    tags.push(`    '${tag}': import('./${file.replace(/\.ts$/, '.js')}').${cls};`);
  }
  const defs = [...text.matchAll(/^(\w+)\.define\('([a-z0-9-]+)'\);/gm)];
  if (!defs.length) continue;
  const mod = await import(pathToFileURL(join(src, file)).href);
  const rel = `./${file.replace(/\.ts$/, '.js')}`;
  elementFiles.push({ file, text, mod, classes: defs.map(([, cls]) => cls) });
  for (const [, cls, tag] of defs) {
    const C = mod[cls];
    if (!C?.props) throw new Error(`${file}: ${cls} has no static props`);
    const clash = Object.keys(C.props).filter((n) => RESERVED.has(n));
    if (clash.length) throw new Error(`${file}: ${cls} prop ${clash.join(', ')} clashes with an HTMLElement member; use another property name and keep the attribute ({ attribute: '${clash[0]}' })`);
    tags.push(`    '${tag}': import('${rel}').${cls};`);
    if (only.length && !only.includes(file)) continue;
    const alias = `C${imports.length}`;
    imports.push(`import type { ${cls} as ${alias} } from '${LIB_FROM_CACHE}/${file.replace(/\.ts$/, '.js')}';`);
    for (const [name, d] of Object.entries(C.props)) {
      const type = expected(name, d);
      checks.set(lines.length + 1, { file, cls, name, type });
      lines.push(`type T${lines.length} = Expect<Equal<${alias}['${name}'], ${fromCache(type)}>>;`);
    }
  }
}

// ---------- events
// Which event names the code fires: every `.emit('name'` (this.emit in a class, el.emit in a helper).
// An emit inside a class body (from `class X extends Y {` to the next `}` at column 0) belongs to that
// class; an emit outside any class (a helper such as wireField in input.ts) belongs to the file.
const EMIT = /\.emit\(\s*'([a-z][a-z0-9-]*)'/g;
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
/** class name -> event names emitted in its body; file -> names emitted outside any class */
const classEmits = new Map();
const helperEmits = new Map();
for (const file of files) {
  const text = readFileSync(join(src, file), 'utf8');
  const bodies = [];
  for (const m of text.matchAll(/^(?:export )?class (\w+)\b[^\n]*\{\r?$/gm)) {
    const end = /^\}/m.exec(text.slice(m.index));
    bodies.push({ cls: m[1], start: m.index, end: end ? m.index + end.index : text.length });
  }
  const helpers = new Set();
  for (const m of text.matchAll(EMIT)) {
    const body = bodies.find((b) => m.index > b.start && m.index < b.end);
    const at = { name: m[1], line: lineOf(text, m.index) };
    if (body) {
      if (!classEmits.has(body.cls)) classEmits.set(body.cls, []);
      classEmits.get(body.cls).push({ ...at, file });
    } else helpers.add(at);
  }
  helperEmits.set(file, [...helpers]);
}
let eventCount = 0;
for (const { file, text, mod, classes } of elementFiles) {
  if (only.length && !only.includes(file)) continue;
  const Classes = classes.map((cls) => [cls, mod[cls]]);
  for (const [cls, C] of Classes) {
    const events = C.events;
    if (!events || typeof events !== 'object' || Object.values(events).some((t) => typeof t !== 'string' || !t.trim())) {
      failures.push(`${file}: ${cls}.events must be an object of { 'event-name': 'detail type' } strings (static override events = { ... } satisfies EventDefs)`);
    }
  }
  const listed = (C) => Object.keys(C.events ?? {});
  const fileUnion = new Set(Classes.flatMap(([, C]) => listed(C)));
  // (a) every emitted name is listed: by the class whose body fires it, or one of its subclasses in this
  // file (EuiInput's body fires search, which only EuiInputSearch lists); a helper's by any class of the file
  for (const [cls, emits] of classEmits) {
    for (const e of emits.filter((x) => x.file === file)) {
      const owner = mod[cls];
      const takers = typeof owner === 'function' ? Classes.filter(([, C]) => C === owner || C.prototype instanceof owner) : Classes;
      if (!takers.some(([, C]) => listed(C).includes(e.name))) {
        failures.push(`${file}:${e.line}: ${cls} fires '${e.name}' but ${takers.map(([n]) => n).join(' / ') || 'no element class'} does not list it in static events (add '${e.name}': '<detail type>')`);
      }
    }
  }
  for (const e of helperEmits.get(file) ?? []) {
    if (!fileUnion.has(e.name)) failures.push(`${file}:${e.line}: a helper fires '${e.name}' but no element class of ${file} lists it in static events`);
  }
  // (b) every listed event is fired: in the class's body or an ancestor's, or by a helper of this file
  // or of a module it imports (textarea.ts fires input / change through wireField from input.ts)
  const imported = [...text.matchAll(/from '\.\/([\w-]+\.ts)'/g)].map((m) => m[1]);
  const helperNames = new Set([file, ...imported].flatMap((f) => (helperEmits.get(f) ?? []).map((e) => e.name)));
  for (const [cls, C] of Classes) {
    const fired = new Set(helperNames);
    for (let K = C; K && K !== Function.prototype; K = Object.getPrototypeOf(K)) for (const e of classEmits.get(K.name) ?? []) fired.add(e.name);
    for (const name of listed(C)) {
      if (!fired.has(name)) failures.push(`${file}: ${cls} lists event '${name}' in static events but nothing fires it (no emit('${name}', ...) in the class, its ancestors or their helpers)`);
    }
    // (c) the detail type compiles against the built declarations
    for (const [name, type] of Object.entries(C.events ?? {})) {
      if (typeof type !== 'string') continue;
      checks.set(lines.length + 1, { kind: 'event', file, cls, name, type });
      lines.push(`const E${lines.length}: ${fromCache(type)} = undefined as unknown as ${fromCache(type)};`);
      eventCount++;
    }
  }
}

// the props every element has, declared once on EuiElement
const BASE = { classNames: 'PartClassNames | undefined', styles: 'PartStyles | undefined' };
imports.push(`import type { EuiElement, PartClassNames, PartStyles } from '${LIB_FROM_CACHE}/base.js';`);
for (const [name, type] of Object.entries(BASE)) {
  checks.set(lines.length + 1, { file: 'base.ts', cls: 'EuiElement', name, type });
  lines.push(`type T${lines.length} = Expect<Equal<EuiElement['${name}'], ${type}>>;`);
}

// the test: one line per prop (line numbers map back through `checks`), then the helpers
const test = `${lines.join('\n')}
${imports.join('\n')}
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
`;
mkdirSync(cache, { recursive: true });
writeFileSync(join(cache, 'props-check.ts'), `${test}export {};\n`);
writeFileSync(
  join(cache, 'tsconfig.json'),
  JSON.stringify({ compilerOptions: { strict: true, noEmit: true, module: 'nodenext', moduleResolution: 'nodenext', target: 'es2022', lib: ['es2023', 'dom', 'dom.iterable'], types: [], skipLibCheck: true, noUnusedLocals: false }, files: ['props-check.ts'] }, null, 2),
);
const tsc = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', cache, '--pretty', 'false'], { cwd: root, encoding: 'utf8' });
const seen = new Set();
for (const line of `${tsc.stdout}${tsc.stderr}`.split(/\r?\n/)) {
  if (!line.trim()) continue;
  const m = /props-check\.ts\((\d+),\d+\): error (TS\d+): (.*)$/.exec(line);
  const c = m && checks.get(Number(m[1]));
  if (!c) {
    if (!/^\s/.test(line)) failures.push(`props check: ${line}`);
    continue;
  }
  const key = `${c.file}:${c.cls}.${c.kind ?? 'prop'}.${c.name}`;
  if (seen.has(key)) continue;
  seen.add(key);
  if (c.kind === 'event') {
    failures.push(`${c.file}: ${c.cls} event '${c.name}': its detail type ${c.type} does not compile: ${m[3]} (types of other modules: import('./x.js').Name)`);
    continue;
  }
  if (m[2] === 'TS2339') failures.push(`${c.file}: ${c.cls} has no declared member for prop '${c.name}' (add \`declare ${c.name}: ${c.type};\`)`);
  else if (m[2] === 'TS2344') failures.push(`${c.file}: ${c.cls}.${c.name} is not declared as ${c.type} (check the declare line against its static props entry)`);
  else failures.push(`${c.file}: ${c.cls}.${c.name} (expected ${c.type}): ${m[3]}`);
}
if (tsc.status !== 0 && !failures.length) failures.push(`props check: tsc failed\n${tsc.stdout}${tsc.stderr}`);
if (failures.length) {
  console.error(`element-types: ${failures.length} problem(s) with the element props / events (packages/wc/lib/*.d.ts against static props, emit() calls against static events):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}

const out = `// Generated by packages/wc/scripts/element-types.mjs; do not edit by hand.
export {};

declare global {
  interface HTMLElementTagNameMap {
${tags.join('\n')}
  }
}
`;
writeFileSync(join(lib, 'elements.d.ts'), out);
const indexFile = join(lib, 'index.d.ts');
const index = readFileSync(indexFile, 'utf8');
if (!index.includes('elements.d.ts')) writeFileSync(indexFile, `/// <reference path="./elements.d.ts" />\n${index}`);
console.log(`elements.d.ts: ${tags.length} elements; props checked: ${checks.size - eventCount}; events checked: ${eventCount}`);
