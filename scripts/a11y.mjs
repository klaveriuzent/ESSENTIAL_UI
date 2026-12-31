#!/usr/bin/env node
/*
 * Accessibility check of every demo, in headless Chrome over the DevTools protocol (no packages).
 *
 *   node scripts/a11y.mjs                       all demos, light theme; exit code 1 on errors or skipped demos
 *   node scripts/a11y.mjs --filter table,form   only demos whose id contains one of these
 *   node scripts/a11y.mjs --theme dark          check the dark theme (contrast differs)
 *   node scripts/a11y.mjs --json report.json    also write the findings as JSON
 *   node scripts/a11y.mjs --url http://localhost:5173/   use a running docs server
 *   node scripts/a11y.mjs --warnings            print warnings too (they never fail the run)
 *
 * Errors:
 *   name       button, link, field, tab, option... with no accessible name (from the browser's
 *              accessibility tree, so labels, aria-label, aria-labelledby and content all count)
 *   img-alt    <img> without an alt attribute
 *   dup-id     the same id twice (label / aria references break)
 *   tabindex   tabindex above 0 (breaks the natural tab order)
 *   focusable  an element with an interactive role that the keyboard cannot reach
 *   hidden-focus  aria-hidden="true" on something focusable, or around it
 *   aria-ref   aria-labelledby / aria-describedby pointing at an id that does not exist
 *   role       an unknown role value
 *   contrast   text below WCAG AA (4.5:1, or 3:1 for large text) against its background
 *   focus-contrast  the same for the text and placeholder of a text field while it has the focus: a
 *              focus-within:bg-* without its dark: partner only shows then. Also checks the search box
 *              of the docs site itself (id "docs-site").
 * Warnings:
 *   aria-controls to a missing id (often a closed popup), text over images (contrast not measured; over
 *   a gradient the worst of its colors counts), clickable-looking elements without a role or a control
 *   inside, a text field that did not take the focus.
 */
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { eachInBatches, launchBrowser, listDemos, openDemo, parseArgs, stableScript, startServer } from './browser.mjs';

const args = parseArgs();
const theme = args.theme ?? 'light';
const demos = listDemos({ filter: args.filter });
const concurrency = Number(args.concurrency ?? 4);

const NAMED_ROLES = new Set([
  'button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'textbox', 'searchbox', 'combobox',
  'listbox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem', 'option', 'img', 'progressbar',
  'meter', 'dialog', 'alertdialog', 'tree', 'grid', 'table', 'tabpanel', 'radiogroup', 'scrollbar', 'separator',
]);
// roles where a missing name is only a warning (a container usually named by its content / context)
const SOFT_NAME = new Set(['table', 'grid', 'tabpanel', 'separator', 'option', 'listbox', 'tree', 'radiogroup', 'progressbar', 'meter']);

/** Runs inside the page: color helpers shared by domChecks and focusChecks, kept on globalThis.__contrast. */
function contrastTools() {
  const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const rgba = (color) => {
    if (cache.has(color)) return cache.get(color);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const v = [r, g, b, a / 255];
    cache.set(color, v);
    return v;
  };
  const over = (top, under) => {
    const a = top[3];
    return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
  };
  const lum = ([r, g, b]) => {
    const f = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  // out of a shadow root to its host, so Web Components see the background of the page
  const parentOf = (n) => n.parentElement ?? n.getRootNode().host ?? null;
  const page = rgba(getComputedStyle(document.body).backgroundColor);
  const pageBg = page[3] ? over(page, [255, 255, 255, 1]) : rgba(getComputedStyle(document.documentElement).backgroundColor)[3] ? over(rgba(getComputedStyle(document.documentElement).backgroundColor), [255, 255, 255, 1]) : [255, 255, 255, 1];
  /** The layers of a computed background-image, split at the commas outside brackets. */
  const imagesOf = (value) => {
    const parts = [''];
    let depth = 0;
    for (const ch of value) {
      if (ch === ',' && depth === 0) {
        parts.push('');
        continue;
      }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      parts[parts.length - 1] += ch;
    }
    return parts.map((p) => p.trim());
  };
  const COLOR = /(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi;
  /** A small repeated dot (the grid of a canvas): a texture, not the background of the text. */
  const isTexture = (image, size) => image.startsWith('radial-gradient') && size.split(' ').every((v) => v.endsWith('px') && parseFloat(v) <= 40);
  /**
   * Backgrounds behind el: layers of background colors and gradients up the tree. A gradient gives one
   * background per color in it, so a caller takes the worst; null when a picture is in the way.
   */
  const backgroundsOf = (el) => {
    const layers = []; // each: the colors that may be there
    for (let n = el; n && n !== document.documentElement; n = parentOf(n)) {
      const s = getComputedStyle(n);
      let covered = false;
      if (s.backgroundImage && s.backgroundImage !== 'none') {
        const sizes = imagesOf(s.backgroundSize);
        for (const [i, image] of imagesOf(s.backgroundImage).entries()) {
          if (isTexture(image, sizes[i % sizes.length])) continue;
          const colors = /^(repeating-)?(linear|radial|conic)-gradient/.test(image) ? (image.match(COLOR) ?? []).map(rgba) : [];
          if (!colors.length) return null;
          layers.push(colors);
          covered = colors.every((c) => c[3] >= 1);
          if (covered) break;
        }
      }
      if (covered) break;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push([c]);
      if (c[3] >= 1) break;
    }
    let bgs = [pageBg];
    for (const colors of layers.reverse()) {
      const next = new Map();
      for (const bg of bgs) for (const c of colors) next.set(hex(over(c, bg)), over(c, bg));
      bgs = [...next.values()];
    }
    return bgs;
  };
  /** The background with the least contrast against a text color (rgb + alpha). */
  const worst = (color, bgs) =>
    bgs.map((bg) => ({ bg, fg: over(color, bg) })).map((p) => ({ ...p, value: ratio(p.fg, p.bg) })).sort((a, b) => a.value - b.value)[0];
  const opacityOf = (el) => {
    let o = 1;
    for (let n = el; n && n !== document.documentElement; n = parentOf(n)) o *= Number(getComputedStyle(n).opacity);
    return o;
  };
  globalThis.__contrast = { rgba, hex, backgroundsOf, worst, opacityOf };
}

/** Runs inside the page: DOM-level checks. Returns [{ rule, level, message, html }]. */
function domChecks() {
  const out = [];
  const snippet = (el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 160);
  const add = (rule, level, message, el) => out.push({ rule, level, message, html: el ? snippet(el) : '' });
  const visible = (el) => {
    if (!el.isConnected) return false;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox complementary contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading img insertion link list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem').split(' '));
  const INTERACTIVE = new Set(['button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'textbox', 'searchbox', 'combobox']);
  const nativeFocusable = (el) =>
    (el.matches('a[href], button, input, select, textarea, summary, iframe, [contenteditable=""], [contenteditable="true"]') && !el.disabled) || el.hasAttribute('tabindex');
  const focusableSel = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
  const root = document.getElementById('root') ?? document.body;
  const all = [...document.body.querySelectorAll('*')];

  // images
  for (const img of document.querySelectorAll('img')) {
    if (!img.hasAttribute('alt') && img.getAttribute('role') !== 'presentation' && img.getAttribute('aria-hidden') !== 'true') add('img-alt', 'error', '<img> without alt', img);
  }
  // duplicate ids
  const seen = new Map();
  for (const el of document.querySelectorAll('[id]')) {
    const id = el.id;
    if (!id) continue;
    if (seen.has(id)) add('dup-id', 'error', `id "${id}" used more than once`, el);
    else seen.set(id, el);
  }
  for (const el of all) {
    // tabindex
    const ti = el.getAttribute('tabindex');
    if (ti !== null && Number(ti) > 0) add('tabindex', 'error', `tabindex="${ti}" changes the tab order`, el);
    // roles
    const role = el.getAttribute('role');
    if (role) {
      const first = role.trim().split(/\s+/)[0];
      if (!ROLES.has(first)) add('role', 'error', `unknown role "${role}"`, el);
      else if (INTERACTIVE.has(first) && !nativeFocusable(el) && visible(el) && el.getAttribute('aria-disabled') !== 'true' && !el.matches(':disabled')) {
        // composite widgets may move focus with aria-activedescendant instead of tabindex
        const owner = el.closest('[aria-activedescendant]');
        if (!owner && !(first === 'option' || first === 'treeitem' && el.closest('[role=tree][tabindex]'))) add('focusable', 'error', `role="${first}" cannot be reached with the keyboard (no tabindex)`, el);
      }
    }
    // aria-hidden around focusable things
    if (el.getAttribute('aria-hidden') === 'true') {
      const focusables = [el, ...el.querySelectorAll(focusableSel)].filter((f) => f.matches(focusableSel) && visible(f) && !f.closest('[inert]'));
      if (focusables.length) add('hidden-focus', 'error', 'aria-hidden="true" hides something that can still be focused', focusables[0]);
    }
    // references
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      const v = el.getAttribute(attr);
      if (v) for (const ref of v.split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) add('aria-ref', 'error', `${attr} points at missing id "${ref}"`, el);
    }
    const ctl = el.getAttribute('aria-controls');
    if (ctl) for (const ref of ctl.split(/\s+/).filter(Boolean)) if (!document.getElementById(ref)) add('aria-controls', 'warning', `aria-controls points at missing id "${ref}" (fine if it is a closed popup)`, el);
  }
  // clickable-looking without a role (React handlers are invisible, so this is a hint only)
  for (const el of root.querySelectorAll('div, span, li, td, svg')) {
    if (!visible(el) || getComputedStyle(el).cursor !== 'pointer') continue;
    if (el.closest('a, button, label, summary, [role], input, select, textarea, [tabindex]')) continue;
    if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') continue;
    // the box around the control that does the same: the field of a Select, the track of a Slider, the header of a panel
    if (el.querySelector('[role="combobox"], [role="slider"], button[aria-expanded]')) continue;
    add('clickable', 'warning', 'looks clickable (cursor: pointer) but has no role or tabindex', el);
  }

  // contrast
  const { rgba, hex, backgroundsOf, worst, opacityOf } = globalThis.__contrast;
  const checked = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let unmeasured = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue;
    const el = t.parentElement;
    if (!el || checked.has(el)) continue;
    checked.add(el);
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    // screen-reader-only text, disabled controls and decorative hidden text are exempt
    if (s.clip === 'rect(0px, 0px, 0px, 0px)' || (parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1)) continue;
    if (el.closest('[disabled], [aria-disabled="true"], [aria-hidden="true"], [inert], del, svg, option')) continue;
    if (el.closest('input:disabled, button:disabled')) continue;
    // the text of a label whose control is disabled (checkbox / radio), and content under a loading overlay
    if (el.closest('label')?.querySelector('input:disabled') || el.closest('[aria-busy="true"]')) continue;
    const bgs = backgroundsOf(el);
    if (!bgs) {
      unmeasured++;
      continue;
    }
    const fgRaw = rgba(s.color);
    const op = opacityOf(el);
    if (op < 0.05) continue; // fully transparent: shown only on hover / when expanded
    const { fg, bg, value: r } = worst([fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * op], bgs);
    const size = parseFloat(s.fontSize);
    const bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    if (r < need) {
      add('contrast', 'error', `contrast ${r.toFixed(2)}:1 (needs ${need}:1) — text ${hex(fg)} on ${hex(bg)}, ${size}px: "${t.textContent.trim().slice(0, 40)}"`, el);
    }
  }
  if (unmeasured) out.push({ rule: 'contrast-unmeasured', level: 'warning', message: `${unmeasured} text element(s) over an image: contrast not measured`, html: '' });
  return out;
}

/**
 * Runs inside the page: focuses every text field (also inside shadow roots) and measures its text and
 * placeholder against the background it has at that moment. Needs focus emulation, see checkFocus.
 */
async function focusChecks() {
  const { rgba, hex, backgroundsOf, worst, opacityOf } = globalThis.__contrast;
  const out = [];
  let focused = 0;
  const NOT_TEXT = new Set(['checkbox', 'radio', 'range', 'file', 'color', 'hidden', 'submit', 'button', 'reset', 'image']);
  const fields = [];
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]') && !NOT_TEXT.has(el.type)) fields.push(el);
      if (el.shadowRoot) walk(el.shadowRoot);
    }
  };
  walk(document);
  for (const el of fields) {
    const box = el.getBoundingClientRect();
    // gone after an earlier focus, not shown, visually hidden, or not usable
    if (!el.isConnected || box.width <= 1 || box.height <= 1 || el.disabled || el.closest('[inert], [aria-hidden="true"], [aria-disabled="true"]')) continue;
    if (getComputedStyle(el).visibility === 'hidden') continue;
    const html = el.outerHTML.replace(/\s+/g, ' ').slice(0, 160);
    const root = el.getRootNode();
    el.focus({ preventScroll: true });
    await new Promise((ok) => setTimeout(ok, 30)); // let the component render its focus state
    // the no-transition style of the preview does not reach into shadow roots
    for (const a of [...document.getAnimations(), ...(root === document ? [] : root.getAnimations())]) {
      try {
        a.finish();
      } catch {
        // endless animation
      }
    }
    if (root.activeElement !== el) {
      // a code field sends the focus to its first empty box: that box is measured itself
      const group = el.closest('[role="group"]');
      if (group && fields.includes(root.activeElement) && group.contains(root.activeElement)) continue;
      out.push({ rule: 'focus-contrast', level: 'warning', message: 'the text field did not keep the focus: not measured', html });
      continue;
    }
    focused++;
    const opacity = opacityOf(el);
    const bgs = backgroundsOf(el);
    if (!bgs || opacity < 0.05) {
      el.blur();
      continue;
    }
    const measure = (what, style, extra = 1) => {
      const size = parseFloat(style.fontSize);
      const need = size >= 24 || (Number(style.fontWeight) >= 700 && size >= 18.66) ? 3 : 4.5;
      const c = rgba(style.color);
      const { fg, bg, value } = worst([c[0], c[1], c[2], c[3] * opacity * extra], bgs);
      if (value < need) out.push({ rule: 'focus-contrast', level: 'error', message: `${what} of a focused field: contrast ${value.toFixed(2)}:1 (needs ${need}:1) — ${hex(fg)} on ${hex(bg)}`, html });
    };
    const style = getComputedStyle(el);
    // a transparent text color means the component draws the text itself, on top or below
    if (rgba(style.color)[3] > 0) measure('text', style);
    if (el.placeholder) {
      const ph = getComputedStyle(el, '::placeholder');
      if (rgba(ph.color)[3] > 0) measure('placeholder', ph, Number(ph.opacity));
    }
    el.blur();
  }
  return { findings: out, focused };
}

/** focusChecks with this tab acting as the active one, so :focus styles work in several tabs at once. */
async function checkFocus(page) {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  try {
    const result = await page.evaluate(focusChecks);
    fieldsFocused += result.focused;
    return result;
  } finally {
    await page.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  }
}

/** The search box in the header of the docs site: it is not part of any demo. */
async function checkDocsSite(page) {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.beforeLoad(stableScript());
  await page.goto(server.url);
  if (!(await page.waitFor(() => !!document.querySelector('header input[role="combobox"]'), { timeout: 30000 }))) throw new Error('no search box in the header of the docs site');
  await page.evaluate(contrastTools);
  const { findings, focused } = await checkFocus(page);
  if (!focused) throw new Error('the search box of the docs site did not take the focus');
  return findings;
}

/** Accessibility-tree check: interactive and landmark-ish roles without a name. */
async function axChecks(page) {
  const out = [];
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  for (const n of nodes) {
    if (n.ignored) continue;
    const role = n.role?.value;
    if (!NAMED_ROLES.has(role)) continue;
    const name = (n.name?.value ?? '').trim();
    if (name) continue;
    // nodes inside a closed / hidden subtree are ignored by the tree already; skip ones without DOM node
    if (!n.backendDOMNodeId) continue;
    let html = '';
    try {
      const { outerHTML } = await page.send('DOM.getOuterHTML', { backendNodeId: n.backendDOMNodeId });
      html = outerHTML.replace(/\s+/g, ' ').slice(0, 160);
    } catch {
      // node gone
    }
    if (role === 'separator' && !/tabindex=/.test(html)) continue; // a plain line; one that can be moved does need a name
    if (role === 'img' && /^<(svg|span|i)\b/.test(html) && !/role="img"/.test(html)) continue; // decorative icon reported as image by the tree
    out.push({ rule: 'name', level: SOFT_NAME.has(role) ? 'warning' : 'error', message: `${role} has no accessible name`, html });
  }
  return out;
}

const server = await startServer({ url: args.url, port: Number(args.port ?? 5217) });
const launch = () => launchBrowser({ port: Number(args['cdp-port'] ?? 9357), width: Number(args.width ?? 1024), height: Number(args.height ?? 768) });
const report = []; // { id, status, findings }
let done = 0;
let fieldsFocused = 0;
const check = async (id, page) => {
  const opened = await openDemo(page, server.url, id, { theme });
  done++;
  if (!opened.ok) {
    report.push({ id, status: 'skipped', reason: String(opened.reason).split('\n')[0], findings: [] });
    process.stdout.write(`[${done}/${demos.length}] ${id}: skipped\n`);
    return;
  }
  let findings = [];
  try {
    const ax = await axChecks(page);
    await page.evaluate(contrastTools);
    // the focus checks come last: a focused field may open its popup
    findings = [...ax, ...(await page.evaluate(domChecks)), ...(await checkFocus(page)).findings];
  } catch (e) {
    report.push({ id, status: 'skipped', reason: e.message.split('\n')[0], findings: [] });
    process.stdout.write(`[${done}/${demos.length}] ${id}: skipped\n`);
    return;
  }
  // one line per (rule, message, html)
  const uniq = new Map(findings.map((f) => [`${f.rule}|${f.message}|${f.html}`, f]));
  findings = [...uniq.values()];
  report.push({ id, status: 'checked', findings });
  const errors = findings.filter((f) => f.level === 'error').length;
  process.stdout.write(`[${done}/${demos.length}] ${id}: ${errors ? `${errors} error(s)` : 'ok'}\n`);
};
try {
  await eachInBatches(launch, demos, concurrency, check);
  // a demo that did not load gets one more try in a fresh browser
  const again = report.filter((r) => r.status === 'skipped').map((r) => r.id);
  if (again.length) {
    process.stdout.write(`Trying ${again.length} skipped demo(s) again\n`);
    for (let i = report.length - 1; i >= 0; i--) if (report[i].status === 'skipped') report.splice(i, 1);
    done -= again.length;
    await eachInBatches(launch, again, concurrency, check);
  }
  if (!args.filter || 'docs-site'.includes(args.filter)) {
    // like a demo: one more try in a fresh browser, and a page that still did not load is reported as skipped
    // (an exception here would throw away the results of all demos)
    for (let attempt = 1; attempt <= 2; attempt++) {
      const browser = await launch();
      try {
        const findings = await checkDocsSite(await browser.newPage());
        report.push({ id: 'docs-site', status: 'checked', findings });
        process.stdout.write(`docs-site: ${findings.some((f) => f.level === 'error') ? 'error(s)' : 'ok'}\n`);
        break;
      } catch (e) {
        const reason = e.message.split('\n')[0];
        process.stdout.write(`docs-site: did not load (${reason})\n`);
        if (attempt === 2) report.push({ id: 'docs-site', status: 'skipped', reason, findings: [] });
      } finally {
        await browser.close();
      }
    }
  }
} finally {
  server.close();
}

report.sort((a, b) => a.id.localeCompare(b.id));
const showWarnings = !!args.warnings;
let errors = 0;
let warnings = 0;
console.log('');
for (const r of report) {
  const list = r.findings.filter((f) => f.level === 'error' || showWarnings);
  errors += r.findings.filter((f) => f.level === 'error').length;
  warnings += r.findings.filter((f) => f.level === 'warning').length;
  if (!list.length) continue;
  console.log(`\n${r.id}`);
  for (const f of list) console.log(`  ${f.level === 'error' ? '✖' : '!'} [${f.rule}] ${f.message}${f.html ? `\n      ${f.html}` : ''}`);
}
const skipped = report.filter((r) => r.status === 'skipped');
if (skipped.length) {
  console.log(`\nSkipped (did not load):`);
  for (const r of skipped) console.log(`  ${r.id}: ${r.reason}`);
}
console.log(`\n${report.length - skipped.length} pages checked (${theme}), ${fieldsFocused} text fields focused, ${errors} error(s), ${warnings} warning(s)${showWarnings ? '' : ' (use --warnings to list them)'}, ${skipped.length} skipped.`);
if (args.json) writeFileSync(args.json, JSON.stringify({ theme, report }, null, 2));
// a demo that was not checked is not a pass
process.exit(errors || skipped.length ? 1 : 0);
