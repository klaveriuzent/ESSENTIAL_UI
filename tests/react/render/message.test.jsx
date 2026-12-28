// message: reading time, holding on hover and focus, close button, Escape, F8 and actions, live regions
// and the type read out first.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import message from '@/components/Message/Message.tsx';

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const host = () => document.body.querySelector('[data-eui-message]');
const items = () => [...(host()?.querySelectorAll('[data-slot="message"]') ?? [])];
const show = (fn) => {
  act(fn);
  wait(150); // the first messages wait until the live regions exist
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => message.destroy());
  wait(300);
  message.config({ locale: undefined, duration: undefined });
  vi.useRealTimers();
});

describe('message', () => {
  it('stays at least 9 s without a duration; an error stays until closed', () => {
    show(() => {
      message.success('Tersimpan');
      message.error('Gagal menyimpan');
    });
    expect(items()).toHaveLength(2);
    wait(9000);
    expect(items()).toHaveLength(2);
    wait(1500);
    wait(300);
    expect(items()).toHaveLength(1);
    expect(items()[0].textContent).toContain('Gagal menyimpan');
    wait(60000);
    expect(items()).toHaveLength(1);
  });

  it('holds while pointed at or focused, then runs on with the time left', () => {
    show(() => message.info('Disalin', 2));
    const el = items()[0];
    wait(1000);
    fireEvent.mouseEnter(el);
    wait(10000);
    expect(items()).toHaveLength(1);
    fireEvent.mouseLeave(el);
    wait(800);
    expect(items()).toHaveLength(1);
    act(() => el.querySelector('[data-slot="message-close"]').focus());
    wait(10000);
    expect(items()).toHaveLength(1);
    act(() => el.querySelector('[data-slot="message-close"]').blur());
    wait(100);
    expect(items()).toHaveLength(1);
    wait(400);
    expect(items()).toHaveLength(0);
  });

  it('errors go to the assertive region, warnings to the polite one; type read first; no role on the item', () => {
    show(() => {
      message.error('Gagal');
      message.warning('Anggaran hampir habis');
    });
    const error = host().querySelector('[aria-live="assertive"] [data-slot="message"]');
    const warning = host().querySelector('[aria-live="polite"] [data-slot="message"]');
    expect(error.querySelector('.sr-only').textContent).toBe('Error: ');
    expect(warning.querySelector('.sr-only').textContent).toBe('Warning: ');
    expect(warning.hasAttribute('role')).toBe(false);
    expect(warning.className).toContain('border-l-[var(--fg-warning)]');
  });

  it('close button last and named from the locale; Escape inside closes and focus goes back', () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();
    message.config({ locale: { close: 'Tutup pesan' } });
    show(() => message.success('Tersimpan'));
    const el = items()[0];
    const close = el.querySelector('[data-slot="message-close"]');
    expect(close.getAttribute('aria-label')).toBe('Tutup pesan');
    expect(el.lastElementChild).toBe(close);
    act(() => {
      fireEvent.keyDown(document.activeElement, { key: 'F8' });
    });
    expect(document.activeElement).toBe(close);
    act(() => {
      fireEvent.keyDown(close, { key: 'Escape' });
    });
    expect(document.activeElement).toBe(before);
    wait(300);
    expect(items()).toHaveLength(0);
    before.remove();
  });

  it('an action keeps the message, is polite, reachable with F8 and runs by keyboard', () => {
    const undo = vi.fn();
    const field = document.createElement('input');
    document.body.append(field);
    field.focus();
    show(() => message.error({ content: 'Baris dihapus', duration: 2, action: { label: 'Urungkan', onClick: undo } }));
    wait(60000);
    expect(items()).toHaveLength(1);
    const el = items()[0];
    expect(el.parentElement.getAttribute('aria-live')).toBe('polite');
    expect(el.textContent).toContain('F8');
    act(() => {
      fireEvent.keyDown(field, { key: 'F8' });
    });
    const action = el.querySelector('[data-slot="message-action"]');
    expect(document.activeElement).toBe(action);
    act(() => action.click());
    expect(undo).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(field);
    wait(300);
    expect(items()).toHaveLength(0);
    field.remove();
  });

  it('shows 3 at most by default; a short message does not push out an error', () => {
    show(() => {
      message.error('Galat satu');
      message.info('A', 0.5);
      message.info('B');
      message.info('C');
    });
    wait(300);
    const left = items().map((i) => i.querySelector('[data-slot="message-content"]').textContent);
    expect(left).toEqual(['Galat satu', 'B', 'C']);
  });

  it('message.config({ duration }) sets the default for messages that close by themselves', () => {
    message.config({ duration: 1 });
    show(() => message.success('Cepat'));
    wait(1100);
    wait(300);
    expect(items()).toHaveLength(0);
  });
});
