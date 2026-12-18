// en_US is put together from one module per component (packages/core/src/locale/en_US/<Component>.ts),
// so code that needs a few components' texts (the Web Components elements) imports only those.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { describe, it } from 'node:test';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';

const dir = new URL('../../packages/core/src/locale/en_US/', import.meta.url);
const names = readdirSync(dir)
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.slice(0, -3));

describe('en_US per component', () => {
  it('has a module for every component of enUS, and enUS for every module', () => {
    const { global, ...packs } = enUS;
    assert.equal(global.lang, 'en');
    assert.deepEqual([...names].sort(), Object.keys(packs).sort());
  });

  it('each module is the same object as enUS[component]', async () => {
    for (const name of names) {
      const mod = await import(`@klaveriuzent/essential-ui-core/locale/en_US/${name}.js`);
      assert.equal(mod.default, enUS[name], name);
    }
  });
});
