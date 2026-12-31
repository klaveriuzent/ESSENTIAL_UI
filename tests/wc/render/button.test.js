// <eui-button> and the base element behaviour (content slots, host class mirroring, presets).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/button.js';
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

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-button>', () => {
  it('renders a native button with the label slotted in and the same look as React', async () => {
    const el = await mount('<eui-button type="primary">Save</eui-button>');
    const btn = el.querySelector('button');
    expect(btn.getAttribute('data-slot')).toBe('button');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.className).toContain('bg-primary');
    expect(btn.querySelector('[data-slot="button-label"]').textContent).toBe('Save');
    expect(el.hasAttribute('data-eui-host')).toBe(true);
  });

  it('mirrors the host class onto the root part, and a later class change too', async () => {
    const el = await mount('<eui-button class="w-full rounded-none">Go</eui-button>');
    const btn = el.querySelector('button');
    expect(btn.className).toContain('w-full');
    expect(btn.className).toContain('rounded-none');
    expect(btn.className).not.toContain('rounded-md');
    el.classList.add('mt-2');
    await settle(el);
    expect(btn.className).toContain('mt-2');
  });

  it('attributes and properties: booleans, size, href, html-type, title taken off the host', async () => {
    const el = await mount('<eui-button danger size="small" html-type="submit" title="Hint" disabled>Delete</eui-button>');
    const btn = el.querySelector('button');
    expect(btn.className).toContain('text-danger');
    expect(btn.className).toContain('h-6');
    expect(btn.type).toBe('submit');
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('title')).toBe('Hint');
    expect(el.hasAttribute('title')).toBe(false);
    el.disabled = false;
    el.href = '/orders';
    await settle(el);
    expect(el.querySelector('button')).toBeNull();
    const a = el.querySelector('a');
    expect(a.getAttribute('href')).toBe('/orders');
    expect(a.textContent).toBe('Delete');
  });

  it('href from data cannot run script; target=_blank gets rel noopener noreferrer', async () => {
    const el = await mount('<eui-button href="javascript:alert(1)">Site</eui-button>');
    expect(el.querySelector('a').getAttribute('href')).toBe('about:blank#blocked');
    el.href = ' java\tscript:alert(1)';
    await settle(el);
    expect(el.querySelector('a').getAttribute('href')).toBe('about:blank#blocked');
    el.href = 'https://example.com';
    el.target = '_blank';
    await settle(el);
    const a = el.querySelector('a');
    expect(a.getAttribute('href')).toBe('https://example.com');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('"false" as a boolean attribute value is false (frameworks that write booleans as text)', async () => {
    const el = await mount('<eui-button danger="false">A</eui-button>');
    expect(el.querySelector('button').className).not.toContain('text-danger');
  });

  it('built-in icon by name, icon-only becomes square; slot="icon" content works too', async () => {
    const el = await mount('<eui-button icon="plus" aria-label="Add"></eui-button>');
    const btn = el.querySelector('button');
    expect(btn.querySelector('[data-slot="button-icon"] svg')).not.toBeNull();
    expect(btn.className).toContain('w-8');
    expect(btn.getAttribute('aria-label')).toBe('Add');
    const el2 = await mount('<eui-button><svg slot="icon" data-test="mine"></svg>Edit</eui-button>');
    expect(el2.querySelector('[data-slot="button-icon"] [data-test="mine"]')).not.toBeNull();
    expect(el2.querySelector('[data-slot="button-label"]').textContent).toBe('Edit');
  });

  it('loading: spinner, aria-busy, and clicks do not reach the app or submit the form', async () => {
    const form = document.createElement('form');
    const submit = vi.fn((e) => e.preventDefault());
    form.addEventListener('submit', submit);
    form.innerHTML = '<eui-button html-type="submit" loading>Save</eui-button>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const btn = el.querySelector('button');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.querySelector('[data-slot="button-spinner"]')).not.toBeNull();
    btn.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    el.loading = false;
    await settle(el);
    btn.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('classNames / styles per part, from a property or a JSON attribute', async () => {
    const el = await mount(`<eui-button icon="plus" class-names='{"icon":"text-danger"}'>New</eui-button>`);
    expect(el.querySelector('[data-slot="button-icon"]').className).toContain('text-danger');
    el.styles = { label: { letterSpacing: '1px' } };
    await settle(el);
    expect(el.querySelector('[data-slot="button-label"]').style.letterSpacing).toBe('1px');
  });

  it('presets from configure() sit under the element props', async () => {
    configure({ components: { Button: { shape: 'round', size: 'large' } } });
    const a = await mount('<eui-button>A</eui-button>');
    const b = await mount('<eui-button size="small">B</eui-button>');
    expect(a.querySelector('button').className).toContain('rounded-full');
    expect(a.querySelector('button').className).toContain('h-10');
    expect(b.querySelector('button').className).toContain('h-6');
    configure({ components: { Button: { shape: 'default', size: 'middle' } } });
  });

  it('<eui-config-provider> presets apply inside it only, inner providers win', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider components='{"Button":{"type":"primary"}}'>
      <eui-button>In</eui-button>
      <eui-config-provider components='{"Button":{"danger":true}}'><eui-button>Deep</eui-button></eui-config-provider>
    </eui-config-provider><eui-button>Out</eui-button>`;
    document.body.append(wrap);
    const [inner, deep, out] = wrap.querySelectorAll('eui-button');
    await settle(inner);
    await settle(deep);
    await settle(out);
    expect(inner.querySelector('button').className).toContain('bg-primary');
    expect(deep.querySelector('button').className).toContain('bg-danger');
    expect(out.querySelector('button').className).not.toContain('bg-primary');
  });

  it('hold: only a complete hold lets the click through; settings, text and events', async () => {
    const el = await mount('<eui-button hold="80">Tahan</eui-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const btn = el.querySelector('button');
    const fill = el.querySelector('[data-slot="button-hold"]');
    expect(fill).not.toBeNull();
    expect(fill.style.clipPath).toBe('inset(0 100% 0 0)');
    expect(btn.className).toContain('overflow-hidden');
    btn.click();
    expect(onClick).not.toHaveBeenCalled();
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    expect(onClick).not.toHaveBeenCalled();
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    expect(onClick).toHaveBeenCalledTimes(1);
    btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));

    // settings as JSON: color, direction, text while held; events
    const events = [];
    for (const name of ['hold-start', 'hold-cancel']) el.addEventListener(name, (e) => events.push([name, e.detail]));
    el.setAttribute('hold', JSON.stringify({ duration: 400, direction: 'center', color: 'red', holdingText: 'Tahan {percent}%', vibrate: false }));
    await settle(el);
    expect(fill.style.background).toBe('red');
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    await settle(el);
    expect(btn.textContent).toMatch(/^Tahan \d+%$/);
    expect(fill.style.clipPath).toMatch(/^circle\(/);
    btn.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
    await settle(el);
    expect(btn.textContent).toBe('Tahan');
    expect(events.map((e) => e[0])).toEqual(['hold-start', 'hold-cancel']);
    expect(typeof events[1][1].percent).toBe('number');

    el.removeAttribute('hold');
    await settle(el);
    expect(el.querySelector('[data-slot="button-hold"]')).toBeNull();
    btn.click();
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe('<eui-button> for keyboard and screen reader users', () => {
  const described = (btn) =>
    (btn.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent)
      .join(' | ');
  const announcer = () => document.querySelector('[data-eui-announcer]');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  it('focus ring at full strength with a gap; a block label wraps', async () => {
    const el = await mount('<eui-button block>Simpan</eui-button>');
    const btn = el.querySelector('button');
    expect(btn.className).toContain('focus-visible:ring-primary ');
    expect(btn.className).toContain('focus-visible:ring-offset-2');
    expect(btn.className).toContain('whitespace-normal');
  });

  it('disabled-reason: focusable, aria-disabled, the reason read; clicks and submit blocked', async () => {
    const form = document.createElement('form');
    const submit = vi.fn((e) => e.preventDefault());
    form.addEventListener('submit', submit);
    form.innerHTML = '<eui-button html-type="submit" disabled disabled-reason="Lengkapi data vendor dulu">Kirim</eui-button>';
    document.body.append(form);
    const el = form.firstElementChild;
    await settle(el);
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const btn = el.querySelector('button');
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(btn.hasAttribute('title')).toBe(false);
    const bubble = () => document.querySelector('[data-slot="button-reason"]');
    btn.dispatchEvent(new Event('pointerenter'));
    expect(bubble().textContent).toBe('Lengkapi data vendor dulu');
    btn.dispatchEvent(new Event('pointerleave'));
    expect(bubble()).toBeNull();
    btn.dispatchEvent(new Event('pointerenter'));
    expect(described(btn)).toBe('Lengkapi data vendor dulu');
    btn.click();
    expect(onClick).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    // without a reason it is a plain disabled button again, and the hidden text goes
    el.removeAttribute('disabled-reason');
    await settle(el);
    expect(btn.disabled).toBe(true);
    expect(btn.hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('[data-eui-description]')).toBeNull();
    expect(bubble()).toBeNull();
  });

  it('hold: a hint, and two clicks without a press go through (screen readers)', async () => {
    const el = await mount('<eui-button hold="80">Tahan</eui-button>');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    const btn = el.querySelector('button');
    expect(described(btn)).toContain('Press and hold');
    expect(btn.textContent).toBe('Tahan');
    btn.click();
    expect(onClick).not.toHaveBeenCalled();
    await wait(150);
    expect(announcer().textContent).toBe('Activate again to confirm');
    btn.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    // a click right after a short pointer press never counts
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    btn.click();
    btn.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    btn.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    el.remove();
    expect(document.querySelector('[data-eui-description]')).toBeNull();
  });

  it('announces loading that starts while the button has focus', async () => {
    const el = await mount('<eui-button locale=\'{"loading":"Memuat"}\'>Simpan</eui-button>');
    const btn = el.querySelector('button');
    btn.focus();
    el.loading = true;
    await settle(el);
    await wait(150);
    expect(announcer().textContent).toBe('Memuat');
  });
});

describe('content slots (frameworks rendering into the element)', () => {
  it('appendChild / insertBefore with an anchor that was slotted (Angular, Vue)', async () => {
    const el = await mount('<eui-button>A<!--anchor--></eui-button>');
    const label = el.querySelector('[data-slot="button-label"]');
    const anchor = [...label.childNodes].find((n) => n.nodeType === 8);
    const b = document.createElement('b');
    b.textContent = 'B';
    el.insertBefore(b, anchor); // the framework still thinks the anchor is a child of the host
    el.appendChild(document.createTextNode('C'));
    await settle(el);
    expect(label.textContent).toBe('ABC');
    el.removeChild(b);
    await settle(el);
    expect(label.textContent).toBe('AC');
  });

  it('textContent on the host replaces the label, not the button (Vue setElementText)', async () => {
    const el = await mount('<eui-button icon="plus">Old</eui-button>');
    el.textContent = 'New';
    await settle(el);
    expect(el.querySelector('[data-slot="button-label"]').textContent).toBe('New');
    expect(el.querySelector('[data-slot="button-icon"] svg')).not.toBeNull();
  });

  it('changes made through the slotted nodes themselves (Svelte anchors, node.remove())', async () => {
    const el = await mount('<eui-button icon="plus"><span id="a">A</span></eui-button>');
    const a = el.querySelector('#a');
    const c = document.createElement('span');
    c.textContent = 'C';
    a.after(c);
    await settle(el);
    expect(el.querySelector('[data-slot="button-label"]').textContent).toBe('AC');
    a.remove();
    c.remove();
    await settle(el);
    expect(el.querySelector('[data-slot="button-label"]')).toBeNull(); // no label left: icon-only
  });

  it('children appended before the element is connected are slotted on connect', async () => {
    const el = document.createElement('eui-button');
    el.append('Later');
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('[data-slot="button-label"]').textContent).toBe('Later');
  });
});

describe('properties set before the element is defined', () => {
  it('are picked up when the element upgrades', async () => {
    const el = document.createElement('eui-late-button');
    el.loading = true; // own property, the class does not exist yet
    el.append('Later');
    document.body.append(el);
    const { EuiButton } = await import('@klaveriuzent/essential-ui-wc/button.js');
    class LateButton extends EuiButton {}
    LateButton.define('eui-late-button');
    await settle(el);
    expect(Object.prototype.hasOwnProperty.call(el, 'loading')).toBe(false);
    expect(el.querySelector('button').getAttribute('aria-busy')).toBe('true');
  });
});
