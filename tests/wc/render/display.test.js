// <eui-tag>, <eui-checkable-tag>, <eui-badge>, <eui-alert>.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/tag.js';
import '@klaveriuzent/essential-ui-wc/badge.js';
import '@klaveriuzent/essential-ui-wc/alert.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';
import { tagLook } from '@klaveriuzent/essential-ui-core/recipes/tag.js';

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
  vi.useRealTimers();
});

describe('<eui-tag>', () => {
  it('renders the parts with the same classes as the recipe (React draws from it too)', async () => {
    const el = await mount('<eui-tag color="success" variant="outlined" icon="check">Approved</eui-tag>');
    const root = el.querySelector('[data-slot="tag"]');
    expect(root.localName).toBe('span');
    expect(root.className).toBe(tagLook({ color: 'success', variant: 'outlined' }).className);
    expect(root.querySelector('[data-slot="tag-icon"] svg')).not.toBeNull();
    expect(root.querySelector('[data-slot="tag-label"]').textContent).toBe('Approved');
    expect(root.querySelector('[data-slot="tag-close"]')).toBeNull();
  });

  it('any CSS color: inline background with readable text; dot variant has a dot part', async () => {
    const el = await mount('<eui-tag color="#ffeb3b">Draft</eui-tag>');
    const root = el.querySelector('[data-slot="tag"]');
    expect(root.style.background).toContain('#ffeb3b');
    expect(root.style.color).toBeTruthy();
    el.variant = 'dot';
    el.color = 'success';
    await settle(el);
    const dot = el.querySelector('[data-slot="tag-dot"]');
    expect(dot.className).toContain('bg-success');
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    expect(root.style.background).toBe('');
  });

  it('mirrors the host class, shape and classNames JSON attribute', async () => {
    const el = await mount(`<eui-tag class="rounded-none" shape="round" class-names='{"label":"italic"}'>A</eui-tag>`);
    const root = el.querySelector('[data-slot="tag"]');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-full');
    expect(el.querySelector('[data-slot="tag-label"]').className).toContain('italic');
  });

  it('closable: a labelled × button; close event with detail, hides the tag', async () => {
    const el = await mount('<eui-tag closable>Office chairs</eui-tag>');
    const btn = el.querySelector('[data-slot="tag-close"]');
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-label')).toBe('Remove Office chairs');
    expect(btn.querySelector('svg')).not.toBeNull();
    const onClose = vi.fn();
    const parentClick = vi.fn();
    el.addEventListener('close', onClose);
    el.addEventListener('click', parentClick);
    btn.click();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose.mock.calls[0][0].detail.event).toBeInstanceOf(Event);
    expect(parentClick).not.toHaveBeenCalled(); // stopPropagation as in React
    expect(el.querySelector('[data-slot="tag"]')).toBeNull();
  });

  it('close is cancelable: preventDefault keeps the tag', async () => {
    const el = await mount('<eui-tag closable>Printer toner</eui-tag>');
    el.addEventListener('close', (e) => e.preventDefault());
    el.querySelector('[data-slot="tag-close"]').click();
    await settle(el);
    expect(el.querySelector('[data-slot="tag"]')).not.toBeNull();
  });

  it('close-icon by name or slot, locale for the label', async () => {
    const el = await mount(`<eui-tag close-icon="trash" locale='{"close":"Tutup"}'>A</eui-tag>`);
    const btn = el.querySelector('[data-slot="tag-close"]');
    expect(btn.getAttribute('aria-label')).toBe('Tutup A');
    const el2 = await mount('<eui-tag><i slot="close-icon" data-test="mine"></i>B</eui-tag>');
    const btn2 = el2.querySelector('[data-slot="tag-close"]');
    expect(btn2.querySelector('[data-test="mine"]')).not.toBeNull();
    expect(btn2.querySelector('svg')).toBeNull();
  });

  it('slot="icon" and framework insertBefore with a slotted anchor', async () => {
    const el = await mount('<eui-tag><svg slot="icon" data-test="i"></svg>A<!--anchor--></eui-tag>');
    expect(el.querySelector('[data-slot="tag-icon"] [data-test="i"]')).not.toBeNull();
    const label = el.querySelector('[data-slot="tag-label"]');
    const anchor = [...label.childNodes].find((n) => n.nodeType === 8);
    el.insertBefore(document.createTextNode('B'), anchor);
    await settle(el);
    expect(label.textContent).toBe('AB');
    // content rendered later into an empty tag makes the label part appear
    const empty = await mount('<eui-tag color="blue"></eui-tag>');
    expect(empty.querySelector('[data-slot="tag-label"]')).toBeNull();
    const text = document.createTextNode('Later');
    empty.appendChild(text);
    await settle(empty);
    expect(empty.querySelector('[data-slot="tag-label"]').textContent).toBe('Later');
    empty.removeChild(text);
    await settle(empty);
    expect(empty.querySelector('[data-slot="tag-label"]')).toBeNull();
  });

  it('presets from configure() and <eui-config-provider>', async () => {
    configure({ components: { Tag: { shape: 'round' } } });
    const a = await mount('<eui-tag>A</eui-tag>');
    expect(a.querySelector('[data-slot="tag"]').className).toContain('rounded-full');
    configure({ components: { Tag: { shape: 'default' } } });
    const p = await mount(`<eui-config-provider components='{"Tag":{"color":"error"}}'><eui-tag>B</eui-tag></eui-config-provider>`);
    const b = p.querySelector('eui-tag');
    await settle(b);
    expect(b.querySelector('[data-slot="tag"]').className).toContain('bg-danger/10');
  });
});

describe('<eui-checkable-tag>', () => {
  it('role checkbox, aria-checked, focusable; toggles on click and keys with a change event', async () => {
    const el = await mount('<eui-checkable-tag icon="star">Printer toner</eui-checkable-tag>');
    const root = el.querySelector('[data-slot="tag-checkable"]');
    expect(root.getAttribute('role')).toBe('checkbox');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(root.firstChild.getAttribute('data-slot')).toBe('tag-checkable-icon');
    expect(root.textContent).toBe('Printer toner');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    root.click();
    await settle(el);
    expect(onChange.mock.calls[0][0].detail).toEqual({ checked: true });
    expect(root.getAttribute('aria-checked')).toBe('true');
    expect(root.className).toContain('bg-primary');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    await settle(el);
    expect(el.checked).toBe(false);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle(el);
    expect(el.checked).toBe(true);
  });

  it('a canceled change keeps the value (controlled use)', async () => {
    const el = await mount('<eui-checkable-tag checked>A</eui-checkable-tag>');
    el.addEventListener('change', (e) => e.preventDefault());
    el.querySelector('[data-slot="tag-checkable"]').click();
    await settle(el);
    expect(el.querySelector('[data-slot="tag-checkable"]').getAttribute('aria-checked')).toBe('true');
  });

  it('uses its own preset key Tag.CheckableTag', async () => {
    configure({ components: { 'Tag.CheckableTag': { shape: 'round' } } });
    const el = await mount('<eui-checkable-tag>A</eui-checkable-tag>');
    expect(el.querySelector('[data-slot="tag-checkable"]').className).toContain('rounded-full');
    configure({ components: { 'Tag.CheckableTag': { shape: 'default' } } });
  });
});

describe('<eui-badge>', () => {
  it('standalone count; overflow; hidden when 0 unless show-zero', async () => {
    const el = await mount('<eui-badge count="120"></eui-badge>');
    const root = el.querySelector('[data-slot="badge"]');
    expect(root.className).toBe('inline-flex');
    const count = root.querySelector('[data-slot="badge-count"]');
    expect(count.textContent).toBe('99+');
    expect(count.getAttribute('title')).toBe('120');
    expect(count.className).toContain('bg-danger');
    el.count = 0;
    await settle(el);
    expect(el.querySelector('[data-slot="badge"]')).toBeNull();
    el.showZero = true;
    await settle(el);
    expect(el.querySelector('[data-slot="badge-count"]').textContent).toBe('0');
  });

  it('wraps content: corner holder after the content, ring on the count; text counts stay text', async () => {
    const el = await mount('<eui-badge count="New" overflow-count="5"><span id="c">Approvals</span></eui-badge>');
    const root = el.querySelector('[data-slot="badge"]');
    expect(root.className).toContain('relative');
    expect(root.firstElementChild.id).toBe('c');
    const holder = root.lastElementChild;
    expect(holder.getAttribute('data-slot')).toBe('badge-indicator');
    expect(holder.querySelector('[data-slot="badge-count"]').textContent).toBe('New');
    expect(holder.querySelector('[data-slot="badge-count"]').className).toContain('ring-2');
    // framework appends more content: the holder stays last
    el.appendChild(document.createTextNode('!'));
    await settle(el);
    expect(root.lastElementChild).toBe(holder);
    expect(root.lastChild).toBe(holder);
  });

  it('dot with a CSS color and title taken off the host; slot="count"', async () => {
    const el = await mount('<eui-badge dot color="#52c41a" title="Online"><span>A</span></eui-badge>');
    const dot = el.querySelector('[data-slot="badge-dot"]');
    expect(dot.style.background).toBeTruthy();
    expect(dot.getAttribute('title')).toBe('Online');
    expect(el.hasAttribute('title')).toBe(false);
    const el2 = await mount('<eui-badge><b slot="count">7</b></eui-badge>');
    const count = el2.querySelector('[data-slot="badge-count"]');
    expect(count.querySelector('b').textContent).toBe('7');
    expect(count.hasAttribute('title')).toBe(false);
  });

  it('presets and classNames', async () => {
    configure({ components: { Badge: { color: 'success' } } });
    const el = await mount(`<eui-badge count="3" class-names='{"count":"font-bold"}'></eui-badge>`);
    const count = el.querySelector('[data-slot="badge-count"]');
    expect(count.className).toContain('bg-success');
    expect(count.className).toContain('font-bold');
    configure({ components: { Badge: { color: 'danger' } } });
  });
});

describe('<eui-alert>', () => {
  it('message and description attributes; role status; accent stripe; icon and hidden type prefix by default', async () => {
    const el = await mount('<eui-alert type="success" message="Saved" description="Order sent to PT Alfa Jaya"></eui-alert>');
    const root = el.querySelector('[data-slot="alert"]');
    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toContain('grid-rows-[1fr]');
    const box = el.querySelector('[data-slot="alert-box"]');
    expect(box.parentElement.className).not.toContain('overflow-hidden');
    expect(box.className).toContain('border-l-4');
    expect(box.style.borderLeftColor).toBe('var(--color-success)');
    expect(el.querySelector('[data-slot="alert-message"]').textContent).toBe('Saved');
    expect(el.querySelector('[data-slot="alert-message"]').className).toContain('font-medium');
    expect(el.querySelector('[data-slot="alert-description"]').textContent).toBe('Order sent to PT Alfa Jaya');
    expect(el.querySelector('[data-slot="alert-icon"] svg')).not.toBeNull();
    expect(el.querySelector('[data-slot="alert-content"] .sr-only').textContent).toBe('Success: ');
    expect(el.querySelector('[data-slot="alert-close"]')).toBeNull();
    const off = await mount('<eui-alert show-icon="false" message="A"></eui-alert>');
    expect(off.querySelector('[data-slot="alert-icon"]')).toBeNull();
  });

  it('role: alert for errors, role attribute moves off the host, role="" sets none', async () => {
    const err = await mount('<eui-alert type="error" message="Failed"></eui-alert>');
    expect(err.querySelector('[data-slot="alert"]').getAttribute('role')).toBe('alert');
    const own = await mount('<eui-alert type="error" role="status" message="A"></eui-alert>');
    expect(own.hasAttribute('role')).toBe(false);
    expect(own.querySelector('[data-slot="alert"]').getAttribute('role')).toBe('status');
    const none = await mount('<eui-alert role="" message="A"></eui-alert>');
    expect(none.querySelector('[data-slot="alert"]').hasAttribute('role')).toBe(false);
  });

  it('close button: 24 px with a wider hit area, named and described by the message; focus moves on after closing', async () => {
    const rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ width: 1, height: 1 }]);
    try {
      const wrap = document.createElement('div');
      wrap.innerHTML = '<eui-alert message="Saved" closable></eui-alert><button id="next">Next</button>';
      document.body.append(wrap);
      const el = wrap.firstElementChild;
      await settle(el);
      const btn = el.querySelector('[data-slot="alert-close"]');
      expect(btn.className).toContain('size-6');
      expect(btn.className).toContain('before:-inset-2.5');
      expect(btn.getAttribute('aria-label')).toBe('Close message');
      expect(document.getElementById(btn.getAttribute('aria-describedby')).textContent).toBe('Saved');
      btn.focus();
      btn.click();
      expect(document.activeElement.id).toBe('next');
      const el2 = await mount('<eui-alert message="B" closable return-focus="false"></eui-alert>');
      const btn2 = el2.querySelector('[data-slot="alert-close"]');
      btn2.focus();
      btn2.click();
      expect(document.activeElement).toBe(btn2);
    } finally {
      rects.mockRestore();
    }
  });

  it('banner: warning, soft, icon shown; title as message is taken off the host', async () => {
    const el = await mount('<eui-alert banner title="Budget almost used up"></eui-alert>');
    const box = el.querySelector('[data-slot="alert-box"]');
    expect(box.className).toContain('bg-warning/15');
    expect(box.className).toContain('border-0');
    expect(el.querySelector('[data-slot="alert-icon"] svg')).not.toBeNull();
    expect(el.querySelector('[data-slot="alert-message"]').textContent).toBe('Budget almost used up');
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('slots: message, plain children, description, action, icon; slotted text wins over attributes', async () => {
    const el = await mount(`<eui-alert show-icon message="ignored">
      <b slot="message">Heads up</b>
      <span slot="description">Office chairs: 92% of budget</span>
      <button slot="action">Details</button>
      <i slot="icon" data-test="icon"></i>
    </eui-alert>`);
    expect(el.querySelector('[data-slot="alert-message"]').textContent.trim()).toBe('Heads up');
    expect(el.querySelector('[data-slot="alert-description"]').textContent).toBe('Office chairs: 92% of budget');
    expect(el.querySelector('[data-slot="alert-action"] button')).not.toBeNull();
    const icon = el.querySelector('[data-slot="alert-icon"]');
    expect(icon.querySelector('[data-test="icon"]')).not.toBeNull();
    expect(icon.querySelector('svg')).toBeNull();
    const el2 = await mount('<eui-alert>Plain text<!--anchor--></eui-alert>');
    const msg = el2.querySelector('[data-slot="alert-message"]');
    expect(msg.textContent).toBe('Plain text');
    el2.insertBefore(document.createTextNode(' more'), [...msg.childNodes].find((n) => n.nodeType === 8));
    await settle(el2);
    expect(msg.textContent).toBe('Plain text more');
  });

  it('closable: close event, shrink animation, then after-close and removal', async () => {
    vi.useFakeTimers();
    const el = document.createElement('eui-alert');
    el.setAttribute('message', 'A');
    el.setAttribute('closable', '');
    document.body.append(el);
    await el.updateComplete;
    const onClose = vi.fn();
    const after = vi.fn();
    el.addEventListener('close', onClose);
    el.addEventListener('after-close', after);
    const btn = el.querySelector('[data-slot="alert-close"]');
    expect(btn.getAttribute('aria-label')).toBe('Close message');
    btn.click();
    await el.updateComplete;
    expect(onClose.mock.calls[0][0].detail.event).toBeInstanceOf(Event);
    expect(el.querySelector('[data-slot="alert"]').className).toContain('grid-rows-[0fr]');
    expect(after).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(after).toHaveBeenCalledTimes(1);
    expect(el.querySelector('[data-slot="alert"]')).toBeNull();
  });

  it('close is cancelable; close-icon="false" hides the button', async () => {
    const el = await mount('<eui-alert message="A" closable></eui-alert>');
    el.addEventListener('close', (e) => e.preventDefault());
    el.querySelector('[data-slot="alert-close"]').click();
    await settle(el);
    expect(el.querySelector('[data-slot="alert"]').className).toContain('grid-rows-[1fr]');
    const el2 = await mount('<eui-alert message="B" closable close-icon="false"></eui-alert>');
    expect(el2.querySelector('[data-slot="alert-close"]')).toBeNull();
  });

  it('variant solid, built-in icon name, presets via provider', async () => {
    const p = await mount(`<eui-config-provider components='{"Alert":{"variant":"solid","type":"error"}}'><eui-alert show-icon icon="bell" message="A"></eui-alert></eui-config-provider>`);
    const el = p.querySelector('eui-alert');
    await settle(el);
    expect(el.querySelector('[data-slot="alert-box"]').className).toContain('bg-danger');
    expect(el.querySelector('[data-slot="alert-icon"] svg')).not.toBeNull();
    expect(el.querySelector('[data-slot="alert-icon"]').className).not.toContain('text-danger');
  });

  it('host class is mirrored onto the root', async () => {
    const el = await mount('<eui-alert class="mb-4" message="A"></eui-alert>');
    expect(el.querySelector('[data-slot="alert"]').className).toContain('mb-4');
  });
});

describe('<eui-tag> and <eui-badge> for screen readers and keyboards', () => {
  it('after closing a tag, focus goes to the next tag, then the previous one, then the box', async () => {
    const box = document.createElement('div');
    box.innerHTML = '<eui-tag closable>A</eui-tag><eui-tag closable>B</eui-tag><eui-tag closable>C</eui-tag>';
    document.body.append(box);
    const [a, b, c] = box.querySelectorAll('eui-tag');
    for (const el of [a, b, c]) await settle(el);
    const btn = (el) => el.querySelector('[data-slot="tag-close"]');
    expect(btn(b).getAttribute('aria-label')).toBe('Remove B');
    btn(b).focus();
    btn(b).click();
    expect(document.activeElement).toBe(btn(c));
    btn(c).click();
    expect(document.activeElement).toBe(btn(a));
    btn(a).click();
    expect(document.activeElement).toBe(box);
    expect(box.getAttribute('tabindex')).toBe('-1');
  });

  it('the count is read as words that describe the one wrapped element; the bare number is hidden', async () => {
    const el = await mount('<eui-badge count="5"><button type="button">Notifikasi</button></eui-badge>');
    const sr = el.querySelector('.sr-only');
    expect(sr.textContent).toBe('5 new');
    expect(el.querySelector('button').getAttribute('aria-describedby')).toBe(sr.id);
    expect(el.querySelector('[data-slot="badge-count"]').getAttribute('aria-hidden')).toBe('true');
    el.label = '5 belum dibaca';
    await settle(el);
    expect(sr.textContent).toBe('5 belum dibaca');
    el.count = 0;
    await settle(el);
    expect(el.querySelector('button').hasAttribute('aria-describedby')).toBe(false);
    const dot = await mount('<eui-badge dot><span>A</span></eui-badge>');
    expect(dot.querySelector('.sr-only').textContent).toBe('New items');
    expect(dot.querySelector('[data-slot="badge-dot"]').getAttribute('aria-hidden')).toBe('true');
  });
});
