// <eui-chat>: the same failed-send line, load-more Retry, placeholder bubbles, streaming and Stop, file
// checks, visible Reply, outlined failed bubble and focus after Retry as the React Chat; rows that change
// are updated in place, so the log does not read them again.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/chat.js';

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
const enter = (el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
const type = (ta, value) => {
  ta.value = value;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
};

const t = new Date(2026, 11, 9, 10, 0).getTime();
const messages = [
  { key: 1, author: 'Rina', content: 'Hello', time: t },
  { key: 2, author: 'Me', content: 'Thanks', time: t + 6e4, status: 'read' },
  { key: 3, author: 'Me', content: 'Oops', time: t + 2 * 6e4, status: 'failed' },
];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-chat> states', () => {
  it('shows "Message not sent" when waitUntil rejects, keeps the text, clears on success', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages });
    let fail = true;
    el.addEventListener('send', (e) => e.detail.waitUntil(fail ? Promise.reject(new Error('offline')) : Promise.resolve()));
    const ta = el.querySelector('textarea');
    type(ta, 'hi');
    enter(ta);
    await settle(el);
    await settle(el);
    const alert = el.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Message not sent');
    expect(ta.value).toBe('hi');
    expect(ta.getAttribute('aria-describedby')).toContain(alert.id);
    fail = false;
    enter(ta);
    await settle(el);
    await settle(el);
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(ta.value).toBe('');
  });

  it('describes the composer with the Enter hint and shows Reply without hover', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages });
    const ta = el.querySelector('textarea');
    expect(document.getElementById(ta.getAttribute('aria-describedby')).textContent).toContain('Shift + Enter');
    const replies = parts(el, 'chat-actions');
    expect(replies).toHaveLength(3);
    expect(replies.every((b) => !b.className.includes('opacity-0'))).toBe(true);
  });

  it('outlines a failed bubble, moves focus after Retry, and updates a changed row in place', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages });
    const failed = parts(el, 'chat-bubble')[2];
    expect(failed.className).not.toContain('opacity-');
    expect(failed.className).toContain('ring-danger');
    const onRetry = vi.fn();
    el.addEventListener('retry', (e) => onRetry(e.detail.message.status));
    [...el.querySelectorAll('button')].find((b) => b.textContent === 'Retry').click();
    expect(onRetry).toHaveBeenCalledWith('failed');
    expect(document.activeElement).toBe(el.querySelector('textarea'));
    const row = el.querySelector('[data-key="3"]');
    el.messages = messages.map((m) => (m.key === 3 ? { ...m, status: 'sent' } : m));
    await settle(el);
    expect(el.querySelector('[data-key="3"]')).toBe(row);
    expect(row.querySelector('[title="Sent"]')).not.toBeNull();
    expect(row.textContent).not.toContain('Retry');
  });

  it('labels read and delivered with different icons', async () => {
    const el = await mount('<eui-chat current-user="Me"></eui-chat>', { messages: [...messages, { key: 4, author: 'Me', content: 'x', time: t + 3e5, status: 'delivered' }] });
    expect(el.querySelector('[title="Read"] svg').innerHTML).not.toBe(el.querySelector('[title="Delivered"] svg').innerHTML);
  });

  it('offers Retry when loading older messages fails', async () => {
    const el = await mount('<eui-chat current-user="Me" has-more></eui-chat>', { messages });
    let fail = true;
    el.addEventListener('load-more', (e) => e.detail.waitUntil(fail ? Promise.reject(new Error('x')) : Promise.resolve()));
    [...el.querySelectorAll('button')].find((b) => b.textContent.includes('Load earlier messages')).click();
    await el.updateComplete;
    expect(el.querySelector('[role="log"]').getAttribute('aria-busy')).toBe('true');
    await settle(el);
    await settle(el);
    expect(part(el, 'chat-more').textContent).toContain('Earlier messages could not be loaded.');
    fail = false;
    [...part(el, 'chat-more').querySelectorAll('button')].find((b) => b.textContent === 'Retry').click();
    await settle(el);
    await settle(el);
    expect(part(el, 'chat-more').textContent).toContain('Load earlier messages');
    await new Promise((r) => setTimeout(r, 150));
    await settle(el);
    expect(el.querySelector('[role="log"]').hasAttribute('aria-busy')).toBe(false);
  });

  it('shows placeholder bubbles while loading', async () => {
    const el = await mount('<eui-chat loading></eui-chat>', { messages: [] });
    expect(part(el, 'chat-skeleton')).not.toBeNull();
    expect(part(el, 'chat-empty')).toBeNull();
    expect(el.querySelector('[role="status"]').textContent).toBe('Loading messages…');
    el.loading = false;
    await settle(el);
    expect(part(el, 'chat-empty')).not.toBeNull();
  });

  it('keeps the log busy while a message streams; stoppable turns Send into Stop', async () => {
    const streaming = [...messages, { key: 9, author: 'Bot', content: 'Thinking', time: t + 3e5, streaming: true }];
    const el = await mount('<eui-chat current-user="Me" stoppable></eui-chat>', { messages: streaming });
    expect(el.querySelector('[role="log"]').getAttribute('aria-busy')).toBe('true');
    const onStop = vi.fn();
    el.addEventListener('stop', onStop);
    const stop = el.querySelector('button[aria-label="Stop generating"]');
    expect(stop.disabled).toBe(false);
    stop.click();
    expect(onStop).toHaveBeenCalledTimes(1);
    el.messages = messages;
    await settle(el);
    expect(el.querySelector('button[aria-label="Stop generating"]')).toBeNull();
    expect(el.querySelector('button[aria-label="Send"]')).not.toBeNull();
  });

  it('shows file size and why a file cannot be sent', async () => {
    const el = await mount('<eui-chat current-user="Me" attachment=\'{"maxSize":1024}\'></eui-chat>', { messages });
    const input = el.querySelector('input[type="file"]');
    const big = new File(['x'.repeat(4096)], 'big.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { configurable: true, get: () => [big] });
    input.dispatchEvent(new Event('change'));
    await settle(el);
    expect(el.textContent).toContain('4 KB');
    expect(el.textContent).toContain('Too large (max. 1 KB)');
    expect(el.querySelector('button[aria-label="Send"]').disabled).toBe(true);
    expect(el.querySelector('button[aria-label="Remove file: big.pdf"]').className).toContain('size-6');
  });

  it('"is typing" sits in the log but is not announced', async () => {
    const el = await mount('<eui-chat></eui-chat>', { typing: ['Rina'] });
    const typing = part(el, 'chat-typing');
    expect(typing.closest('[role="log"]')).not.toBeNull();
    expect(typing.getAttribute('aria-live')).toBe('off');
  });

  it('after a send without waitUntil the focus goes to the text box, not to the disabled Send button', async () => {
    const el = await mount('<eui-chat></eui-chat>');
    const ta = el.querySelector('textarea');
    type(ta, 'Halo');
    const send = [...el.querySelectorAll('button')].at(-1);
    send.focus();
    send.click();
    await settle(el);
    expect(ta.value).toBe('');
    expect(document.activeElement).toBe(ta);
  });
});
