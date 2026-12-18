// Web Components bundle: npm run build in packages/wc (or npm run build:wc at the root) -> packages/wc/dist/
//   essential-ui-wc.js        every element and the core it needs, in one ES module, for pages without a
//                             bundler: <script type="module" src=".../essential-ui-wc.js"></script>
//   essential-ui-wc-icons.js  the full icon set, loaded by the bundle (import('./essential-ui-wc-icons.js'),
//                             relative to the bundle's own URL) only when icon="name" asks for an icon the
//                             elements do not draw themselves (src/icons.ts). Serve it next to the bundle.
//   style.css                 prebuilt CSS (Tailwind reset + the utilities the elements use)
// `vite build` makes the bundle and the CSS (and empties dist/), then `vite build --mode icons` adds the
// icon file: a build of its own, so the shapes the elements import stay in the bundle and the rest only
// in the icon file.
// Apps with a bundler import the source modules (packages/wc/src) instead and share the core package.
import { fileURLToPath, URL } from 'node:url';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const ICONS_MODULE = '@klaveriuzent/essential-ui-core/icons.js';
const ICONS_FILE = 'essential-ui-wc-icons';

/** In the bundle, import(ICONS_MODULE) loads the icon file next to it; static imports stay bundled. */
const lazyIcons = {
  name: 'essential-ui-lazy-icons',
  enforce: 'pre',
  resolveId(source, _importer, options) {
    if (source === ICONS_MODULE && options?.kind === 'dynamic-import') return { id: `./${ICONS_FILE}.js`, external: true };
    return null;
  },
};

const shared = {
  // paths below (outDir dist/) are relative to this package, also when built from the project root
  root: fileURLToPath(new URL('.', import.meta.url)),
  resolve: {
    // the repo reads the core, Web Components and Vue packages from their TypeScript source (src/); apps get lib/
    conditions: ['essential-ui-source', ...defaultClientConditions],
  },
  ssr: { resolve: { conditions: ['essential-ui-source', ...defaultServerConditions] } },
  publicDir: false,
};

export default defineConfig(({ mode }) =>
  mode === 'icons'
    ? {
        ...shared,
        build: {
          outDir: 'dist',
          emptyOutDir: false,
          sourcemap: false,
          minify: true,
          lib: { entry: { [ICONS_FILE]: fileURLToPath(new URL('../core/src/icons.ts', import.meta.url)) }, formats: ['es'] },
          rolldownOptions: {
            cwd: fileURLToPath(new URL('../..', import.meta.url)),
            output: { banner: '/*! ESSENTIAL UI icon set. Shapes from Lucide (ISC License) and Feather (MIT License); see THIRD_PARTY_NOTICES.md */' },
          },
        },
      }
    : {
        ...shared,
        plugins: [tailwindcss(), lazyIcons],
        build: {
          outDir: 'dist',
          emptyOutDir: true,
          sourcemap: false,
          minify: true,
          cssMinify: true,
          lib: {
            entry: { 'essential-ui-wc': fileURLToPath(new URL('./build-entry.js', import.meta.url)) },
            formats: ['es'],
            cssFileName: 'style',
          },
          // module comments in the bundle name files from the project root (packages/core/src/...), the same
          // whether the build starts here (npm run build) or at the root
          rolldownOptions: { cwd: fileURLToPath(new URL('../..', import.meta.url)) },
        },
      },
);
