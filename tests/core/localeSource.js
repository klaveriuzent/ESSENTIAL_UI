// Reads every component's default texts straight from the source files, so the locale packs can be
// generated and checked against them (tests/core/locale.test.js). Plain node, no bundler.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';

const ROOT = new URL('../../packages/react/src/components/', import.meta.url);
// Form's messages live in the core package
const RULES = new URL('../../packages/core/src/Form/rules.ts', import.meta.url);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(tsx|ts|jsx|js)$/.test(name)) out.push(p);
  }
  return out;
}

/** Source text of `const <name> = { ... };` or `const <name>: Type = { ... }` (balanced braces) in `src`, or null. */
function literal(src, name) {
  const at = src.search(new RegExp(`(^|\\n)(export )?const ${name}(\\s*:[^=\\n]+)? = \\{`));
  if (at < 0) return null;
  const start = src.indexOf('{', at);
  let depth = 0;
  let quote = null;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      else if (quote === '`' && c === '$' && src[i + 1] === '{') {
        // template expression: skip to its closing brace
        let d = 0;
        for (i += 1; i < src.length; i++) {
          if (src[i] === '{') d++;
          else if (src[i] === '}' && --d === 0) break;
        }
      }
      continue;
    }
    // comments may hold quotes ("SlaBadge's"): skip them
    if (c === '/' && src[i + 1] === '/') i = src.indexOf('\n', i);
    else if (c === '/' && src[i + 1] === '*') i = src.indexOf('*/', i + 2) + 1;
    else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return src.slice(start, i + 1);
  }
  return null;
}

const LOCALE_DIR = new URL('../../packages/core/src/locale/en_US/', import.meta.url);

/**
 * `const CONST = texts;` where `texts` is imported from core's locale/en_US/<Name>.js (Alert keeps its
 * English texts there, shared with the Web Components element): the object literal of that file.
 */
function fromLocaleFile(src, constName) {
  const alias = src.match(new RegExp(`(^|\\n)const ${constName}\\s*=\\s*(\\w+);`))?.[2];
  if (!alias) return null;
  const file = src.match(new RegExp(`import ${alias} from '[^']*/locale/en_US/(\\w+)\\.js';`))?.[1];
  if (!file) return null;
  const code = readFileSync(new URL(`${file}.ts`, LOCALE_DIR), 'utf8').replace(/\r\n/g, '\n');
  return literal(code.replace(/export default \{/, 'const DEFAULT = {'), 'DEFAULT');
}

/**
 * { ComponentName: '<object literal source>' } for every useComponentLocale('Name', CONST, ...)
 * call whose CONST is defined in the same file (or, for Form, in rules.js).
 */
export function componentDefaults() {
  const found = {};
  const dir = ROOT.pathname.replace(/^\/([A-Za-z]:)/, '$1');
  // the component's own file wins: another component may read a few of its texts with a smaller
  // default of its own (Drawer reads Modal's discard texts)
  const own = {};
  for (const file of walk(dir)) {
    const src = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const folder = file.split(/[\\/]/).slice(-2, -1)[0];
    // also useComponentLocale<Texts>('Name', CONST as Texts, ...)
    for (const m of src.matchAll(/useComponentLocale(?:<[^>()]*>)?\(\s*'(\w+)',\s*(\w+)/g)) {
      const [, name, constName] = m;
      const isOwn = folder === name;
      if (found[name] && (own[name] || !isOwn)) continue;
      let text = literal(src, constName);
      if (!text && constName === 'RULE_MESSAGES') text = literal(readFileSync(RULES, 'utf8').replace(/\r\n/g, '\n'), constName);
      if (!text) text = fromLocaleFile(src, constName);
      if (text) {
        found[name] = text;
        own[name] = isOwn;
      }
    }
  }
  return found;
}

/** Evaluates an object literal's source (component defaults are plain data and arrow functions, maybe with type annotations). */
export const evaluate = (text) => new Function(`return ${stripTypeScriptTypes(`(${text})`)};`)();
