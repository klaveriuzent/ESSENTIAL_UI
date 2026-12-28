// npm run smoke [-- --keep]: the npm packages as an app installs them. Every test in the repo reads the
// TypeScript source (the essential-ui-source condition); this script checks the packed files instead:
// exports maps, `files` lists, lib/*.js, the .d.ts files and the CSS entries.
//
//   1. packs core, React, Web Components and Vue (npm pack) into a temp folder outside the repo
//   2. installs the four tarballs into a throwaway app with react, react-dom, vue, typescript and vite
//      from the registry (versions from package-lock.json), install scripts off
//   3. checks: package contents, plain Node imports, server rendering (React and Vue), strict TypeScript
//      (moduleResolution bundler and nodenext, skipLibCheck false), Vite builds of tiny apps with the CSS
//   4. the React checks again with react / react-dom / @types/react 19.0.0, the Vue checks with vue 3.4.0
//      (the lowest versions the peer ranges allow)
//
// Needs the builds (npm run build:lib and npm run build:vue) and network access to the npm registry.
// --keep leaves the temp folder for debugging. Exit code 1 when any check fails.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const KEEP = process.argv.includes('--keep');
const started = Date.now();

const PACKAGES = [
  { dir: 'core', name: '@klaveriuzent/essential-ui-core' },
  { dir: 'react', name: '@klaveriuzent/essential-ui' },
  { dir: 'wc', name: '@klaveriuzent/essential-ui-wc' },
  { dir: 'vue', name: '@klaveriuzent/essential-ui-vue' },
];
// the lowest versions the peer ranges allow (packages/react: ^19.0.0, packages/vue: ^3.4.0)
const MIN = { react: '19.0.0', 'react-dom': '19.0.0', '@types/react': '19.0.0', '@types/react-dom': '19.0.0', vue: '3.4.0' };

// ---------- output ----------

const results = [];
function report(group, name, ok, note = '') {
  results.push({ group, name, ok });
  const mark = ok === 'warn' ? 'WARN' : ok ? 'PASS' : 'FAIL';
  console.log(`${mark}  [${group}] ${name}${note ? `\n        ${String(note).trim().replace(/\n/g, '\n        ')}` : ''}`);
}
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
function phase(title) {
  console.log(`\n== ${title} (${seconds(Date.now() - started)})`);
}

// ---------- processes ----------

// npm from a script: `npm run` passes its own CLI in npm_execpath; spawning npm.cmd needs a shell on Windows.
const npmCli = [process.env.npm_execpath, join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')].find(
  (p) => p && /\.c?js$/.test(p) && existsSync(p),
);
// The npm_* variables of `npm run smoke` (npm_config_local_prefix, ...) would point npm in the app at the repo.
const childEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_/i.test(k)));

function run(cmd, args, cwd, { timeout = 10 * 60_000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'], shell: cmd === 'npm' && process.platform === 'win32' });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const timer = setTimeout(() => child.kill(), timeout);
    child.on('error', (err) => (stderr += String(err)));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}
const npm = (args, cwd) => (npmCli ? run(process.execPath, [npmCli, ...args], cwd) : run('npm', args, cwd));
const node = (args, cwd) => run(process.execPath, args, cwd);

/** Runs a check script in an app; it prints one `@@{json}` line per check. */
async function runChecks(group, app, script) {
  const res = await node([join('checks', script)], app);
  let seen = 0;
  for (const line of res.stdout.split('\n')) {
    if (!line.startsWith('@@')) continue;
    const r = JSON.parse(line.slice(2));
    seen++;
    report(group, r.name, r.ok === 'warn' ? 'warn' : r.ok, r.note);
  }
  if (res.code !== 0 || !seen) report(group, `${script} ran to the end`, false, `exit code ${res.code}\n${res.stderr.slice(-2000)}`);
}

// ---------- 1. builds ----------

const BUILDS = {
  'npm run build:lib': ['packages/core/lib/index.js', 'packages/react/lib/essential-ui.js', 'packages/react/lib/style.css', 'packages/react/lib/tailwind.css', 'packages/react/types/index.d.ts'],
  'npm run build:vue': ['packages/core/lib/index.js', 'packages/wc/lib/index.js', 'packages/wc/dist/essential-ui-wc.js', 'packages/wc/dist/style.css', 'packages/vue/lib/index.js', 'packages/vue/lib/index.d.ts'],
};
const missing = Object.entries(BUILDS).filter(([, files]) => files.some((f) => !existsSync(join(root, f))));
if (missing.length) {
  for (const [cmd, files] of missing) console.error(`Missing ${files.filter((f) => !existsSync(join(root, f))).join(', ')}: run ${cmd} first.`);
  process.exit(2);
}
// A build older than its source is packed as it is: say so (a stale build is not a packaging fault).
const newest = (dir) => Math.max(0, ...readdirSync(dir, { recursive: true }).map((f) => statSync(join(dir, String(f))).mtimeMs));
for (const [pkg, out, cmd] of [
  ['core', 'packages/core/lib/.build-stamp', 'npm run build:lib'],
  ['react', 'packages/react/lib/essential-ui.js', 'npm run build:lib'],
  ['wc', 'packages/wc/dist/essential-ui-wc.js', 'npm run build:vue'],
  ['vue', 'packages/vue/lib/.build-stamp', 'npm run build:vue'],
]) {
  const built = existsSync(join(root, out)) ? statSync(join(root, out)).mtimeMs : 0;
  if (newest(join(root, 'packages', pkg, 'src')) > built) console.warn(`note: packages/${pkg}/src changed after the last build; run ${cmd} to test the current source.`);
}

const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')).packages;
const locked = (name) => lock[`node_modules/${name}`]?.version ?? 'latest';

const tmp = mkdtempSync(join(tmpdir(), 'eui-smoke-'));
let exitCode = 0;
try {
  // ---------- 2. pack and install ----------
  phase('Pack');
  const tarballs = join(tmp, 'tarballs');
  mkdirSync(tarballs);
  const packed = await npm(['pack', ...PACKAGES.flatMap((p) => ['--workspace', `packages/${p.dir}`]), '--pack-destination', tarballs, '--json', '--ignore-scripts'], root);
  if (packed.code !== 0) throw new Error(`npm pack failed:\n${packed.stderr}`);
  // npm 12 prints an object keyed by package name, older versions an array
  const packInfo = Object.values(JSON.parse(packed.stdout.slice(packed.stdout.search(/^[[{]/m))));
  for (const p of PACKAGES) {
    const info = packInfo.find((i) => i.name === p.name);
    if (!info) throw new Error(`npm pack did not pack ${p.name}`);
    p.tarball = join(tarballs, info.filename);
    p.files = new Set(info.files.map((f) => f.path.replace(/\\/g, '/')));
    p.version = info.version;
    console.log(`  ${info.filename}: ${info.entryCount} files, ${(info.size / 1024).toFixed(0)} kB packed`);
  }

  phase('Install (main app and the peer-minimum app, in parallel)');
  const apps = {
    main: { dir: join(tmp, 'app'), extra: { react: locked('react'), 'react-dom': locked('react-dom'), '@types/react': locked('@types/react'), '@types/react-dom': locked('@types/react-dom'), vue: locked('vue'), typescript: locked('typescript'), vite: locked('vite'), tailwindcss: locked('tailwindcss'), '@tailwindcss/vite': locked('@tailwindcss/vite'), '@vitejs/plugin-react': locked('@vitejs/plugin-react') } },
    min: { dir: join(tmp, 'app-min'), extra: { ...MIN, typescript: locked('typescript') } },
  };
  for (const [key, app] of Object.entries(apps)) {
    mkdirSync(join(app.dir, 'checks'), { recursive: true });
    const deps = Object.fromEntries(PACKAGES.map((p) => [p.name, `file:${posix.join('..', 'tarballs', posix.basename(p.tarball.replace(/\\/g, '/')))}`]));
    writeFileSync(
      join(app.dir, 'package.json'),
      `${JSON.stringify(
        {
          name: `eui-smoke-${key}`,
          version: '0.0.0',
          private: true,
          type: 'module',
          dependencies: { ...deps, ...app.extra },
          // the tarballs depend on each other with exact versions: the local files win over any registry
          overrides: Object.fromEntries(PACKAGES.map((p) => [p.name, `$${p.name}`])),
        },
        null,
        2,
      )}\n`,
    );
    writeFileSync(join(app.dir, '.npmrc'), 'ignore-scripts=true\naudit=false\nfund=false\nupdate-notifier=false\n');
    writeCheckFiles(app.dir);
  }
  const installs = await Promise.all(Object.values(apps).map((app) => npm(['install', '--no-audit', '--no-fund', '--loglevel=error'], app.dir)));
  Object.keys(apps).forEach((key, i) => {
    const r = installs[i];
    const label = key === 'main' ? `lock versions: react ${apps.main.extra.react}, vue ${apps.main.extra.vue}, typescript ${apps.main.extra.typescript}, vite ${apps.main.extra.vite}` : `react ${MIN.react}, @types/react ${MIN['@types/react']}, vue ${MIN.vue}`;
    report('install', `${key} app (${label})`, r.code === 0, r.code === 0 ? '' : r.stderr.slice(-3000));
  });
  if (installs.some((r) => r.code !== 0)) throw new Error('install failed');

  // ---------- 3e. package contents ----------
  phase('Package contents');
  contentChecks(apps.main.dir);

  // ---------- 3a-c, 4. Node, SSR, types ----------
  phase('Plain Node imports, server rendering, types (main and peer-minimum apps, in parallel)');
  const types = (app, group) => [
    ['react', 'bundler'], ['react', 'nodenext'], ['vue', 'bundler'], ['vue', 'nodenext'],
    ...(group === 'types' ? [['core-wc', 'bundler'], ['core-wc', 'nodenext']] : []),
  ].map(([file, mode]) => async () => {
    const res = await node([join(app, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', `tsconfig.${file}.${mode}.json`], app);
    const out = (res.stdout + res.stderr).trim();
    const errors = out.split('\n').filter((l) => /error TS\d+/.test(l));
    const outside = errors.filter((l) => !/@klaveriuzent|^types[\\/]/.test(l));
    report(group, `tsc strict, skipLibCheck false, moduleResolution ${mode}: ${file}`, res.code === 0, res.code === 0 ? '' : `${errors.length} errors${outside.length ? ` (${outside.length} outside the ESSENTIAL UI packages and the test files)` : ''}\n${out.split('\n').slice(0, 25).join('\n')}`);
  });
  const jobs = [
    () => runChecks('node', apps.main.dir, 'node-imports.mjs'),
    () => runChecks('ssr', apps.main.dir, 'ssr-react.mjs'),
    () => runChecks('ssr', apps.main.dir, 'ssr-vue.mjs'),
    () => runChecks('min ssr', apps.min.dir, 'ssr-react.mjs'),
    () => runChecks('min ssr', apps.min.dir, 'ssr-vue.mjs'),
    ...types(apps.main.dir, 'types'),
    ...types(apps.min.dir, 'min types'),
  ];
  // a few at a time: tsc is memory-hungry
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) await queue.shift()();
  }));
  const minVersions = JSON.parse((await node(['-p', 'JSON.stringify(["react","react-dom","vue","@types/react"].map((n) => n + " " + require(n + "/package.json").version))'], apps.min.dir)).stdout);
  console.log(`  peer-minimum app has: ${minVersions.join(', ')}`);

  // ---------- 3d. bundler ----------
  phase('Vite builds');
  await runChecks('vite', apps.main.dir, 'vite-builds.mjs');
} catch (err) {
  report('smoke', 'run', false, err.stack ?? err);
} finally {
  const failed = results.filter((r) => r.ok === false);
  const warned = results.filter((r) => r.ok === 'warn');
  console.log(`\n${results.length - failed.length - warned.length} passed, ${warned.length} warnings, ${failed.length} failed in ${seconds(Date.now() - started)}`);
  if (failed.length) {
    exitCode = 1;
    for (const r of failed) console.log(`  FAIL [${r.group}] ${r.name}`);
  }
  if (KEEP) console.log(`kept ${tmp}`);
  else {
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    if (failed.length) console.log('run with --keep to look at the app (npm run smoke -- --keep)');
  }
}
process.exit(exitCode);

// ---------- package contents (3e) ----------

function contentChecks(app) {
  const STRAY = [
    [/\.map$/, 'source map'],
    [/(^|\/)(tests?|__tests__|__snapshots__)\//, 'test folder'],
    [/\.(test|spec)\.[cm]?[jt]sx?$/, 'test file'],
    [/(^|\/)\.build-stamp$/, 'build stamp'],
    [/\.tsbuildinfo$/, 'tsbuildinfo'],
    [/(^|\/)tsconfig[^/]*\.json$/, 'tsconfig'],
    [/(^|\/)\.env/, '.env file'],
    [/(^|\/)node_modules\//, 'node_modules'],
    [/(^|\/)(\.DS_Store|Thumbs\.db|npm-debug\.log.*)$/, 'OS / log file'],
    [/(^|\/)vite\.config\.[cm]?[jt]s$|(^|\/)build-entry\.js$/, 'build config'],
    [/^scripts\//, "build tool (the package's scripts/ folder)"],
    [/\.tgz$/, 'tarball'],
  ];
  const byName = new Map(PACKAGES.map((p) => [p.name, p]));
  for (const p of PACKAGES) {
    const pkgDir = join(app, 'node_modules', ...p.name.split('/'));
    const manifest = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
    p.manifest = manifest;
    const files = p.files;

    // stray files
    const stray = [...files].flatMap((f) => STRAY.filter(([re]) => re.test(f)).map(([, why]) => `${f} (${why})`));
    const tops = new Set(manifest.files.filter((f) => !f.startsWith('!')).map((f) => f.replace(/\/.*$/, '')));
    const outside = [...files].filter((f) => !tops.has(f.split('/')[0]) && f !== 'package.json');
    report('contents', `${p.name}: no source maps, tests, build stamps or stray files (${files.size} files)`, !stray.length && !outside.length, [...stray, ...outside.map((f) => `${f} (not in "files")`)].join('\n'));

    // main / module / types fields
    const fields = ['main', 'module', 'types'].filter((k) => manifest[k]).map((k) => [k, manifest[k].replace(/^\.\//, '')]);
    const badFields = fields.filter(([, f]) => !files.has(f));
    report('contents', `${p.name}: ${fields.map(([k]) => k).join(', ')} point at packed files`, !badFields.length, badFields.map(([k, f]) => `${k}: ${f} missing`).join('\n'));

    // every exports target exists; wildcard targets: each match has its types (and source) counterpart
    const problems = [];
    const internal = [];
    // keys mapped to null close a path on purpose ("./components/*": null); the patterns skip what they close
    const closed = Object.keys(manifest.exports).filter((k) => manifest.exports[k] === null).map((k) => k.replace(/^\.\//, '').replace(/\*$/, ''));
    const isClosed = (sub) => closed.some((c) => (c.endsWith('/') ? sub.startsWith(c) : sub === c));
    for (const [key, value] of Object.entries(manifest.exports)) {
      if (value === null) continue;
      const targets = flattenTargets(value);
      if (!key.includes('*')) {
        for (const [cond, t] of targets) if (!files.has(t.replace(/^\.\//, ''))) problems.push(`"${key}" (${cond}) -> ${t} is not in the tarball`);
        continue;
      }
      const [lead] = targets.filter(([cond]) => cond === 'default' || cond === 'import').concat(targets);
      const re = patternRe(lead[1]);
      const matches = [...files].map((f) => f.match(re)?.[1]).filter((m) => m !== undefined && !isClosed(key.replace(/^\.\//, '').replace('*', m)));
      if (!matches.length) problems.push(`"${key}" -> ${lead[1]} matches no file`);
      const missingFor = (m) => targets.map(([cond, t]) => [cond, t.replace(/^\.\//, '').replace('*', m)]).filter(([, f]) => !files.has(f));
      // A pattern like "./*" also reaches the modules in subfolders. When none of those has its types, they
      // are internal modules the pattern opens by accident: a warning, not a broken entry. The same for the
      // main entry's own file reached again through the pattern ("./essential-ui" -> lib/essential-ui.js).
      const nested = matches.filter((m) => m.includes('/'));
      const nestedUntyped = nested.length > 0 && nested.every((m) => missingFor(m).length);
      const mainFile = resolveExport(manifest.exports, '.', ['import', 'default']);
      for (const m of matches) {
        const miss = missingFor(m);
        if (!miss.length) continue;
        if ((nestedUntyped && m.includes('/')) || lead[1].replace('*', m) === mainFile) internal.push(m);
        else problems.push(...miss.map(([cond, f]) => `"${key}" with * = ${m}: ${cond} -> ${f} missing`));
      }
    }
    report('contents', `${p.name}: every file the exports map points at is in the tarball`, !problems.length, problems.slice(0, 20).join('\n'));
    if (internal.length) report('contents', `${p.name}: the exports map also opens ${internal.length} internal modules, without types`, 'warn', `e.g. ${p.name}/${internal[0]}`);

    // relative imports inside shipped .js / .d.ts resolve to shipped files; bare imports are declared
    const declared = new Set([p.name, ...Object.keys(manifest.dependencies ?? {}), ...Object.keys(manifest.peerDependencies ?? {})]);
    const broken = [];
    const undeclared = new Set();
    for (const f of files) {
      if (!/\.(m?js|d\.ts)$/.test(f)) continue;
      const code = readFileSync(join(pkgDir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/(?!\/).*$/gm, '');
      const dts = f.endsWith('.d.ts');
      // import / export statements; in .d.ts also import('...') types and reference paths (in .js those
      // can be plain strings: the wc bundle carries type names like "import('./date-picker.js').X")
      const specs = [...code.matchAll(/^\s*(?:import\s*['"]([^'"]+)['"]|(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"])/gm)].map((m) => m[1] ?? m[2]);
      if (dts) specs.push(...[...code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)|<reference\s+path=['"]([^'"]+)['"]/g)].map((m) => m[1] ?? m[2]));
      for (const spec of specs) {
        if (spec.startsWith('.')) {
          const target = posix.normalize(posix.join(posix.dirname(f), spec));
          const candidates = dts ? [target.replace(/\.js$/, '.d.ts'), target, `${target}.d.ts`] : [target];
          if (!candidates.some((c) => files.has(c))) broken.push(`${f}: '${spec}'`);
        } else if (!spec.startsWith('node:')) {
          const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
          if (!declared.has(pkg)) undeclared.add(`${pkg} (${f})`);
          // a subpath of a sibling package must be in that package's exports and tarball
          const sibling = byName.get(pkg);
          if (sibling && spec !== pkg) {
            const sub = `.${spec.slice(pkg.length)}`;
            const resolved = resolveExport(JSON.parse(readFileSync(join(root, 'packages', sibling.dir, 'package.json'), 'utf8')).exports, sub, dts ? ['types', 'import', 'default'] : ['import', 'default']);
            if (!resolved || !sibling.files.has(resolved.replace(/^\.\//, ''))) broken.push(`${f}: '${spec}' (${resolved ? `${resolved} not packed` : 'not exported'})`);
          }
        }
      }
    }
    report('contents', `${p.name}: relative imports and imports of the sibling packages resolve to packed files`, !broken.length, broken.slice(0, 20).join('\n'));
    report('contents', `${p.name}: every imported package is a dependency or peer`, !undeclared.size, [...undeclared].slice(0, 20).join('\n'));
  }

  // one copy of each package, from the tarballs (not the registry, not nested)
  const nested = readdirSync(join(app, 'node_modules'), { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => /node_modules\/@klaveriuzent\/[^/]+\/package\.json$/.test(f));
  const versions = PACKAGES.map((p) => `${p.name}@${p.manifest.version}`);
  const wrong = PACKAGES.filter((p) => p.manifest.version !== p.version);
  report('contents', 'the app has one copy of each package, from the tarballs', !nested.length && !wrong.length, [...nested, ...wrong.map((p) => `${p.name} is ${p.manifest.version}`)].join('\n') || versions.join(', '));
}

function flattenTargets(value, cond = 'default') {
  if (typeof value === 'string') return [[cond, value]];
  if (value === null) return [];
  return Object.entries(value).flatMap(([c, v]) => flattenTargets(v, c));
}
function patternRe(target) {
  const [a, b] = target.replace(/^\.\//, '').split('*');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${esc(a)}(.+)${esc(b)}$`);
}
/** Node's exports resolution, enough for these packages: exact key, else the longest matching pattern. */
function resolveExport(exports, sub, conditions) {
  const pick = (v, star) => {
    if (typeof v === 'string') return v.replace('*', star ?? '');
    for (const [c, t] of Object.entries(v ?? {})) if (conditions.includes(c)) return pick(t, star);
    return null;
  };
  if (exports[sub]) return pick(exports[sub]);
  const keys = Object.keys(exports).filter((k) => k.includes('*')).sort((x, y) => y.indexOf('*') - x.indexOf('*'));
  for (const k of keys) {
    const [a, b] = k.split('*');
    if (sub.startsWith(a) && sub.endsWith(b) && sub.length >= a.length + b.length) return pick(exports[k], sub.slice(a.length, sub.length - b.length));
  }
  return null;
}

// ---------- check files written into the apps ----------

function writeCheckFiles(app) {
  const w = (file, text) => {
    mkdirSync(dirname(join(app, file)), { recursive: true });
    writeFileSync(join(app, file), `${text.trim()}\n`);
  };

  w('checks/_check.mjs', `
// One line per check for scripts/pack-smoke.mjs: @@{"name","ok","note"}
export async function check(name, fn) {
  let line;
  try {
    const note = await fn();
    line = { name, ok: true, note: note ?? '' };
  } catch (err) {
    line = err?.warn ? { name, ok: 'warn', note: err.message } : { name, ok: false, note: String(err?.stack ?? err).split('\\n').slice(0, 8).join('\\n') };
  }
  console.log('@@' + JSON.stringify(line));
}
export function assert(cond, message) {
  if (!cond) throw new Error(message);
}
export function warn(message) {
  return Object.assign(new Error(message), { warn: true });
}
`);

  // 3a. plain Node ESM, no source condition
  w('checks/node-imports.mjs', `
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { check, assert, warn } from './_check.mjs';

const PKGS = ['@klaveriuzent/essential-ui-core', '@klaveriuzent/essential-ui', '@klaveriuzent/essential-ui-wc', '@klaveriuzent/essential-ui-vue'];
for (const pkg of PKGS) {
  await check(pkg + ': every exact exports key resolves to a file', () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(pkg + '/package.json')), 'utf8'));
    // null = a path closed on purpose
    const keys = Object.keys(manifest.exports).filter((k) => !k.includes('*') && manifest.exports[k] !== null);
    for (const k of keys) {
      const file = fileURLToPath(import.meta.resolve(pkg + k.slice(1)));
      assert(existsSync(file), k + ' -> ' + file + ' does not exist');
    }
    return keys.join(' ');
  });
}

await check('core: main entry', async () => {
  const core = await import('@klaveriuzent/essential-ui-core');
  assert(core.tw('px-4 py-2 rounded-md', 'p-0') === 'rounded-md p-0', 'tw() gave ' + core.tw('px-4 py-2 rounded-md', 'p-0'));
  const words = core.terbilang(1500);
  assert(/seribu lima ratus/i.test(words), 'terbilang(1500) gave ' + words);
  const tax = core.computeTax(1_000_000, { ppnRate: 0.11 });
  assert(tax && typeof tax === 'object', 'computeTax() gave ' + tax);
  return Object.keys(core).length + ' exports';
});
await check('core: deep modules (time.js, LineItems/lineItems.js, locale/en_US.js)', async () => {
  const time = await import('@klaveriuzent/essential-ui-core/time.js');
  assert(typeof time.relativeTime === 'function', 'relativeTime missing');
  const items = await import('@klaveriuzent/essential-ui-core/LineItems/lineItems.js');
  assert(items.amountOf({ qty: 2, price: 1500 }) >= 0, 'amountOf failed');
  const { enUS } = await import('@klaveriuzent/essential-ui-core/locale/en_US.js');
  assert(enUS && typeof enUS === 'object', 'enUS missing');
});

const DEEP = ['Button', 'Card', 'Table', 'Form', 'Input', 'Select', 'DatePicker', 'Modal', 'ConfigProvider', 'Tabs', 'LineItems', 'TaxSummary', 'ApprovalFlow', 'Bar'];
await check('React: deep entries (' + DEEP.join(', ') + ')', async () => {
  const failed = [];
  for (const name of DEEP) {
    try {
      const m = await import('@klaveriuzent/essential-ui/' + name);
      if (!m.default) failed.push(name + ': no default export');
    } catch (err) {
      failed.push(name + ': ' + String(err.message ?? err).split('\\n')[0]);
    }
  }
  assert(!failed.length, failed.join('\\n'));
});
await check('React: main entry in plain Node (it imports no CSS; the font comes with style.css / tailwind.css)', async () => {
  const m = await import('@klaveriuzent/essential-ui');
  assert(m.Button && m.Table && m.ConfigProvider, 'components missing from the main entry');
  return Object.keys(m).length + ' exports';
});
await check('React: internal modules are not importable (components/*, lib/*)', async () => {
  for (const path of ['components/Button/Button', 'lib/icons']) {
    let code = null;
    try {
      await import('@klaveriuzent/essential-ui/' + path);
    } catch (err) {
      code = err.code;
    }
    assert(code === 'ERR_PACKAGE_PATH_NOT_EXPORTED', path + ' should be closed, got ' + code);
  }
});

await check('Web Components: main entry and button.js import on the server without a DOM, registering nothing', async () => {
  assert(typeof globalThis.customElements === 'undefined', 'this Node has customElements');
  const wc = await import('@klaveriuzent/essential-ui-wc');
  assert(typeof wc.configure === 'function' && wc.EuiButton, 'configure / EuiButton missing');
  await import('@klaveriuzent/essential-ui-wc/button.js');
  return Object.keys(wc).length + ' exports';
});
await check('Web Components: bundle export imports on the server without a DOM', async () => {
  const b = await import('@klaveriuzent/essential-ui-wc/bundle');
  assert(typeof b.configure === 'function' && typeof b.modal === 'object', 'configure / modal missing');
});

await check('Vue: main entry', async () => {
  const vue = await import('@klaveriuzent/essential-ui-vue');
  assert(typeof vue.default?.install === 'function', 'default export is not a plugin');
  for (const n of ['EuiButton', 'EuiInput', 'EuiTable', 'EuiSelect', 'configure', 'confirm', 'euiComponent']) assert(vue[n], n + ' missing');
  return Object.keys(vue).length + ' exports';
});
`);

  // 3b. server rendering, React
  w('checks/ssr-react.mjs', `
import { createElement as h, version } from 'react';
import { renderToString } from 'react-dom/server';
import { check, assert } from './_check.mjs';
import Button from '@klaveriuzent/essential-ui/Button';
import Card from '@klaveriuzent/essential-ui/Card';
import Table from '@klaveriuzent/essential-ui/Table';
import Form from '@klaveriuzent/essential-ui/Form';
import Input from '@klaveriuzent/essential-ui/Input';
import Select from '@klaveriuzent/essential-ui/Select';
import DatePicker from '@klaveriuzent/essential-ui/DatePicker';
import ConfigProvider from '@klaveriuzent/essential-ui/ConfigProvider';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';

const logged = [];
console.error = (...args) => logged.push(args.map(String).join(' ').split('\\n')[0]);
async function render(name, element, expect) {
  await check('React ' + version + ' renderToString: ' + name, () => {
    logged.length = 0;
    const html = renderToString(element);
    for (const text of expect) assert(html.includes(text), 'output lacks ' + JSON.stringify(text) + ': ' + html.slice(0, 300));
    return html.length + ' chars' + (logged.length ? '; console.error: ' + logged.slice(0, 3).join(' | ') : '');
  });
}

const rows = [
  { no: 'PO-001', vendor: 'PT Alfa Jaya', amount: 3000 },
  { no: 'PO-002', vendor: 'CV Beta Mandiri', amount: 1250 },
];
const columns = [
  { title: 'Number', dataIndex: 'no', sorter: true },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right' },
];
await render('Button', h(Button, { type: 'primary' }, 'Approve'), ['Approve', '<button']);
await render('Card with Button', h(Card, { title: 'Purchase request PR-0012' }, h(Button, null, 'Open')), ['PR-0012', 'Open']);
await render('Table with rows', h(Table, { rowKey: 'no', columns, dataSource: rows }), ['PO-001', 'CV Beta Mandiri', '<table']);
await render(
  'Form with Input, Select and DatePicker',
  h(Form, { layout: 'vertical', initialValues: { vendor: 'PT Alfa Jaya' } },
    h(Form.Item, { label: 'Vendor', name: 'vendor' }, h(Input, { placeholder: 'Vendor name' })),
    h(Form.Item, { label: 'Unit', name: 'unit' }, h(Select, { options: [{ value: 'pcs', label: 'Pieces' }] })),
    h(Form.Item, { label: 'Needed by', name: 'neededBy' }, h(DatePicker, null))),
  ['<form', 'Vendor', 'Vendor name'],
);
await render('ConfigProvider (enUS) around a Button', h(ConfigProvider, { locale: enUS }, h(Button, null, 'Save')), ['Save']);
`);

  // 3b. server rendering, Vue
  w('checks/ssr-vue.mjs', `
import { createSSRApp, h, version } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { check, assert } from './_check.mjs';
import EssentialUI, { EuiButton, EuiCard, EuiInput, EuiSelect, EuiTable, EuiTabs } from '@klaveriuzent/essential-ui-vue';

async function render(name, vnode, expect) {
  await check('Vue ' + version + ' renderToString: ' + name, async () => {
    const warnings = [];
    const app = createSSRApp({ render: vnode });
    app.config.warnHandler = (msg) => warnings.push(msg);
    app.use(EssentialUI, { componentSize: 'middle' });
    const html = await renderToString(app);
    for (const text of expect) assert(html.includes(text), 'output lacks ' + JSON.stringify(text) + ': ' + html.slice(0, 300));
    assert(!warnings.length, 'Vue warnings: ' + warnings.slice(0, 3).join(' | '));
    return html.length + ' chars';
  });
}

const rows = [{ no: 'PO-001', vendor: 'PT Alfa Jaya' }];
await render('EuiButton', () => h(EuiButton, { type: 'primary' }, () => 'Approve'), ['<eui-button', 'type="primary"', 'Approve']);
await render('EuiInput with a value', () => h(EuiInput, { modelValue: 'PT Alfa Jaya', name: 'vendor', allowClear: true }), ['<eui-input', 'name="vendor"']);
await render('EuiSelect with options', () => h(EuiSelect, { options: [{ value: 'pcs', label: 'Pieces' }], placeholder: 'Unit' }), ['<eui-select']);
await render('EuiTable with rows', () => h(EuiTable, { rowKey: 'no', columns: [{ title: 'Number', dataIndex: 'no' }], dataSource: rows }), ['<eui-table']);
await render('EuiCard with named slots', () => h(EuiCard, { title: 'PR-0012' }, { default: () => 'Office chairs', extra: () => h('a', { href: '/pr/12' }, 'Open') }), ['<eui-card', 'slot="extra"', 'Office chairs']);
await render('EuiTabs with tab slots', () => h(EuiTabs, { items: [{ key: 'general', label: 'General' }], activeKey: 'general' }, { general: () => 'Requester' }), ['<eui-tabs', 'Requester']);
`);

  // 3c. types: one tsconfig per file and resolution mode
  w('types/react.tsx', `
import { Button, ConfigProvider, Form, Input, Select, Table, enUS, terbilang } from '@klaveriuzent/essential-ui';
import type { ButtonProps, FormInstance, InputProps, SelectProps, TableColumn } from '@klaveriuzent/essential-ui';
import ButtonDeep from '@klaveriuzent/essential-ui/Button';
import TableDeep from '@klaveriuzent/essential-ui/Table';
import { computeTax } from '@klaveriuzent/essential-ui-core';

interface Row {
  no: string;
  vendor: string;
  amount: number;
}
const rows: Row[] = [{ no: 'PO-001', vendor: 'PT Alfa Jaya', amount: 3000 }];
const columns: TableColumn<Row>[] = [
  { title: 'Number', dataIndex: 'no' },
  { title: 'Amount', dataIndex: 'amount', align: 'right' },
];
const primary: ButtonProps = { type: 'primary' };
// @ts-expect-error not a button type: proves the props are typed, not any
const wrong: ButtonProps = { type: 'nope' };
const input: InputProps = { placeholder: 'Vendor name' };
const select: SelectProps = { options: [{ value: 'pcs', label: 'Pieces' }] };
export const words: string = terbilang(computeTax(1_000_000).total ?? 0);

export function App({ form }: { form?: FormInstance<{ vendor: string }> }) {
  return (
    <ConfigProvider locale={enUS}>
      <Button {...primary}>Approve</Button>
      <ButtonDeep type="default" onClick={(e) => e.preventDefault()}>Back</ButtonDeep>
      <Table<Row> rowKey="no" columns={columns} dataSource={rows} />
      <TableDeep<Row> rowKey="no" columns={columns} dataSource={rows} />
      <Form form={form} layout="vertical">
        <Form.Item label="Vendor" name="vendor">
          <Input {...input} />
        </Form.Item>
        <Form.Item label="Unit" name="unit">
          <Select {...select} />
        </Form.Item>
      </Form>
    </ConfigProvider>
  );
}
export { wrong };
`);
  w('types/vue.ts', `
import { createApp, defineComponent, h, ref } from 'vue';
import EssentialUI, { EuiButton, EuiInput, EuiSelect, EuiTable, configure, confirm } from '@klaveriuzent/essential-ui-vue';
import type { EuiButtonProps, EuiSelectProps } from '@klaveriuzent/essential-ui-vue';

const button: EuiButtonProps = { type: 'primary', danger: true };
// @ts-expect-error not a button type: proves the props are typed, not any
const wrong: EuiButtonProps = { type: 'nope' };
const select: EuiSelectProps = { options: [{ value: 'pcs', label: 'Pieces' }], allowClear: true };

const App = defineComponent({
  setup() {
    const vendor = ref('');
    return () => [
      h(EuiButton, button, () => 'Approve'),
      h(EuiInput, { modelValue: vendor.value, 'onUpdate:modelValue': (v: unknown) => (vendor.value = String(v)) }),
      h(EuiSelect, select),
      h(EuiTable, { rowKey: 'no', columns: [{ title: 'Number', dataIndex: 'no' }], dataSource: [{ no: 'PO-001' }] }),
    ];
  },
});
configure({ componentSize: 'middle' });
confirm({ title: 'Delete draft?' });
createApp(App).use(EssentialUI, { theme: { primary: '#7c3aed' } }).mount('#app');
export { wrong };
`);
  w('types/core-wc.ts', `
import { computeTax, cx, terbilang, tw } from '@klaveriuzent/essential-ui-core';
import { relativeTime } from '@klaveriuzent/essential-ui-core/time.js';
import { amountOf } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';
import { configure, EuiButton, EuiSelect, modal } from '@klaveriuzent/essential-ui-wc';
import type { EuiConfig } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/button.js';

const tax = computeTax(1_000_000, { ppnRate: 0.11 });
const text: string = tw('px-4 py-2', cx('p-0', false && 'hidden')) + terbilang(1500) + relativeTime(Date.now()) + amountOf({ qty: 1 });
// @ts-expect-error terbilang takes an amount, not an object
terbilang({});

const select: EuiSelect | null = document.querySelector('eui-select');
const button: HTMLElementTagNameMap['eui-button'] = document.createElement('eui-button');
const same: EuiButton = button;
const options: EuiConfig = { componentSize: 'small' };
configure(options);
modal.confirm({ title: 'Delete draft?' });
export { select, same, tax, text };
`);
  const base = {
    strict: true,
    skipLibCheck: false,
    noEmit: true,
    target: 'ES2022',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    jsx: 'react-jsx',
    isolatedModules: true,
    verbatimModuleSyntax: true,
    // side-effect imports (import './button.js') must resolve too, also inside the packages' .d.ts files
    noUncheckedSideEffectImports: true,
    types: [],
  };
  for (const [file, src] of [['react', 'types/react.tsx'], ['vue', 'types/vue.ts'], ['core-wc', 'types/core-wc.ts']]) {
    w(`tsconfig.${file}.bundler.json`, JSON.stringify({ compilerOptions: { ...base, module: 'ESNext', moduleResolution: 'bundler' }, files: [src] }, null, 2));
    w(`tsconfig.${file}.nodenext.json`, JSON.stringify({ compilerOptions: { ...base, module: 'NodeNext', moduleResolution: 'NodeNext' }, files: [src] }, null, 2));
  }

  // 3d. Vite builds of tiny apps, imports as the READMEs show them
  w('checks/vite-builds.mjs', `
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { check, assert } from './_check.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const CASES = [
  {
    name: 'React main entry + style.css',
    react: true,
    main: "import '@klaveriuzent/essential-ui/style.css';\\nimport { Button, Card, Table, ConfigProvider, enUS } from '@klaveriuzent/essential-ui';\\nimport { createElement as h } from 'react';\\nimport { createRoot } from 'react-dom/client';\\ncreateRoot(document.getElementById('app')).render(h(ConfigProvider, { locale: enUS }, h(Card, { title: 'PR-0012' }, h(Button, { type: 'primary' }, 'Approve'), h(Table, { columns: [], dataSource: [] }))));",
    expect: { css: ['--color-primary'], assets: /\\.woff2$/ },
  },
  {
    name: 'React deep entry (Button)',
    react: true,
    main: "import Button from '@klaveriuzent/essential-ui/Button';\\nimport { createElement as h } from 'react';\\nimport { createRoot } from 'react-dom/client';\\ncreateRoot(document.getElementById('app')).render(h(Button, null, 'Save'));",
    expect: {},
  },
  {
    name: 'React + Tailwind v4 (tailwind.css)',
    react: true,
    tailwind: true,
    css: '@import "tailwindcss";\\n@import "@klaveriuzent/essential-ui/tailwind.css";',
    main: "import './style.css';\\nimport { Button } from '@klaveriuzent/essential-ui';\\nimport { createElement as h } from 'react';\\nimport { createRoot } from 'react-dom/client';\\ncreateRoot(document.getElementById('app')).render(h(Button, null, 'Save'));",
    expect: { css: ['--color-primary', '.inline-flex', 'Source Sans 3 Variable'], assets: /\\.woff2$/ },
  },
  {
    name: 'Core + Tailwind v4 (core tailwind.css)',
    tailwind: true,
    css: '@import "tailwindcss";\\n@import "@klaveriuzent/essential-ui-core/tailwind.css";',
    main: "import './style.css';\\nimport { computeTax, terbilang, tw } from '@klaveriuzent/essential-ui-core';\\nimport { amountOf } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';\\ndocument.title = tw('p-2', 'p-0') + terbilang(1500) + JSON.stringify(computeTax(1000)) + amountOf({ qty: 1 });",
    expect: { css: ['--color-primary', '.inline-flex'] },
  },
  {
    name: 'Web Components: main entry + style.css + button.js',
    main: "import '@klaveriuzent/essential-ui-wc';\\nimport '@klaveriuzent/essential-ui-wc/style.css';\\nimport '@klaveriuzent/essential-ui-wc/button.js';\\ndocument.body.append(document.createElement('eui-button'));",
    expect: { css: ['--color-primary', 'data-eui-host'] },
  },
  {
    name: 'Web Components: bundle export + host.css',
    main: "import { configure, modal } from '@klaveriuzent/essential-ui-wc/bundle';\\nimport '@klaveriuzent/essential-ui-wc/host.css';\\nconfigure({ componentSize: 'small' });\\nwindow.modal = modal;",
    expect: { css: ['data-eui-host'] },
  },
  {
    name: 'Web Components + Tailwind v4 (wc tailwind.css)',
    tailwind: true,
    css: '@import "tailwindcss";\\n@import "@klaveriuzent/essential-ui-wc/tailwind.css";',
    main: "import './style.css';\\nimport '@klaveriuzent/essential-ui-wc';",
    expect: { css: ['--color-primary', 'data-eui-host', '.inline-flex'] },
  },
  {
    name: 'Vue plugin + wc style.css',
    main: "import { createApp, h } from 'vue';\\nimport EssentialUI, { EuiButton } from '@klaveriuzent/essential-ui-vue';\\nimport '@klaveriuzent/essential-ui-wc/style.css';\\ncreateApp({ render: () => h(EuiButton, { type: 'primary' }, () => 'Approve') }).use(EssentialUI, { theme: { primary: '#7c3aed' } }).mount('#app');",
    expect: { css: ['--color-primary'] },
  },
];

for (const c of CASES) {
  await check('vite build: ' + c.name, async () => {
    const dir = join(here, 'vite', c.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase());
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), '<!doctype html><html><body><div id="app"></div><script type="module" src="./main.js"></script></body></html>\\n');
    writeFileSync(join(dir, 'main.js'), c.main + '\\n');
    if (c.css) writeFileSync(join(dir, 'style.css'), c.css + '\\n');
    const warnings = [];
    const logger = { info() {}, warn: (m) => warnings.push(m), warnOnce: (m) => warnings.push(m), error: (m) => warnings.push(m), clearScreen() {}, hasErrorLogged: () => false, hasWarned: false };
    const out = await build({ root: dir, configFile: false, customLogger: logger, plugins: [...(c.react ? [react()] : []), ...(c.tailwind ? [tailwindcss()] : [])], build: { write: false, reportCompressedSize: false } });
    const files = [out].flat().flatMap((o) => o.output);
    const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => String(f.source)).join('\\n');
    const js = files.filter((f) => f.type === 'chunk');
    assert(js.length, 'no JavaScript emitted');
    for (const s of c.expect.css ?? []) assert(css.includes(s), 'CSS lacks ' + s + ' (' + css.length + ' chars of CSS)');
    if (c.expect.assets) assert(files.some((f) => c.expect.assets.test(f.fileName)), 'no asset matching ' + c.expect.assets);
    const kB = (n) => (n / 1024).toFixed(0) + ' kB';
    const note = 'JS ' + kB(js.reduce((n, f) => n + f.code.length, 0)) + ', CSS ' + kB(css.length) + ', ' + files.length + ' files';
    // warnings by kind, first line only, colors removed
    const kinds = new Map();
    for (const w of warnings) {
      const first = String(w).replace(/\\u001b\\[[0-9;]*m/g, '').trim().split('\\n')[0].slice(0, 160);
      const kind = first.match(/^\\[[A-Z_]+\\]/)?.[0] ?? first;
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    }
    return kinds.size ? note + '; warnings: ' + [...kinds].map(([k, n]) => n + ' x ' + k).join(' | ') : note;
  });
}
`);
}
