// Copies the Web Components bundle and CSS (packages/wc/dist, from npm run build:wc) into the Blazor
// library's wwwroot, where Blazor serves them as _content/Klaveriuzent.EssentialUI.Blazor/...
// Part of npm run build:blazor (root): node packages/blazor/scripts/copy-assets.mjs. The Blazor package is a .NET
// project, not an npm workspace, so the root package.json runs this script and dotnet build.
import { copyFileSync, existsSync } from 'node:fs';
import process from 'node:process';

const from = new URL('../../wc/dist/', import.meta.url);
const to = new URL('../src/wwwroot/', import.meta.url);
// essential-ui-wc-icons.js: the full icon set, which the bundle imports from its own folder when needed
const FILES = ['essential-ui-wc.js', 'essential-ui-wc-icons.js', 'style.css'];
for (const file of FILES) {
  if (!existsSync(new URL(file, from))) {
    console.error(`packages/wc/dist/${file} is missing: run npm run build:wc first`);
    process.exit(1);
  }
  copyFileSync(new URL(file, from), new URL(file, to));
}
console.log(`Blazor wwwroot: ${FILES.join(', ')}`);
