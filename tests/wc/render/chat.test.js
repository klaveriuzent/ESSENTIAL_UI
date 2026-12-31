// <eui-chat> and <eui-conversations>: the same parts and behavior as the React Chat and Conversations.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/chat.js';
import '@klaveriuzent/essential-ui-wc/conversations.js';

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

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const enter = (el, init = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }));
const type = (ta, value) => {
  ta.value = value;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
};

const t = new Date(2026, 11, 9, 10, 0).getTime();
const messages = [
  { key: 1, author: 'Rina', content: 'Hello', time: t },
  { key: 2, author: 'Rina', content: 'Quote attached https://x.id/q', time: t + 6e4, attachments: [{ name: 'q.pdf', size: '1 KB', url: 'javascript:alert(1)' }] },
  { key: 3, author: 'Me', content: 'Thanks', time: t + 2 * 6e4, status: 'read', replyTo: 2 },
  { key: 4, type: 'system', content: 'Budi joined', time: t + 3 * 6e4 },
  { key: 5, author: 'Me', content: 'Oops', time: t + 4 * 6e4, status: 'failed' },
];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-chat>', () => {
  it('draws the header, rows and composer with the same parts as React; title leaves the host', async () => {
    const el = await mount('<eui-chat title="Rina" description="Online" current-user="Me" class="mt-2" class-names=\'{"bubble":"my-bubble"}\'><button slot="extra">Call</button></eui-chat>', { messages });
    expect(el.hasAttribute('title')).toBe(false);
    const root = part(el, 'chat');
    expect(root.className).toContain('mt-2');
    expect(root.style.height).toBe('480px');
    expect(part(el, 'chat-title').textContent).toBe('Rina');
    expect(part(el, 'chat-description').textContent).toBe('Online');
    expect(part(el, 'chat-extra').textContent).toBe('Call');
    const rows = parts(el, 'chat-message');
    expect(rows).toHaveLength(4);
    expect(rows[2].className).toContain('flex-row-reverse');
    expect(parts(el, 'chat-bubble').every((b) => b.classList.contains('my-bubble'))).toBe(true);
    expect(parts(el, 'chat-avatar')).toHaveLength(1);
    expect(part(el, 'chat-day')).not.toBeNull();
    expect(part(el, 'chat-system').textContent).toContain('Budi joined');
    expect(part(el, 'chat-quote').textContent).toContain('Rina');
    expect(el.querySelector('a[href="https://x.id/q"]')).not.toBeNull();
    // a script link from data never reaches the page
    expect(part(el, 'chat-attachment').getAttribute('href')).toBe('about:blank#blocked');
    expect(part(el, 'chat-editor')).not.toBeNull();
    expect(el.querySelector('[role="log"]').getAttribute('aria-label')).toBe('Rina');
  });

  it('sends with Enter (not Shift + Enter or while composing), with replyTo and file names', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages });
    const onSend = vi.fn();
    el.addEventListener('send', (e) => onSend(e.detail));
    const ta = el.querySelector('textarea');
    type(ta, 'hi');
    enter(ta, { shiftKey: true });
    enter(ta, { isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    el.querySelectorAll('[data-slot="chat-actions"]')[0].click();
    await settle(el);
    expect(part(el, 'chat-reply-preview').textContent).toContain('Replying to Rina');
    enter(ta);
    await settle(el);
    expect(onSend.mock.calls[0][0]).toMatchObject({ text: 'hi', files: [], fileNames: [], replyTo: 1 });
    expect(ta.value).toBe('');
    expect(part(el, 'chat-reply-preview').hidden).toBe(true);
  });

  it('waitUntil keeps the composer busy; a rejection keeps the text, text typed meanwhile stays', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages });
    let fail = true;
    let done;
    el.addEventListener('send', (e) => e.detail.waitUntil(fail ? Promise.reject(new Error('offline')) : new Promise((r) => (done = r))));
    const ta = el.querySelector('textarea');
    type(ta, 'one');
    enter(ta);
    await settle(el);
    await settle(el);
    expect(ta.value).toBe('one');
    fail = false;
    enter(ta);
    await settle(el);
    expect(el.querySelector('button[aria-label="Send"]').disabled).toBe(true);
    type(ta, 'one two');
    done();
    await settle(el);
    await settle(el);
    expect(ta.value).toBe('one two');
  });

  it('offers Retry, shows typing, the unread line, load more and the empty text', async () => {
    const el = await mount('<eui-chat current-user="Me" has-more unread-from="2"></eui-chat>', { messages, typing: ['Rina', 'Budi'] });
    const onRetry = vi.fn();
    const onMore = vi.fn();
    el.addEventListener('retry', (e) => onRetry(e.detail.key));
    el.addEventListener('load-more', onMore);
    [...el.querySelectorAll('button')].find((b) => b.textContent === 'Retry').click();
    expect(onRetry).toHaveBeenCalledWith(5);
    el.allowRetry = false;
    await el.updateComplete;
    expect([...el.querySelectorAll('button')].some((b) => b.textContent === 'Retry')).toBe(false);
    el.allowRetry = true;
    await el.updateComplete;
    expect(part(el, 'chat-typing').textContent).toContain('Rina and Budi are typing…');
    expect(part(el, 'chat-unread').textContent).toBe('Unread messages');
    part(el, 'chat-more').querySelector('button').click();
    expect(onMore).toHaveBeenCalled();
    el.messages = [];
    el.typing = [];
    await settle(el);
    expect(part(el, 'chat-empty').textContent).toContain('No messages yet');
  });

  it('read-only has no composer; disabled turns it off; drops a reply whose message is gone', async () => {
    const el = await mount('<eui-chat current-user="Me" read-only></eui-chat>', { messages });
    expect(part(el, 'chat-editor')).toBeNull();
    expect(part(el, 'chat-actions')).toBeNull();
    el.readOnly = false;
    el.disabled = true;
    await settle(el);
    expect(el.querySelector('textarea').disabled).toBe(true);
    el.disabled = false;
    await settle(el);
    el.querySelectorAll('[data-slot="chat-actions"]')[0].click();
    await settle(el);
    el.messages = messages.slice(1);
    await settle(el);
    expect(part(el, 'chat-reply-preview').hidden).toBe(true);
  });

  it('takes texts from locale', async () => {
    const el = await mount('<eui-chat current-user="Me" locale=\'{"placeholder":"Tulis pesan…","send":"Kirim"}\'></eui-chat>', { messages });
    expect(el.querySelector('textarea').placeholder).toBe('Tulis pesan…');
    expect(el.querySelector('button[aria-label="Kirim"]')).not.toBeNull();
  });
});

describe('<eui-conversations>', () => {
  const items = [
    { key: 'a', title: 'Rina Wati', description: 'Quotation attached', unread: 3, online: true },
    { key: 'b', title: 'Warehouse', description: 'Stock count done', unread: 120, muted: true },
    { key: 'c', title: 'PR-2026-0012', description: 'Budget code ok', pinned: true },
    { key: 'd', title: 'Old vendor', disabled: true },
  ];

  it('lists pinned first with counters, takes parts', async () => {
    const el = await mount('<eui-conversations title="Chats" class-names=\'{"item":"my-row"}\'></eui-conversations>', { items });
    expect(el.hasAttribute('title')).toBe(false);
    expect(part(el, 'conversations-header').textContent).toContain('Chats');
    expect(parts(el, 'conversations-title').map((x) => x.textContent)).toEqual(['PR-2026-0012', 'Rina Wati', 'Warehouse', 'Old vendor']);
    const rows = parts(el, 'conversations-item');
    expect(rows.every((r) => r.classList.contains('my-row'))).toBe(true);
    const counts = parts(el, 'conversations-count');
    expect(counts.map((c) => c.firstChild.textContent)).toEqual(['3', '99+']);
    expect(counts[0].textContent).toContain('3 unread messages');
    expect(rows[3].disabled).toBe(true);
  });

  it('picks (uncontrolled and controlled), keeps focus on the row, moves with arrows', async () => {
    const el = await mount('<eui-conversations default-active-key="c"></eui-conversations>', { items });
    const onChange = vi.fn();
    el.addEventListener('change', (e) => onChange(e.detail.activeKey));
    let rows = parts(el, 'conversations-item');
    expect(rows[0].getAttribute('aria-current')).toBe('true');
    rows[1].focus();
    rows[1].click();
    await settle(el);
    expect(onChange).toHaveBeenCalledWith('a');
    rows = parts(el, 'conversations-item');
    expect(rows[1].getAttribute('aria-current')).toBe('true');
    expect(document.activeElement).toBe(rows[1]);
    rows[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(rows[2]);
    rows[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(rows[0]); // the disabled row is skipped
    el.activeKey = 'b';
    await settle(el);
    rows[1].click();
    await settle(el);
    expect(parts(el, 'conversations-item')[2].getAttribute('aria-current')).toBe('true');
  });

  it('searches title and description', async () => {
    const el = await mount('<eui-conversations show-search></eui-conversations>', { items });
    const onSearch = vi.fn();
    el.addEventListener('search', (e) => onSearch(e.detail.value));
    const input = el.querySelector('input[type="search"]');
    input.value = 'stock';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(el);
    expect(onSearch).toHaveBeenCalledWith('stock');
    expect(parts(el, 'conversations-item')).toHaveLength(1);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(el);
    expect(part(el, 'conversations-empty').textContent).toContain('No conversations found');
  });
});
