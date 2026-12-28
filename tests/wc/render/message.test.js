// message functions (Web Components): reading time, holding on hover and focus, close button, Escape,
// F8 and actions, live regions and the type read out first.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { message } from '@klaveriuzent/essential-ui-wc/message.js';

const host = () => document.body.querySelector('[data-eui-message]');
const items = () => [...(host()?.querySelectorAll('[data-slot="message"]') ?? [])];
const key = (k, target = document.activeElement ?? document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  message.destroy();
  vi.advanceTimersByTime(300);
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('message (Web Components)', () => {
  it('stays at least 9 s without a duration; an error stays until closed', () => {
    message.success('Tersimpan');
    message.error('Gagal menyimpan');
    vi.advanceTimersByTime(150);
    expect(items()).toHaveLength(2);
    vi.advanceTimersByTime(9000);
    expect(items()).toHaveLength(2);
    vi.advanceTimersByTime(1500);
    expect(items()).toHaveLength(1);
    expect(items()[0].textContent).toContain('Gagal menyimpan');
    vi.advanceTimersByTime(60000);
    expect(items()).toHaveLength(1);
  });

  it('holds while pointed at or focused, then runs on with the time left', () => {
    message.info('Disalin', 2);
    vi.advanceTimersByTime(150);
    const el = items()[0];
    vi.advanceTimersByTime(1000);
    el.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(10000);
    expect(items()).toHaveLength(1);
    el.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(800);
    expect(items()).toHaveLength(1);
    el.querySelector('[data-slot="message-close"]').focus();
    vi.advanceTimersByTime(10000);
    expect(items()).toHaveLength(1);
    el.querySelector('[data-slot="message-close"]').blur();
    vi.advanceTimersByTime(100);
    expect(items()).toHaveLength(1);
    vi.advanceTimersByTime(400);
    expect(items()).toHaveLength(0);
  });

  it('close button named from the locale; Escape inside closes and focus goes back', () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();
    message.warning('Anggaran hampir habis');
    vi.advanceTimersByTime(150);
    const el = items()[0];
    expect(el.parentElement.getAttribute('aria-live')).toBe('polite');
    expect(el.querySelector('.sr-only').textContent).toBe('Warning: ');
    expect(el.className).toContain('border-l-[var(--fg-warning)]');
    const close = el.querySelector('[data-slot="message-close"]');
    expect(close.getAttribute('aria-label')).toBe('Close message');
    expect(el.lastElementChild).toBe(close);
    key('F8');
    expect(document.activeElement).toBe(close);
    key('Escape');
    expect(document.activeElement).toBe(before);
    vi.advanceTimersByTime(300);
    expect(items()).toHaveLength(0);
    configure({ locale: { Message: { close: 'Tutup pesan', error: 'Galat' } } });
    message.error('Gagal');
    expect(items()[0].querySelector('[data-slot="message-close"]').getAttribute('aria-label')).toBe('Tutup pesan');
    expect(items()[0].querySelector('.sr-only').textContent).toBe('Galat: ');
    configure({ locale: { Message: { close: 'Close message', error: 'Error' } } });
  });

  it('an action keeps the message, is polite, reachable with F8 and runs by keyboard', () => {
    const undo = vi.fn();
    const field = document.createElement('input');
    document.body.append(field);
    field.focus();
    message.error({ content: 'Baris dihapus', duration: 2, action: { label: 'Urungkan', onClick: undo } });
    vi.advanceTimersByTime(60000);
    expect(items()).toHaveLength(1);
    const el = items()[0];
    expect(el.parentElement.getAttribute('aria-live')).toBe('polite');
    expect(el.textContent).toContain('F8');
    key('F8', field);
    const action = el.querySelector('[data-slot="message-action"]');
    expect(document.activeElement).toBe(action);
    action.click();
    expect(undo).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);
    vi.advanceTimersByTime(300);
    expect(items()).toHaveLength(0);
  });

  it('shows 3 at most by default; a short message does not push out an error', () => {
    message.error('Galat satu');
    message.info('A', 0.5);
    message.info('B');
    message.info('C');
    vi.advanceTimersByTime(150);
    vi.advanceTimersByTime(300);
    const left = items().map((i) => i.querySelector('[data-slot="message-content"]').textContent);
    expect(left).toEqual(['Galat satu', 'B', 'C']);
  });
});
