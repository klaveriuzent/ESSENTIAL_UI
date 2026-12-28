// <eui-tabs>: focus after closing, Delete, cancelable edit, scroll arrows, status / disabled reason,
// aria-controls only for panels in the page, the active tab scrolled into view for every type.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/tabs.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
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

const tab = (el, name) => [...el.querySelectorAll('[role="tab"]')].find((t) => t.textContent === name);
const restore = [];
afterEach(() => {
  while (restore.length) restore.pop()();
  document.body.innerHTML = '';
});

const ITEMS = [
  { key: 'a', label: 'Alfa' },
  { key: 'b', label: 'Beta' },
  { key: 'c', label: 'Gama', closable: false },
];

/** An editable <eui-tabs> whose edit handler removes the item (or keeps it with preventDefault). */
async function editable(items = ITEMS, keep = false) {
  const el = await mount(`<eui-tabs type="editable-card" items='${JSON.stringify(items)}'></eui-tabs>`);
  el.addEventListener('edit', (e) => {
    if (e.detail.action !== 'remove') return;
    if (keep) e.preventDefault();
    else el.items = el.items.filter((i) => i.key !== e.detail.targetKey);
  });
  return el;
}

describe('<eui-tabs> closing', () => {
  it('× moves focus to the now active tab', async () => {
    const el = await editable();
    el.querySelector('[aria-label="Close Alfa"]').click();
    await settle(el);
    expect(tab(el, 'Alfa')).toBeUndefined();
    expect(tab(el, 'Beta').getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tab(el, 'Beta'));
  });

  it('Delete closes the focused closable tab; closable false does nothing', async () => {
    const el = await editable();
    const onEdit = vi.fn();
    el.addEventListener('edit', onEdit);
    tab(el, 'Alfa').focus();
    tab(el, 'Alfa').dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    await settle(el);
    expect(onEdit.mock.calls[0][0].detail).toEqual({ targetKey: 'a', action: 'remove' });
    expect(document.activeElement).toBe(tab(el, 'Beta'));
    onEdit.mockClear();
    tab(el, 'Gama').dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    await settle(el);
    expect(onEdit).not.toHaveBeenCalled();
    expect(tab(el, 'Gama')).toBeDefined();
  });

  it('closing the last tab focuses the + button', async () => {
    const el = await editable([{ key: 'x', label: 'Satu' }]);
    el.querySelector('[aria-label="Close Satu"]').click();
    await settle(el);
    expect(el.querySelectorAll('[role="tab"]')).toHaveLength(0);
    expect(document.activeElement).toBe(el.querySelector('[data-slot="tabs-add"]'));
  });

  it('preventDefault on edit keeps the tab and the active tab', async () => {
    const el = await editable(ITEMS, true);
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.querySelector('[aria-label="Close Alfa"]').click();
    await settle(el);
    expect(onChange).not.toHaveBeenCalled();
    expect(tab(el, 'Alfa').getAttribute('aria-selected')).toBe('true');
  });

  it('× is not a Tab stop; labelText names it; the tab says Delete closes it', async () => {
    const el = await mount(`<eui-tabs type="editable-card" items='[{"key":"r","label":"R","labelText":"Rapat"}]'></eui-tabs>`);
    const close = el.querySelector('[data-slot="tabs-remove"]');
    expect(close.getAttribute('tabindex')).toBe('-1');
    expect(close.getAttribute('aria-label')).toBe('Close Rapat');
    expect(tab(el, 'R').getAttribute('aria-keyshortcuts')).toBe('Delete');
  });
});

describe('<eui-tabs> overflow, status, aria-controls', () => {
  it('arrows and faded edge when the tabs do not fit', async () => {
    for (const [name, value] of [
      ['clientWidth', 300],
      ['scrollWidth', 900],
    ]) {
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get() {
          return this.getAttribute('role') === 'tablist' ? value : 0;
        },
      });
      restore.push(() => delete HTMLElement.prototype[name]);
    }
    const el = await mount(`<eui-tabs items='${JSON.stringify(ITEMS)}'></eui-tabs>`);
    await settle(el);
    const [back, forward] = el.querySelectorAll('[data-slot="tabs-scroll"]');
    expect(back.getAttribute('aria-label')).toBe('Show earlier tabs');
    expect(back.disabled).toBe(true);
    expect(forward.disabled).toBe(false);
    expect(forward.getAttribute('tabindex')).toBe('-1');
    const list = el.querySelector('[role="tablist"]');
    expect(list.className).toContain('mask-image');
    forward.click();
    expect(list.scrollLeft).toBe(240);
    list.dispatchEvent(new Event('scroll'));
    await settle(el);
    expect(back.disabled).toBe(false);
  });

  it('no arrows when the tabs fit', async () => {
    const el = await mount(`<eui-tabs items='${JSON.stringify(ITEMS)}'></eui-tabs>`);
    expect(el.querySelector('[data-slot="tabs-scroll"]')).toBeNull();
  });

  it('status dot and description; disabled reason; aria-disabled tab cannot be chosen', async () => {
    const items = [
      { key: 'a', label: 'Data', status: 'error' },
      { key: 'b', label: 'Lampiran', status: 'dirty' },
      { key: 'c', label: 'Audit', disabled: true, disabledReason: 'Hanya untuk auditor' },
    ];
    const el = await mount(`<eui-tabs items='${JSON.stringify(items)}'></eui-tabs>`);
    const desc = (t) => document.getElementById(t.getAttribute('aria-describedby'))?.textContent;
    expect(desc(tab(el, 'Data'))).toBe('Has errors');
    expect(desc(tab(el, 'Lampiran'))).toBe('Unsaved changes');
    expect(el.querySelectorAll('[data-slot="tabs-status"]')).toHaveLength(2);
    const audit = tab(el, 'Audit');
    expect(audit.getAttribute('aria-disabled')).toBe('true');
    expect(audit.disabled).toBe(false);
    expect(audit.title).toBe('Hanya untuk auditor');
    expect(desc(audit)).toBe('Hanya untuk auditor');
    const onClick = vi.fn();
    el.addEventListener('tab-click', onClick);
    audit.click();
    await settle(el);
    expect(onClick).not.toHaveBeenCalled();
    expect(audit.getAttribute('aria-selected')).toBe('false');
  });

  it('destroy-on-hidden: aria-controls only on tabs whose panel is in the page', async () => {
    const el = await mount(`<eui-tabs destroy-on-hidden items='${JSON.stringify(ITEMS)}'></eui-tabs>`);
    expect(tab(el, 'Alfa').getAttribute('aria-controls')).toBe(el.querySelector('[role="tabpanel"]').id);
    expect(tab(el, 'Beta').hasAttribute('aria-controls')).toBe(false);
    const kept = await mount(`<eui-tabs items='${JSON.stringify(ITEMS)}'></eui-tabs>`);
    expect(tab(kept, 'Beta').hasAttribute('aria-controls')).toBe(true);
  });

  it.each(['card', 'editable-card'])('%s: a tab chosen from outside is scrolled into the strip', async (type) => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      if (this.getAttribute('role') === 'tablist') return { left: 0, right: 300, top: 0, bottom: 40, width: 300, height: 40 };
      if (this.id?.endsWith('-tab-c')) return { left: 400, right: 480, top: 0, bottom: 40, width: 80, height: 40 };
      return { left: 0, right: 80, top: 0, bottom: 40, width: 80, height: 40 };
    });
    restore.push(() => spy.mockRestore());
    const el = await mount(`<eui-tabs type="${type}" active-key="a" items='${JSON.stringify(ITEMS)}'></eui-tabs>`);
    el.activeKey = 'c';
    await settle(el);
    expect(el.querySelector('[role="tablist"]').scrollLeft).toBe(180);
  });
});
