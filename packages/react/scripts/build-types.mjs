// node packages/react/scripts/build-types.mjs  ->  packages/react/types/: the type declarations of the React package,
// written by tsc from its src/components and src/lib (packages/react/tsconfig.types.json). Part of npm run build (here) / build:lib (root).
//   types/index.d.ts           the package's "types" entry (re-exports types/components/index.d.ts)
//   types/components/**, lib/** one declaration file per source file
// tsc leaves './x.tsx' specifiers as written in declarations; they become './x.js' here, the files an app
// resolves. Fails when a declaration names `any`, so the published types stay as strict as the source.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const pkg = join(root, 'packages/react');
const out = join(pkg, 'types');

rmSync(out, { recursive: true, force: true });
const tsc = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.types.json'], { cwd: pkg, stdio: 'inherit' });
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

const SPEC = /(\bfrom\s*|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\.tsx?\2/g;
const problems = [];
let files = 0;
for (const file of readdirSync(out, { recursive: true }).map(String)) {
  if (!file.endsWith('.d.ts')) continue;
  files++;
  const path = join(out, file);
  const src = readFileSync(path, 'utf8');
  const next = src.replace(SPEC, (_, lead, q, spec) => `${lead}${q}${spec}.js${q}`);
  if (next !== src) writeFileSync(path, next);
  // comments and string literal types ('all' | 'any') may say "any"; code may not
  const code = next.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'|"[^"\n]*"/g, "''");
  if (/\bany\b/.test(code)) problems.push(`${relative(root, path)}: names \`any\``);
  // a type that tsc could only name through the core package's source files would break in apps
  if (/essential-ui-core\/src\//.test(code)) problems.push(`${relative(root, path)}: points into the core package's src/`);
}
writeFileSync(join(out, 'index.d.ts'), `// Types of @klaveriuzent/essential-ui, written by packages/react/scripts/build-types.mjs.\nexport * from './components/index.js';\n`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`packages/react/types/: ${files + 1} declaration files`);
