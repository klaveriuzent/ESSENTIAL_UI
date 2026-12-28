// <eui-tooltip>, <eui-spin>, <eui-empty>, <eui-pagination> and the message functions: the same parts
// and looks as the React components.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { message } from '@klaveriuzent/essential-ui-wc/message.js';
import '@klaveriuzent/essential-ui-wc/tooltip.js';
import '@klaveriuzent/essential-ui-wc/spin.js';
import '@klaveriuzent/essential-ui-wc/empty.js';
import '@klaveriuzent/essential-ui-wc/pagination.js';
import '@klaveriuzent/essential-ui-wc/button.js';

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
const tip = () => document.body.querySelector(':scope > [role="tooltip"]');
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

afterEach(async () => {
  message.destroy();
  await tick(250);
  document.body.innerHTML = '';
});

describe('<eui-tooltip>', () => {
  it('opens on hover after the delay, into <body>, linked with aria-describedby; closes on leave', async () => {
    const el = await mount('<eui-tooltip title="Approve this request" mouse-enter-delay="0" mouse-leave-delay="0"><button>Approve</button></eui-tooltip>');
    expect(el.hasAttribute('title')).toBe(false);
    const button = el.querySelector('button');
    expect(tip()).toBeNull();
    const changes = [];
    el.addEventListener('open-change', (e) => changes.push(e.detail.open));
    button.parentElement.dispatchEvent(new MouseEvent('mouseenter'));
    await tick(5);
    await settle(el);
    const bubble = tip();
    expect(bubble).not.toBeNull();
    expect(bubble.getAttribute('data-slot')).toBe('tooltip');
    expect(bubble.hasAttribute('data-popup')).toBe(true);
    expect(bubble.textContent).toBe('Approve this request');
    expect(bubble.className).toContain('bg-neutral-800');
    expect(bubble.style.position).toBe('fixed');
    expect(bubble.style.zIndex).toBe('1070');
    expect(part(bubble, 'tooltip-arrow').className).toContain('bg-inherit');
    expect(button.getAttribute('aria-describedby')).toBe(bubble.id);
    button.parentElement.dispatchEvent(new MouseEvent('mouseleave'));
    await tick(5);
    await settle(el);
    expect(tip()).toBeNull();
    expect(button.hasAttribute('aria-describedby')).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('keyboard focus opens it, Esc closes it; slot="title", color and the host class reach the bubble', async () => {
    const el = await mount('<eui-tooltip color="danger" class="max-w-80"><b slot="title">Budget 92%</b><button>Budget</button></eui-tooltip>');
    el.querySelector('button').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await settle(el);
    const bubble = tip();
    expect(bubble.querySelector('b').textContent).toBe('Budget 92%');
    expect(bubble.style.background).toContain('var(--color-danger)');
    expect(bubble.className).toContain('max-w-80');
    expect(bubble.className).not.toContain('bg-neutral-800');
    esc();
    await settle(el);
    expect(tip()).toBeNull();
  });

  it('click trigger toggles; a press outside closes; open is controlled; empty title shows nothing', async () => {
    const el = await mount('<eui-tooltip title="Details" trigger="click"><button>Info</button></eui-tooltip>');
    const button = el.querySelector('button');
    button.click();
    await settle(el);
    expect(tip()).not.toBeNull();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(tip()).toBeNull();

    const fixed = await mount('<eui-tooltip title="Always" open><span>x</span></eui-tooltip>');
    expect(tip().textContent).toBe('Always');
    esc();
    await settle(fixed);
    expect(tip()).not.toBeNull(); // controlled: the app closes it
    fixed.open = false;
    await settle(fixed);
    expect(tip()).toBeNull();

    const empty = await mount('<eui-tooltip open><span>y</span></eui-tooltip>');
    expect(tip()).toBeNull();
    empty.remove();
  });
});

describe('<eui-spin>', () => {
  it('on its own: the ring with role=status and the locale label; nothing while not spinning', async () => {
    const el = await mount('<eui-spin size="large"></eui-spin>');
    const root = part(el, 'spin');
    expect(root.className).toBe('inline-flex');
    const status = root.querySelector('[role="status"]');
    expect(status.getAttribute('aria-label')).toBe('Loading');
    expect(status.className).toBe('sr-only');
    // the live region gets its text a moment after it is in the page
    expect(status.textContent).toBe('');
    await tick(150);
    await settle(el);
    expect(status.textContent).toBe('Loading');
    const box = root.querySelector('[aria-hidden="true"]');
    expect(box.className).toContain('text-primary');
    const ring = part(el, 'spin-indicator');
    expect(ring.getAttribute('class')).toContain('animate-spin');
    expect(ring.getAttribute('class')).toContain('size-10');
    el.spinning = false;
    await settle(el);
    expect(part(el, 'spin')).toBeNull();
  });

  it('wraps content with a mask, tip and aria-busy; a custom indicator slot', async () => {
    const el = await mount('<eui-spin tip="Loading orders"><p>Orders</p><i slot="indicator">*</i></eui-spin>');
    const root = part(el, 'spin');
    expect(root.className).toContain('relative');
    expect(root.getAttribute('aria-busy')).toBe('true');
    const status = root.querySelector(':scope > [role="status"]');
    expect(status.getAttribute('aria-label')).toBe('Loading orders');
    expect(part(el, 'spin-mask').querySelector('[role="status"]')).toBeNull();
    expect(part(el, 'spin-mask').firstElementChild.getAttribute('aria-hidden')).toBe('true');
    expect(part(el, 'spin-tip').textContent).toBe('Loading orders');
    expect(part(el, 'spin-indicator').querySelector('i').textContent).toBe('*');
    const container = part(el, 'spin-container');
    expect(container.querySelector('p').textContent).toBe('Orders');
    expect(container.className).toContain('opacity-40');
    expect(container.hasAttribute('inert')).toBe(true); // covered content cannot be focused
    el.spinning = false;
    await settle(el);
    expect(part(el, 'spin-mask')).toBeNull();
    expect(root.getAttribute('aria-busy')).toBe('false');
    expect(container.className).not.toContain('opacity-40');
    expect(container.hasAttribute('inert')).toBe(false);
    expect(root.querySelector(':scope > [role="status"]')).toBe(status); // the region stays, empty
    expect(status.textContent).toBe('');
  });

  it('delay: shows only after the wait; fullscreen renders into <body>', async () => {
    const el = await mount('<eui-spin delay="40"></eui-spin>');
    expect(part(el, 'spin')).toBeNull();
    await tick(60);
    await settle(el);
    expect(part(el, 'spin')).not.toBeNull();

    const full = await mount('<eui-spin fullscreen tip="Saving"></eui-spin>');
    const layer = document.body.querySelector(':scope > [data-slot="spin"]');
    expect(layer.className).toContain('fixed');
    expect(layer.className).toContain('bg-black/60');
    expect(layer.querySelector('[data-slot="spin-tip"]').className).toContain('text-white');
    full.remove();
    expect(document.body.querySelector(':scope > [data-slot="spin"]')).toBeNull();
  });

  it('fullscreen: the page behind is inert while it shows; focus goes back afterwards', async () => {
    const page = document.createElement('div');
    page.innerHTML = '<button>Save</button>';
    document.body.append(page);
    const save = page.querySelector('button');
    save.focus();
    const full = await mount('<eui-spin fullscreen spinning="false"></eui-spin>');
    full.spinning = true;
    await settle(full);
    const layer = document.body.querySelector(':scope > [data-slot="spin"]');
    expect(layer.hasAttribute('inert')).toBe(false);
    expect(page.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).not.toBe(save);
    full.spinning = false;
    await settle(full);
    expect(page.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(save);
    full.remove();
    page.remove();
  });
});

describe('<eui-empty>', () => {
  it('default picture and the locale text; footer from the children', async () => {
    const el = await mount('<eui-empty><eui-button>Add vendor</eui-button></eui-empty>');
    const root = part(el, 'empty');
    expect(root.className).toContain('my-8');
    expect(part(el, 'empty-image').querySelector('span').className).toContain('size-14');
    expect(part(el, 'empty-description').textContent).toBe('No data');
    expect(part(el, 'empty-description').className).toContain('font-medium');
    expect(part(el, 'empty-footer').querySelector('eui-button')).not.toBeNull();
  });

  it('simple picture, own description, false hides; an image URL; a locale', async () => {
    const el = await mount('<eui-empty image="simple" description="No purchase requests"></eui-empty>');
    expect(part(el, 'empty').className).toContain('my-2');
    expect(part(el, 'empty-image').querySelector('span').className).toContain('size-9');
    expect(part(el, 'empty-description').textContent).toBe('No purchase requests');
    expect(part(el, 'empty-footer')).toBeNull();
    el.description = false;
    el.image = '/img/empty.png';
    await settle(el);
    expect(part(el, 'empty-description')).toBeNull();
    const img = part(el, 'empty-image').querySelector('img');
    expect(img.getAttribute('src')).toBe('/img/empty.png');
    expect(img.getAttribute('class')).toContain('h-24');
    el.image = false;
    el.description = undefined;
    el.removeAttribute('description');
    el.locale = { description: 'Belum ada data' };
    await settle(el);
    expect(part(el, 'empty-image')).toBeNull();
    expect(part(el, 'empty-description').textContent).toBe('Belum ada data');
  });
});

describe('<eui-pagination>', () => {
  const pages = (el) => [...el.querySelectorAll('[data-slot="pagination-item"]')].map((b) => b.textContent);

  it('page buttons with ellipsis, the current one marked; moves itself on click and fires change', async () => {
    const el = await mount('<eui-pagination total="200" default-current="6"></eui-pagination>');
    const nav = part(el, 'pagination');
    expect(nav.localName).toBe('nav');
    expect(nav.getAttribute('aria-label')).toBe('Pagination');
    expect(nav.className).toContain('justify-end');
    expect(pages(el)).toEqual(['1', '4', '5', '6', '7', '8', '20']);
    const current = el.querySelector('[aria-current="page"]');
    expect(current.textContent).toBe('6');
    expect(current.className).toContain('border-primary');
    expect(el.querySelectorAll('[data-slot="pagination-jump"]').length).toBe(2);
    const changes = [];
    el.addEventListener('change', (e) => changes.push(e.detail));
    part(el, 'pagination-next').click();
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('7');
    el.querySelector('[data-slot="pagination-jump"]').click();
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('2');
    expect(changes).toEqual([
      { current: 7, pageSize: 10 },
      { current: 2, pageSize: 10 },
    ]);
  });

  it('controlled: a cancelled change keeps the page; a new current moves it; prev disabled on page 1', async () => {
    const el = await mount('<eui-pagination current="1" total="50"></eui-pagination>');
    expect(part(el, 'pagination-prev').disabled).toBe(true);
    expect(part(el, 'pagination-prev').getAttribute('aria-label')).toBe('Previous page');
    el.addEventListener('change', (e) => e.preventDefault());
    el.querySelector('[data-slot="pagination-item"]:not([aria-current])').click();
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('1');
    el.setAttribute('current', '5');
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('5');
    expect(part(el, 'pagination-next').disabled).toBe(true);
  });

  it('size changer (default above 50 items), quick jumper, showTotal, inner events stay inside', async () => {
    const el = await mount('<eui-pagination total="120" show-quick-jumper></eui-pagination>');
    el.showTotal = (total, [from, to]) => `${from}-${to} of ${total}`;
    await settle(el);
    expect(part(el, 'pagination-total').textContent).toBe('1-10 of 120');
    const sizer = el.querySelector('eui-select');
    expect(sizer.getAttribute('class')).toContain('w-32');
    expect(sizer.options.map((o) => o.label)).toEqual(['10 / page', '20 / page', '50 / page', '100 / page']);
    const seen = [];
    el.addEventListener('change', (e) => seen.push(['change', e.target.localName, e.detail]));
    el.addEventListener('show-size-change', (e) => seen.push(['size', e.detail]));
    sizer.dispatchEvent(new CustomEvent('change', { detail: { value: 50 }, bubbles: true }));
    await settle(el);
    expect(seen).toEqual([
      ['size', { current: 1, pageSize: 50 }],
      ['change', 'eui-pagination', { current: 1, pageSize: 50 }],
    ]);
    expect(pages(el)).toEqual(['1', '2', '3']);
    const jumper = part(el, 'pagination-quick-jumper');
    expect(jumper.textContent).toContain('Go to');
    const input = jumper.querySelector('eui-input');
    input.dispatchEvent(new CustomEvent('input', { detail: { value: '3x' }, bubbles: true }));
    input.dispatchEvent(new CustomEvent('press-enter', { detail: { value: '3' }, bubbles: true }));
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('3');
    expect(seen.filter(([k]) => k === 'change').every(([, target]) => target === 'eui-pagination')).toBe(true);
  });

  it('simple, minimal, small, disabled, hide-on-single-page, locale; itemRender', async () => {
    const simple = await mount('<eui-pagination simple total="120" current="3"></eui-pagination>');
    expect(part(simple, 'pagination-simple').textContent).toContain('/12');
    expect(simple.querySelector('eui-select')).toBeNull();
    const minimal = await mount('<eui-pagination variant="minimal" size="small" total="120" current="3" locale=\'{"prevText":"Sebelumnya"}\'></eui-pagination>');
    expect(part(minimal, 'pagination-page-of').textContent).toBe('Page 3 of 12');
    expect(part(minimal, 'pagination-prev').textContent).toBe('Sebelumnya');
    const off = await mount('<eui-pagination disabled total="30"></eui-pagination>');
    expect(part(off, 'pagination').className).toContain('pointer-events-none');
    expect([...off.querySelectorAll('button')].every((b) => b.disabled)).toBe(true);
    const single = await mount('<eui-pagination hide-on-single-page total="5"></eui-pagination>');
    expect(part(single, 'pagination')).toBeNull();
    const custom = await mount('<eui-pagination total="30"></eui-pagination>');
    custom.itemRender = (page, type, original) => {
      if (type !== 'page') return original;
      const a = document.createElement('a');
      a.textContent = `#${page}`;
      return a;
    };
    await settle(custom);
    expect([...part(custom, 'pagination').querySelectorAll('a')].map((a) => a.textContent)).toEqual(['#1', '#2', '#3']);
  });
});

describe('<eui-pagination> accessibility', () => {
  it('reads out the new page; show-total="true" uses the locale; touch-size buttons', async () => {
    const el = await mount('<eui-pagination total="230" show-total="true"></eui-pagination>');
    expect(part(el, 'pagination-total').textContent).toBe('1–10 of 230');
    const live = el.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('Page 1 of 23');
    expect(part(el, 'pagination-item').className).toContain('pointer-coarse:h-11');
    part(el, 'pagination-next').click();
    await settle(el);
    expect(live.textContent).toBe('Page 2 of 23');
    expect(part(el, 'pagination-total').textContent).toBe('11–20 of 230');
  });

  it('a page that does not exist shows a message and stays; leaving the field does not jump', async () => {
    const el = await mount('<eui-pagination total="120" show-quick-jumper></eui-pagination>');
    const input = part(el, 'pagination-quick-jumper').querySelector('eui-input');
    input.dispatchEvent(new CustomEvent('input', { detail: { value: '99' }, bubbles: true }));
    input.dispatchEvent(new CustomEvent('change', { detail: { value: '99' }, bubbles: true }));
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('1');
    input.dispatchEvent(new CustomEvent('press-enter', { detail: { value: '99' }, bubbles: true }));
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('1');
    const alert = el.querySelector('[role="alert"]');
    expect(alert.textContent).toBe('Pages 1–12 only');
    expect(input.status).toBe('error');
    expect(input.describedby).toBe(alert.id);
    input.dispatchEvent(new CustomEvent('input', { detail: { value: '4' }, bubbles: true }));
    await settle(el);
    expect(alert.textContent).toBe('');
    input.dispatchEvent(new CustomEvent('press-enter', { detail: { value: '4' }, bubbles: true }));
    await settle(el);
    expect(el.querySelector('[aria-current="page"]').textContent).toBe('4');
  });

  it('the focus moves to the current page when the focused button is disabled or gone', async () => {
    const el = await mount('<eui-pagination total="200" default-current="19"></eui-pagination>');
    const next = part(el, 'pagination-next');
    next.focus();
    next.click();
    await settle(el);
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(el.querySelector('[aria-current="page"]'));
    expect(document.activeElement.textContent).toBe('20');
  });
});

describe('message', () => {
  it('stacks in a live region, type icon and stripe, role; closes after the duration and resolves', async () => {
    const closed = vi.fn();
    const done = message.success('Purchase order sent', 0.05, closed);
    await tick(120);
    const host = document.body.querySelector('[data-eui-message]');
    expect(host.className).toContain('top-16');
    const root = host.querySelector('[data-slot="message"]');
    expect(root.parentElement.getAttribute('aria-live')).toBe('polite');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.className).toContain('border-l-success');
    expect(root.querySelector('[data-slot="message-icon"] svg').getAttribute('class')).toContain('text-success');
    expect(root.querySelector('[data-slot="message-content"]').textContent).toBe('Purchase order sent');
    await expect(done).resolves.toBe(true);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-slot="message"]')).toBeNull();
  });

  it('error goes to the assertive region; the returned function closes; a key updates in place; text is never HTML', async () => {
    const hide = message.loading('Sending...', 0);
    message.error({ content: '<b>Failed</b>', key: 'save', duration: 0 });
    await tick(120); // the first messages wait until the live region is known
    const host = document.body.querySelector('[data-eui-message]');
    const items = () => [...host.querySelectorAll('[data-slot="message"]')];
    const text = (el) => el.querySelector('[data-slot="message-content"]').textContent;
    expect(items().length).toBe(2);
    const error = host.querySelector('[aria-live="assertive"] [data-slot="message"]');
    expect(text(error)).toBe('<b>Failed</b>');
    expect(error.querySelector('b')).toBeNull();
    message.info({ content: 'Saved', key: 'save', duration: 0 });
    expect(items().length).toBe(2);
    expect(host.querySelector('[aria-live="assertive"] [data-slot="message"]')).toBeNull();
    expect(items().map(text)).toEqual(['Sending...', 'Saved']);
    hide();
    await tick(250);
    expect(items().length).toBe(1);
  });

  it('config: top, maxCount, classNames under the message own', async () => {
    message.config({ top: 64, maxCount: 1, classNames: { content: 'font-bold' } });
    message.info('One', 0);
    message.info({ content: 'Two', duration: 0, classNames: { content: 'italic' } });
    await tick(400);
    const host = document.body.querySelector('[data-eui-message]');
    expect(host.style.top).toBe('64px');
    const shown = [...host.querySelectorAll('[data-slot="message"]')];
    expect(shown.length).toBe(1);
    expect(shown[0].querySelector('[data-slot="message-content"]').className).toContain('font-bold');
    expect(shown[0].querySelector('[data-slot="message-content"]').className).toContain('italic');
    message.config({ top: undefined, maxCount: 3, classNames: undefined });
  });
});

it('configure() presets reach the new elements', async () => {
  configure({ components: { Empty: { image: 'simple' } } });
  const el = await mount('<eui-empty></eui-empty>');
  expect(part(el, 'empty').className).toContain('my-2');
  configure({ components: { Empty: { image: 'default' } } });
});
