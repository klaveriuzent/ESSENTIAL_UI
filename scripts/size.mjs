// npm run size: what the packages cost an app, measured on the built packages (run npm run build:lib and
// npm run build:wc first). Each case bundles a tiny app with Vite (minified, react / react-dom / CSS left out,
// like an app that already has them) and checks the gzip size against its budget, so a change that breaks
// tree-shaking (for example an unmarked icon(), which pulled every icon into every app) fails CI.
// Raise a budget on purpose, in the same commit that explains why.
//
// npm run size -- --components [--json file]: no budgets; instead the gzip cost of each React component on
// its own (an app importing only that one), largest first. Shared code (ConfigProvider, the icons it uses,
// helpers) counts in every row, so the rows do not add up to "everything".
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

// gzip budgets in kB, about 10% above the size when the budget was set
const CASES = [
  { name: 'React: Button only', code: "import { Button } from '@klaveriuzent/essential-ui'; console.log(Button);", budget: 10 }, // 10: the bubble that shows `disabledReason` on hover and keyboard focus; 9: Button `disabledReason` and its texts; 8 since 0.7.0: Button `hold` (core hold engine, ~1 kB)
  { name: 'React: one icon only', code: "import { CheckIcon } from '@klaveriuzent/essential-ui'; console.log(CheckIcon);", budget: 1 },
  { name: 'React: Table', code: "import { Table } from '@klaveriuzent/essential-ui'; console.log(Table);", budget: 85 }, // 85: keyboard and focus in the virtual Table, and the bubble of Button `disabledReason`; 80: selection bar, loading / error / empty states, responsive columns, export options and the dialogs it opens (ask before discarding, alertdialog); 54 since 0.7.0: its Buttons carry `hold`
  { name: 'React: form fields', code: "import { Form, Input, Select, DatePicker } from '@klaveriuzent/essential-ui'; console.log(Form, Input, Select, DatePicker);", budget: 40 }, // 40: error summary, reveal of hidden fields, dirty guard, Select / DatePicker keyboard and texts; 29 since 0.7.0: Form `draft` (autosave, ~2.5 kB)
  { name: 'React: everything', code: "import * as all from '@klaveriuzent/essential-ui'; console.log(all);", budget: 595 }, // 595: chart texts that follow the user's text size, keyboard in the virtual Table, the bubble of Button `disabledReason`, and the known issues round before it; 585: chart round (all-hidden state in every chart, number locale and names, Gantt keys and week numbers) and the Drawer / BottomSheet fixes; 580: the behaviour round across all components (states, undo, focus, texts); 420 since 0.7.0: + Divider, Typography, Segmented, Flex, List, Affix, SelectionBar, CommandPalette, DocumentViewer, Scatter, Treemap, Sankey
  { name: 'Core: computeTax', code: "import { computeTax } from '@klaveriuzent/essential-ui-core'; console.log(computeTax);", budget: 2 },
];
const FILES = [{ name: 'Web Components: dist bundle', path: 'packages/wc/dist/essential-ui-wc.js', budget: 175 }]; // 175: names and descriptions for screen readers, danger icon of popconfirm; 170: the behaviour round (dialogs ask before discarding, popover/popconfirm keyboard and focus, notification/message focus and hotkeys, conversations actions and undo, drawer dirty guard, more texts); 135: + setDarkMode / transitionTheme (animated light / dark switch); 130 since 0.7.0: + Form, Popover, Popconfirm, Dropdown, Notification (shared toast engine), Steps, Breadcrumb, table virtual scroll, InputNumber formatting (~20 kB); 110: + Checkbox, Radio, Switch, InputNumber, Tooltip, Spin, Empty, Pagination, Message and the Table features (Excel export ~4.9 kB), after the per-element locale texts and the on-demand icon set (-20 kB); 105: props cache, controlled-input and core fixes; 104 since 0.6.0: + eui-background, eui-code-block (its highlighter), eui-anchor, eui-ribbon, eui-compare

for (const need of ['packages/react/lib/essential-ui.js', 'packages/core/lib/index.js', ...FILES.map((f) => f.path)]) {
  if (!existsSync(join(root, need))) {
    console.error(`${need} is missing: run npm run build:lib and npm run build:wc first`);
    process.exit(2);
  }
}

const kB = (n) => n / 1024;
const args = process.argv.slice(2);
const jsonAt = args.indexOf('--json');
const jsonFile = jsonAt >= 0 ? args[jsonAt + 1] : null;

// inside the project, so the workspace packages resolve like they do for an app (their lib/, not src/)
const dir = mkdtempSync(join(root, 'node_modules', '.size-'));
/** Minified code of a tiny app made of `code`, with react / react-dom / CSS left out. */
async function bundle(code) {
  const entry = join(dir, 'entry.js');
  writeFileSync(entry, code);
  const out = await build({
    configFile: false,
    root: dir,
    logLevel: 'silent',
    build: {
      write: false,
      minify: true,
      lib: { entry, formats: ['es'], fileName: 'out' },
      rolldownOptions: { external: (id) => /^(react|react-dom)(\/|$)/.test(id) || /\.css$/.test(id) || id.startsWith('@fontsource') },
    },
  });
  return [out].flat().flatMap((o) => o.output).filter((o) => o.type === 'chunk').map((o) => o.code).join('\n');
}

if (args.includes('--components')) {
  // every component the React package exports: the `export { default as Name }` lines of its index
  const index = readFileSync(join(root, 'packages/react/src/components/index.ts'), 'utf8');
  const names = [...index.matchAll(/^export \{ default as (\w+)/gm)].map((m) => m[1]);
  const sizes = [];
  try {
    for (const [i, name] of names.entries()) {
      process.stdout.write(`\r${i + 1}/${names.length} ${name}`.padEnd(40));
      const code = await bundle(`import { ${name} } from '@klaveriuzent/essential-ui'; console.log(${name});`);
      sizes.push({ name, bytes: Buffer.byteLength(code), gzip: gzipSync(code).length });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  process.stdout.write(`\r${''.padEnd(40)}\r`);
  sizes.sort((a, b) => b.gzip - a.gzip);
  for (const r of sizes) console.log(`${r.name.padEnd(24)} ${kB(r.bytes).toFixed(1).padStart(7)} kB  gzip ${kB(r.gzip).toFixed(1).padStart(6)} kB`);
  console.log(`\n${sizes.length} components. Each row is an app that imports only that one; shared code counts in every row.`);
  if (jsonFile) writeFileSync(jsonFile, JSON.stringify(sizes.map((r) => ({ name: r.name, bytes: r.bytes, gzip: r.gzip })), null, 2));
  process.exit(0);
}

const rows = [];
try {
  for (const c of CASES) {
    const code = await bundle(c.code);
    rows.push({ name: c.name, bytes: Buffer.byteLength(code), gzip: gzipSync(code).length, budget: c.budget });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
for (const f of FILES) {
  const code = readFileSync(join(root, f.path));
  rows.push({ name: f.name, bytes: code.length, gzip: gzipSync(code).length, budget: f.budget });
}

let failed = false;
for (const r of rows) {
  const over = kB(r.gzip) > r.budget;
  failed ||= over;
  console.log(`${over ? 'OVER' : 'ok  '}  ${r.name.padEnd(30)} ${kB(r.bytes).toFixed(1).padStart(7)} kB  gzip ${kB(r.gzip).toFixed(1).padStart(6)} kB  (budget ${r.budget} kB)`);
}
if (failed) {
  console.error('\nA bundle is over its budget: find what pulls in more code, or raise the budget in scripts/size.mjs on purpose.');
  process.exit(1);
}
