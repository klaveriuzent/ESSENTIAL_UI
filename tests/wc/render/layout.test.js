// <eui-card> and <eui-tabs>.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/card.js';
import '@klaveriuzent/essential-ui-wc/tabs.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0)); // mutation observers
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

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const key = (el, k) => el.querySelector('[role="tablist"]').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-card>', () => {
  it('renders header, title, extra, body and the same look as React; title is taken off the host', async () => {
    const el = await mount('<eui-card title="Purchase request" class="mt-2"><a slot="extra" href="#">Open</a>Office chairs</eui-card>');
    const root = part(el, 'card');
    expect(root.className).toContain('shadow-md');
    expect(root.className).toContain('mt-2');
    expect(part(el, 'card-title').textContent).toBe('Purchase request');
    expect(part(el, 'card-extra').textContent).toBe('Open');
    expect(part(el, 'card-body').textContent).toBe('Office chairs');
    expect(part(el, 'card-header').className).toContain('min-h-14');
    expect(el.hasAttribute('title')).toBe(false);
    expect(part(el, 'card-actions')).toBeNull();
  });

  it('variant, size, color, hoverable, bordered; attributes and properties', async () => {
    const el = await mount('<eui-card variant="accent" color="success" size="small" hoverable title="T">B</eui-card>');
    const root = part(el, 'card');
    expect(root.className).toContain('border-l-4');
    expect(root.style.borderLeftColor).toBe('var(--color-success)');
    expect(root.className).toContain('hover:shadow-md');
    expect(part(el, 'card-header').className).toContain('min-h-10');
    expect(part(el, 'card-body').className).toContain('p-3');
    el.removeAttribute('variant');
    el.bordered = false;
    await settle(el);
    expect(root.className).toContain('shadow-sm');
    el.setAttribute('variant', 'filled');
    await settle(el);
    expect(root.className).toContain('bg-page');
  });

  it('a slot="title" replaces the title attribute; no header without title, extra or tools', async () => {
    const el = await mount('<eui-card><b slot="title">Rich title</b>Body</eui-card>');
    expect(part(el, 'card-title').innerHTML).toBe('<b slot="title">Rich title</b>');
    const plain = await mount('<eui-card>Only body</eui-card>');
    expect(part(plain, 'card-header')).toBeNull();
  });

  it('each slot="actions" child becomes one action cell, in order, also when inserted by a framework', async () => {
    const el = await mount('<eui-card title="T">Body<button slot="actions" id="a">A</button><button slot="actions" id="c">C</button></eui-card>');
    let cells = parts(el, 'card-action');
    expect(part(el, 'card-actions').localName).toBe('ul');
    expect(cells.map((c) => c.localName)).toEqual(['li', 'li']);
    expect(cells.map((c) => c.textContent)).toEqual(['A', 'C']);
    const b = document.createElement('button');
    b.slot = 'actions';
    b.textContent = 'B';
    el.insertBefore(b, el.querySelector('#c')); // the framework thinks #c is a child of the host
    await settle(el);
    cells = parts(el, 'card-action');
    expect(cells.map((c) => c.textContent)).toEqual(['A', 'B', 'C']);
    el.removeChild(el.querySelector('#a'));
    await settle(el);
    expect(parts(el, 'card-action').map((c) => c.textContent)).toEqual(['B', 'C']);
    el.querySelector('#c').remove();
    b.remove();
    await settle(el);
    expect(part(el, 'card-actions')).toBeNull();
  });

  it('body content: appendChild / insertBefore with a slotted anchor, textContent', async () => {
    const el = await mount('<eui-card title="T">A<!--anchor--></eui-card>');
    const body = part(el, 'card-body');
    const anchor = [...body.childNodes].find((n) => n.nodeType === 8);
    const b = document.createElement('b');
    b.textContent = 'B';
    el.insertBefore(b, anchor);
    el.appendChild(document.createTextNode('C'));
    await settle(el);
    expect(body.textContent).toBe('ABC');
    el.textContent = 'New';
    await settle(el);
    expect(part(el, 'card-body').textContent).toBe('New');
    expect(part(el, 'card-title').textContent).toBe('T');
  });

  it('tools: unknown names are skipped, also names of built-in object members', async () => {
    const el = await mount(`<eui-card title="T" tools='["toString", "constructor", "nope", "collapse"]'>B</eui-card>`);
    expect(part(el, 'card-tools').querySelectorAll('button')).toHaveLength(1);
  });

  it('collapse tool: folds the body away, fires collapse; content keeps its state', async () => {
    const el = await mount(`<eui-card title="T" tools='["collapse"]'><input id="qty" value="1"></eui-card>`);
    const onCollapse = vi.fn();
    el.addEventListener('collapse', onCollapse);
    el.querySelector('#qty').value = '7';
    const btn = part(el, 'card-tools').querySelector('button');
    expect(btn.getAttribute('aria-label')).toBe('Collapse');
    btn.click();
    await settle(el);
    expect(onCollapse.mock.calls[0][0].detail).toEqual({ collapsed: true });
    expect(part(el, 'card-body')).toBeNull();
    expect(btn.getAttribute('aria-label')).toBe('Expand');
    expect(part(el, 'card-header').className).not.toContain('border-b');
    btn.click();
    await settle(el);
    expect(part(el, 'card-body').querySelector('#qty').value).toBe('7');
  });

  it('collapsed is controlled; default-collapsed starts folded', async () => {
    const el = await mount(`<eui-card title="T" tools='["collapse"]' collapsed>B</eui-card>`);
    part(el, 'card-tools').querySelector('button').click();
    await settle(el);
    expect(part(el, 'card-body')).toBeNull();
    el.collapsed = false;
    await settle(el);
    expect(part(el, 'card-body')).not.toBeNull();
    const d = await mount(`<eui-card title="T" tools='["collapse"]' default-collapsed>B</eui-card>`);
    expect(part(d, 'card-body')).toBeNull();
  });

  it('reload: the placeholder shows while the promise from waitUntil is pending', async () => {
    const el = await mount(`<eui-card title="T" tools='["reload"]'>Rows</eui-card>`);
    let finish;
    el.addEventListener('reload', (e) => e.detail.waitUntil(new Promise((r) => (finish = r))));
    part(el, 'card-tools').querySelector('button').click();
    await settle(el);
    // the body is busy and says so to screen readers
    expect(part(el, 'card-body').getAttribute('aria-busy')).toBe('true');
    expect(part(el, 'card-body').textContent).toBe('Loading…');
    expect(part(el, 'card-tools').querySelector('svg').getAttribute('class')).toContain('animate-spin');
    finish();
    await settle(el);
    expect(part(el, 'card-body').textContent).toBe('Rows');
    expect(part(el, 'card-body').hasAttribute('aria-busy')).toBe(false);
  });

  it('reload: a rejected promise shows an error with a retry button', async () => {
    const el = await mount(`<eui-card title="T" tools='["reload"]'>Rows</eui-card>`);
    let fail = true;
    el.addEventListener('reload', (e) => e.detail.waitUntil(fail ? Promise.reject(new Error('x')) : Promise.resolve()));
    part(el, 'card-tools').querySelector('button').click();
    await settle(el);
    await settle(el);
    const alert = part(el, 'card-body').querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Could not reload.');
    expect(part(el, 'card-body').textContent).toContain('Rows');
    fail = false;
    alert.querySelector('button').click();
    await settle(el);
    await settle(el);
    expect(part(el, 'card-body').querySelector('[role="alert"]')).toBeNull();
  });

  it('a11y: the title is a heading (level 3 or heading-level), tools name their card, collapse has aria-expanded', async () => {
    const el = await mount(`<eui-card title="Orders" tools='["collapse","reload","close"]'>B</eui-card>`);
    const title = part(el, 'card-title');
    expect(title.getAttribute('role')).toBe('heading');
    expect(title.getAttribute('aria-level')).toBe('3');
    const [collapse, reload, close] = part(el, 'card-tools').querySelectorAll('button');
    expect(reload.getAttribute('aria-describedby')).toBe(title.id);
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    expect(collapse.getAttribute('aria-controls')).toBe(part(el, 'card-body').id);
    expect(close.className).toContain('ml-4');
    collapse.click();
    await settle(el);
    expect(collapse.getAttribute('aria-expanded')).toBe('false');
    expect(collapse.hasAttribute('aria-controls')).toBe(false);
    el.setAttribute('heading-level', '2');
    await settle(el);
    expect(title.getAttribute('aria-level')).toBe('2');
    el.setAttribute('heading-level', '0');
    await settle(el);
    expect(title.hasAttribute('role')).toBe(false);
  });

  it('href: the title is a link stretched over the card; extra and actions stay above it', async () => {
    const el = await mount('<eui-card title="PR-12" href="/pr/12"><a slot="extra" href="#">Open</a>B<button slot="actions">A</button></eui-card>');
    const link = part(el, 'card-title').querySelector('a');
    expect(link.getAttribute('href')).toBe('/pr/12');
    expect(link.textContent).toBe('PR-12');
    expect(part(el, 'card').className).toContain('relative');
    expect(part(el, 'card').className).toContain('hover:shadow-lg');
    expect(part(el, 'card-extra').className).toContain('z-[1]');
    expect(part(el, 'card-actions').className).toContain('z-[1]');
    el.removeAttribute('href');
    await settle(el);
    expect(part(el, 'card-title').querySelector('a')).toBeNull();
    expect(part(el, 'card-title').textContent).toBe('PR-12');
  });

  it('close moves the focus to the next element on the page', async () => {
    const el = await mount(`<eui-card title="T" tools='["close"]'>B</eui-card>`);
    const after = document.createElement('button');
    after.textContent = 'next';
    document.body.append(after);
    const close = part(el, 'card-tools').querySelector('button');
    close.focus();
    close.click();
    await settle(el);
    expect(document.activeElement).toBe(after);
  });

  it('loading shows the placeholder', async () => {
    const el = await mount('<eui-card loading>Rows</eui-card>');
    expect(part(el, 'card-body').querySelector('.animate-pulse')).not.toBeNull();
    el.loading = false;
    await settle(el);
    expect(part(el, 'card-body').textContent).toBe('Rows');
  });

  it('close is cancelable; otherwise the card renders nothing', async () => {
    const el = await mount(`<eui-card title="T" tools='["close"]'>B</eui-card>`);
    const keep = (e) => e.preventDefault();
    el.addEventListener('close', keep);
    part(el, 'card-tools').querySelector('button').click();
    await settle(el);
    expect(part(el, 'card')).not.toBeNull();
    el.removeEventListener('close', keep);
    const onClose = vi.fn();
    el.addEventListener('close', onClose);
    part(el, 'card-tools').querySelector('button').click();
    await settle(el);
    expect(onClose.mock.calls[0][0].detail.event).toBeInstanceOf(Event);
    expect(part(el, 'card')).toBeNull();
  });

  it('maximize: dialog with backdrop, Esc or a backdrop click restores', async () => {
    const el = await mount(`<eui-card title="T" tools='["maximize"]'>B</eui-card>`);
    const btn = part(el, 'card-tools').querySelector('button');
    btn.click();
    await settle(el);
    const root = part(el, 'card');
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-labelledby')).toBe(part(el, 'card-title').id);
    expect(root.getAttribute('aria-modal')).toBe('true');
    expect(root.className).toContain('fixed');
    expect(document.body.style.overflow).toBe('hidden');
    expect(btn.getAttribute('aria-label')).toBe('Restore');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await settle(el);
    expect(root.hasAttribute('role')).toBe(false);
    expect(document.body.style.overflow).toBe('');
    btn.click();
    await settle(el);
    el.querySelector('.bg-black\\/45').click();
    await settle(el);
    expect(root.className).not.toContain('fixed');
    btn.click();
    await settle(el);
    el.remove(); // removal restores the page scroll
    expect(document.body.style.overflow).toBe('');
  });

  it('tool-labels, locale from <eui-config-provider>, classNames / styles per part', async () => {
    const el = await mount(`<eui-card title="T" tools='["reload","close"]' tool-labels='{"reload":"Refresh"}' class-names='{"body":"p-0","action":"text-danger"}'>B<a slot="actions">X</a></eui-card>`);
    const [reload, close] = part(el, 'card-tools').querySelectorAll('button');
    expect(reload.getAttribute('aria-label')).toBe('Refresh');
    expect(close.getAttribute('aria-label')).toBe('Close');
    expect(part(el, 'card-body').className).toContain('p-0');
    expect(part(el, 'card-body').className).not.toContain('p-4');
    expect(part(el, 'card-action').className).toContain('text-danger');
    el.styles = { header: { color: 'red' } };
    await settle(el);
    expect(part(el, 'card-header').style.color).toBe('red');
  });

  it('presets from configure() and <eui-config-provider>', async () => {
    configure({ components: { Card: { variant: 'outlined' } } });
    const a = await mount('<eui-card>A</eui-card>');
    expect(part(a, 'card').className).toContain('border-line');
    configure({ components: { Card: { variant: undefined } } });
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider components='{"Card":{"size":"small"}}' locale='{"Card":{"close":"Tutup"}}'><eui-card title="T" tools='["close"]'>B</eui-card></eui-config-provider>`;
    document.body.append(wrap);
    const card = wrap.querySelector('eui-card');
    await settle(card);
    expect(part(card, 'card-header').className).toContain('min-h-10');
    expect(part(card, 'card-tools').querySelector('button').getAttribute('aria-label')).toBe('Tutup');
  });

  it('form fields in the body are posted with their form', async () => {
    const form = document.createElement('form');
    form.innerHTML = '<eui-card title="T"><input name="vendor" value="PT Alfa Jaya"></eui-card>';
    document.body.append(form);
    await settle(form.firstElementChild);
    expect(new FormData(form).get('vendor')).toBe('PT Alfa Jaya');
  });
});

const ITEMS = JSON.stringify([
  { key: 'general', label: 'General' },
  { key: 'items', label: 'Items', icon: 'list' },
  { key: 'off', label: 'Off', disabled: true },
  { key: 'notes', label: 'Notes', children: 'No notes yet' },
]);

describe('<eui-tabs>', () => {
  it('renders tablist, tabs and panels with roles, ids and the React look (pills by default)', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}' class="mt-4"><div slot="general">Requester</div><div slot="items">Office chairs</div></eui-tabs>`);
    expect(part(el, 'tabs').className).toContain('mt-4');
    expect(part(el, 'tabs').className).toContain('flex-col');
    const list = el.querySelector('[role="tablist"]');
    expect(list.getAttribute('data-slot')).toBe('tabs-list');
    expect(list.getAttribute('aria-orientation')).toBe('horizontal');
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    expect(tabs.map((t) => t.textContent)).toEqual(['General', 'Items', 'Off', 'Notes']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[0].tabIndex).toBe(0);
    expect(tabs[1].tabIndex).toBe(-1);
    // pills: the active background is a thumb that slides behind the active tab
    const thumb = part(el, 'tabs-indicator');
    expect(thumb.className).toContain('bg-primary/10');
    expect(tabs[0].className).not.toContain('bg-primary/10');
    expect(tabs[1].querySelector('svg')).not.toBeNull();
    expect(tabs[2].getAttribute('aria-disabled')).toBe('true');
    tabs[2].click();
    expect(tabs[2].getAttribute('aria-selected')).toBe('false');
    expect(parts(el, 'tabs-item')[0].hasAttribute('data-active')).toBe(true);
    const panels = [...el.querySelectorAll('[role="tabpanel"]')];
    expect(panels).toHaveLength(4);
    expect(panels[0].hidden).toBe(false);
    expect(panels[1].hidden).toBe(true);
    expect(panels[0].getAttribute('aria-labelledby')).toBe(tabs[0].id);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panels[0].id);
    expect(panels[1].textContent).toBe('Office chairs');
    expect(panels[3].textContent).toBe('No notes yet');
  });

  it('click: change and tab-click events, uncontrolled switch', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}'></eui-tabs>`);
    const onChange = vi.fn();
    const onTabClick = vi.fn();
    el.addEventListener('change', onChange);
    el.addEventListener('tab-click', onTabClick);
    el.querySelectorAll('[role="tab"]')[1].click();
    await settle(el);
    expect(onChange.mock.calls[0][0].detail).toEqual({ activeKey: 'items' });
    expect(onTabClick.mock.calls[0][0].detail).toEqual({ key: 'items' });
    expect(el.querySelectorAll('[role="tabpanel"]')[1].hidden).toBe(false);
    el.querySelectorAll('[role="tab"]')[1].click(); // the active tab: tab-click only
    await settle(el);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onTabClick).toHaveBeenCalledTimes(2);
  });

  it('active-key is controlled; default-active-key picks the first tab', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}' active-key="notes"></eui-tabs>`);
    expect(el.querySelectorAll('[role="tab"]')[3].getAttribute('aria-selected')).toBe('true');
    el.querySelectorAll('[role="tab"]')[0].click();
    await settle(el);
    expect(el.querySelectorAll('[role="tab"]')[3].getAttribute('aria-selected')).toBe('true');
    el.activeKey = 'general';
    await settle(el);
    expect(el.querySelectorAll('[role="tab"]')[0].getAttribute('aria-selected')).toBe('true');
    const d = await mount(`<eui-tabs items='${ITEMS}' default-active-key="items"></eui-tabs>`);
    expect(d.querySelectorAll('[role="tab"]')[1].getAttribute('aria-selected')).toBe('true');
  });

  it('keyboard: arrows skip disabled tabs and wrap, Home / End; focus follows', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}' default-active-key="items"></eui-tabs>`);
    const tabs = () => [...el.querySelectorAll('[role="tab"]')];
    key(el, 'ArrowRight');
    await settle(el);
    expect(tabs()[3].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs()[3]);
    key(el, 'ArrowRight');
    await settle(el);
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    key(el, 'ArrowLeft');
    await settle(el);
    expect(tabs()[3].getAttribute('aria-selected')).toBe('true');
    key(el, 'Home');
    await settle(el);
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    key(el, 'End');
    await settle(el);
    expect(tabs()[3].getAttribute('aria-selected')).toBe('true');
    expect(key(el, 'a')).toBe(true); // other keys are not taken
  });

  it('inactive panels stay in the page (hidden), so their fields are posted; destroy-on-hidden parks them', async () => {
    const form = document.createElement('form');
    form.innerHTML = `<eui-tabs items='${ITEMS}'><div slot="general"><input name="requester" value="Rina"></div><div slot="items"><input name="qty" value="12"></div></eui-tabs>`;
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    const fd = new FormData(form);
    expect(fd.get('requester')).toBe('Rina');
    expect(fd.get('qty')).toBe('12');
    el.destroyOnHidden = true;
    await settle(el);
    expect(el.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);
    expect(new FormData(form).get('qty')).toBeNull();
    el.querySelectorAll('[role="tab"]')[1].click();
    await settle(el);
    expect(el.querySelector('[role="tabpanel"] input').value).toBe('12');
  });

  it('panel content inserted later by a framework lands in its panel', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}'><div slot="general">A<!--anchor--></div></eui-tabs>`);
    const div = document.createElement('div');
    div.slot = 'items';
    div.textContent = 'Later';
    el.appendChild(div);
    await settle(el);
    expect(el.querySelectorAll('[role="tabpanel"]')[1].textContent).toBe('Later');
  });

  it('extra content: slot="extra" right, slot="extra-left" left', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}'><button slot="extra">Export</button><span slot="extra-left">Filter</span></eui-tabs>`);
    const extras = parts(el, 'tabs-extra');
    expect(extras.map((x) => x.textContent)).toEqual(['Filter', 'Export']);
    expect(extras[1].className).toContain('ml-auto');
    const nav = part(el, 'tabs-nav');
    expect(nav.firstElementChild).toBe(extras[0]);
    expect(nav.lastElementChild).toBe(extras[1]);
  });

  it('types and positions: line has an ink bar, card tabs, vertical tablist, bottom puts panels first', async () => {
    const el = await mount(`<eui-tabs items='${ITEMS}' type="line"></eui-tabs>`);
    expect(part(el, 'tabs-indicator')).not.toBeNull();
    expect(part(el, 'tabs-indicator').getAttribute('aria-hidden')).toBe('true');
    expect(part(el, 'tabs-nav').className).toContain('shadow-[inset_0_-1px_0_var(--color-line)]');
    el.indicator = false;
    await settle(el);
    expect(part(el, 'tabs-indicator')).toBeNull();
    el.type = 'card';
    el.tabPosition = 'left';
    await settle(el);
    expect(el.querySelector('[role="tablist"]').getAttribute('aria-orientation')).toBe('vertical');
    expect(parts(el, 'tabs-item')[0].className).toContain('border-l');
    expect(part(el, 'tabs').className).toContain('flex-row');
    el.tabPosition = 'bottom';
    await settle(el);
    expect(part(el, 'tabs').firstElementChild.getAttribute('data-slot')).toBe('tabs-panels');
    el.type = 'segmented';
    el.size = 'small';
    await settle(el);
    expect(el.querySelector('[role="tab"][aria-selected="true"]').className).toContain('shadow-sm');
    expect(el.querySelector('[role="tab"]').className).toContain('px-2.5');
  });

  it('editable-card: add and remove fire edit; closing the active tab moves to its neighbour', async () => {
    const el = await mount(`<eui-tabs type="editable-card" items='[{"key":"a","label":"A"},{"key":"b","label":"B"},{"key":"c","label":"C","closable":false}]'></eui-tabs>`);
    const onEdit = vi.fn();
    const onChange = vi.fn();
    el.addEventListener('edit', onEdit);
    el.addEventListener('change', onChange);
    const add = part(el, 'tabs-add');
    expect(add.getAttribute('aria-label')).toBe('Add tab');
    add.click();
    expect(onEdit.mock.calls[0][0].detail).toEqual({ targetKey: undefined, action: 'add' });
    const removes = parts(el, 'tabs-remove');
    expect(removes).toHaveLength(2);
    expect(removes[0].getAttribute('aria-label')).toBe('Close A');
    removes[0].click();
    expect(onChange.mock.calls[0][0].detail).toEqual({ activeKey: 'b' });
    expect(onEdit.mock.calls[1][0].detail).toEqual({ targetKey: 'a', action: 'remove' });
    el.items = [{ key: 'b', label: 'B' }];
    await settle(el);
    expect(el.querySelectorAll('[role="tab"]')).toHaveLength(1);
    el.hideAdd = true;
    await settle(el);
    expect(part(el, 'tabs-add')).toBeNull();
  });

  it('classNames / styles per part and per item; presets; locale', async () => {
    const items = JSON.stringify([{ key: 'x', label: 'X', className: 'c1', style: { color: 'red' }, classNames: { panel: 'p1' } }]);
    const el = await mount(`<eui-tabs items='${items}' class-names='{"tab":"tt","panel":"pp"}'></eui-tabs>`);
    const tab = el.querySelector('[role="tab"]');
    expect(tab.className).toContain('tt');
    expect(tab.className).toContain('c1');
    expect(tab.style.color).toBe('red');
    expect(el.querySelector('[role="tabpanel"]').className).toContain('pp');
    expect(el.querySelector('[role="tabpanel"]').className).toContain('p1');
    configure({ components: { Tabs: { type: 'line' } } });
    const p = await mount(`<eui-tabs items='${ITEMS}'></eui-tabs>`);
    expect(p.querySelector('[role="tab"]').className).toContain('text-primary');
    configure({ components: { Tabs: { type: undefined } } });
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider locale='{"Tabs":{"add":"Tambah"}}'><eui-tabs type="editable-card" items='${ITEMS}'></eui-tabs></eui-config-provider>`;
    document.body.append(wrap);
    const t = wrap.querySelector('eui-tabs');
    await settle(t);
    expect(part(t, 'tabs-add').getAttribute('aria-label')).toBe('Tambah');
  });

  it('two tab sets with the same keys get different ids', async () => {
    const a = await mount(`<eui-tabs items='${ITEMS}'></eui-tabs>`);
    const b = await mount(`<eui-tabs items='${ITEMS}'></eui-tabs>`);
    expect(a.querySelector('[role="tab"]').id).not.toBe(b.querySelector('[role="tab"]').id);
  });
});
