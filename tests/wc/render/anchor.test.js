// <eui-anchor>: the same links and marks as the React Anchor; change and navigate events.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/anchor.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 30));
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const ITEMS = JSON.stringify([
  { href: '#vendor', title: 'Vendor' },
  { href: '#lines', title: 'Lines', children: [{ href: '#tax', title: 'Tax' }] },
  { href: 'javascript:alert(1)', title: 'Bad' },
]);

let tops;
beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
  tops = { vendor: 0, lines: 800, tax: 1200 };
  for (const id of ['vendor', 'lines', 'tax']) {
    const el = document.createElement('section');
    el.id = id;
    el.getBoundingClientRect = () => ({ top: tops[id] });
    document.body.append(el);
  }
  window.scrollTo = vi.fn();
  vi.spyOn(window.history, 'pushState');
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const link = (el, text) => [...el.querySelectorAll('a')].find((a) => a.textContent === text);

describe('<eui-anchor>', () => {
  it('a labelled nav, nested links, affix-top, unsafe hrefs dropped', async () => {
    const el = await mount(`<eui-anchor affix-top="64" items='${ITEMS}'></eui-anchor>`);
    const nav = el.querySelector('nav[data-slot="anchor"]');
    expect(nav.getAttribute('aria-label')).toBe('On this page');
    expect(nav.className).toContain('sticky');
    expect(nav.style.top).toBe('64px');
    expect(link(el, 'Tax').style.paddingLeft).toBe('24px');
    expect(link(el, 'Bad').getAttribute('href') ?? '').not.toContain('javascript');
    expect(el.hasAttribute('offset-top')).toBe(false);
  });

  it('marks the section at the top while scrolling; change event', async () => {
    const el = await mount(`<eui-anchor items='${ITEMS}'></eui-anchor>`);
    const changes = [];
    el.addEventListener('change', (e) => changes.push(e.detail.activeHref));
    expect(link(el, 'Vendor').getAttribute('aria-current')).toBe('location');
    tops = { vendor: -900, lines: 3, tax: 400 };
    window.dispatchEvent(new Event('scroll'));
    await settle(el);
    expect(link(el, 'Lines').getAttribute('aria-current')).toBe('location');
    expect(link(el, 'Vendor').hasAttribute('aria-current')).toBe(false);
    expect(changes).toEqual(['#lines']);
  });

  it('a click scrolls and writes the hash; navigate can be cancelled; update-hash="false"', async () => {
    const el = await mount(`<eui-anchor target-offset="40" items='${ITEMS}'></eui-anchor>`);
    const seen = [];
    el.addEventListener('navigate', (e) => {
      seen.push(e.detail);
      if (e.detail.href === '#vendor') e.preventDefault();
    });
    link(el, 'Tax').click();
    await settle(el);
    expect(seen[0]).toEqual({ href: '#tax', title: 'Tax' });
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1200 - 40, behavior: expect.any(String) });
    expect(window.history.pushState).toHaveBeenCalledWith(null, '', '#tax');
    expect(link(el, 'Tax').getAttribute('aria-current')).toBe('location');

    window.scrollTo.mockClear();
    link(el, 'Vendor').click();
    expect(window.scrollTo).not.toHaveBeenCalled();

    el.setAttribute('update-hash', 'false');
    await settle(el);
    window.history.pushState.mockClear();
    link(el, 'Lines').click();
    expect(window.scrollTo).toHaveBeenCalled();
    expect(window.history.pushState).not.toHaveBeenCalled();
  });

  it('horizontal: one row without nested links; affix="false"', async () => {
    const el = await mount(`<eui-anchor direction="horizontal" affix="false" items='${ITEMS}'></eui-anchor>`);
    expect(el.querySelector('nav').className).not.toContain('sticky');
    expect(el.querySelector('ul').className).toContain('overflow-x-auto');
    expect(link(el, 'Tax')).toBeUndefined();
  });

  it('a scroll area from the container selector', async () => {
    const area = document.createElement('div');
    area.id = 'main';
    area.getBoundingClientRect = () => ({ top: 0 });
    area.scrollTo = vi.fn();
    document.body.append(area);
    const el = await mount(`<eui-anchor container="#main" items='${ITEMS}'></eui-anchor>`);
    link(el, 'Lines').click();
    expect(area.scrollTo).toHaveBeenCalledWith({ top: 800, behavior: expect.any(String) });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('a click moves focus to the section; no links: the nav is hidden', async () => {
    const el = await mount(`<eui-anchor items='${ITEMS}'></eui-anchor>`);
    link(el, 'Tax').click();
    const tax = document.getElementById('tax');
    expect(tax.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(tax);
    const empty = await mount(`<eui-anchor items='[]'></eui-anchor>`);
    expect(empty.querySelector('nav').hidden).toBe(true);
    empty.items = [{ href: '#vendor', title: 'Vendor' }];
    await settle(empty);
    expect(empty.querySelector('nav').hidden).toBe(false);
  });

  it('sticky vertical list fits the screen; horizontal links carry their title', async () => {
    const el = await mount(`<eui-anchor affix-top="64" items='${ITEMS}'></eui-anchor>`);
    expect(el.querySelector('nav').style.maxHeight).toBe('calc(100vh - 64px)');
    expect(link(el, 'Vendor').hasAttribute('title')).toBe(false);
    const row = await mount(`<eui-anchor direction="horizontal" items='${ITEMS}'></eui-anchor>`);
    expect(link(row, 'Vendor').getAttribute('title')).toBe('Vendor');
  });

  it('the hash on load and after Back scrolls to its section', async () => {
    window.history.replaceState(null, '', '#lines');
    // the test DOM sends hashchange after replaceState (browsers do not): let it pass first
    await new Promise((r) => setTimeout(r, 30));
    const el = await mount(`<eui-anchor target-offset="10" items='${ITEMS}'></eui-anchor>`);
    await settle(el);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 800 - 10, behavior: 'auto' });
    window.history.replaceState(null, '', '#tax');
    await new Promise((r) => setTimeout(r, 30));
    window.scrollTo.mockClear();
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await settle(el);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 1200 - 10, behavior: expect.any(String) });
  });
});
