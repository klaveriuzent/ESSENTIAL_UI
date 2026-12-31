// <eui-dropdown> and <eui-dropdown-button>: the same parts and looks as the React Dropdown, the menu
// keyboard, selection, controlled open and the split button.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/dropdown.js';
import '@klaveriuzent/essential-ui-wc/modal.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick();
  await el.updateComplete;
  await tick();
};
async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}
const popup = () => document.body.querySelector(':scope > [data-slot="dropdown-popup"]');
const items = () => [...popup().querySelectorAll('[data-slot="dropdown-item"]')];
const key = (k, target = document.activeElement) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

const MENU = JSON.stringify([
  { key: 'edit', label: 'Edit', icon: 'chevron-down', extra: 'Ctrl+E' },
  { key: 'copy', label: 'Copy' },
  { key: 'off', label: 'Archive', disabled: true },
  { type: 'divider' },
  { type: 'group', label: 'Share', children: [{ key: 'mail', label: 'Mail' }] },
  { key: 'more', label: 'More', children: [{ key: 'print', label: 'Print' }, { key: 'pdf', label: 'Export PDF' }] },
  { key: 'delete', label: 'Delete', danger: true },
]);

afterEach(async () => {
  await tick(200);
  document.body.innerHTML = '';
});

describe('<eui-dropdown>', () => {
  it('click opens the menu into <body> with the React parts; the trigger carries aria-haspopup / aria-expanded', async () => {
    const el = await mount(`<eui-dropdown trigger="click" arrow class-names='{"menu":"w-60"}' menu='${MENU}'><button>Actions</button></eui-dropdown>`);
    const button = el.querySelector('button');
    expect(el.querySelector('[data-slot="dropdown"]').className).toBe('inline-flex');
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(popup()).toBeNull();
    button.click();
    await settle(el);
    const p = popup();
    expect(p.hasAttribute('data-popup')).toBe(true);
    expect(p.className).toContain('z-[1050]');
    expect(p.style.position).toBe('fixed');
    expect(p.querySelector('[data-slot="dropdown-arrow"]').className).toContain('rotate-45');
    const menu = p.querySelector('[data-slot="dropdown-menu"]');
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.className).toContain('min-w-40');
    expect(menu.className).toContain('w-60');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(menu.id);
    const [edit, , off] = items();
    expect(edit.getAttribute('role')).toBe('menuitem');
    expect(edit.querySelector('svg')).not.toBeNull();
    expect(edit.querySelector('[data-slot="dropdown-label"]').textContent).toBe('Edit');
    expect(edit.querySelector('[data-slot="dropdown-extra"]').textContent).toBe('Ctrl+E');
    expect(off.getAttribute('aria-disabled')).toBe('true');
    expect(off.className).toContain('opacity-40');
    expect(p.querySelector('[data-slot="dropdown-divider"]').getAttribute('role')).toBe('separator');
    expect(p.querySelector('[data-slot="dropdown-group-title"]').textContent).toBe('Share');
    expect(items().at(-1).className).toContain('text-danger');
    const more = items().find((b) => b.dataset.key === 'more');
    expect(more.getAttribute('aria-haspopup')).toBe('menu');
    expect(more.nextElementSibling.hidden).toBe(true);
    // a press outside closes
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(popup()).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('picking fires select with key, keyPath and item, then closes; disabled items do nothing', async () => {
    const el = await mount(`<eui-dropdown trigger="click" menu='${MENU}'><button>Actions</button></eui-dropdown>`);
    const got = [];
    const opens = [];
    el.addEventListener('select', (e) => got.push(e.detail));
    el.addEventListener('open-change', (e) => opens.push(e.detail.open));
    el.querySelector('button').click();
    await settle(el);
    items().find((b) => b.dataset.key === 'off').click();
    await settle(el);
    expect(got).toEqual([]);
    const more = items().find((b) => b.dataset.key === 'more');
    more.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(more.nextElementSibling.hidden).toBe(false);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    more.nextElementSibling.querySelector('[data-key="pdf"]').click();
    await settle(el);
    expect(got).toHaveLength(1);
    expect(got[0].key).toBe('pdf');
    expect(got[0].keyPath).toEqual(['pdf', 'more']);
    expect(got[0].item.label).toBe('Export PDF');
    expect(got[0].selected).toBe(false);
    expect(popup()).toBeNull();
    expect(opens).toEqual([true, false]);
  });

  it('keyboard: ArrowDown opens and focuses the first item; arrows stop on disabled items too, wrap, Home / End, typeahead, submenus, Esc returns focus', async () => {
    const el = await mount(`<eui-dropdown menu='${MENU}'><button>Actions</button></eui-dropdown>`);
    const button = el.querySelector('button');
    button.focus();
    key('ArrowDown', button);
    await settle(el);
    expect(document.activeElement.dataset.key).toBe('edit');
    key('ArrowDown');
    expect(document.activeElement.dataset.key).toBe('copy');
    key('ArrowDown'); // Archive is disabled: focused all the same
    expect(document.activeElement.dataset.key).toBe('off');
    key('ArrowDown'); // into the group
    expect(document.activeElement.dataset.key).toBe('mail');
    key('End');
    expect(document.activeElement.dataset.key).toBe('delete');
    key('ArrowDown');
    expect(document.activeElement.dataset.key).toBe('edit');
    key('ArrowUp');
    expect(document.activeElement.dataset.key).toBe('delete');
    key('Home');
    expect(document.activeElement.dataset.key).toBe('edit');
    key('m');
    expect(document.activeElement.dataset.key).toBe('mail');
    await tick(600);
    key('m');
    expect(document.activeElement.dataset.key).toBe('more');
    key('ArrowRight');
    expect(document.activeElement.dataset.key).toBe('print');
    key('ArrowDown');
    expect(document.activeElement.dataset.key).toBe('pdf');
    key('ArrowLeft');
    expect(document.activeElement.dataset.key).toBe('more');
    expect(document.activeElement.nextElementSibling.hidden).toBe(true);
    esc();
    await settle(el);
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('selectable / multiple keep highlighted keys (menuitemcheckbox), keep-open stays open, selected-keys is controlled', async () => {
    const el = await mount(`<eui-dropdown trigger="click" multiple keep-open default-selected-keys='["copy"]' menu='${MENU}'><button>Columns</button></eui-dropdown>`);
    const got = [];
    el.addEventListener('select', (e) => got.push(e.detail));
    el.querySelector('button').click();
    await settle(el);
    const copy = items().find((b) => b.dataset.key === 'copy');
    expect(copy.getAttribute('role')).toBe('menuitemcheckbox');
    expect(copy.getAttribute('aria-checked')).toBe('true');
    expect(copy.className).toContain('bg-primary/10');
    items().find((b) => b.dataset.key === 'edit').click();
    await settle(el);
    expect(popup()).not.toBeNull();
    expect(got[0].selectedKeys).toEqual(['copy', 'edit']);
    expect(got[0].selected).toBe(true);
    items().find((b) => b.dataset.key === 'copy').click();
    await settle(el);
    expect(got[1].selectedKeys).toEqual(['edit']);
    expect(got[1].selected).toBe(false);
    expect(items().find((b) => b.dataset.key === 'copy').getAttribute('aria-checked')).toBe('false');

    const controlled = await mount(`<eui-dropdown trigger="click" selectable selected-keys='["copy"]' menu='${MENU}'><button>Sort</button></eui-dropdown>`);
    controlled.querySelector('button').click();
    await settle(controlled);
    const last = [...document.body.querySelectorAll(':scope > [data-slot="dropdown-popup"]')].at(-1);
    last.querySelector('[data-key="edit"]').click();
    await settle(controlled);
    controlled.querySelector('button').click();
    await settle(controlled);
    const again = [...document.body.querySelectorAll(':scope > [data-slot="dropdown-popup"]')].at(-1);
    expect(again.querySelector('[data-key="copy"]').getAttribute('aria-checked')).toBe('true');
    expect(again.querySelector('[data-key="edit"]').getAttribute('aria-checked')).toBe('false');
  });

  it('controlled open: requests only fire open-change; hover and contextMenu triggers; disabled never opens', async () => {
    const el = await mount(`<eui-dropdown open menu='${MENU}'><button>Fixed</button></eui-dropdown>`);
    expect(popup()).not.toBeNull();
    const asks = [];
    el.addEventListener('open-change', (e) => asks.push(e.detail.open));
    esc();
    await settle(el);
    expect(popup()).not.toBeNull();
    expect(asks).toEqual([false]);
    el.open = false;
    await settle(el);
    expect(popup()).toBeNull();
    el.remove();

    const hover = await mount(`<eui-dropdown menu='${MENU}'><button>Hover</button></eui-dropdown>`);
    hover.querySelector('[data-slot="dropdown"]').dispatchEvent(new MouseEvent('mouseenter'));
    await tick(150);
    await settle(hover);
    expect(popup()).not.toBeNull();
    hover.querySelector('[data-slot="dropdown"]').dispatchEvent(new MouseEvent('mouseleave'));
    await tick(200);
    await settle(hover);
    expect(popup()).toBeNull();
    hover.remove();

    const ctx = await mount(`<eui-dropdown trigger="contextMenu" menu='${MENU}'><div>Row</div></eui-dropdown>`);
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 60 });
    ctx.querySelector('div').dispatchEvent(ev);
    await settle(ctx);
    expect(ev.defaultPrevented).toBe(true);
    expect(popup()).not.toBeNull();
    ctx.remove();
    esc();

    const off = await mount(`<eui-dropdown disabled trigger="click" menu='${MENU}'><button>Off</button></eui-dropdown>`);
    off.querySelector('button').click();
    await settle(off);
    expect(popup()).toBeNull();
  });

  it('inside a modal: Esc closes only the menu', async () => {
    const modal = await mount(`<eui-modal open title="Order"><eui-dropdown trigger="click" menu='${MENU}'><button>Actions</button></eui-dropdown></eui-modal>`);
    const dd = document.querySelector('eui-dropdown');
    dd.querySelector('button').click();
    await settle(dd);
    expect(popup()).not.toBeNull();
    esc();
    await settle(dd);
    await settle(modal);
    expect(popup()).toBeNull();
    expect(modal.open).toBe(true);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });
});

describe('<eui-dropdown-button>', () => {
  it('main button clicks reach the host; the arrow opens the menu (not a click), select comes from the host', async () => {
    const el = await mount(`<eui-dropdown-button type="primary" class="ml-2" menu='${MENU}'>Approve</eui-dropdown-button>`);
    await settle(el);
    const group = el.querySelector('[data-slot="dropdown-button"]');
    expect(group.className).toContain('inline-flex');
    expect(group.className).toContain('ml-2');
    const buttons = el.querySelectorAll('button');
    expect(buttons).toHaveLength(2);
    const [main, arrow] = buttons;
    expect(main.textContent).toContain('Approve');
    expect(main.className).toContain('bg-primary');
    expect(arrow.getAttribute('aria-label')).toBe('More actions');
    expect(arrow.getAttribute('aria-haspopup')).toBe('menu');
    let clicks = 0;
    const got = [];
    el.addEventListener('click', () => clicks++);
    el.addEventListener('select', (e) => got.push(e.detail.key));
    main.click();
    expect(clicks).toBe(1);
    arrow.click();
    await settle(el);
    await settle(el.querySelector('eui-dropdown'));
    expect(clicks).toBe(1);
    expect(popup()).not.toBeNull();
    items().find((b) => b.dataset.key === 'copy').click();
    await settle(el);
    expect(got).toEqual(['copy']);
    expect(popup()).toBeNull();
  });

  it('disabled / loading / danger reach the buttons; locale names the arrow', async () => {
    const el = await mount(`<eui-dropdown-button danger loading locale='{"more":"Lainnya"}' menu='${MENU}'>Send</eui-dropdown-button>`);
    await settle(el);
    const [main, arrow] = el.querySelectorAll('button');
    expect(main.className).toContain('danger');
    expect(el.querySelector('eui-button').loading).toBe(true);
    expect(arrow.getAttribute('aria-label')).toBe('Lainnya');
    el.disabled = true;
    await settle(el);
    await settle(el.querySelector('eui-button'));
    expect(el.querySelectorAll('button')[1].disabled).toBe(true);
  });
});

describe('<eui-dropdown> review fixes', () => {
  const LONG = JSON.stringify([
    { key: 'a', label: 'Alpha' },
    { key: 'off', label: 'Archive', icon: 'chevron-down', disabled: true, disabledReason: 'Still a draft' },
    { type: 'group', label: 'Share', children: [{ key: 'mail', label: 'Mail' }] },
  ]);

  it('disabledReason is shown under the item and describes it; a group is labelled by its title; a flat menu scrolls', async () => {
    const el = await mount(`<eui-dropdown trigger="click" menu='${LONG}'><button>Actions</button></eui-dropdown>`);
    el.querySelector('button').click();
    await settle(el);
    const off = items().find((b) => b.dataset.key === 'off');
    const reason = document.getElementById(off.getAttribute('aria-describedby'));
    expect(reason.textContent).toBe('Still a draft');
    expect(reason.getAttribute('data-slot')).toBe('dropdown-disabled-reason');
    expect(reason.className).toContain('pl-9');
    expect(items()[0].hasAttribute('aria-describedby')).toBe(false);
    const group = popup().querySelector('[role=group]');
    expect(document.getElementById(group.getAttribute('aria-labelledby')).textContent).toBe('Share');
    const menu = popup().querySelector('[role=menu]');
    expect(menu.className).toContain('overflow-y-auto');
    expect(menu.className).toContain('max-w-[calc(100vw-16px)]');
  });

  it('a menu level with a submenu does not scroll; Esc in a submenu closes that level only', async () => {
    const el = await mount(`<eui-dropdown trigger="click" menu='${MENU}'><button>Actions</button></eui-dropdown>`);
    const button = el.querySelector('button');
    button.focus();
    button.click();
    await settle(el);
    expect(popup().querySelector('[role=menu]').className).not.toContain('overflow-y-auto');
    const more = items().find((b) => b.dataset.key === 'more');
    expect(more.nextElementSibling.className).toContain('overflow-y-auto'); // the submenu itself is flat
    more.focus();
    key('ArrowRight');
    expect(document.activeElement.dataset.key).toBe('print');
    key('Escape');
    await settle(el);
    expect(popup()).not.toBeNull();
    expect(document.activeElement.dataset.key).toBe('more');
    expect(more.nextElementSibling.hidden).toBe(true);
    esc();
    await settle(el);
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('the pointer crossing another item waits before switching an open submenu', async () => {
    const el = await mount(`<eui-dropdown trigger="click" menu='${MENU}'><button>Actions</button></eui-dropdown>`);
    el.querySelector('button').click();
    await settle(el);
    const more = items().find((b) => b.dataset.key === 'more');
    const del = items().find((b) => b.dataset.key === 'delete');
    more.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(more.nextElementSibling.hidden).toBe(false);
    del.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(more.nextElementSibling.hidden).toBe(false); // still open for a moment
    more.nextElementSibling.querySelector('[data-key="pdf"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await tick(250);
    expect(more.nextElementSibling.hidden).toBe(false); // reached the submenu: stays
    del.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await tick(250);
    expect(more.nextElementSibling.hidden).toBe(true);
  });
});
