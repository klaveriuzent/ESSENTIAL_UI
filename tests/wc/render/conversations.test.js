// <eui-conversations>: the "more" button beside each row, delete with Undo and where focus goes, one Tab stop,
// the open row marked by more than a tint, search without matches, loading and load errors.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/conversations.js';
import '@klaveriuzent/essential-ui-wc/dropdown.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
};

async function mount(html, props = {}) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  Object.assign(el, props);
  await settle(el);
  return el;
}

const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const pickMenu = async (el, more, label) => {
  more.click();
  await settle(el);
  await new Promise((r) => setTimeout(r, 20));
  const entry = [...document.querySelectorAll('[role="menuitem"]')].find((m) => m.textContent.includes(label));
  entry.click();
  await settle(el);
};

const items = [
  { key: 'a', title: 'Rina Wati', online: true },
  { key: 'b', title: 'Warehouse' },
  { key: 'c', title: 'Budi' },
  { key: 'd', title: 'Old vendor', disabled: true },
];

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('<eui-conversations> row actions and states', () => {
  it('puts a labelled "more" button beside enabled rows and reports actions', async () => {
    const el = await mount('<eui-conversations actions=\'[{"key":"pin","label":"Pin"}]\'></eui-conversations>', { items });
    const more = parts(el, 'conversations-more');
    expect(more.map((b) => b.getAttribute('aria-label'))).toEqual(['More for Rina Wati', 'More for Warehouse', 'More for Budi']);
    expect(el.querySelector('button button')).toBeNull();
    const onAction = vi.fn();
    const onSelect = vi.fn();
    el.addEventListener('action', (e) => onAction(e.detail.key, e.detail.item.key));
    document.addEventListener('select', onSelect);
    await pickMenu(el, more[1], 'Pin');
    document.removeEventListener('select', onSelect);
    expect(onAction).toHaveBeenCalledWith('pin', 'b');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('deletes with Undo, moves focus, and fires delete when the time is up', async () => {
    const el = await mount('<eui-conversations deletable undo-duration="5000"></eui-conversations>', { items });
    const onDelete = vi.fn();
    el.addEventListener('delete', (e) => onDelete(e.detail.item.key));
    await pickMenu(el, parts(el, 'conversations-more')[0], 'Delete');
    expect(parts(el, 'conversations-title').map((t) => t.textContent)).toEqual(['Warehouse', 'Budi', 'Old vendor']);
    expect(document.activeElement.dataset.key).toBe('b');
    const undo = el.querySelector('[data-slot="conversations-undo"] button');
    expect(undo.textContent).toBe('Undo');
    undo.click();
    await settle(el);
    expect(parts(el, 'conversations-title')[0].textContent).toBe('Rina Wati');
    expect(document.activeElement.dataset.key).toBe('a');
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await pickMenu(el, parts(el, 'conversations-more')[2], 'Delete');
    expect(document.activeElement.dataset.key).toBe('b'); // the last enabled row: the one before
    vi.advanceTimersByTime(4000);
    expect(onDelete).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1500);
    expect(onDelete).toHaveBeenCalledWith('c');
  }, 15000);

  it('has one Tab stop, marks the open row with a bar and reads out the online dot', async () => {
    const el = await mount('<eui-conversations active-key="b"></eui-conversations>', { items });
    const rows = parts(el, 'conversations-item');
    expect(rows.map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(rows[1].className).toContain('before:bg-primary');
    expect(parts(el, 'conversations-title')[1].className).toContain('font-semibold');
    expect(rows[0].textContent).toContain('Online');
    rows[2].focus();
    await settle(el);
    expect(parts(el, 'conversations-item').map((r) => r.tabIndex)).toEqual([-1, -1, 0, -1]);
  });

  it('says what found nothing and clears the search; shows loading and errors', async () => {
    const el = await mount('<eui-conversations show-search></eui-conversations>', { items });
    const input = el.querySelector('input[type="search"]');
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(el);
    expect(el.querySelector('[role="status"]').textContent).toBe('0 conversations');
    const empty = parts(el, 'conversations-empty')[0];
    expect(empty.textContent).toContain('No conversations found for "zzz"');
    empty.querySelector('button').click();
    await settle(el);
    expect(document.activeElement).toBe(input);
    expect(parts(el, 'conversations-item')).toHaveLength(4);

    const list = await mount('<eui-conversations loading></eui-conversations>');
    expect(parts(list, 'conversations-loading')).toHaveLength(1);
    expect(parts(list, 'conversations-empty')).toHaveLength(0);
    list.loading = false;
    list.setAttribute('error', '');
    await settle(list);
    const onRetry = vi.fn();
    list.addEventListener('retry', onRetry);
    const alert = list.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Conversations could not be loaded');
    alert.querySelector('button').click();
    expect(onRetry).toHaveBeenCalled();
    expect(parts(list, 'conversations-empty')).toHaveLength(0);
  });

  it('the title names the list', async () => {
    const el = await mount('<eui-conversations title="Pesan"></eui-conversations>', { items });
    expect(parts(el, 'conversations-list')[0].getAttribute('aria-label')).toBe('Pesan');
  });
});
