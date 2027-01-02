import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fitNotes, MAX_NOTES, sectionOf } from '../../scripts/release-notes.mjs';

const SAMPLE = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-07

### Added
- New thing.

## [0.1.0] - 2026-12-04

### Added
- First thing.

[0.2.0]: https://example.com/v0.2.0
`;

describe('release notes', () => {
  it('takes one version section without its heading', () => {
    assert.equal(sectionOf(SAMPLE, '0.2.0'), '### Added\n- New thing.');
    assert.equal(sectionOf(SAMPLE, '0.1.0'), '### Added\n- First thing.');
  });

  it('the note on older history at the end of the file is not part of the last version', () => {
    assert.equal(sectionOf(SAMPLE.replace('\n[0.2.0]:', '\n---\n\nOlder versions: elsewhere.\n\n[0.2.0]:'), '0.1.0'), '### Added\n- First thing.');
    const text = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
    assert.ok(!sectionOf(text, '0.9.0').includes('The history before'));
  });

  it('null for a version without a section', () => {
    assert.equal(sectionOf(SAMPLE, '9.9.9'), null);
  });

  it('notes too long for a GitHub Release keep the Upgrading section and count the rest', () => {
    const short = '### Added\n- One.';
    assert.equal(fitNotes(short), short);
    const long = `### Upgrading\n- Read this.\n\n### Added\n${'- New thing.\n'.repeat(50)}\n### Fixed\n- A bug.`;
    assert.equal(fitNotes(long, 10_000), long);
    assert.equal(fitNotes(long, 500), 'The full list is too long for this page. In CHANGELOG.md: Upgrading (1), Added (50), Fixed (1).');
    const big = `### Upgrading\n- Read this.\n\n### Added\n${'- New thing.\n'.repeat(200)}`;
    assert.equal(fitNotes(big, 1500), '### Upgrading\n- Read this.\n\nThe full list is too long for this page. In CHANGELOG.md: Added (200).');
  });

  it('the unreleased notes fit on the GitHub Release page', () => {
    const notes = sectionOf(readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8'), 'Unreleased');
    if (notes) assert.ok(fitNotes(notes).length <= MAX_NOTES);
  });

  it('the current package version has its section in CHANGELOG.md, and all packages share the version', () => {
    const root = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    const core = JSON.parse(readFileSync(new URL('../../packages/core/package.json', import.meta.url), 'utf8'));
    const wc = JSON.parse(readFileSync(new URL('../../packages/wc/package.json', import.meta.url), 'utf8'));
    assert.equal(core.version, root.version);
    assert.equal(wc.version, root.version);
    assert.equal(wc.dependencies['@klaveriuzent/essential-ui-core'], root.version);
    const vue = JSON.parse(readFileSync(new URL('../../packages/vue/package.json', import.meta.url), 'utf8'));
    assert.equal(vue.version, root.version);
    assert.equal(vue.dependencies['@klaveriuzent/essential-ui-wc'], root.version);
    const react = JSON.parse(readFileSync(new URL('../../packages/react/package.json', import.meta.url), 'utf8'));
    assert.equal(react.version, root.version);
    assert.equal(react.dependencies['@klaveriuzent/essential-ui-core'], root.version);
    const csproj = readFileSync(new URL('../../packages/blazor/src/EssentialUI.Blazor.csproj', import.meta.url), 'utf8');
    assert.equal(csproj.match(/<Version>([^<]+)<\/Version>/)?.[1], root.version, 'Blazor package version');
    const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
    assert.ok(sectionOf(changelog, root.version), `CHANGELOG.md has no section for ${root.version}`);
  });
});

describe('package files copied into every package', () => {
  it('LICENSE and THIRD_PARTY_NOTICES.md are the same as the repository root', () => {
    for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
      const rootText = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
      for (const pkg of ['core', 'wc', 'vue']) {
        assert.equal(readFileSync(new URL(`../../packages/${pkg}/${file}`, import.meta.url), 'utf8'), rootText, `packages/${pkg}/${file} differs from the root copy`);
      }
    }
  });
});
