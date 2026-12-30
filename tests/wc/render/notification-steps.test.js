// The notification functions, <eui-steps> and <eui-breadcrumb>: the same parts and looks as the React
// components, plus the events, keyboard and a11y attributes.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { notification } from '@klaveriuzent/essential-ui-wc/notification.js';
import { message } from '@klaveriuzent/essential-ui-wc/message.js';
import '@klaveriuzent/essential-ui-wc/steps.js';
import '@klaveriuzent/essential-ui-wc/breadcrumb.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick();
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
const region = () => document.body.querySelector('[data-eui-notification]');
const cards = () => parts(region(), 'notification');

afterEach(async () => {
  notification.destroy();
  message.destroy();
  await tick(250);
  document.body.innerHTML = '';
});

describe('notification', () => {
  it('a card per corner in one live region: strip, icon, title, description, role; closes after the duration and resolves', async () => {
    const closed = vi.fn();
    const done = notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved.', duration: 0.05, onClose: closed });
    await tick(120);
    expect(region().getAttribute('aria-live')).toBe('polite');
    const stack = region().querySelector('[data-placement="topRight"]');
    expect(stack.className).toContain('right-0');
    expect(stack.style.top).toBe('24px');
    const root = cards()[0];
    expect(root.getAttribute('role')).toBe('group');
    expect(root.hasAttribute('aria-live')).toBe(false);
    expect(root.className).toContain('w-96');
    expect(root.className).toContain('starting:translate-x-8');
    expect(root.className).toContain('motion-reduce:transition-none');
    expect(part(root, 'notification-strip').className).toContain('bg-success');
    expect(part(root, 'notification-icon').className).toContain('bg-success/10');
    expect(part(root, 'notification-title').textContent).toBe('PO approved');
    expect(part(root, 'notification-title').className).toContain('pr-6');
    expect(part(root, 'notification-description').textContent).toBe('PO-2026-0012 was approved.');
    expect(part(root, 'notification-close').getAttribute('aria-label')).toBe('Close');
    await expect(done).resolves.toBe(true);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(cards().length).toBe(0);
    expect(region().children.length).toBe(0); // the empty corner left
  });

  it('an error interrupts, a warning does not; placement; a key updates in place; text is never HTML; close button; destroy(key)', async () => {
    notification.error({ message: '<b>Failed</b>', key: 'save', duration: 0, placement: 'bottomLeft' });
    notification.info({ message: 'Other', duration: 0 });
    await tick(120);
    const left = () => region().querySelector('[data-placement="bottomLeft"]');
    expect(left().className).toContain('flex-col-reverse');
    expect(left().style.bottom).toBe('24px');
    const card = left().firstElementChild;
    expect(card.getAttribute('aria-live')).toBe('assertive');
    expect(card.querySelector('b')).toBeNull();
    notification.warning({ message: 'Saved again', key: 'save', duration: 0, placement: 'bottomLeft' });
    expect(cards().length).toBe(2);
    expect(part(left(), 'notification-title').textContent).toBe('Saved again');
    expect(left().firstElementChild.hasAttribute('aria-live')).toBe(false);
    notification.info({ message: 'Moved', key: 'save', duration: 0, placement: 'top' });
    expect(region().querySelector('[data-placement="top"] [data-slot="notification-title"]').textContent).toBe('Moved');
    part(region().querySelector('[data-placement="topRight"]'), 'notification-close').click();
    await tick(250);
    expect(cards().length).toBe(1);
    notification.destroy('save');
    await tick(250);
    expect(cards().length).toBe(0);
  });

  it('actions from data close the card; onClick; icon and close icon by name; closeIcon null hides the button', async () => {
    const view = vi.fn();
    const clicked = vi.fn();
    notification.open({ message: 'New request', duration: 0, onClick: clicked, icon: 'bell', actions: [{ label: 'View', type: 'primary', onClick: view }, { label: 'Later', closeOnClick: false }] });
    notification.open({ message: 'No close', duration: 0, closeIcon: null, key: 'quiet' });
    await tick(120);
    const [quiet, card] = cards();
    expect(part(quiet, 'notification-close')).toBeNull();
    expect(part(quiet, 'notification-icon')).toBeNull();
    expect(part(card, 'notification-icon').className).toContain('bg-black/5');
    expect(part(card, 'notification-icon').querySelector('svg')).not.toBeNull();
    expect(card.className).toContain('cursor-pointer');
    const buttons = part(card, 'notification-actions').querySelectorAll('button');
    expect(buttons.length).toBe(2);
    expect(buttons[0].textContent).toBe('View');
    expect(buttons[0].className).toContain('bg-primary');
    buttons[1].click();
    await tick(250);
    expect(cards().length).toBe(2);
    expect(clicked).not.toHaveBeenCalled();
    card.click();
    expect(clicked).toHaveBeenCalledTimes(1);
    buttons[0].click();
    expect(view).toHaveBeenCalledTimes(1);
    await tick(250);
    expect(cards().length).toBe(1);
  });

  it('pauseOnHover holds the timer (and pauseOnHover false does not); showProgress draws a bar', async () => {
    notification.info({ message: 'Hold', duration: 0.15, key: 'a', showProgress: true });
    notification.info({ message: 'Go', duration: 0.15, key: 'b', pauseOnHover: false });
    await tick(120);
    const [b, a] = cards();
    expect(part(a, 'notification-progress').className).toContain('origin-left');
    expect(part(b, 'notification-progress')).toBeNull();
    a.dispatchEvent(new MouseEvent('mouseenter'));
    b.dispatchEvent(new MouseEvent('mouseenter'));
    await tick(450);
    expect(cards().map((c) => part(c, 'notification-title').textContent)).toEqual(['Hold']);
    a.dispatchEvent(new MouseEvent('mouseleave'));
    await tick(450);
    expect(cards().length).toBe(0);
  });

  it('config: placement, top, maxCount, locale and classNames under the card own; configure() locale', async () => {
    configure({ locale: { Notification: { close: 'Tutup' } } });
    notification.config({ placement: 'bottomRight', bottom: 40, maxCount: 1, classNames: { title: 'font-bold' } });
    notification.info({ message: 'One', duration: 0 });
    notification.info({ message: 'Two', duration: 0, classNames: { title: 'italic' } });
    await tick(400);
    const stack = region().querySelector('[data-placement="bottomRight"]');
    expect(stack.style.bottom).toBe('40px');
    expect(cards().length).toBe(1);
    expect(part(cards()[0], 'notification-title').className).toContain('font-bold');
    expect(part(cards()[0], 'notification-title').className).toContain('italic');
    expect(part(cards()[0], 'notification-close').getAttribute('aria-label')).toBe('Tutup');
    notification.config({ locale: { close: 'Close it' } });
    expect(part(cards()[0], 'notification-close').getAttribute('aria-label')).toBe('Close it');
    notification.config({ placement: 'topRight', bottom: 24, maxCount: 0, classNames: undefined, locale: undefined });
    configure({ locale: { Notification: { close: 'Close' } } });
  });

  it('messages still work beside notifications (shared engine)', async () => {
    const done = message.success('Sent', 0.05);
    notification.info({ message: 'Card', duration: 0.05 });
    await tick(120);
    expect(document.body.querySelector('[data-eui-message] [data-slot="message"]')).not.toBeNull();
    expect(cards().length).toBe(1);
    await expect(done).resolves.toBe(true);
  });
});

const ITEMS = JSON.stringify([{ title: 'Request' }, { title: 'Approval', description: 'Manager', subTitle: '2 days' }, { title: 'Order', icon: 'truck' }]);

describe('<eui-steps>', () => {
  it('bar type by default: segments, Step N captions, current half filled, aria-current', async () => {
    const el = await mount(`<eui-steps current="1" items='${ITEMS}'></eui-steps>`);
    const root = part(el, 'steps');
    expect(root.getAttribute('role')).toBe('list');
    expect(root.className).toContain('gap-2');
    const items = parts(el, 'steps-item');
    expect(items.length).toBe(3);
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(items[0].hasAttribute('aria-current')).toBe(false);
    const fills = parts(el, 'steps-bar-fill');
    expect(fills[0].className).toContain('w-full');
    expect(fills[1].className).toContain('w-1/2');
    expect(fills[2].className).toContain('w-0');
    expect(parts(el, 'steps-label').map((l) => l.textContent)).toEqual(['Step 1', 'Step 2', 'Step 3']);
    expect(el.querySelector('button')).toBeNull(); // not clickable
  });

  it('numbered vertical: check / number circles, connectors, custom icon, subtitle; error status', async () => {
    const el = await mount(`<eui-steps type="numbered" direction="vertical" current="1" status="error" items='${ITEMS}'></eui-steps>`);
    expect(part(el, 'steps').className).toContain('flex-col');
    const icons = parts(el, 'steps-icon');
    expect(icons[0].querySelector('svg')).not.toBeNull(); // check mark
    expect(icons[0].firstElementChild.className).toContain('border-primary');
    expect(icons[1].firstElementChild.className).toContain('border-danger'); // error: a cross
    expect(icons[2].firstElementChild.className).toContain('size-8'); // custom icon box
    expect(parts(el, 'steps-connector').length).toBe(2);
    expect(parts(el, 'steps-connector')[0].className).toContain('bg-primary');
    expect(part(el, 'steps-subtitle').textContent).toBe('2 days');
    expect(parts(el, 'steps-title')[1].className).toContain('text-danger');
  });

  it('progress dots with labels below, step label text, initial, percent', async () => {
    const el = await mount(`<eui-steps progress-dot current="1" percent="60" items='${ITEMS}'></eui-steps>`);
    expect(parts(el, 'steps-item')[0].className).toContain('flex-1');
    expect(parts(el, 'steps-icon')[1].firstElementChild.className).toContain('size-2.5');
    expect(parts(el, 'steps-item')[1].querySelector('.sr-only:last-child').textContent).toBe('60%');
    const bar = await mount(`<eui-steps step-label="Langkah {n}" initial="4" current="1" percent="30" items='${ITEMS}'></eui-steps>`);
    expect(parts(bar, 'steps-label')[0].textContent).toBe('Langkah 5');
    expect(parts(bar, 'steps-bar-fill')[1].style.width).toBe('30%');
    const ring = await mount(`<eui-steps type="numbered" current="0" percent="45" items='${ITEMS}'></eui-steps>`);
    expect(part(ring, 'steps-progress').querySelector('circle').getAttribute('stroke-dasharray')).toBe('45 100');
  });

  it('clickable: buttons (not the current or disabled), change event, moves itself unless cancelled, arrow keys', async () => {
    const items = JSON.stringify([{ title: 'A' }, { title: 'B' }, { title: 'C', disabled: true }, { title: 'D' }]);
    const el = await mount(`<eui-steps clickable type="numbered" items='${items}'></eui-steps>`);
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.current));
    let buttons = el.querySelectorAll('button:not(:disabled)');
    expect(buttons.length).toBe(2); // B and D
    // a disabled step is a disabled button (not a box with aria-disabled)
    expect(parts(el, 'steps-item')[2].querySelector('button').disabled).toBe(true);
    expect(el.querySelector('[aria-disabled]')).toBeNull();
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
    buttons[0].click();
    await settle(el);
    expect(seen).toEqual([1]);
    expect(parts(el, 'steps-item')[1].getAttribute('aria-current')).toBe('step');
    el.addEventListener('change', (e) => e.preventDefault());
    el.querySelector('button').click();
    await settle(el);
    expect(seen).toEqual([1, 0]);
    expect(parts(el, 'steps-item')[1].getAttribute('aria-current')).toBe('step'); // cancelled: stays
    el.current = 3;
    await settle(el);
    expect(parts(el, 'steps-item')[3].getAttribute('aria-current')).toBe('step');
  });

  it('each step says its status in words; a failed step differs without color; locale', async () => {
    const el = await mount(`<eui-steps current="1" status="error" items='${ITEMS}'></eui-steps>`);
    const words = parts(el, 'steps-item').map((it) => it.querySelector('.sr-only').textContent);
    expect(words).toEqual(['Finished', 'Failed', 'Not started']);
    // bar: a cross before the failed step's caption only
    expect(parts(el, 'steps-label')[1].querySelector('svg')).not.toBeNull();
    expect(parts(el, 'steps-label')[0].querySelector('svg')).toBeNull();
    // the bar title wraps instead of being cut off
    expect(parts(el, 'steps-title')[0].className).not.toContain('truncate');
    const dots = await mount(`<eui-steps progress-dot current="1" status="error" items='${ITEMS}'></eui-steps>`);
    expect(parts(dots, 'steps-icon')[1].firstElementChild.className).toContain('rotate-45');
    expect(parts(dots, 'steps-icon')[0].firstElementChild.className).toContain('rounded-full');
    const id = await mount(
      `<eui-steps current="1" locale='{"stepLabel":"Langkah {n}","finish":"Selesai","process":"Sedang berjalan","wait":"Belum dimulai"}' items='${ITEMS}'></eui-steps>`
    );
    expect(parts(id, 'steps-label').map((l) => l.textContent)).toEqual(['Langkah 1', 'Langkah 2', 'Langkah 3']);
    expect(parts(id, 'steps-item').map((it) => it.querySelector('.sr-only').textContent)).toEqual(['Selesai', 'Sedang berjalan', 'Belum dimulai']);
  });

  it('configure() presets and classNames reach it', async () => {
    configure({ components: { Steps: { size: 'small' } } });
    const el = await mount(`<eui-steps type="numbered" class-names='{"title":"tracking-wide"}' items='${ITEMS}'></eui-steps>`);
    expect(parts(el, 'steps-icon')[0].className).toContain('size-6');
    expect(parts(el, 'steps-title')[0].className).toContain('tracking-wide');
    configure({ components: { Steps: {} } });
  });
});

const CRUMBS = JSON.stringify([{ title: 'Home', href: '/', icon: 'house' }, { title: 'Purchasing', href: '/purchasing' }, { title: 'Drafts' }, { title: 'PR-2026-0012' }]);

describe('<eui-breadcrumb>', () => {
  it('nav with a label, ordered list, links, plain text, current page, hidden separators', async () => {
    const el = await mount(`<eui-breadcrumb items='${CRUMBS}'></eui-breadcrumb>`);
    const nav = part(el, 'breadcrumb');
    expect(nav.tagName).toBe('NAV');
    expect(nav.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(part(el, 'breadcrumb-list').tagName).toBe('OL');
    const links = parts(el, 'breadcrumb-link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/', '/purchasing']);
    expect(links[0].querySelector('svg')).not.toBeNull();
    expect(part(el, 'breadcrumb-text').textContent).toBe('Drafts');
    const current = part(el, 'breadcrumb-current');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.textContent).toBe('PR-2026-0012');
    const seps = parts(el, 'breadcrumb-separator');
    expect(seps.length).toBe(3);
    expect(seps.every((s) => s.getAttribute('aria-hidden') === 'true' && s.querySelector('svg'))).toBe(true);
  });

  it('separator text, paths joined into hrefs, locale', async () => {
    const items = JSON.stringify([{ title: 'Vendors', path: 'vendors' }, { title: 'PT Sinar Kirana', path: '42', separator: '>' }, { title: 'Edit' }]);
    const el = await mount(`<eui-breadcrumb separator="/" locale='{"label":"Jejak"}' items='${items}'></eui-breadcrumb>`);
    expect(part(el, 'breadcrumb').getAttribute('aria-label')).toBe('Jejak');
    expect(parts(el, 'breadcrumb-link').map((a) => a.getAttribute('href'))).toEqual(['#/vendors', '#/vendors/42']);
    expect(parts(el, 'breadcrumb-separator').map((s) => s.textContent)).toEqual(['/', '>']);
  });

  it('navigate event: cancelable for routers; modified clicks are left to the browser', async () => {
    const el = await mount(`<eui-breadcrumb items='${CRUMBS}'></eui-breadcrumb>`);
    const seen = [];
    el.addEventListener('navigate', (e) => {
      seen.push(e.detail);
      e.preventDefault();
    });
    const link = parts(el, 'breadcrumb-link')[1];
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(seen).toEqual([{ href: '/purchasing', index: 1, key: undefined, title: 'Purchasing' }]);
    const ctrl = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true });
    link.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);
    expect(seen.length).toBe(1);
  });

  it('an item menu opens an <eui-dropdown>; its pick becomes the breadcrumb select event', async () => {
    const items = JSON.stringify([{ title: 'Home', href: '/' }, { title: 'Reports', menu: [{ key: 'sales', label: 'Sales' }, { key: 'stock', label: 'Stock' }] }, { title: 'Monthly' }]);
    const el = await mount(`<eui-breadcrumb items='${items}'></eui-breadcrumb>`);
    const dropdown = el.querySelector('eui-dropdown');
    expect(dropdown).not.toBeNull();
    expect(dropdown.menu.length).toBe(2);
    const trigger = parts(el, 'breadcrumb-link')[1];
    expect(trigger.tagName).toBe('BUTTON'); // a native button: Enter and Space open the menu
    expect(trigger.className).toContain('cursor-pointer');
    const seen = [];
    el.addEventListener('select', (e) => seen.push([e.target === el, e.detail]));
    dropdown.dispatchEvent(new CustomEvent('select', { bubbles: true, detail: { key: 'stock', keyPath: ['stock'] } }));
    expect(seen).toEqual([[true, { index: 1, key: 'stock', keyPath: ['stock'] }]]);
  });

  it('a link with a menu keeps its link and gets a chevron button; the last item with a menu stays the current page', async () => {
    const menu = [{ key: 'a', label: 'A' }];
    const items = JSON.stringify([{ title: 'Home', href: '/', menu }, { title: 'Here', menu }]);
    const el = await mount(`<eui-breadcrumb items='${items}'></eui-breadcrumb>`);
    const [first, last] = parts(el, 'breadcrumb-item');
    expect(first.querySelector('a').getAttribute('href')).toBe('/');
    const chevron = first.querySelector('eui-dropdown button');
    expect(chevron.getAttribute('aria-label')).toBe('Other pages: Home');
    const current = last.querySelector('button');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.dataset.slot).toBe('breadcrumb-current');
  });

  it('max-items folds the middle into a "…" button that shows the whole trail', async () => {
    const items = JSON.stringify([{ title: 'A', href: '/a' }, { title: 'B', href: '/b' }, { title: 'C', href: '/c' }, { title: 'D', href: '/d' }, { title: 'E' }]);
    const el = await mount(`<eui-breadcrumb max-items="3" items='${items}'></eui-breadcrumb>`);
    const texts = () => parts(el, 'breadcrumb-item').map((li) => li.textContent);
    expect(texts()).toEqual(['A', '…', 'D', 'E']);
    expect(parts(el, 'breadcrumb-separator').length).toBe(3);
    const more = el.querySelector('button[aria-label="Show the whole path"]');
    more.focus();
    more.click();
    await settle(el);
    await settle(el);
    expect(texts()).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(document.activeElement.getAttribute('href')).toBe('/b');
    const fits = await mount(`<eui-breadcrumb max-items="5" items='${items}'></eui-breadcrumb>`);
    expect(parts(fits, 'breadcrumb-item').length).toBe(5);
  });

  it('itemRender draws items itself', async () => {
    const el = document.createElement('eui-breadcrumb');
    el.items = [{ title: 'Home', href: '/' }, { title: 'Here' }];
    el.itemRender = (item, params, items, paths) => Object.assign(document.createElement('em'), { textContent: `${item.title}:${params.x}:${items.length}:${paths.length}` });
    el.params = { x: 1 };
    document.body.append(el);
    await settle(el);
    expect([...el.querySelectorAll('em')].map((e) => e.textContent)).toEqual(['Home:1:2:0', 'Here:1:2:0']);
  });
});
