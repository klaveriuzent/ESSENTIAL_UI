// notification functions (Web Components): how long cards stay, holding on focus, where focus goes after a
// card closes, F8, Escape, "Close all" and the region name; the same behaviour as the React notification.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { notification } from '@klaveriuzent/essential-ui-wc/notification.js';

const host = () => document.body.querySelector('[data-eui-notification]');
const cards = () => [...(host()?.querySelectorAll('[data-slot="notification"]') ?? [])];
const open = (list) => list.filter((c) => !c.hasAttribute('data-closing'));
const title = (card) => card.querySelector('[data-slot="notification-title"]').textContent;
const key = (k, target = document.activeElement ?? document.body) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const wait = (ms) => vi.advanceTimersByTime(ms);

let trigger;
beforeEach(() => {
  vi.useFakeTimers();
  trigger = document.createElement('button');
  trigger.textContent = 'Buka';
  document.body.append(trigger);
  trigger.focus();
});
afterEach(() => {
  notification.destroy();
  wait(300);
  notification.config({ locale: undefined, maxCount: 5, duration: 10, hotkey: undefined });
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('notification (Web Components)', () => {
  it('info stays 10 s without a duration; error, warning and cards with buttons stay until closed', () => {
    notification.info({ message: 'Info' });
    notification.error({ message: 'Gagal' });
    notification.warning({ message: 'Peringatan' });
    notification.success({ message: 'Dengan tombol', actions: [{ label: 'Lihat' }] });
    notification.success({ message: 'Tutup sendiri', actions: [{ label: 'Lihat' }], duration: 1 });
    wait(150);
    expect(cards()).toHaveLength(5);
    wait(1300);
    expect(cards().map(title)).not.toContain('Tutup sendiri');
    wait(8000);
    expect(cards().map(title)).toContain('Info');
    wait(1300);
    expect(cards().map(title).sort()).toEqual(['Dengan tombol', 'Gagal', 'Peringatan']);
    wait(60000);
    expect(cards()).toHaveLength(3);
  });

  it('after the close button or an action, focus goes to the next card, then back to where it was', () => {
    notification.info({ message: 'Satu', duration: 0 });
    notification.open({ message: 'Dua', actions: [{ label: 'Setujui' }] });
    wait(150);
    const [first, second] = cards(); // newest first
    const approve = first.querySelector('[data-slot="notification-actions"] button');
    approve.focus();
    approve.click();
    expect(document.activeElement).toBe(second);
    second.querySelector('[data-slot="notification-close"]').focus();
    second.querySelector('[data-slot="notification-close"]').click();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(trigger);
  });

  it('F8 goes to the newest card and back; Escape closes it; a corner is a named region; Enter clicks a clickable card', () => {
    const clicked = vi.fn();
    notification.info({ message: 'Lama', duration: 0 });
    notification.info({ message: 'Baru', duration: 0, onClick: clicked });
    wait(150);
    expect(host().querySelector('[role="region"]').getAttribute('aria-label')).toBe('Notifications');
    key('F8', document.body);
    expect(document.activeElement).toBe(cards()[0]);
    expect(title(cards()[0])).toBe('Baru');
    key('Enter');
    expect(clicked).toHaveBeenCalledTimes(1);
    key('F8');
    expect(document.activeElement).toBe(trigger);
    key('F8', document.body);
    key('Escape');
    expect(document.activeElement).toBe(cards()[1]);
    expect(title(document.activeElement)).toBe('Lama');
  });

  it('a card is named by its type and title, its close button by the card; no bar on a card that stays', () => {
    const named = (el, attr = 'aria-labelledby') => el.getAttribute(attr).split(' ').map((id) => document.getElementById(id).getAttribute('aria-label') ?? document.getElementById(id).textContent).join(' ');
    notification.error({ message: 'Sync failed', description: 'Try again', showProgress: true });
    notification.info({ description: 'Only a text', duration: 5, showProgress: true });
    wait(150);
    const [info, error] = cards();
    expect(named(error)).toBe('Error:  Sync failed');
    expect(named(error, 'aria-describedby')).toBe('Try again');
    expect(named(error.querySelector('[data-slot="notification-close"]'))).toBe('Close Sync failed');
    expect(named(info)).toBe('Info:  Only a text');
    expect(info.hasAttribute('aria-describedby')).toBe(false);
    expect(error.querySelector('[data-slot="notification-progress"]')).toBeNull();
    expect(info.querySelector('[data-slot="notification-progress"]')).not.toBeNull();
    error.querySelector('[data-slot="notification-close"]').click();
    expect(error.getAttribute('aria-live')).toBe('off');
  });

  it('holds while focus is inside, then runs on with the time left', () => {
    notification.info({ message: 'Tahan', duration: 2 });
    wait(150);
    const close = cards()[0].querySelector('[data-slot="notification-close"]');
    wait(1000);
    close.focus();
    wait(10000);
    expect(open(cards())).toHaveLength(1);
    trigger.focus();
    wait(800);
    expect(open(cards())).toHaveLength(1);
    wait(400);
    expect(open(cards())).toHaveLength(0);
  });

  it('shows "Close all" from three cards; at most five by default; locale', () => {
    configure({ locale: { Notification: { close: 'Tutup', closeAll: 'Tutup semua', region: 'Notifikasi' } } });
    notification.info({ message: 'A', duration: 0 });
    notification.info({ message: 'B', duration: 0 });
    wait(150);
    expect(host().querySelector('[data-slot="notification-close-all"]')).toBeNull();
    notification.info({ message: 'C', duration: 0 });
    const all = host().querySelector('[data-slot="notification-close-all"]');
    expect(all.textContent).toBe('Tutup semua');
    expect(host().querySelector('[role="region"]').getAttribute('aria-label')).toBe('Notifikasi');
    ['D', 'E', 'F'].forEach((m) => notification.info({ message: m, duration: 0 }));
    expect(open(cards()).map(title)).toEqual(['F', 'E', 'D', 'C', 'B']);
    all.focus();
    all.click();
    expect(open(cards())).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
    wait(300);
    expect(host().children).toHaveLength(0);
    configure({ locale: { Notification: { close: 'Close', closeAll: 'Close all', region: 'Notifications' } } });
  });
});
