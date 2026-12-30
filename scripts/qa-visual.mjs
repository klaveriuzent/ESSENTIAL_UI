#!/usr/bin/env node
/*
 * Visual / runtime QA of every demo, in headless Chrome over the DevTools protocol (no packages).
 * Each demo is opened at two screen widths (375 and 1280) in the light and dark theme.
 *
 *   node scripts/qa-visual.mjs                      all demos; exit code 1 when something is found
 *   node scripts/qa-visual.mjs --filter table,form  only demos whose id contains one of these
 *   node scripts/qa-visual.mjs --json report.json   also write the findings as JSON
 *
 * Options:
 *   --widths 375,1280        screen widths (default 375,1280)
 *   --theme light|dark       only one theme (default: both)
 *   --shots <dir>            folder for screenshots of failing demos (default: <temp>/essential-ui-qa)
 *   --no-shots               no screenshots
 *   --url http://localhost:5173/   use a running docs server instead of starting one
 *   --port 5219 --cdp-port 9359    ports for the Vite server and Chrome this script starts
 *   --concurrency 6          tabs at once
 *
 * Checks:
 *   console      console.error / console.warn calls (known dev-only noise is left out, see NOISE)
 *   exception    uncaught exceptions and unhandled promise rejections
 *   network      requests answered with 4xx / 5xx, or that failed to load
 *   page-overflow  the page scrolls sideways (scrollWidth > clientWidth)
 *   card-overflow  an element sticks out of the demo box (the docs box clips it: overflow hidden)
 *   clipped-text   a one-line label / button whose text is cut off by overflow: hidden
 *                  (text-overflow: ellipsis counts as intended truncation)
 *   overlap      two buttons / fields / links whose boxes cover each other
 *
 * Inline demos are shown in a box as wide as the demo box of the docs page at that screen width
 * (measured from the docs page once per width); iframe demos fill the window, as "open in new tab".
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { demoMeta, eachInBatches, launchBrowser, listDemos, openDemo, parseArgs, startServer } from './browser.mjs';

const args = parseArgs();
const widths = String(args.widths ?? '375,1280').split(',').map(Number).filter(Boolean);
const themes = args.theme ? [args.theme] : ['light', 'dark'];
const concurrency = Number(args.concurrency ?? 6);
const height = Number(args.height ?? 800);
const shotDir = args['no-shots'] ? null : String(args.shots ?? join(tmpdir(), 'essential-ui-qa'));
const demos = listDemos({ filter: args.filter });

// Console messages that are dev-server or browser chatter, not problems of a demo.
const NOISE = [
  /^\[vite\]/, // Vite client connection messages
  /Download the React DevTools/, // React dev hint
  /favicon\.ico/, // the preview page has no icon; not part of any demo
  /^net::ERR_INVALID_URL data:image\/[a-z]+;base64,rusak$/, // Image demo: a broken source on purpose, to show the fallback
];

/** Runs inside the page: layout checks. `card` is the selector of the demo box. Returns findings. */
function layoutChecks(cardSel) {
  const out = [];
  const snippet = (el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 160);
  const add = (rule, message, el) => out.push({ rule, message, html: el ? snippet(el) : '' });
  const root = document.getElementById('root');
  const card = cardSel ? document.querySelector(cardSel) : null;
  const shown = (el) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const srOnly = (el) => {
    const s = getComputedStyle(el);
    return s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)' || (parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1);
  };
  const hiddenUp = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0 || n.hasAttribute('inert') || srOnly(n)) return true;
    }
    return false;
  };

  // page sideways scroll
  const se = document.scrollingElement;
  if (se.scrollWidth > se.clientWidth + 1) {
    // the widest culprit, for the message
    let worst = null;
    let right = se.clientWidth;
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right > right + 1 && shown(el)) {
        right = r.right;
        worst = el;
      }
    }
    add('page-overflow', `page scrolls sideways: ${se.scrollWidth}px content in a ${se.clientWidth}px window`, worst);
  }

  // elements sticking out of the demo box (the docs box has overflow: hidden, so they are cut off)
  if (card) {
    const box = card.getBoundingClientRect();
    const clipsBelow = (el) => {
      // an ancestor between el and the card that clips or scrolls: el cannot show outside the card
      for (let n = el.parentElement; n && n !== card; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.overflowX !== 'visible' || s.overflowY !== 'visible' || s.contain.includes('paint')) return true;
        if (s.position === 'fixed') return true;
      }
      return false;
    };
    const reported = [];
    for (const el of card.querySelectorAll('*')) {
      if (reported.some((r) => r.contains(el))) continue;
      if (getComputedStyle(el).position === 'fixed' || el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      if (!shown(el) || hiddenUp(el) || clipsBelow(el)) continue;
      const r = el.getBoundingClientRect();
      const dx = Math.max(box.left - r.left, r.right - box.right);
      if (dx > 2) {
        reported.push(el);
        add('card-overflow', `sticks out ${Math.round(dx)}px ${r.right > box.right ? 'right' : 'left'} of the ${Math.round(box.width)}px demo box (cut off on the docs page)`, el);
        if (reported.length >= 4) break;
      }
    }
    // text running out of its own box (a long word, JSON or URL that cannot wrap)
    const range = document.createRange();
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t && reported.length < 6; t = walker.nextNode()) {
      const el = t.parentElement;
      if (!t.textContent.trim() || !el || reported.some((r) => r.contains(el))) continue;
      if (el.closest('svg') || !shown(el) || hiddenUp(el)) continue;
      const s = getComputedStyle(el);
      if (s.overflowX !== 'visible' || clipsBelow(el)) continue;
      range.selectNodeContents(t);
      const r = range.getBoundingClientRect();
      const dx = Math.max(box.left - r.left, r.right - box.right);
      if (dx > 2) {
        reported.push(el);
        add('card-overflow', `text runs ${Math.round(dx)}px out of the ${Math.round(box.width)}px demo box (cut off on the docs page): "${t.textContent.trim().slice(0, 40)}"`, el);
      }
    }
  }

  // one-line labels / buttons cut off by overflow hidden
  const labelSel = 'button, [role=button], [role=tab], [role=menuitem], [role=option], a, label, th, td, span, li, h1, h2, h3, h4, h5, h6, p, div';
  let clipped = 0;
  for (const el of root.querySelectorAll(labelSel)) {
    if (clipped >= 6) break;
    const s = getComputedStyle(el);
    if (s.overflowX !== 'hidden' && s.overflowX !== 'clip') continue;
    if (s.textOverflow === 'ellipsis') continue; // intended truncation
    if (el.scrollWidth <= el.clientWidth + 1) continue;
    const text = el.textContent.trim();
    if (!text || el.children.length > 3) continue; // only small label-like boxes
    if (!shown(el) || hiddenUp(el)) continue;
    const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.5;
    if (el.clientHeight > lh * 1.8) continue; // multi-line block
    // the cut-off part must be text (not an off-screen decoration): a text node reaching past the box
    const box = el.getBoundingClientRect();
    const range = document.createRange();
    let past = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.textContent.trim()) continue;
      range.selectNodeContents(t);
      const tr = range.getBoundingClientRect();
      past = Math.max(past, tr.right - box.right, box.left - tr.left);
    }
    if (past <= 2) continue;
    clipped++;
    add('clipped-text', `text cut off by ${Math.round(past)}px (overflow ${s.overflowX}, no ellipsis): "${text.slice(0, 40)}"`, el);
  }

  // interactive elements on top of each other
  const ctlSel = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=option], [role=slider], [role=combobox]';
  const ctls = [...document.querySelectorAll(ctlSel)].filter((el) => !el.closest('[aria-hidden="true"]') && shown(el) && !hiddenUp(el));
  // the part of each box that can be seen: cut by every clipping / scrolling ancestor
  const seenRect = (el) => {
    const r = el.getBoundingClientRect();
    let { left, top, right, bottom } = r;
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.position === 'fixed') break;
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const c = n.getBoundingClientRect();
      left = Math.max(left, c.left);
      top = Math.max(top, c.top);
      right = Math.min(right, c.right);
      bottom = Math.min(bottom, c.bottom);
    }
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  };
  const pinned = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const p = getComputedStyle(n).position;
      if (p === 'sticky' || p === 'fixed') return n;
    }
    return null;
  };
  const rects = ctls.map(seenRect);
  let overlaps = 0;
  for (let i = 0; i < ctls.length && overlaps < 6; i++) {
    for (let j = i + 1; j < ctls.length; j++) {
      const a = ctls[i];
      const b = ctls[j];
      if (a.contains(b) || b.contains(a)) continue;
      // a field and its own label / wrapper control (e.g. an input inside a custom box) belong together
      const la = a.closest('label');
      if (la && la === b.closest('label')) continue;
      // a sticky / fixed bar over content scrolled under it is by design (only one of the two is in it)
      if (pinned(a) !== pinned(b)) continue;
      // swipe rows keep their actions under the row until it is swiped
      const sw = a.closest('[data-slot="swipe-action"]');
      if (sw && sw === b.closest('[data-slot="swipe-action"]')) continue;
      // buttons placed over their neighbour on purpose: the "more" button of a conversation (its row keeps that
      // space free) and the arrows on a splitter's divider (shown on hover)
      if ([a, b].some((el) => el.matches('[data-slot="conversations-more"], [data-slot="splitter-collapse"]'))) continue;
      const ra = rects[i];
      const rb = rects[j];
      if (ra.width < 2 || ra.height < 2 || rb.width < 2 || rb.height < 2) continue;
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (w <= 2 || h <= 2) continue;
      const share = (w * h) / Math.min(ra.width * ra.height, rb.width * rb.height);
      if (share < 0.25) continue;
      // which one is on top where they meet: if one fully hides the other, users cannot reach it
      const cx = Math.max(ra.left, rb.left) + w / 2;
      const cy = Math.max(ra.top, rb.top) + h / 2;
      const top = document.elementFromPoint(cx, cy);
      overlaps++;
      out.push({
        rule: 'overlap',
        message: `${Math.round(share * 100)}% of the smaller box covered${top && !a.contains(top) && !b.contains(top) ? '' : `, ${a.contains(top) ? 'first' : 'second'} on top`}`,
        html: `${snippet(a).slice(0, 100)}  <->  ${snippet(b).slice(0, 100)}`,
      });
      if (overlaps >= 6) break;
    }
  }
  return out;
}

/** Width of the content area of an inline demo box on the docs page at this screen width. */
async function measureDocsBox(page, base, width) {
  await page.viewport(width, height);
  await page.goto(`${base}#/button`);
  await page.waitFor(() => document.querySelector('main section[id].overflow-hidden > div.p-6'), { timeout: 15000 });
  await sleep(300);
  return page.evaluate(() => {
    // the padded box inside the bordered section; its content width is what a demo gets
    const inner = document.querySelector('main section[id].overflow-hidden > div.p-6');
    if (!inner) return 0;
    const s = getComputedStyle(inner);
    return Math.round(inner.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight));
  });
}

const server = await startServer({ url: args.url, port: Number(args.port ?? 5219) });
const launch = () => launchBrowser({ port: Number(args['cdp-port'] ?? 9359), width: widths[0], height });
const boxWidth = {};
{
  const browser = await launch();
  const page = await browser.newPage();
  for (const w of widths) boxWidth[w] = (await measureDocsBox(page, server.url, w).catch(() => 0)) || Math.min(w - 98, 1000);
  await page.close();
  await browser.close();
}
console.log(`Demo box width per screen width: ${widths.map((w) => `${w}px -> ${boxWidth[w]}px`).join(', ')}`);
if (shotDir) mkdirSync(shotDir, { recursive: true });

const jobs = demos.flatMap((id) => themes.flatMap((theme) => widths.map((width) => ({ id, theme, width }))));
const report = []; // { id, theme, width, status, findings, shot }
let done = 0;

/** Console, exception and network listeners on a tab; returns a function that drains what was collected. */
function listen(page) {
  if (page.qa) return page.qa;
  let bag = [];
  const push = (f) => bag.push(f);
  const noisy = (text) => NOISE.some((re) => re.test(text));
  page.conn.on('Runtime.consoleAPICalled', (p) => {
    if (p.type !== 'error' && p.type !== 'warning') return;
    const text = p.args.map((a) => a.value ?? a.description ?? '').join(' ').replace(/\s+/g, ' ').trim();
    if (!noisy(text)) push({ rule: 'console', message: `console.${p.type === 'warning' ? 'warn' : 'error'}: ${text.slice(0, 300)}`, html: '' });
  });
  page.conn.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails;
    const text = (d.exception?.description ?? d.text ?? '').split('\n').slice(0, 3).join(' | ');
    push({ rule: 'exception', message: `${/in promise/i.test(d.text ?? '') ? 'unhandled rejection' : 'uncaught exception'}: ${text.slice(0, 300)}`, html: '' });
  });
  page.conn.on('Log.entryAdded', (p) => {
    // browser-side errors not from console calls (CSP, deprecated APIs, failed loads are covered below)
    if (p.entry.level !== 'error' || p.entry.source === 'network' || p.entry.source === 'console-api') return;
    const text = `${p.entry.text} ${p.entry.url ?? ''}`.trim();
    if (!noisy(text)) push({ rule: 'console', message: `browser: ${text.slice(0, 300)}`, html: '' });
  });
  const urls = new Map();
  page.conn.on('Network.requestWillBeSent', (p) => urls.set(p.requestId, p.request.url));
  page.conn.on('Network.responseReceived', (p) => {
    const { status, url } = p.response;
    if (status >= 400 && !noisy(url)) push({ rule: 'network', message: `${status} ${url}`, html: '' });
  });
  page.conn.on('Network.loadingFailed', (p) => {
    const url = urls.get(p.requestId) ?? '';
    if (p.canceled || p.errorText === 'net::ERR_ABORTED' || noisy(url) || noisy(`${p.errorText} ${url}`)) return;
    push({ rule: 'network', message: `${p.errorText} ${url}`, html: '' });
  });
  page.qa = {
    reset: () => (bag = []),
    take: () => bag,
  };
  return page.qa;
}

async function runJob(page, { id, theme, width }) {
  const qa = listen(page);
  if (!page.networkOn) {
    await page.send('Network.enable');
    page.networkOn = true;
  }
  page.width = width;
  page.height = height;
  await page.viewport(width, height);
  qa.reset();
  const iframe = !!demoMeta(id).iframe;
  // inline demos: the docs demo box (this wide, 24px padding, 1px border) is in place before the demo
  // renders, so components that measure themselves see the width they get on the docs page
  let boxScript = null;
  if (!iframe) {
    const css = `#root{box-sizing:content-box;width:${boxWidth[width]}px;max-width:none;margin:0 auto;padding:24px;border:1px solid transparent}`;
    ({ identifier: boxScript } = await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => { const add = () => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s); }; if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); })();`,
    }));
  }
  let opened;
  try {
    opened = await openDemo(page, server.url, id, { theme });
  } finally {
    if (boxScript) await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: boxScript }).catch(() => {});
  }
  if (!opened.ok) return { status: 'skipped', reason: String(opened.reason).split('\n')[0], findings: qa.take() };
  const findings = [...qa.take(), ...(await page.evaluate(layoutChecks, iframe ? null : '#root'))];
  const uniq = new Map(findings.map((f) => [`${f.rule}|${f.message}|${f.html}`, f]));
  return { status: 'checked', findings: [...uniq.values()] };
}

const check = async (job, page) => {
  let res = await runJob(page, job).catch((e) => ({ status: 'skipped', reason: e.message.split('\n')[0], findings: [] }));
  // a finding may come from a file saved by someone else mid-run: check once more before reporting
  if (res.status !== 'checked' || res.findings.length) {
    const again = await runJob(page, job).catch((e) => ({ status: 'skipped', reason: e.message.split('\n')[0], findings: [] }));
    if (again.status === 'checked' && (!again.findings.length || res.status !== 'checked')) res = again;
    else if (again.status === 'checked') {
      // keep only what shows up both times
      const keys = new Set(again.findings.map((f) => `${f.rule}|${f.message}`));
      res.findings = res.findings.filter((f) => keys.has(`${f.rule}|${f.message}`));
    }
  }
  let shot = null;
  if (shotDir && res.status === 'checked' && res.findings.length) {
    shot = join(shotDir, `${job.id.replace(/\//g, '__')}-${job.width}-${job.theme}.png`);
    try {
      writeFileSync(shot, await page.screenshot());
    } catch {
      shot = null;
    }
  }
  report.push({ ...job, ...res, shot });
  done++;
  const n = res.findings.length;
  process.stdout.write(`[${done}/${jobs.length}] ${job.id} ${job.width}px ${job.theme}: ${res.status === 'skipped' ? `skipped (${res.reason})` : n ? `${n} finding(s)` : 'ok'}\n`);
};

try {
  // a fresh browser every 40 runs: one browser for all of them slows down and in the end stops answering
  await eachInBatches(launch, jobs, concurrency, check, 40);
  // a demo that did not load gets one more try in a fresh browser
  const again = report.filter((r) => r.status === 'skipped');
  if (again.length) {
    process.stdout.write(`Trying ${again.length} skipped run(s) again\n`);
    for (const r of again) report.splice(report.indexOf(r), 1);
    done -= again.length;
    await eachInBatches(launch, again.map(({ id, theme, width }) => ({ id, theme, width })), concurrency, check, 40);
  }
} finally {
  server.close();
}

report.sort((a, b) => a.id.localeCompare(b.id) || a.width - b.width || a.theme.localeCompare(b.theme));
let total = 0;
console.log('');
for (const r of report) {
  if (!r.findings.length) continue;
  total += r.findings.length;
  console.log(`\n${r.id}  ${r.width}px ${r.theme}${r.shot ? `  (${r.shot})` : ''}`);
  for (const f of r.findings) console.log(`  ✖ [${f.rule}] ${f.message}${f.html ? `\n      ${f.html}` : ''}`);
}
const skipped = report.filter((r) => r.status === 'skipped');
if (skipped.length) {
  console.log(`\nSkipped (did not load):`);
  for (const r of skipped) console.log(`  ${r.id} ${r.width}px ${r.theme}: ${r.reason}`);
}
const failing = report.filter((r) => r.findings.length).length;
console.log(`\n${demos.length} demos x ${widths.length} widths x ${themes.length} themes = ${report.length - skipped.length} runs checked, ${failing} with findings (${total} total), ${skipped.length} skipped.`);
if (args.json) writeFileSync(String(args.json), JSON.stringify({ widths, themes, boxWidth, report }, null, 2));
process.exit(total || skipped.length ? 1 : 0);
