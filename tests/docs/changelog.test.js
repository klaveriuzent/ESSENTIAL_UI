import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { getGuide } from '../../mcp/docs.js';
import { inlineTokens, parseChangelog } from '../../src/docs/guides/changelogParse.js';

const SAMPLE = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-07

### Added
- First line of an item
  that continues here.
- Second, with \`code\`.

### Security
- Fixed a thing.

[0.2.0]: https://example.com/v0.2.0
`;

describe('changelog page data', () => {
  it('parses versions, dates, sections and multi-line items; skips empty Unreleased and link lines', () => {
    const r = parseChangelog(SAMPLE);
    assert.equal(r.length, 1);
    assert.equal(r[0].version, '0.2.0');
    assert.equal(r[0].date, '2026-12-07');
    assert.deepEqual(r[0].sections.map((s) => s.type), ['Added', 'Security']);
    assert.equal(r[0].sections[0].items[0], 'First line of an item that continues here.');
    assert.equal(r[0].sections[0].items.length, 2);
  });

  it('text before the first item of a section is its note, also when the section has no items', () => {
    const [r] = parseChangelog('## [Unreleased]\n\n### Known issues\n\nNone right now.\n\n### Limits\n\nOn purpose,\nfor now.\n\n- One.\n\nLoose text.\n');
    assert.deepEqual(r.sections, [
      { type: 'Known issues', items: [], note: 'None right now.' },
      { type: 'Limits', items: ['One.'], note: 'On purpose, for now.' },
    ]);
  });

  it('the current known issues, limits and ideas stay under Unreleased when a version is released', () => {
    const r = parseChangelog(readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8'));
    const where = (type) => r.filter((x) => x.sections.some((s) => s.type === type)).map((x) => x.version);
    assert.deepEqual(where('Limits'), ['Unreleased']);
    assert.deepEqual(where('Ideas for later'), ['Unreleased']);
    assert.deepEqual(where('Known issues'), ['Unreleased']);
  });

  it('ends with a link to the history before 0.9.0, which is not read as a change', () => {
    const text = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
    assert.match(text, /\n---\n\nThe history before 0\.9\.0 is in \[[^\]]+\]\(https:\/\/github\.com\/klaveriuzent\/ESSENTIAL_UI\/blob\/v0\.9\.0\/CHANGELOG\.md\)\.\n/);
    const r = parseChangelog(text);
    assert.equal(r.at(-1).version, '0.9.0');
    assert.ok(!JSON.stringify(r).includes('The history before'));
  });

  it('inline markdown: code, bold and links as tokens', () => {
    assert.deepEqual(inlineTokens('a `b` **c** [d](https://e.f)'), [
      { kind: 'text', text: 'a ' },
      { kind: 'code', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'bold', text: 'c' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'd', href: 'https://e.f' },
    ]);
  });

  it('the real CHANGELOG.md parses: the current version comes first, released (dated) or raised but not released yet', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    const r = parseChangelog(readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8'));
    const first = r.find((x) => /^\d/.test(x.version));
    assert.equal(first.version, pkg.version);
    assert.ok(first.date === null || /^\d{4}-\d{2}-\d{2}$/.test(first.date));
    assert.ok(first.sections.every((s) => s.items.length > 0 || s.note));
    // every version below it is a dated release
    assert.ok(r.filter((x) => /^\d/.test(x.version) && x !== first).every((x) => x.date));
  });

  it('the MCP server returns CHANGELOG.md for the changelog guide', () => {
    const { text, error } = getGuide('changelog', 'en');
    assert.ok(!error);
    assert.match(text, /## \[\d+\.\d+\.\d+\]/);
  });
});
