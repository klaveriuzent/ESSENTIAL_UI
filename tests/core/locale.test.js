import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeLocale } from '../../packages/react/src/components/ConfigProvider/context.ts';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import { componentDefaults, evaluate } from './localeSource.js';

const defaults = Object.fromEntries(Object.entries(componentDefaults()).map(([k, v]) => [k, evaluate(v)]));

const shapeOf = (obj) =>
  Object.keys(obj)
    .sort()
    .map((k) => {
      const v = obj[k];
      if (Array.isArray(v)) return `${k}:array${v.length}`;
      if (v && typeof v === 'object') return `${k}:{${shapeOf(v)}}`;
      return `${k}:${typeof v}`;
    })
    .join(',');

describe('locale packs', () => {
  it('en_US matches every component default (regenerate with scripts/gen-locale-en.mjs)', () => {
    const { global, ...packs } = enUS;
    assert.equal(global.lang, 'en');
    assert.deepEqual(Object.keys(packs).sort(), Object.keys(defaults).sort());
    for (const [name, texts] of Object.entries(defaults)) assert.equal(shapeOf(packs[name]), shapeOf(texts), name);
  });

  it('id_ID translates every component with the same keys and value kinds', () => {
    const { global, ...packs } = idID;
    assert.equal(global.lang, 'id');
    assert.equal(global.currencySymbol, 'Rp');
    const missing = Object.keys(defaults).filter((n) => !packs[n]);
    assert.deepEqual(missing, [], `id_ID is missing: ${missing.join(', ')}`);
    const extra = Object.keys(packs).filter((n) => !defaults[n]);
    assert.deepEqual(extra, [], `id_ID has unknown components: ${extra.join(', ')}`);
    for (const [name, texts] of Object.entries(defaults)) assert.equal(shapeOf(packs[name]), shapeOf(texts), name);
  });

  it('id_ID text functions return text', () => {
    for (const [name, texts] of Object.entries(idID)) {
      for (const [key, v] of Object.entries(texts)) {
        if (typeof v !== 'function') continue;
        const out = v(2, 5, true);
        assert.ok(typeof out === 'string' || Array.isArray(out), `${name}.${key}`);
      }
    }
  });
});

describe('mergeLocale', () => {
  it('lets later layers win and merges nested objects one level deep', () => {
    const merged = mergeLocale({ a: 'A', ops: { eq: 'is', gt: '>' } }, { ops: { eq: 'adalah' } }, { a: 'B', b: undefined });
    assert.deepEqual(merged, { a: 'B', ops: { eq: 'adalah', gt: '>' } });
  });

  it('replaces arrays and functions whole', () => {
    const merged = mergeLocale({ months: ['Jan', 'Feb'], f: () => 'x' }, { months: ['Januari'] });
    assert.deepEqual(merged.months, ['Januari']);
    assert.equal(merged.f(), 'x');
  });
});
