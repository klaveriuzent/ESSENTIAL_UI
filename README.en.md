<div align="center">

# ESSENTIAL UI

**A UI library for internal business apps: dashboards, master data, transaction forms, approvals and reports.**
React, Web Components, Vue and Blazor, with the same look and the same component names.

[Bahasa Indonesia](README.md) · **English**

### [📘 Open the online docs →](https://klaveriuzent.github.io/ESSENTIAL_UI/)

[![Docs](https://img.shields.io/badge/Docs-open%20site-0d6efd?style=for-the-badge&logo=readthedocs&logoColor=white)](https://klaveriuzent.github.io/ESSENTIAL_UI/)
[![Frameworks & Packages](https://img.shields.io/badge/Frameworks%20%26%20Packages-pick%20a%20package-198754?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks)
[![Changelog](https://img.shields.io/badge/Changelog-view-6f42c1?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/changelog)

[![CI](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/ci.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/ci.yml)
[![Docs site](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/pages.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/pages.yml)
[![Release](https://img.shields.io/github/v/release/klaveriuzent/ESSENTIAL_UI?color=0d6efd)](https://github.com/klaveriuzent/ESSENTIAL_UI/releases)
[![License](https://img.shields.io/github/license/klaveriuzent/ESSENTIAL_UI)](LICENSE)

[![Last commit](https://img.shields.io/github/last-commit/klaveriuzent/ESSENTIAL_UI)](https://github.com/klaveriuzent/ESSENTIAL_UI/commits/main)
[![Commit activity](https://img.shields.io/github/commit-activity/m/klaveriuzent/ESSENTIAL_UI)](https://github.com/klaveriuzent/ESSENTIAL_UI/pulse)
[![Open issues](https://img.shields.io/github/issues/klaveriuzent/ESSENTIAL_UI)](https://github.com/klaveriuzent/ESSENTIAL_UI/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/klaveriuzent/ESSENTIAL_UI)](https://github.com/klaveriuzent/ESSENTIAL_UI/pulls)
[![Code size](https://img.shields.io/github/languages/code-size/klaveriuzent/ESSENTIAL_UI)](https://github.com/klaveriuzent/ESSENTIAL_UI)

![Node](https://img.shields.io/badge/Node-22.13%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-8%20%7C%2010-512bd4?logo=dotnet&logoColor=white)
![Runtime dependencies](https://img.shields.io/badge/runtime%20dependencies-minimal-success)
![Dependabot](https://img.shields.io/badge/Dependabot-enabled-025e8c?logo=dependabot&logoColor=white)

</div>

---

## Quick links

| | |
|---|---|
| 📘 **Docs** | https://klaveriuzent.github.io/ESSENTIAL_UI/ |
| 🧭 **Which package for my framework?** | [Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks) |
| 🚀 **Get started** | [Getting Started](https://klaveriuzent.github.io/ESSENTIAL_UI/#/getting-started) |
| 📝 **Changelog** | [In the docs](https://klaveriuzent.github.io/ESSENTIAL_UI/#/changelog) · [CHANGELOG.md](CHANGELOG.md) · [GitHub releases](https://github.com/klaveriuzent/ESSENTIAL_UI/releases) |
| 🤖 **Use with an AI assistant** | [MCP server](https://klaveriuzent.github.io/ESSENTIAL_UI/#/ai-mcp) |
| 📦 **Published packages** | [GitHub Packages](https://github.com/klaveriuzent?tab=packages&repo_name=ESSENTIAL_UI) |
| ✅ **Build and release status** | [GitHub Actions](https://github.com/klaveriuzent/ESSENTIAL_UI/actions) |

## Why ESSENTIAL UI

- **Over 90 components**: admin layout, navigation, data entry, tables, charts, and business workflow
  components such as ApprovalFlow, ApprovalInbox, LineItems, TaxSummary, KanbanBoard and FlowDiagram. The React
  package has all of them; the other packages follow step by step (see the support matrix).
- **One library, several platforms.** Besides the React package: Web Components (`<eui-*>`) for plain HTML, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte,
  Laravel and Django, a typed Blazor package for .NET, and a Vue 3 package with `v-model`.
- **Fully customizable.** `classNames` / `styles` per part, `data-slot` markers for your own CSS, per-component
  presets through `ConfigProvider`, and theme tokens for colors, corner radius and density.
- **Strict and safe.** Minimal runtime dependencies, TypeScript types that pass `strict` mode, safe under a strict
  CSP, `javascript:` URLs blocked, and CSV export that neutralises formulas.
- **Bilingual docs** (Indonesian / English) with examples to try and copy, plus dark mode.

## Packages

All packages share one version number. Details, examples per framework and the support of each component are on
the [Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks) page.

| Package | For | Registry | Version | Status |
|---|---|---|---|---|
| [`@klaveriuzent/essential-ui`](packages/react/README.md) | React (and Preact through `preact/compat`): every component | npm (GitHub Packages) | 0.7.0 | Stable |
| `@klaveriuzent/essential-ui-core` | Framework-free core: theme, icons, locale texts, business logic | npm (GitHub Packages) | 0.7.0 | Stable |
| [`@klaveriuzent/essential-ui-wc`](packages/wc/README.md) | Web Components `<eui-*>`: plain HTML, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte, Laravel, Django, HTMX | npm (GitHub Packages) | 0.7.0 | New |
| [`Klaveriuzent.EssentialUI.Blazor`](packages/blazor/README.md) | Blazor: typed Razor components (`EuiButton`, `EuiTable`, ...) | NuGet (GitHub Packages) | 0.7.0 | New |
| [`@klaveriuzent/essential-ui-vue`](packages/vue/README.md) | Vue 3 / Nuxt: Vue components (`EuiButton`, `EuiTable`, ...) with `v-model`, slots, events and types | npm (GitHub Packages) | 0.7.0 | New |
| Angular, Svelte | Dedicated packages, in that order | npm | - | Planned |

Until the dedicated packages ship, Angular and Svelte use the Web Components. The versions in this table are
checked by a test against the package files (`tests/docs/frameworks.test.js`).

```mermaid
flowchart LR
  core["essential-ui-core<br/><small>theme, class recipes, icons,<br/>locale texts, business logic</small>"]
  react["essential-ui<br/><small>React components</small>"]
  wc["essential-ui-wc<br/><small>Web Components &lt;eui-*&gt;</small>"]
  blazor["EssentialUI.Blazor<br/><small>typed Razor components</small>"]
  vue["essential-ui-vue<br/><small>Vue 3 components</small>"]
  core --> react
  core --> wc
  wc --> blazor
  wc --> vue
  wc -.-> others["Angular · Svelte<br/>Razor Pages · Laravel · Django · HTML"]
```

## Quick start

The packages are published to GitHub Packages. For npm, create `.npmrc` in the app folder (a GitHub token with
`read:packages`, needed even though the repository is public):

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

<details open>
<summary><b>React</b></summary>

```bash
npm install @klaveriuzent/essential-ui
```

```jsx
import '@klaveriuzent/essential-ui/style.css'; // apps without Tailwind
import { Button, Card } from '@klaveriuzent/essential-ui';

<Card title="Purchase request PR-0012">
  <Button type="primary">Approve</Button>
</Card>;
```

Apps with Tailwind v4: in the main CSS, after `@import "tailwindcss";` add
`@import "@klaveriuzent/essential-ui/tailwind.css";`.

</details>

<details>
<summary><b>Plain HTML, ASP.NET Razor Pages / MVC, Laravel, Django</b> (Web Components)</summary>

```html
<link rel="stylesheet" href="/lib/essential-ui-wc/dist/style.css" />
<script type="module" src="/lib/essential-ui-wc/dist/essential-ui-wc.js"></script>

<form method="post">
  <eui-input name="vendor" placeholder="Vendor name" required></eui-input>
  <eui-select name="unit" options='[{"value":"pcs","label":"Pieces"},{"value":"box","label":"Box"}]'></eui-select>
  <eui-button type="primary" html-type="submit">Save</eui-button>
</form>
```

The fields post with a plain form submit. With a bundler: `npm install @klaveriuzent/essential-ui-wc`, then
`import '@klaveriuzent/essential-ui-wc';`.

</details>

<details>
<summary><b>Blazor</b> (.NET 8 / 10)</summary>

```bash
dotnet add package Klaveriuzent.EssentialUI.Blazor
```

```razor
@using EssentialUI.Blazor

<EuiInput @bind-Value="vendor" Placeholder="Vendor name" />
<EuiButton Type="ButtonType.Primary" OnClick="Save">Save</EuiButton>
```

Add the GitHub Packages NuGet source and the CSS / script files as in the [Blazor README](packages/blazor/README.md).

</details>

<details>
<summary><b>Vue 3 / Nuxt</b> (the Vue package)</summary>

```bash
npm install @klaveriuzent/essential-ui-vue
```

```js
// main.js
import { createApp } from 'vue';
import EssentialUI from '@klaveriuzent/essential-ui-vue';
import '@klaveriuzent/essential-ui-wc/style.css';
import App from './App.vue';

createApp(App).use(EssentialUI, { theme: { primary: '#7c3aed' } }).mount('#app');
```

```vue
<script setup>
import { ref } from 'vue';
const vendor = ref('');
const open = ref(false);
</script>

<template>
  <EuiInput v-model="vendor" placeholder="Vendor name" allow-clear />
  <EuiButton type="primary" @click="open = true">Save</EuiButton>
  <EuiModal v-model:open="open" title="Save request?">Save the request for {{ vendor }}?</EuiModal>
</template>
```

No `compilerOptions.isCustomElement` needed. In Nuxt, register the plugin in a Nuxt plugin file; the components
render on the server as tags with their plain attributes and come alive in the browser. Until the package is
released, use the Web Components directly as below. Details in the [Vue README](packages/vue/README.md).

</details>

<details>
<summary><b>Angular, Svelte</b> (through the Web Components; Vue without the Vue package too)</summary>

Install `@klaveriuzent/essential-ui-wc`, allow custom elements (Angular: `CUSTOM_ELEMENTS_SCHEMA`, Vue:
`compilerOptions.isCustomElement`), then use `<eui-*>` like any element. Data goes through properties, events are
`CustomEvent`s with a `detail`. Full examples per framework are on
[Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks).

</details>

## Roadmap

- **Dedicated Vue 3, Angular and Svelte packages**, in that order. The Vue package is released (0.4.0); Angular
  and Svelte follow (until then: use the Web Components).
- **Component behaviour in the core** (keyboard, popups, field state), so every framework runs the same logic.
- **API calls**: built-in helpers to call endpoints, with login tokens, errors, timeouts and request
  cancellation, without a separate HTTP package.
- **New components in the other packages.** Divider, Typography, Flex, Segmented, List, Affix, SelectionBar,
  CommandPalette, Form drafts, DocumentViewer, the Scatter / Treemap / Sankey charts, SCurve, SCurveSchedule and
  the AppHeader `subHeader` are React-only for now; Web Components, Vue and Blazor follow, starting with the
  light layout pieces (Divider, Typography, Flex, Segmented, List).
- **What the project schedule (SCurveSchedule) can do next:**
  - the S-curve drawing in the Excel file too (a native spreadsheet chart), not only the numbers;
  - adding, removing and reordering work items in the table, with undo / redo;
  - entering the actual progress by dragging the orange cells, and balancing the weights to 100% automatically;
  - reading a schedule back from a filled-in Excel file (import);
  - links between items (finish → start), shared with Gantt, so moving one item moves the ones after it.

## Working on this project

Needs [Node.js](https://nodejs.org) 22.13 or later (24 LTS recommended); the Blazor package also needs the .NET
SDK 8 or 10.

```bash
npm install
npm run dev      # opens the docs in the browser
```

| Command | What it does |
|---|---|
| `npm run dev` | Docs with live reload |
| `npm run build` | Static docs build to `dist/` |
| `npm run build:core` | Core package build to `packages/core/lib/` |
| `npm run build:lib` | React package build to `packages/react/lib/` and its types to `packages/react/types/` (written by tsc from the source; also the core types) |
| `npm run build:wc` | Web Components build (types, bundle and CSS) in `packages/wc/` |
| `npm run build:vue` | Builds the Web Components, then the Vue package and its types (`packages/vue/lib/`) |
| `npm run test:blazor` | Builds the Web Components, then builds and tests the Blazor package |
| `npm test` | Logic tests (`tests/<folder>/*.test.js`, with `node --test`) and render tests (`render/` in `tests/react`, `tests/wc`, `tests/vue`, with Vitest) |
| `npm run lint` | Checks the code with Oxlint |
| `npm run check` | Lint, test and build at once; run it before committing |
| `npm run a11y` | Accessibility check of every demo in headless Chrome |
| `npm run mcp` | Starts the MCP server for AI assistants |

Each npm package has its own `build` script in its `package.json` (`npm run build -w packages/wc`); the root
`build:*` commands call them in order (the core first). The Blazor package is a .NET project, so `build:blazor`
stays at the root.

How to release a new version: [RELEASING.md](RELEASING.md).

## Using with an AI assistant (MCP)

The [`mcp/`](mcp/) folder holds a local MCP server that gives AI assistants the component list, props tables, code
examples, guides and per-framework usage. The assistant is told to detect the app's framework first and use the
matching package.

`.mcp.json` and `.vscode/mcp.json` in this repository are empty on purpose, so add the server yourself:

- **Claude Code:** in this folder run `claude mcp add essential-ui -- node mcp/server.js`, then check with `/mcp`.
- **VS Code:** fill `.vscode/mcp.json` with an `essential-ui` server (`"command": "node"`, `"args": ["mcp/server.js"]`) or use the **MCP: Add Server** command.
- **ChatGPT (Codex):** `codex mcp add essential-ui -- node <repo-path>/mcp/server.js`

Setup for other editors: the [Using with AI (MCP)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/ai-mcp) page.

## Folder structure

```
src/
└─ docs/          the docs site (demos/, guides/, pages.js, frameworks.js)
packages/         each package builds itself (npm run build in its folder); a package's scripts/ holds build
│                 tools for that package only, not published
├─ core/          framework-free core (@klaveriuzent/essential-ui-core)
├─ react/         React components (@klaveriuzent/essential-ui)
│  ├─ src/        components/ (one folder per component; index.ts holds every export),
│  │              lib/ (shared React helpers), library.js (build entry)
│  ├─ scripts/    build-types.mjs (.d.ts types), type-exports.mjs (the type export block of index.ts)
│  └─ vite.config.js
├─ wc/            Web Components <eui-*> (@klaveriuzent/essential-ui-wc)
│  ├─ scripts/    element-types.mjs (checks props / events, writes elements.d.ts)
│  └─ vite.config.js, build-entry.js   the dist/ bundle
├─ vue/           Vue 3 components over the Web Components (@klaveriuzent/essential-ui-vue)
│  └─ scripts/    component-types.mjs (types of the Vue components)
└─ blazor/        Blazor components (Klaveriuzent.EssentialUI.Blazor)
   └─ scripts/    copy-assets.mjs (copies the Web Components bundle into wwwroot)
mcp/              MCP server for AI assistants
scripts/          tools shared by several packages or the whole repo: build-ts.mjs (TypeScript build of core / wc /
                  vue), node-flags.mjs + run-source.mjs (Node flags for reading the TypeScript source), a11y /
                  visual / browser / png (checks in Chrome), size, pack-smoke, release-notes, gen-locale-en (reads
                  the React components to write the core locale)
tests/            run-render.mjs + setup-render.js: run and set up the render tests (Vitest)
├─ core/          logic tests of the core package (node --test)
├─ react/         React helper and type tests; render/ = render tests of the components and every demo (Vitest)
├─ wc/            Web Components package tests; render/ = element tests in a DOM (Vitest)
├─ vue/           Vue package tests; render/ = Vue component tests (Vitest)
├─ docs/          docs site tests (API tables, guides, changelog, demos)
├─ tooling/       tests of the MCP server, release notes, Node versions, PNG
└─ types/         strict TypeScript projects per package (core, react, wc, vue)
```

## Adding a component or an example

- **New example:** add a file in `src/docs/demos/<component>/`, e.g. `03-new-example.jsx`, starting with a
  `title`, `title.en`, `description` and `description.en` comment. It shows up on the component's page.
- **New component:** create it in `packages/react/src/components/`, export it from `packages/react/src/components/index.ts`, add an entry
  (title, group, props table) in `src/docs/pages.js`, then add its demo folder.
- **Logic worth testing:** put it in `packages/core/src` (TypeScript without JSX) and add `tests/core/<name>.test.js`.

The full guide is on the [Getting Started](https://klaveriuzent.github.io/ESSENTIAL_UI/#/getting-started) page.

## Security

Found a vulnerability? Please don't open a public issue; report it through
[Security advisories](https://github.com/klaveriuzent/ESSENTIAL_UI/security/advisories/new) in this repository.

## Star history

[![Star history](https://api.star-history.com/svg?repos=klaveriuzent/ESSENTIAL_UI&type=Date)](https://star-history.com/#klaveriuzent/ESSENTIAL_UI&Date)

## Credits

This project was built with the help of **Claude Opus 5.5** by Anthropic, which helped write its code, tests and
documentation: the React components, the core, Web Components, Blazor and Vue packages, the security review and the
release workflow. Design decisions, review and the project's direction stay with its owner.

## License

[MIT](LICENSE). Icon shapes from Lucide (ISC), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
