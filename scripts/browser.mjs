/*
 * Shared helpers for the visual and accessibility scripts: find and start a headless Chrome, talk to
 * it over the DevTools protocol (Node's built-in WebSocket, no packages), start a Vite dev server,
 * and list the demos. Needs Node 22+ (global WebSocket and fetch).
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import process from 'node:process';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parse } from '../src/docs/demoMeta.js';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Command-line flags: --name value / --name=value / --flag -> { name: value | true }. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      out._.push(a);
      continue;
    }
    const [k, v] = a.slice(2).split(/=(.*)/s);
    if (v !== undefined) out[k] = v;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
    else out[k] = true;
  }
  return out;
}

/** The demo's header metadata (title, description, iframe, control). */
export function demoMeta(id) {
  try {
    return parse(readFileSync(join(ROOT, 'src/docs/demos', `${id}.jsx`), 'utf8')).meta;
  } catch {
    return {};
  }
}

// Inline demos sit in a white (dark: surface) box with 24px padding on the docs page; iframe demos
// show the preview page as it is. Screenshots and contrast checks use the same backgrounds.
const DOCS_BOX_CSS = 'body{background:#fff!important}html.dark body{background:var(--color-surface-dark)!important}#root{padding:24px}';

/** Every demo id ('button/01-type', ...): src/docs/demos/<folder>/<NN-name>.jsx, sorted. */
export function listDemos({ filter } = {}) {
  const dir = join(ROOT, 'src/docs/demos');
  const ids = [];
  for (const folder of readdirSync(dir, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    for (const file of readdirSync(join(dir, folder.name))) {
      if (/^[0-9][^/]*\.jsx$/.test(file)) ids.push(`${folder.name}/${file.replace(/\.jsx$/, '')}`);
    }
  }
  ids.sort();
  if (!filter) return ids;
  const parts = String(filter).split(',').map((s) => s.trim()).filter(Boolean);
  return ids.filter((id) => parts.some((p) => id.includes(p)));
}

/** Path of a Chrome / Chromium / Edge binary: CHROME_PATH first, then the usual install places. */
export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const local = process.env.LOCALAPPDATA ?? '';
  const candidates = {
    win32: [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      `${local}/Google/Chrome/Application/chrome.exe`,
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ],
    darwin: [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'],
  }[process.platform] ?? [];
  const found = candidates.find((p) => p && existsSync(p));
  if (!found) throw new Error('Chrome not found: set CHROME_PATH to a Chrome, Chromium or Edge binary.');
  return found;
}

async function waitForHttp(url, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await sleep(250);
  }
  throw new Error(`${url} did not answer within ${timeout / 1000}s`);
}

/**
 * The docs server to test against: `url` when given (an already running server), otherwise a new
 * Vite dev server on `port`. Returns { url, close }.
 */
export async function startServer({ url, port = 5217 } = {}) {
  if (url) {
    await waitForHttp(new URL('preview.html', url).href);
    return { url: url.replace(/\/?$/, '/'), close: () => {} };
  }
  const vite = join(ROOT, 'node_modules/vite/bin/vite.js');
  const config = join(ROOT, 'scripts/vite.test.config.mjs');
  const child = spawn(process.execPath, [vite, '--config', config, '--port', String(port), '--strictPort', '--bypass-lock'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, BROWSER: 'none' },
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const base = `http://localhost:${port}/`;
  try {
    await waitForHttp(`${base}preview.html`);
  } catch (e) {
    child.kill();
    throw new Error(`${e.message}\n${log}`);
  }
  return { url: base, close: () => child.kill() };
}

/** One DevTools protocol connection (a browser or a page target). */
class Connection {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: ok, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else ok(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners.get(msg.method) ?? []) fn(msg.params);
      }
    });
  }

  static open(url) {
    return new Promise((ok, reject) => {
      const ws = new WebSocket(url);
      ws.addEventListener('open', () => ok(new Connection(ws)));
      ws.addEventListener('error', () => reject(new Error(`cannot connect to ${url}`)));
    });
  }

  send(method, params = {}, timeout = 30000) {
    const id = ++this.id;
    return new Promise((ok, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method} timed out after ${timeout / 1000}s`));
      }, timeout);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          ok(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method).delete(fn);
  }

  close() {
    this.ws.close();
  }
}

/**
 * Starts headless Chrome with remote debugging on `port`. Returns { newPage(), close() }.
 * newPage() gives a Page with goto / evaluate / screenshot helpers.
 */
export async function launchBrowser({ port = 9357, width = 1024, height = 768 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'essential-ui-chrome-'));
  const chrome = spawn(
    findChrome(),
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--mute-audio',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--font-render-hinting=none',
      // no system keyring or D-Bus wait on a bare runner: either can hold the start up for a long time
      '--password-store=basic',
      '--use-mock-keychain',
      // CI runners (Ubuntu 24.04 and later) block the user namespaces Chrome's sandbox needs, and give /dev/shm little room
      ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  // Chrome names its debugging address on stderr ("DevTools listening on ws://..."); that also covers a port
  // bound on another loopback address. Asking /json/version stays as the second way in.
  let log = '';
  let wsUrl = null;
  let exited = null;
  chrome.stderr.setEncoding('utf8');
  chrome.stderr.on('data', (chunk) => {
    log = (log + chunk).slice(-4000);
    wsUrl ??= /DevTools listening on (ws:\/\/\S+)/.exec(log)?.[1] ?? null;
  });
  chrome.on('exit', (code, signal) => (exited = signal ?? code));
  chrome.on('error', (e) => (exited = e.message)); // e.g. no Chrome at that path
  const end = Date.now() + (process.env.CI ? 60000 : 20000); // a cold runner starts Chrome slowly
  while (!wsUrl && exited === null && Date.now() < end) {
    try {
      wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl;
    } catch {
      await sleep(250);
    }
  }
  if (!wsUrl) {
    chrome.kill();
    const why = exited !== null ? `Chrome closed (${exited})` : `Chrome did not open its debugging port ${port}`;
    const tail = log.trim().split('\n').slice(-15).join('\n');
    throw new Error(`${why}${tail ? `. Its last messages:\n${tail}` : ''}`);
  }
  chrome.stderr.resume(); // keep draining it so Chrome never blocks on a full pipe
  const browser = await Connection.open(wsUrl);

  return {
    async newPage() {
      const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', newWindow: true });
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const target = list.find((t) => t.id === targetId);
      const conn = await Connection.open(target.webSocketDebuggerUrl);
      const page = new Page(conn, { width, height });
      await page.init();
      page.close = async () => {
        conn.close();
        await browser.send('Target.closeTarget', { targetId }).catch(() => {});
      };
      return page;
    },
    async close() {
      browser.close();
      // wait until it is gone: the next browser may use the same debugging port
      const gone = exited !== null ? null : new Promise((ok) => chrome.once('exit', ok));
      chrome.kill();
      await Promise.race([gone, sleep(5000)]);
      await sleep(300);
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {
        // Chrome may still hold files for a moment; the OS cleans temp later
      }
    },
  };
}

/** A tab, with the bits the scripts need. */
export class Page {
  constructor(conn, { width, height }) {
    this.conn = conn;
    this.width = width;
    this.height = height;
    this.errors = [];
    this.preload = [];
  }

  async init() {
    await this.conn.send('Page.enable');
    await this.conn.send('Runtime.enable');
    await this.conn.send('DOM.enable');
    await this.conn.send('Accessibility.enable');
    await this.viewport(this.width, this.height);
    this.conn.on('Runtime.exceptionThrown', (p) => this.errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
    this.conn.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') this.errors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
    });
    this.conn.on('Log.entryAdded', (p) => p.entry.level === 'error' && this.errors.push(`${p.entry.text} ${p.entry.url ?? ''}`.trim()));
    await this.conn.send('Log.enable');
  }

  send(method, params) {
    return this.conn.send(method, params);
  }

  viewport(width, height) {
    return this.conn.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }

  /** Script run before any page script on every following navigation; replaces earlier ones. */
  async beforeLoad(source) {
    for (const id of this.preload) await this.conn.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
    this.preload = [];
    const { identifier } = await this.conn.send('Page.addScriptToEvaluateOnNewDocument', { source });
    this.preload.push(identifier);
  }

  async goto(url, { timeout = 15000 } = {}) {
    this.errors = [];
    const loaded = new Promise((ok) => {
      const off = this.conn.on('Page.loadEventFired', () => {
        off();
        ok();
      });
    });
    await this.conn.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(timeout)]);
  }

  /** Runs an expression (or a function source with JSON args) in the page and returns its value. */
  async evaluate(fnOrExpr, ...args) {
    const expression = typeof fnOrExpr === 'function' ? `(${fnOrExpr})(...${JSON.stringify(args)})` : fnOrExpr;
    const res = await this.conn.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text);
    return res.result.value;
  }

  /** Waits until fn() is truthy in the page. */
  async waitFor(fn, { timeout = 10000, interval = 100 } = {}) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      try {
        if (await this.evaluate(fn)) return true;
      } catch (e) {
        if (/navigated|closed/i.test(e.message)) throw e;
      }
      await sleep(interval);
    }
    return false;
  }

  /** PNG of the whole page (beyond the viewport), as a Buffer. */
  /**
   * PNG of the whole page as a Buffer. The window is made as tall as the content first, so sticky
   * bars and full-height sidebars sit where they would in a tall window, then put back.
   */
  async screenshot() {
    const { cssContentSize } = await this.conn.send('Page.getLayoutMetrics');
    const height = Math.min(10000, Math.max(this.height, Math.ceil(cssContentSize.height)));
    if (height > this.height) {
      await this.viewport(this.width, height);
      await this.evaluate(() => new Promise((ok) => setTimeout(ok, 120)));
    }
    try {
      const { data } = await this.conn.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: false,
        clip: { x: 0, y: 0, width: this.width, height, scale: 1 },
      });
      return Buffer.from(data, 'base64');
    } finally {
      if (height > this.height) await this.viewport(this.width, this.height);
    }
  }
}

/**
 * Makes a demo page repeatable: fixed clock and random numbers, no animations / transitions / caret,
 * reduced motion, and the docs theme (light / dark) set before the page scripts run.
 */
export function stableScript({ now = Date.UTC(2026, 11, 4, 2, 0, 0) } = {}) {
  return `(() => {
    // the theme comes from the emulated prefers-color-scheme of this tab; a saved choice would be
    // shared by every tab (and the preview follows storage events), so clear it
    try { localStorage.removeItem('essential-docs-theme'); } catch {}
    const fixed = ${now};
    const RealDate = Date;
    class FixedDate extends RealDate {
      constructor(...a) { if (a.length) super(...a); else super(fixed); }
      static now() { return fixed; }
    }
    FixedDate.UTC = RealDate.UTC; FixedDate.parse = RealDate.parse;
    globalThis.Date = FixedDate;
    let seed = 42;
    Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const css = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important;scroll-behavior:auto!important}';
    const add = () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
  })();`;
}

/**
 * Opens a demo in the preview page; resolves to { ok, reason } once it rendered (or failed).
 * Retries when the page reloads underneath (the dev server reloads once after optimizing deps).
 */
export async function openDemo(page, base, id, options = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openDemoOnce(page, base, id, options);
    } catch (e) {
      const reloaded = /navigated|closed|context|destroyed|not found for/i.test(e.message);
      if (!reloaded || attempt >= 4) return { ok: false, reason: e.message };
      await sleep(1000 * attempt);
    }
  }
}

async function openDemoOnce(page, base, id, { theme = 'light', stable = true, docsBox = true } = {}) {
  await page.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  });
  await page.beforeLoad(stable ? stableScript() : "try { localStorage.removeItem('essential-docs-theme'); } catch {}");
  await page.goto(`${base}preview.html?demo=${encodeURIComponent(id)}`);
  const rendered = await page.waitFor(() => {
    const root = document.getElementById('root');
    return root && root.childElementCount > 0;
  });
  if (!rendered) return { ok: false, reason: page.errors[0] ?? 'nothing rendered' };
  const text = await page.evaluate(() => document.getElementById('root').textContent.slice(0, 200));
  if (/^Demo ".*" not found\.$/.test(text)) return { ok: false, reason: text };
  if (docsBox && !demoMeta(id).iframe) {
    await page.evaluate((css) => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
    }, DOCS_BOX_CSS);
  }
  // fonts and images in, then a moment for layout to settle (timers, not animation frames: a
  // background tab may never paint); everything capped so a stuck image cannot hang the run
  await page.evaluate(async () => {
    const cap = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms))]);
    await cap(document.fonts.ready, 3000);
    const pending = [...document.images].filter((img) => !img.complete);
    await cap(Promise.all(pending.map((img) => new Promise((ok) => {
      img.addEventListener('load', ok, { once: true });
      img.addEventListener('error', ok, { once: true });
    }))), 3000);
    await new Promise((ok) => setTimeout(ok, 50));
  });
  await sleep(250);
  return { ok: true };
}

/**
 * eachWithPages() with a fresh browser for every `batch` items: a browser that has opened some 40 demos on the dev
 * server starts to refuse requests (net::ERR_INSUFFICIENT_RESOURCES), and every page after that fails to load.
 */
export async function eachInBatches(launch, items, concurrency, worker, batch = 15) {
  for (let i = 0; i < items.length; i += batch) {
    const browser = await launch();
    try {
      await eachWithPages(browser, items.slice(i, i + batch), concurrency, worker);
    } finally {
      await browser.close();
    }
  }
}

/** Runs `worker(item, page)` over items with `concurrency` tabs. */
export async function eachWithPages(browser, items, concurrency, worker) {
  const queue = [...items];
  const pages = await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, () => browser.newPage()));
  await Promise.all(
    pages.map(async (page) => {
      while (queue.length) await worker(queue.shift(), page);
    })
  );
  await Promise.all(pages.map((p) => p.close()));
}
