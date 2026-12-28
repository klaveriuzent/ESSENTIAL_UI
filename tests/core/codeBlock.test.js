import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { codeLanguage, codeLines, dedentCode, highlightCode, lineSet } from '@klaveriuzent/essential-ui-core/CodeBlock/highlight.js';
import { codeBlockBodyClass, codeBlockScrollable, codeTokenClass } from '@klaveriuzent/essential-ui-core/recipes/code-block.js';

const join = (tokens) => tokens.map((t) => t.text).join('');
const of = (tokens, type) => tokens.filter((t) => t.type === type).map((t) => t.text);

const SAMPLES = {
  js: "// total\nconst total = items.reduce((sum, i) => sum + i.qty * 1250, 0);\nconsole.log(`PO ${no}`, 'done', \"x\");\n/* block */",
  tsx: '<Button type="primary" onClick={() => save(1)}>Save</Button>\nif (a < b && c > d) {}',
  html: '<!-- note -->\n<eui-button type="primary" disabled>Save</eui-button>\n<script>const a = 1;</script>\n<style>.a { color: red; }</style>',
  razor: '<EuiButton Type="ButtonType.Primary" OnClick="Save">@label</EuiButton>\n@code {\n    string label = "Save";\n    void Save() { }\n}',
  css: '/* c */\n.card { --gap: 12px; padding: 1.5rem 0; color: #0d6efd; background: rgb(0 0 0 / 5%); }\n@media (max-width: 600px) {}',
  json: '{ "no": "PO-001", "amount": 1250.5, "paid": false, "note": null }',
  csharp: '// comment\npublic record Order(string No);\nvar text = $"PO {no}";\nint n = 42; Save();',
  bash: '# install\nnpm install @klaveriuzent/essential-ui --save-dev\nexport TOKEN="$NPM_TOKEN" && echo ${HOME}',
};

describe('highlightCode', () => {
  it('joined, the pieces are exactly the code, for every language', () => {
    for (const [lang, code] of Object.entries(SAMPLES)) assert.equal(join(highlightCode(code, lang)), code, lang);
    for (const lang of Object.keys(SAMPLES)) for (const code of Object.values(SAMPLES)) assert.equal(join(highlightCode(code, lang)), code);
    assert.deepEqual(highlightCode('', 'js'), []);
    assert.deepEqual(highlightCode(null, 'js'), []);
  });

  it('js: comments, strings, keywords, numbers, function calls', () => {
    const t = highlightCode(SAMPLES.js, 'js');
    assert.deepEqual(of(t, 'comment'), ['// total', '/* block */']);
    assert.ok(of(t, 'string').includes('`PO ${no}`'));
    assert.ok(of(t, 'string').includes("'done'"));
    assert.ok(of(t, 'keyword').includes('const'));
    assert.ok(of(t, 'number').includes('1250'));
    assert.ok(of(t, 'function').includes('reduce'));
    assert.ok(of(t, 'function').includes('log'));
  });

  it('jsx / tsx: tags and attribute names; comparisons stay plain', () => {
    const t = highlightCode(SAMPLES.tsx, 'tsx');
    assert.ok(of(t, 'tag').includes('<Button'));
    assert.ok(of(t, 'tag').includes('</Button>'));
    assert.ok(of(t, 'tag').includes('>'));
    assert.ok(!of(t, 'tag').includes('=>'));
    assert.ok(!t.some((x) => x.type === 'tag' && x.text === '>' && t[t.indexOf(x) - 1]?.text.endsWith('=')));
    assert.deepEqual(of(highlightCode('<><b>x</b></>', 'jsx'), 'tag'), ['<><b>', '</b></>']);
    assert.ok(of(t, 'attr').includes('type'));
    assert.ok(of(t, 'attr').includes('onClick'));
    const last = highlightCode('if (a < b && c > d) {}', 'tsx');
    assert.deepEqual(of(last, 'tag'), []);
  });

  it('markup: comments, tags, attributes, values; script and style inside in their own language', () => {
    const t = highlightCode(SAMPLES.html, 'html');
    assert.deepEqual(of(t, 'comment'), ['<!-- note -->']);
    assert.ok(of(t, 'tag').includes('<eui-button'));
    assert.ok(of(t, 'attr').includes('disabled'));
    assert.ok(of(t, 'string').includes('"primary"'));
    assert.ok(of(t, 'keyword').includes('const'));
    assert.ok(of(t, 'attr').includes('color'));
  });

  it('razor: @expressions and the @code block as C#', () => {
    const t = highlightCode(SAMPLES.razor, 'razor');
    assert.ok(of(t, 'tag').includes('<EuiButton'));
    assert.ok(of(t, 'keyword').includes('@label'));
    assert.ok(of(t, 'keyword').some((k) => k.startsWith('@code')));
    assert.ok(of(t, 'keyword').includes('string'));
    assert.ok(of(t, 'function').includes('Save'));
  });

  it('css, json, csharp, bash', () => {
    const css = highlightCode(SAMPLES.css, 'css');
    assert.ok(of(css, 'attr').includes('--gap'));
    assert.ok(of(css, 'attr').includes('padding'));
    assert.ok(of(css, 'number').includes('#0d6efd'));
    assert.ok(of(css, 'keyword').includes('@media'));
    const json = highlightCode(SAMPLES.json, 'json');
    assert.deepEqual(of(json, 'attr'), ['"no"', '"amount"', '"paid"', '"note"']);
    assert.deepEqual(of(json, 'keyword'), ['false', 'null']);
    assert.deepEqual(of(json, 'number'), ['1250.5']);
    const cs = highlightCode(SAMPLES.csharp, 'c#');
    assert.ok(of(cs, 'string').includes('$"PO {no}"'));
    assert.ok(of(cs, 'keyword').includes('record'));
    const sh = highlightCode(SAMPLES.bash, 'shell');
    assert.deepEqual(of(sh, 'comment'), ['# install']);
    assert.ok(of(sh, 'attr').includes('--save-dev'));
    assert.ok(of(sh, 'tag').includes('$NPM_TOKEN') || of(sh, 'string').some((s) => s.includes('$NPM_TOKEN')));
    assert.ok(of(sh, 'tag').includes('${HOME}'));
  });

  it('unknown languages and unclosed strings or comments', () => {
    assert.deepEqual(highlightCode('<b>x</b>', 'cobol'), [{ type: 'plain', text: '<b>x</b>' }]);
    assert.equal(join(highlightCode('const a = "open', 'js')), 'const a = "open');
    assert.equal(join(highlightCode('/* open', 'css')), '/* open');
    assert.equal(join(highlightCode('<div class="x', 'html')), '<div class="x');
    assert.equal(join(highlightCode('@code { int a = 1;', 'razor')), '@code { int a = 1;');
  });

  it('a long input does not hang', () => {
    const big = 'const a = "x"; // y\n'.repeat(5000);
    const start = Date.now();
    assert.equal(join(highlightCode(big, 'ts')), big);
    assert.equal(join(highlightCode('<div a="1">'.repeat(3000), 'html')), '<div a="1">'.repeat(3000));
    assert.ok(Date.now() - start < 3000);
  });
});

describe('code helpers', () => {
  it('codeLanguage: names and aliases', () => {
    assert.equal(codeLanguage('TypeScript'), 'ts');
    assert.equal(codeLanguage('C#'), 'csharp');
    assert.equal(codeLanguage('cshtml'), 'razor');
    assert.equal(codeLanguage('PowerShell'), 'bash');
    assert.equal(codeLanguage('vue'), 'vue');
    assert.equal(codeLanguage(undefined), 'text');
    assert.equal(codeLanguage('brainfuck'), 'text');
  });

  it('codeLines: pieces cut at line breaks; empty lines stay', () => {
    const lines = codeLines(highlightCode('/* a\nb */\n\nx', 'js'));
    assert.equal(lines.length, 4);
    assert.deepEqual(lines[0], [{ type: 'comment', text: '/* a' }]);
    assert.deepEqual(lines[1], [{ type: 'comment', text: 'b */' }]);
    assert.deepEqual(lines[2], []);
    assert.deepEqual(codeLines([]), [[]]);
  });

  it('lineSet: lists and "2, 4-6" text; bad parts skipped; capped', () => {
    assert.deepEqual([...lineSet('2, 4-6')], [2, 4, 5, 6]);
    assert.deepEqual([...lineSet('6-4')], [4, 5, 6]);
    assert.deepEqual([...lineSet([3, 1, 0, -2, 1.5])], [3, 1]);
    assert.deepEqual([...lineSet('x, 2, 3-, 7')], [2, 7]);
    assert.equal(lineSet('1-99999999').size, 10000);
    assert.equal(lineSet(undefined).size, 0);
  });

  it('dedentCode: outer empty lines and the common indent go', () => {
    assert.equal(dedentCode('\n    <a>\n      <b/>\n    </a>\n  '), '<a>\n  <b/>\n</a>');
    assert.equal(dedentCode('x\r\ny'), 'x\ny');
    assert.equal(dedentCode(''), '');
  });

  it('every token type has a color in both variants', () => {
    for (const type of ['comment', 'string', 'keyword', 'number', 'tag', 'attr', 'function']) {
      assert.match(codeTokenClass(type, 'dark'), /text-/);
      assert.match(codeTokenClass(type, 'light'), /dark:text-/);
    }
    assert.equal(codeTokenClass('plain'), '');
    // strings and numbers stay at 4.5:1 on a highlighted line of the light variant
    assert.match(codeTokenClass('string', 'light'), /^text-green-800 /);
    assert.match(codeTokenClass('number', 'light'), /^text-orange-800 /);
  });

  it('codeBlockScrollable: not laid out counts as scrollable; fits / overflows', () => {
    assert.equal(codeBlockScrollable(null), true);
    assert.equal(codeBlockScrollable({ clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 0 }), true);
    assert.equal(codeBlockScrollable({ clientWidth: 300, clientHeight: 100, scrollWidth: 300, scrollHeight: 100 }), false);
    assert.equal(codeBlockScrollable({ clientWidth: 300, clientHeight: 100, scrollWidth: 400, scrollHeight: 100 }), true);
    assert.equal(codeBlockScrollable({ clientWidth: 300, clientHeight: 100, scrollWidth: 300, scrollHeight: 140 }), true);
  });

  it('codeBlockBodyClass: wrap true / false / narrow screens only; inner focus ring', () => {
    assert.match(codeBlockBodyClass({ wrap: true, floating: false }), / whitespace-pre-wrap /);
    assert.doesNotMatch(codeBlockBodyClass({ wrap: false, floating: false }), /pre-wrap/);
    assert.match(codeBlockBodyClass({ floating: false }), /max-sm:whitespace-pre-wrap/);
    assert.match(codeBlockBodyClass({ floating: false, variant: 'light' }), /focus-visible:ring-inset/);
  });
});
