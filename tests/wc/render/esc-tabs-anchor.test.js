// Fixes: <eui-modal> / <eui-drawer> keyboard="false" leaves Esc to the page; <eui-tabs> falls back to
// default-active-key when the remembered key leaves items; <eui-table virtual> keeps the rows in view
// still when rows above them turn out taller than guessed (scroll anchoring).
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/modal.js';
import '@klaveriuzent/essential-ui-wc/drawer.js';
import '@klaveriuzent/essential-ui-wc/tabs.js';
import '@klaveriuzent/essential-ui-wc/table.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await tick(20); // mutation observers, animation frames
  }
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

afterEach(async () => {
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  await tick(300);
});

describe('keyboard="false" leaves Esc alone', () => {
  for (const tag of ['eui-modal', 'eui-drawer']) {
    it(`<${tag}>: Esc reaches the page and does not close`, async () => {
      const el = await mount(`<${tag} open keyboard="false">B</${tag}>`);
      const onPage = vi.fn();
      window.addEventListener('keydown', onPage);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      window.removeEventListener('keydown', onPage);
      await settle(el);
      expect(onPage).toHaveBeenCalledTimes(1);
      expect(el.open).toBe(true);
    });

    it(`<${tag}>: turning keyboard on while open makes Esc close (and stop) again`, async () => {
      const el = await mount(`<${tag} open keyboard="false">B</${tag}>`);
      el.keyboard = true;
      await settle(el);
      const onPage = vi.fn();
      window.addEventListener('keydown', onPage);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      window.removeEventListener('keydown', onPage);
      await settle(el);
      expect(onPage).not.toHaveBeenCalled();
      expect(el.open).toBe(false);
    });
  }
});

describe('<eui-tabs> fallback when the active key leaves items', () => {
  const items = (keys, disabled = []) => keys.map((key) => ({ key, label: key.toUpperCase(), disabled: disabled.includes(key) }));
  const selected = (el) => el.querySelector('[role="tab"][aria-selected="true"]')?.textContent;

  it('falls back to default-active-key when it is still in items', async () => {
    const el = await mount('<eui-tabs default-active-key="b"></eui-tabs>');
    el.items = items(['a', 'b', 'c']);
    await settle(el);
    expect(selected(el)).toBe('B');
    el.querySelectorAll('[role="tab"]')[2].click();
    await settle(el);
    expect(selected(el)).toBe('C');
    el.items = items(['a', 'b']);
    await settle(el);
    expect(selected(el)).toBe('B');
  });

  it('else falls back to the first enabled tab', async () => {
    const el = await mount('<eui-tabs default-active-key="x"></eui-tabs>');
    el.items = items(['a', 'b', 'c'], ['a']);
    await settle(el);
    expect(selected(el)).toBe('B');
    el.querySelectorAll('[role="tab"]')[2].click();
    await settle(el);
    el.items = items(['a', 'b'], ['a']);
    await settle(el);
    expect(selected(el)).toBe('B');
  });
});

describe('<eui-table virtual> scroll anchoring', () => {
  const proto = HTMLTableRowElement.prototype;
  const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  afterEach(() => {
    delete proto.offsetHeight;
  });

  it('keeps the first row in view in place when rows above it are measured taller', async () => {
    // rows 92..99 (the overscan above PO-100) are 80px tall, every other row matches the 47px guess
    Object.defineProperty(proto, 'offsetHeight', {
      configurable: true,
      get() {
        const k = this.dataset?.vkey;
        if (!k) return saved?.get ? saved.get.call(this) : 0;
        const n = Number(k.slice(2));
        return n >= 92 && n < 100 ? 80 : 47;
      },
    });
    const el = document.createElement('eui-table');
    Object.assign(el, {
      columns: [{ title: 'Number', dataIndex: 'no' }],
      dataSource: Array.from({ length: 1000 }, (_, i) => ({ key: i, no: `PO-${i}` })),
      pagination: false,
      virtual: { rowHeight: 47 },
      scrollConfig: { y: 400 },
    });
    document.body.append(el);
    await settle(el);
    const box = el.querySelector('[data-slot="table-scroll"]');
    let top = 0;
    Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: (v) => {
      top = v;
    } });
    top = 47 * 100; // PO-100 at the top of the view
    box.dispatchEvent(new Event('scroll'));
    await settle(el);
    // 8 rows above PO-100 grew by 33px each: the view follows them
    expect(top).toBe(47 * 100 + 8 * 33);
    // and PO-100 really starts at the scroll position
    let y = 0;
    for (const tr of el.querySelectorAll('tbody tr')) {
      if (tr.dataset.vkey === 'r:100') break;
      y += tr.dataset.vkey ? tr.offsetHeight : parseFloat(tr.querySelector('td').style.height);
    }
    expect(y).toBe(top);
  });
});
