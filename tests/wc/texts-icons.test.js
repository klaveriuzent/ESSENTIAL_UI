// Bundle size rules of the Web Components package: each element brings only the English texts it reads
// (static defaultTexts, one core file per component) instead of the whole enUS pack, and icons.ts keeps
// only the icons the elements draw, loading the full set with a dynamic import().
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const wcSrc = join(root, 'packages/wc/src');
const files = readdirSync(wcSrc).filter((f) => f.endsWith('.ts'));
const read = (f) => readFileSync(join(wcSrc, f), 'utf8');

describe('web components texts and icons', () => {
  it('no module imports the whole enUS pack as a value', () => {
    const offenders = files.filter((f) => /^import\s+(?!type\b)[^;]*locale\/en_US\.js['"]/m.test(read(f)));
    assert.deepEqual(offenders, []);
  });

  it("every texts('Name') an element reads is in its static defaultTexts", () => {
    const missing = [];
    for (const f of files) {
      if (f === 'base.ts') continue;
      const src = read(f);
      const used = new Set([...src.matchAll(/\btexts\(\s*'([A-Za-z]+)'/g)].map((m) => m[1]));
      const declared = new Set([...src.matchAll(/static override defaultTexts = \{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/([A-Za-z]+)\s*:/g)].map((k) => k[1])));
      for (const name of used) if (!declared.has(name)) missing.push(`${f}: ${name}`);
    }
    assert.deepEqual(missing, [], 'add `static override defaultTexts = { Name: nameTexts }` (see base.ts)');
  });

  it('icons.ts does not import every icon statically', () => {
    const src = read('icons.ts');
    assert.doesNotMatch(src, /import\s+\*\s+as\s+\w+\s+from\s+'@klaveriuzent\/essential-ui-core\/icons\.js'/);
    assert.match(src, /import\('@klaveriuzent\/essential-ui-core\/icons\.js'\)/);
  });
});
