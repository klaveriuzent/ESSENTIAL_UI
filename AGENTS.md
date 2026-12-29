# AGENTS.md

Guide for coding agents (and people) working in this repository. Read it before you change code,
docs or tests. For releases, see [RELEASING.md](RELEASING.md).

## What this is

ESSENTIAL UI is a **UI library** for internal business apps: dashboards, master data, transaction
forms, approvals and reports. It ships the same components, with the same names and look, for
React, Web Components (`<eui-*>`), Vue 3 and Blazor. Call it a UI library, never a framework or a
UI kit, and do not describe the project as React-only.

- Runtime dependencies stay minimal on purpose (supply-chain risk). A new npm or NuGet dependency
  needs the maintainer's approval first; prefer writing the small piece yourself.
- The React package is the reference: a feature lands there first, then in core, WC, Vue and
  Blazor where the support matrix says so.

## Repository layout

| Path | What |
|---|---|
| `packages/core/src/` | Framework-free logic shared by every package: one folder per component (rules, engines), `recipes/` (class names and parts), `locale/` (texts), `theme.css` and tokens, `floating.ts`, `focus.ts`, `overlay.ts`, `breakpoints.ts` |
| `packages/react/src/components/` | React components, one folder each (`Name/Name.tsx`), exported from `components/index.ts` |
| `packages/react/src/lib/` | React-only helpers: `icons.tsx`, `overlay.ts`, `toast.ts`, `breakpoints.ts`, `useNow.ts` |
| `packages/wc/src/` | Web Components, one module per element, exported from `index.ts` |
| `packages/vue/src/` | Vue 3 wrappers around the Web Components |
| `packages/blazor/` | Blazor package (`src/Components/Eui*.cs`, `EuiEvents.cs`, `wwwroot/…lib.module.js`) and its tests |
| `src/docs/` | The docs site: `pages.js` (pages, sections, API tables), `demos/<section>/NN-name.jsx`, `guides/`, `i18n.jsx` |
| `src/docs/demos/templates-*/` | Full example pages (templates); `templates-shared/` holds the page frame (`_shell.jsx`) and shared data, and each group has its own `templates-<group>-shared/` |
| `tests/` | `core/`, `react/`, `wc/`, `vue/`, `docs/`, `tooling/` (node:test unit tests) and `*/render/` (vitest render tests) |
| `scripts/` | Build, locale generator, size budgets, visual and a11y checks |
| `mcp/` | The MCP server that serves the docs to AI assistants |

## Commands

Node 22.13 or newer. .NET 8 or 10 for Blazor.

```bash
npm run dev              # docs site; much heavier than the built one, so judge its speed with npm run build + npm run preview
npm run build:core       # core package (needed before tsc on WC, the WC build and some unit tests)
npm run gen:locale       # regenerate English texts from the components' DEFAULT_LOCALE
node packages/react/scripts/type-exports.mjs   # refresh the type exports in components/index.ts
npx tsc -p packages/react --noEmit
npx tsc -p packages/wc --noEmit
npm run lint             # oxlint
npm run test:unit        # node:test
npm run test:render      # vitest render tests (one file: npx vitest run tests/react/render/x.test.jsx)
npm run test:blazor      # builds WC + Blazor, runs the Blazor tests
npm run build:lib        # core + React package
npm run build -w packages/wc
npm run size             # gzip budgets (after build:lib and the WC build)
npm run a11y             # accessibility check in headless Chrome, also of focused text fields (--theme dark for the dark theme)
npm run visual           # screenshot comparison, local only (baselines are not in the repository)
```

The order that matches CI: build core, `gen:locale`, type exports, both `tsc` runs, lint, unit,
render, Blazor, builds, size. A failing unit step skips the render step in `npm test`; run
`npm run test:render` on its own after fixing.

## Conventions

**Names and API**
- Component and prop names follow the common business-UI conventions already in the library
  (`dataSource`, `columns`, `rowKey`, `rowSelection`, `open`, `onOk`, `classNames` / `styles`).
  Match the existing components before you invent a name.
- Do not name other UI products, libraries or design systems anywhere: code, comments, JSDoc,
  API tables, demos, commit messages. The only exception is the background section of the intro
  guide (`src/docs/guides/Pengantar.jsx`, `Introduction.jsx`). Describe a feature by what it does.
- Every part a user may style gets a `data-slot` and an entry in `classNames` / `styles`.

**Texts and language**
- Component default texts are English, in the component's `DEFAULT_LOCALE`; the Indonesian texts
  live in `packages/core/src/locale/id_ID.ts`. After adding or changing a default, run
  `npm run gen:locale` and add the same keys to `id_ID.ts` (`tests/core/locale.test.js` checks both).
- The docs are bilingual: every text is `{ id, en }`, and demo meta comments carry `title` /
  `title.en` and `description` / `description.en`. Demo and template content is Indonesian, plain
  and without jargon.
- Buttons are verb + noun ("Simpan perubahan"), sentence case, no full stop on labels and titles.

**Sample data**
- Only fictional companies and people (vendors in the style "PT Alfa Komputer", "CV Foxtrot
  Safety"; email domains `.example`). Keep items generic and industry-neutral; departments such as
  Operasional, Keuangan, SDM, IT, Penjualan, Gudang, Pemeliharaan.

**Behaviour every component and page should have**
- States: loading, empty (with a way forward), error (what happened, what is kept, a retry), and
  a warning where there is risk.
- Destructive or hard-to-undo actions: confirm with a named action button and the safe choice
  focused first, or offer Undo afterwards. A failed async action keeps the dialog open and the
  input intact.
- Input that would be lost asks before discarding (`dirty` on Modal and Drawer, `dirtyGuard` on
  Form, the page frame's `onNavigate`).
- Keyboard and screen readers: every control has a name, role and state; focus moves on purpose
  after dialogs, errors and removed rows; messages go through a live region; never color alone.
- Every action a gesture or hover can do also has a visible, labelled control. Hit areas are at
  least 44 px on touch screens; an action inside a cell, row or bar fills the whole cell so its hover
  covers it.

**Rules by kind of screen**

*Tables and lists*
- Tell "nothing here yet" (with the action that adds the first item) apart from "no results"
  (name the search or filter and offer "Hapus filter").
- Bulk actions act only on the selected rows that are visible; rows hidden by a filter are named and
  left out. The bar says how many are selected and offers "Batalkan pilihan".
- Sorting, filters, search, page and tab can live in the page address, so Back and a shared link
  restore them.
- On narrow screens hide the less important columns, keep the identifying column and the action
  column visible, and scroll only inside the table, never the page sideways.
- A removed or moved row leaves focus on the next row (or the one before), not on the page.

*Forms*
- Every field has a visible label; required fields say so in words, not only with `*`. Format and
  limits sit next to the field before the person types.
- Validate on blur and on submit, not on every keystroke. On submit, show an error summary with links
  to the fields and move focus to it; fields in a closed panel or tab are revealed first.
- The submit button stays enabled; while sending it shows it is busy and ignores a second click. A
  failed save keeps every value and offers "Coba lagi".
- Long forms save a draft (never passwords or one-time codes) and show when it was saved.

*Dates and times*
- Show dates in the person's language and say the time zone where it matters ("WIB"). Exported
  files show the same time as the screen.
- Blocked days say why (holiday, weekend, too soon) and the reason is read out by screen readers.
- A running period counts only up to today and compares with the same number of days before.

*Dialogs and side panels*
- Use a dialog for a short decision, a side panel for a task next to the list, a page for long work.
- The title names the task; the main button names the action ("Hapus 3 baris", not "OK"); for a
  risky action the safe button is focused first.
- Esc, × and a click outside close only when nothing would be lost; otherwise ask "Buang
  perubahan?". After closing, focus returns to what opened it, or to the next sensible place if that
  element is gone.

*Feedback and messages*
- Every message says what happened, whether the person or the system caused it, what is kept and
  what to do next, with at least one action ("Coba lagi", "Urungkan", "Lihat").
- Messages with an action stay until closed; plain success messages stay long enough to read. A
  keyboard shortcut reaches the newest message, and Esc closes it.
- Errors interrupt (assertive), everything else waits its turn (polite); never announce the same
  message twice.
- Loading over 200 ms shows a placeholder in the shape of the content; partial failure shows which
  part failed and keeps the rest.

*Charts, key figures and reports*
- Every number says its period and when the data was taken ("Data per 4 Des 2026, 09.00 WIB").
- Trends are computed from the data and say what they compare with. Totals on cards, tables and
  charts agree.
- A chart has a one-line summary and a way to see its data as a table; series differ by more than
  color (pattern, label or line style).
- Put the things that need action (overdue, over budget, waiting for approval) above the charts.
  Numbers that lead to a list are links to that list, already filtered.

*Tabs*
- The active tab lives in the page address. Switching tabs never loses input; a tab with an error
  shows it on the tab itself.
- Header, menu and side navigation stay the same on every tab.

*Actions*
- Prefer Undo over "Are you sure?" for actions that can be reversed; keep confirmation for what
  cannot (send, pay, delete for good) and say the consequence in numbers ("Stok Gudang Pusat berkurang
  102 unit").
- A disabled action says why (`disabledReason`) instead of only greying out.
- Actions that delete, send or pay keep their distance from everyday actions.

**Styling**
- Tailwind v4. Conflicting utilities are not resolved by class order: use explicit branches or
  the `unless()` helper instead of hoping an override wins. Use named groups (`group/row`), never a
  bare `group`.
- Dark mode: `text-ink/NN` always needs a `dark:text-ink-dark/NN` twin; theme colors as text get
  their `-light` twin; inline colors use `var(--fg-<color>)`.
- Popups that close on Esc use the shared Escape layer stack, portaled popups carry `data-popup`,
  and content hidden only visually gets `inert`.

**Code style**
- TypeScript strict; published types must not name `any`. Single quotes, wide lines (about 160).
  There is no prettier config: do not run a bare `prettier --write`.
- Logic worth testing goes in plain modules in `packages/core` so node:test can import it.
- Keep each file's existing line endings: some files are CRLF in git (for example
  `src/docs/pages.js` and several Blazor `.cs` files). Check the bytes, not `grep -c $'\r'`, which
  misreports on Windows.

## Changing things

**A component**
1. Logic in `packages/core/src/<Name>/`, React in `packages/react/src/components/<Name>/`, then WC,
   Vue and Blazor where the component exists there.
2. Texts: `DEFAULT_LOCALE`, `npm run gen:locale`, `id_ID.ts`.
3. Types: a helper file's types are only collected when re-exported from the component file; run
   `type-exports.mjs`.
4. Docs: API rows in `src/docs/pages.js` (every prop documented; `tests/docs/docsApi.test.js`
   checks it), and a demo in `src/docs/demos/<section>/`. Variant switchers go in the demo's meta
   comment (`control: status = success* | error`), never inside the demo.
5. Tests: a render test in `tests/react/render/`, plus WC, Vue or Blazor tests where it applies.

**A template page**
- Use the library's props instead of rebuilding behaviour in the page. When the library lacks
  something, note it as a known issue rather than patching around it silently.
- Shared group data and the page frame are used by many pages: keep their exports backward
  compatible and run the render tests of every page that imports them.

**The changelog**
- Every change goes into `CHANGELOG.md` under `## [Unreleased]` (Upgrading, Added, Changed, Fixed, Known
  issues), in plain words a user understands. A problem found but not fixed goes under Known
  issues; remove an entry there when it is fixed.

**Size budgets**
- `npm run size` fails when a bundle grows past its budget in `scripts/size.mjs`. Find what pulls in
  more code first; raise a budget only on purpose, with a comment saying why, in the same change.

## Pitfalls

- The docs site draws an example only when it comes near the screen (`src/docs/WhenNear.jsx`). A script that looks inside an
  example scrolls to it first, and a link inside a page uses `jumpTo` from `src/docs/jump.js`, not `scrollIntoView`,
  because the page can still grow after the jump.
- A new guide goes in `guideLoaders` in `src/docs/guides/index.js`, so it loads when opened. Only the introduction is
  imported directly: everything imported there is part of the first download of every page.
- Do not run `npx tsc -p packages/core`: it writes `packages/core/lib` without rewriting `.ts` to
  `.js` in the declarations, and the build script then thinks the lib is fresh. Fix with
  `node scripts/build-ts.mjs core --force`. `tsc -p packages/react --noEmit` is fine.
- `tsc -p packages/wc` and the WC build read the built core lib: rebuild core after changing core.
- `gen:locale` reads each component's `DEFAULT_LOCALE` from its own folder first; Alert keeps its
  English texts in `packages/core/src/locale/en_US/Alert.ts` itself, and the generator leaves that
  file alone.
- Screenshot baselines (`npm run visual`) are local; refresh them after a deliberate visual change
  with `npm run visual:update`.

## Working rules

- Do not commit, push, tag or publish unless the maintainer asks. Leave work in the working tree.
- Do not add files that hold secrets, and do not add a dependency without approval.
- Before you finish: the related tests pass, the docs and the changelog are updated, and no other
  product names slipped in.
