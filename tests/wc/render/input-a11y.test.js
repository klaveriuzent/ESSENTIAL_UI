// <eui-input>, <eui-input-search>, <eui-textarea>: search button names, loading, read-only clear, count and
// status for screen readers (the same as the React Input).
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/input.js';
import '@klaveriuzent/essential-ui-wc/textarea.js';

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

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const describedText = (field) =>
  (field.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ');

function type(field, value) {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('<eui-input-search>', () => {
  it('names an icon-only enter button; a button with text is named by it', async () => {
    const el = await mount('<eui-input-search enter-button></eui-input-search>');
    expect(slot(el, 'input-search').getAttribute('aria-label')).toBe('Search');
    const el2 = await mount('<eui-input-search enter-button="Cari dokumen"></eui-input-search>');
    expect(slot(el2, 'input-search').hasAttribute('aria-label')).toBe(false);
    expect(slot(el2, 'input-search').textContent).toContain('Cari dokumen');
  });

  it('type="search" with the search key, unless a type is set', async () => {
    const el = await mount('<eui-input-search></eui-input-search>');
    const input = slot(el, 'input-input');
    expect(input.getAttribute('type')).toBe('search');
    expect(input.getAttribute('enterkeyhint')).toBe('search');
    const el2 = await mount('<eui-input-search type="text"></eui-input-search>');
    expect(slot(el2, 'input-input').getAttribute('type')).toBe('text');
  });

  it('loading: busy, "Searching…", and Enter / clicks do not search', async () => {
    const el = await mount('<eui-input-search loading value="PO-1"></eui-input-search>');
    const onSearch = vi.fn();
    el.addEventListener('search', onSearch);
    const btn = slot(el, 'input-search');
    expect(btn.getAttribute('aria-label')).toBe('Searching…');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    btn.click();
    btn.click();
    slot(el, 'input-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onSearch).not.toHaveBeenCalled();
    el.loading = false;
    await settle(el);
    expect(btn.getAttribute('aria-label')).toBe('Search');
    expect(btn.hasAttribute('aria-busy')).toBe(false);
    btn.click();
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});

describe('<eui-input>', () => {
  it('no clear button on a read-only field', async () => {
    const el = await mount('<eui-input allow-clear value="ABC" readonly></eui-input>');
    expect(slot(el, 'input-clear')).toBeNull();
    el.readOnly = false;
    await settle(el);
    expect(slot(el, 'input-clear')).not.toBeNull();
  });

  it('describes the count in words next to the app description', async () => {
    const el = await mount('<eui-input show-count maxlength="40" value="Budi" aria-describedby="hint"></eui-input>');
    const hint = document.createElement('p');
    hint.id = 'hint';
    hint.textContent = 'Nama sesuai KTP';
    document.body.append(hint);
    const input = slot(el, 'input-input');
    expect(describedText(input)).toBe('Nama sesuai KTP 4 of 40 characters');
    expect(slot(el, 'input-count').getAttribute('aria-hidden')).toBe('true');
  });

  it('announces the characters left once typing pauses near the limit', async () => {
    const el = await mount('<eui-input show-count maxlength="10" value="abc"></eui-input>');
    vi.useFakeTimers();
    const input = slot(el, 'input-input');
    const live = el.querySelector('[role="status"]');
    expect(live.textContent).toBe('');
    type(input, 'abcd');
    await el.updateComplete;
    vi.advanceTimersByTime(2000);
    expect(live.textContent).toBe('');
    type(input, 'abcdefg');
    await el.updateComplete;
    vi.advanceTimersByTime(200);
    expect(live.textContent).toBe('');
    vi.advanceTimersByTime(1000);
    expect(live.textContent).toBe('3 characters left');
  });

  it('a status of its own shows an icon and a word; a description from the app or form item hides it', async () => {
    const el = await mount('<eui-input status="error"></eui-input>');
    const input = slot(el, 'input-input');
    expect(slot(el, 'input-status')).not.toBeNull();
    expect(describedText(input)).toBe('Error');
    el.status = 'warning';
    await settle(el);
    expect(describedText(input)).toBe('Warning');
    el.describedby = 'msg';
    await settle(el);
    expect(slot(el, 'input-status')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe('msg');
  });

  it('counts an emoji once without a limit', async () => {
    const el = await mount('<eui-input show-count value="ok 👍🏽"></eui-input>');
    expect(slot(el, 'input-count').textContent).toBe('4');
  });
});

describe('<eui-textarea>', () => {
  it('count in words, status icon with room, and a live region', async () => {
    const el = await mount('<eui-textarea show-count maxlength="20" status="warning"></eui-textarea>');
    const area = slot(el, 'textarea-textarea');
    expect(describedText(area)).toBe('0 of 20 characters Warning');
    expect(slot(el, 'textarea-status')).not.toBeNull();
    expect(area.className).toContain('pr-10');
    vi.useFakeTimers();
    type(area, 'x'.repeat(18));
    await el.updateComplete;
    vi.advanceTimersByTime(1000);
    expect(el.querySelector('[role="status"]').textContent).toBe('2 characters left');
  });
});
