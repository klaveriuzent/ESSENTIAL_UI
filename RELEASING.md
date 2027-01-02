# Releasing ESSENTIAL UI

How a new version of the package is prepared and published. A maintainer prepares the version and
pushes a tag; the [Release workflow](.github/workflows/release.yml) then checks, builds and
publishes it to GitHub Packages.

## Automation (GitHub Actions)

| Workflow | When | What |
|---|---|---|
| [CI](.github/workflows/ci.yml) | push and pull request to `main` | `npm ci`, lint, unit and render tests (including server rendering and StrictMode of every demo), docs build, package builds, bundle size budgets (`npm run size`), package smoke test (`npm run smoke`). A second job runs `npm run a11y` in headless Chrome and fails on any accessibility error. |
| [Docs site](.github/workflows/pages.yml) | push to `main`, or by hand | builds the docs with `DOCS_BASE=/ESSENTIAL_UI/` and deploys to GitHub Pages: https://klaveriuzent.github.io/ESSENTIAL_UI/ |
| [Release](.github/workflows/release.yml) | a pushed tag `v*` | lint, tests, package builds, package smoke test, checks the tag equals every package version, publishes `@klaveriuzent/essential-ui-core`, `@klaveriuzent/essential-ui-wc`, `@klaveriuzent/essential-ui-vue`, `@klaveriuzent/essential-ui` (React, from `packages/react`) and `Klaveriuzent.EssentialUI.Blazor` to GitHub Packages, creates the GitHub Release page from `CHANGELOG.md` |

The screenshot check (`npm run visual`) does not run on CI: its baselines in `tests/visual/` are
not in the repository, and screenshots from a Linux runner would differ from local ones in fonts
and anti-aliasing anyway. Run it locally before a release.

**Security of the workflows:** every workflow checks out without keeping the token in `.git/config`
(`persist-credentials: false`), and actions are pinned to commit SHAs; Dependabot (`.github/dependabot.yml`)
proposes SHA updates as pull requests. The Release workflow has two jobs: `build` (read-only token, runs
all dependencies and tests, packs the files) and `publish` (no dependency install, only publishes the
packed files with a write token). `publish` runs in the `release` environment: **one-time setup** in repo
Settings > Environments > `release`: add required reviewers, so every release waits for a maintainer's
approval, and protect `v*` tags (Settings > Rules) so only maintainers can push them.

**One-time setup for the docs site:** repo Settings > Pages > Source: **GitHub Actions**. Until
then the deploy job fails.

The docs build reads its public path from `DOCS_BASE` (default `/`). To try the Pages build
locally:

```bash
DOCS_BASE=/ESSENTIAL_UI/ npm run build
npx vite preview --base /ESSENTIAL_UI/      # open http://localhost:4173/ESSENTIAL_UI/
```

(In Git Bash on Windows, prefix with `MSYS_NO_PATHCONV=1`, or the shell rewrites `/ESSENTIAL_UI/`
into a Windows path.)

## Package settings

- **Names:** `@klaveriuzent/essential-ui` (React, `packages/react`), `@klaveriuzent/essential-ui-core`,
  `-wc` and `-vue` (GitHub Packages only accepts names scoped to the repo owner). The project root
  (`package.json` at the top) is private and never published.
- **License:** MIT (`LICENSE` file and the `"license"` field).
- **Registry:** `"publishConfig": { "registry": "https://npm.pkg.github.com" }`, with a
  `"repository"` field pointing at https://github.com/klaveriuzent/ESSENTIAL_UI.
- **Installing:** even for a public repo, installing from GitHub Packages needs a GitHub token with
  `read:packages`. Apps add this to their `.npmrc`:
  ```
  @klaveriuzent:registry=https://npm.pkg.github.com
  //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
  ```
  If installs without a token ever matter, publish to the public npm registry instead (needs an npm
  account and an `NPM_TOKEN` secret; change `registry-url` in release.yml).

## Versions

Versions follow [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.

| Change | Bump | Examples |
|---|---|---|
| Something that can break an app that upgrades | **major** | a prop renamed or removed, a default changed so the look or behaviour differs, a component removed, the CSS entry files moved |
| New things that do not break anything | **minor** | a new component, a new prop, a new locale text with an English default |
| Fixes only | **patch** | a bug fix, a style fix that keeps the intended look, docs |

While the version is `0.x`, a minor bump may still contain breaking changes; say so clearly in the
changelog. From `1.0.0` on, the table above applies strictly.

Deprecate before removing: keep the old prop working for at least one minor version, mention it in
the docs and the changelog under **Deprecated**, then remove it in the next major.

## Checklist

1. **Up to date and clean:** on `main`, `git pull`, and `git status` shows nothing to commit.
2. **All checks pass:**
   ```bash
   npm ci
   npm run check        # lint + unit tests + docs build
   npm run a11y         # accessibility check of every demo
   npm run visual       # screenshots against the baseline; review the report if anything changed
   ```
   When `visual` reports changes, open `tests/visual/report/index.html`. Accept intended changes with
   `npm run visual:update`.
3. **Changelog:** move the items under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) into a new
   `## [x.y.z] - YYYY-MM-DD` section (Upgrading first, when apps have to check something, then Added / Changed / Deprecated / Removed / Fixed), and update the
   compare links at the bottom. **Known issues**, **Limits** and **Ideas for later** stay under `## [Unreleased]`: they
   say how things stand now, so they are neither moved nor copied into the version.
4. **Version:** `npm version <major|minor|patch> --workspaces --include-workspace-root --no-git-tag-version`
   raises the project root and the npm packages (`packages/core`, `packages/react`, `packages/wc`,
   `packages/vue`). Then raise by hand the exact versions they depend on (`@klaveriuzent/essential-ui-core` in
   the React and Web Components packages, `@klaveriuzent/essential-ui-wc` in the Vue package) and `<Version>`
   in `packages/blazor/src/EssentialUI.Blazor.csproj`, run `npm install` to update `package-lock.json`,
   and commit everything with `CHANGELOG.md`: `chore: release vX.Y.Z`. All packages always share one version
   (`tests/tooling/releaseNotes.test.js` checks it).
5. **Package check:**
   ```bash
   npm run pack:lib     # builds packages/react and creates klaveriuzent-essential-ui-X.Y.Z.tgz
   tar -tzf klaveriuzent-essential-ui-*.tgz
   ```
   The archive should hold only `package/package.json`, `package/README*`, `package/LICENSE`,
   `package/THIRD_PARTY_NOTICES.md`, `package/types/**` and `package/lib/**` (`essential-ui.js`, one
   module per component, `style.css`, `tailwind.css`, `theme.css`). No source maps, `src/`, `tests/`,
   `node_modules/` or `.env`.
   Then `npm run smoke` (after `npm run build:lib` and `npm run build:vue`; needs the npm registry): it packs
   the four npm packages, installs them in a scratch app and checks the contents, Node imports, server
   rendering, strict types, Vite builds with the CSS, and React 19.0 / Vue 3.4. `npm run smoke -- --keep`
   keeps the scratch app.
6. **Tag:** `git tag vX.Y.Z && git push origin main vX.Y.Z`. Not `--tags`: that would also send old tags that were removed from
   GitHub but are still on your computer.
7. **Publish:** pushing the tag starts the Release workflow, which publishes the core package, then the
   Web Components, Vue and React packages to GitHub Packages, the Blazor package to NuGet, and creates the
   GitHub Release page. Watch it under the repo's Actions tab. If the tag does not match every package version,
   the workflow stops before publishing. (Pre-releases: see below; add `--tag next` to the
   `npm publish` step, or publish them by hand.)
8. **Release page:** made by the workflow from the version's section of `CHANGELOG.md`
   (`node scripts/release-notes.mjs X.Y.Z` prints it), so write the changelog before tagging. GitHub
   takes at most 125,000 characters: longer notes are cut to the Upgrading section and a count of the rest. Check it
   under the repo's Releases.

## Pre-releases

Use `x.y.z-beta.N` (`npm version prerelease --preid beta`) and publish with `--tag next`, so
`npm install @klaveriuzent/essential-ui` keeps getting the last stable version.

## If something went wrong

- A broken version can be hidden with `npm deprecate @klaveriuzent/essential-ui@X.Y.Z "reason"`; publish a
  fixed patch right after. `npm unpublish` only works within 72 hours and should be a last resort.
- Never reuse a version number.
