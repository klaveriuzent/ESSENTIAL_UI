// Keeps src/docs/frameworks.js (the support matrix, the package table and the "Use in other frameworks"
// snippets on the docs site and in the MCP server) in step with the real packages.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { BLAZOR_COMPONENTS, FRAMEWORK_TARGETS, GUIDE_ORDER, GUIDES, NEAREST, PACKAGES, ROADMAP, SNIPPETS, STACKS, STATUS, VUE_COMPONENTS, WC_ELEMENTS, elementsOf } from '../../src/docs/frameworks.js';
import { pages } from '../../src/docs/pages.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const WC_SRC = 'packages/wc/src/';
const BLAZOR_SRC = 'packages/blazor/src/Components/';
const componentIds = new Set(pages.flatMap((p) => (p.sections ?? []).map((s) => s.id)));

/** tag -> file for every element defined in packages/wc/src (`X.define('eui-...')` / customElements.define). */
function definedElements() {
  const out = new Map();
  for (const file of readdirSync(new URL(WC_SRC, root)).filter((f) => f.endsWith('.ts'))) {
    for (const m of read(WC_SRC + file).matchAll(/\.define\(\s*'(eui-[a-z-]+)'/g)) out.set(m[1], file);
  }
  return out;
}

/** name -> file for every public, non-abstract component class in packages/blazor/src/Components. */
function blazorClasses() {
  const out = new Map();
  for (const file of readdirSync(new URL(BLAZOR_SRC, root)).filter((f) => f.endsWith('.cs'))) {
    for (const m of read(BLAZOR_SRC + file).matchAll(/public\s+sealed\s+class\s+(Eui\w+)/g)) out.set(m[1], file);
  }
  return out;
}

describe('frameworks.js', () => {
  it('lists exactly the elements defined in packages/wc/src, each with its file', () => {
    const defined = definedElements();
    assert.deepEqual(WC_ELEMENTS.map((e) => e.tag).sort(), [...defined.keys()].sort());
    for (const e of WC_ELEMENTS) assert.equal(e.file, defined.get(e.tag), `${e.tag} is defined in ${defined.get(e.tag)}`);
  });

  it('lists exactly the Blazor components in packages/blazor/src/Components, each with its file', () => {
    const classes = blazorClasses();
    assert.deepEqual(BLAZOR_COMPONENTS.map((c) => c.name).sort(), [...classes.keys()].sort());
    for (const c of BLAZOR_COMPONENTS) {
      assert.equal(c.file, classes.get(c.name), `${c.name} is in ${classes.get(c.name)}`);
      const generic = read(BLAZOR_SRC + c.file).match(new RegExp(`class\\s+${c.name}<(\\w+(?:,\\s*\\w+)*)>`))?.[1];
      assert.equal(c.generic, generic, `${c.name}: generic parameter`);
    }
  });

  it('lists exactly the Vue components exported by packages/vue/src/index.ts, each with the element it renders', async () => {
    const { components } = await import('../../packages/vue/src/index.ts');
    assert.deepEqual(VUE_COMPONENTS.map((c) => c.name).sort(), Object.keys(components).sort());
    for (const c of VUE_COMPONENTS) {
      assert.equal(c.tag, components[c.name].__eui.tag, `${c.name} renders ${components[c.name].__eui.tag}`);
      assert.ok(WC_ELEMENTS.some((e) => e.tag === c.tag && e.component === c.component), `${c.name}: ${c.tag} belongs to ${c.component}`);
    }
    const vue = PACKAGES.find((p) => p.id === 'vue');
    assert.equal(vue.file, 'packages/vue/package.json');
    assert.equal(vue.version, JSON.parse(read('packages/vue/package.json')).version);
    assert.equal(FRAMEWORK_TARGETS.vue, 'vue');
    assert.equal(GUIDES.vue.pkg, 'vue');
  });

  it('carries the versions of the package files', () => {
    for (const p of PACKAGES) {
      assert.ok(STATUS[p.status], `${p.id}: unknown status ${p.status}`);
      if (p.status === 'planned') {
        assert.equal(p.file, undefined);
        continue;
      }
      const text = read(p.file);
      const real = p.file.endsWith('.json') ? JSON.parse(text).version : text.match(/<Version>([^<]+)<\/Version>/)[1];
      assert.equal(p.version, real, `${p.id}: ${p.file} says ${real}`);
      if (p.file.endsWith('.json')) assert.equal(p.name, JSON.parse(text).name);
      else assert.equal(p.name, text.match(/<PackageId>([^<]+)<\/PackageId>/)[1]);
    }
    // the roadmap: packages in the repository but not released yet ('next'), then the planned ones
    assert.deepEqual(ROADMAP, PACKAGES.filter((p) => p.status === 'next' || p.status === 'planned').map((p) => p.id));
    assert.deepEqual(Object.keys(STATUS).sort(), ['new', 'next', 'planned', 'stable']);
  });

  it('only names components that exist, and every component with a port has snippets', () => {
    for (const x of [...WC_ELEMENTS, ...BLAZOR_COMPONENTS]) assert.ok(componentIds.has(x.component), `${x.component} is not a docs component`);
    const ported = new Set([...WC_ELEMENTS, ...BLAZOR_COMPONENTS].map((x) => x.component));
    assert.deepEqual(Object.keys(SNIPPETS).sort(), [...ported].sort());
    for (const [id, s] of Object.entries(SNIPPETS)) {
      // the markup uses the component's own elements, the Razor its own components
      for (const tag of elementsOf(id)) if (!s.html.includes(`<${tag}`)) assert.ok(s.js?.includes(tag), `${id}: ${tag} not shown`);
      for (const c of BLAZOR_COMPONENTS.filter((b) => b.component === id)) assert.ok(s.blazor.includes(`<${c.name}`), `${id}: ${c.name} not shown`);
      // the Vue SFC uses the Vue components, not the raw elements
      for (const c of VUE_COMPONENTS.filter((v) => v.component === id)) assert.ok(s.vue?.includes(`<${c.name}`), `${id}: ${c.name} not shown in the Vue snippet`);
      assert.ok(!/<eui-/.test(s.vue ?? ''), `${id}: <eui-*> tags in the Vue snippet`);
      assert.ok(!/<[A-Z]\w+/.test(s.html.replace(/<eui-/g, '')), `${id}: React tags in the HTML snippet`);
    }
    for (const [id, n] of Object.entries(NEAREST)) {
      assert.ok(componentIds.has(id), id);
      assert.ok(SNIPPETS[n.to], `${id}: nearest ${n.to} has no port`);
    }
  });

  it('every stack points at a guide and a package that exist, in both languages', () => {
    for (const s of STACKS) {
      if (s.pkg) assert.ok(PACKAGES.some((p) => p.id === s.pkg), s.stack);
      if (s.guide) assert.ok(GUIDES[s.guide], s.stack);
      assert.ok(s.note.id && s.note.en, s.stack);
    }
    assert.deepEqual([...GUIDE_ORDER].sort(), Object.keys(GUIDES).sort(), 'GUIDE_ORDER lists every guide once');
    for (const [id, g] of Object.entries(GUIDES)) {
      assert.ok(PACKAGES.some((p) => p.id === g.pkg), id);
      for (const step of g.steps) assert.ok(step.text.id && step.text.en, `${id}: step text`);
      for (const note of g.notes) assert.ok(note.id && note.en, `${id}: note`);
    }
  });
});
