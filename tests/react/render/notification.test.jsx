// notification: how long cards stay, holding on focus, where focus goes after a card closes, F8, Escape,
// "Close all", the region name; and ConfigProvider handing its texts to the detached roots.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import notification from '@/components/Notification/Notification.tsx';
import message from '@/components/Message/Message.tsx';
import Modal from '@/components/Modal/Modal.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { setDetachedModalLocale } from '@/components/Modal/detached.ts';

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const host = () => document.body.querySelector('[data-eui-notification]');
const cards = () => [...(host()?.querySelectorAll('[data-slot="notification"]') ?? [])];
const open = (cards) => cards.filter((c) => !c.hasAttribute('data-closing'));
const show = (fn) => {
  act(fn);
  wait(150); // the first cards wait until the live region exists
};
const title = (card) => card.querySelector('[data-slot="notification-title"]').textContent;

describe('notification', () => {
  let trigger;
  beforeEach(() => {
    vi.useFakeTimers();
    trigger = document.createElement('button');
    trigger.textContent = 'Buka';
    document.body.append(trigger);
    trigger.focus();
  });
  afterEach(() => {
    act(() => notification.destroy());
    wait(300);
    notification.config({ locale: undefined, maxCount: 5, duration: 10, hotkey: undefined });
    trigger.remove();
    vi.useRealTimers();
  });

  it('info stays 10 s without a duration; error, warning and cards with buttons stay until closed', () => {
    show(() => {
      notification.info({ message: 'Info' });
      notification.error({ message: 'Gagal' });
      notification.warning({ message: 'Peringatan' });
      notification.success({ message: 'Dengan tombol', btn: <button type="button">Lihat</button> });
      notification.success({ message: 'Tutup sendiri', btn: <button type="button">Lihat</button>, duration: 1 });
    });
    expect(cards()).toHaveLength(5);
    wait(1300);
    expect(open(cards()).map(title)).not.toContain('Tutup sendiri');
    wait(8000);
    expect(cards().map(title)).toContain('Info');
    wait(1000);
    wait(300);
    expect(cards().map(title).sort()).toEqual(['Dengan tombol', 'Gagal', 'Peringatan']);
    wait(60000);
    expect(cards()).toHaveLength(3);
  });

  it('holds while focus is inside, then runs on with the time left', () => {
    show(() => notification.info({ message: 'Tahan', duration: 2 }));
    const close = cards()[0].querySelector('[data-slot="notification-close"]');
    wait(1000);
    act(() => close.focus());
    wait(10000);
    expect(cards()).toHaveLength(1);
    act(() => trigger.focus());
    wait(800);
    expect(open(cards())).toHaveLength(1);
    wait(400);
    expect(open(cards())).toHaveLength(0);
  });

  it('after the close button, focus goes to the next card, then back to where it was', () => {
    show(() => {
      notification.info({ message: 'Satu', duration: 0 });
      notification.info({ message: 'Dua', duration: 0 });
    });
    const [first, second] = cards(); // newest first
    act(() => first.querySelector('[data-slot="notification-close"]').focus());
    act(() => first.querySelector('[data-slot="notification-close"]').click());
    expect(document.activeElement).toBe(second);
    act(() => {
      fireEvent.keyDown(second, { key: 'Escape' });
    });
    expect(document.activeElement).toBe(trigger);
    wait(300);
    expect(cards()).toHaveLength(0);
  });

  it('an action button that closes the card leaves focus on the page, not on <body>', () => {
    show(() =>
      notification.open({
        key: 'pr',
        message: 'Persetujuan',
        btn: (
          <button type="button" onClick={() => notification.destroy('pr')}>
            Setujui
          </button>
        ),
      }),
    );
    const button = screen.getByRole('button', { name: 'Setujui' });
    act(() => button.focus());
    act(() => button.click());
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(trigger);
  });

  it('F8 goes to the newest card and back; a corner is a named region; Enter clicks a clickable card', () => {
    const clicked = vi.fn();
    show(() => {
      notification.info({ message: 'Lama', duration: 0 });
      notification.info({ message: 'Baru', duration: 0, onClick: clicked });
    });
    expect(screen.getByRole('region', { name: 'Notifications' })).toBeTruthy();
    act(() => {
      fireEvent.keyDown(document, { key: 'F8' });
    });
    expect(document.activeElement).toBe(cards()[0]);
    expect(title(cards()[0])).toBe('Baru');
    act(() => {
      fireEvent.keyDown(cards()[0], { key: 'Enter' });
    });
    expect(clicked).toHaveBeenCalledTimes(1);
    act(() => {
      fireEvent.keyDown(document.activeElement, { key: 'F8' });
    });
    expect(document.activeElement).toBe(trigger);
  });

  it('a card is a group named by its type and title; the close button names its card; only an error interrupts', () => {
    show(() => {
      notification.error({ message: 'Sinkron gagal', description: 'Coba lagi' });
      notification.warning({ message: 'Terlambat' });
    });
    const error = screen.getByRole('group', { name: /^Error: *Sinkron gagal$/ });
    expect(error).toHaveAccessibleDescription('Coba lagi');
    expect(error).toHaveAttribute('aria-live', 'assertive');
    expect(screen.getByRole('group', { name: /^Warning: *Terlambat$/ })).not.toHaveAttribute('aria-live');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close Terlambat' })).toBeTruthy();
  });

  it('showProgress: a bar that holds with the timer; none on a card that stays open', () => {
    const run = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
    const own = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');
    const animate = vi.fn(() => run);
    Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate });
    try {
      show(() => {
        notification.info({ message: 'Hitung', duration: 4, showProgress: true });
        notification.error({ message: 'Tetap', showProgress: true });
      });
      const [error, info] = cards();
      expect(error.querySelector('[data-slot="notification-progress"]')).toBeNull();
      expect(info.querySelector('[data-slot="notification-progress"]')).toHaveAttribute('aria-hidden', 'true');
      expect(animate).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ duration: 4000 }));
      run.play.mockClear();
      act(() => info.focus());
      expect(run.pause).toHaveBeenCalled();
      act(() => trigger.focus());
      expect(run.play).toHaveBeenCalled();
    } finally {
      if (own) Object.defineProperty(HTMLElement.prototype, 'animate', own);
      else delete HTMLElement.prototype.animate;
    }
  });

  it('shows "Close all" from three cards; at most five cards by default, the new one stays', () => {
    show(() => {
      notification.info({ message: 'A', duration: 0 });
      notification.info({ message: 'B', duration: 0 });
    });
    expect(screen.queryByRole('button', { name: 'Close all' })).toBeNull();
    show(() => notification.info({ message: 'C', duration: 0 }));
    const all = screen.getByRole('button', { name: 'Close all' });
    show(() => {
      notification.info({ message: 'D', duration: 0 });
      notification.info({ message: 'E', duration: 0 });
      notification.info({ message: 'F', duration: 0 });
    });
    expect(open(cards()).map(title)).toEqual(['F', 'E', 'D', 'C', 'B']);
    act(() => all.focus());
    act(() => all.click());
    expect(open(cards())).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
  });
});

describe('ConfigProvider hands its texts to notification, message and Modal.confirm', () => {
  afterEach(async () => {
    notification.config({ locale: undefined });
    message.config({ locale: undefined });
    setDetachedModalLocale(null);
    act(() => {
      notification.destroy();
      message.destroy();
    });
  });

  it('Indonesian: the close button, region and confirm buttons', async () => {
    render(
      <ConfigProvider locale={idID}>
        <span>isi</span>
      </ConfigProvider>,
    );
    act(() => {
      notification.info({ message: 'Halo', duration: 0 });
    });
    expect(await screen.findByRole('region', { name: 'Notifikasi' }, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tutup Halo' })).toBeTruthy();
    let ref;
    act(() => {
      ref = Modal.confirm({ title: 'Hapus PO?' });
    });
    expect(await screen.findByRole('button', { name: 'Batal' }, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy();
    act(() => ref.destroy());
    act(() => {
      message.success('Tersimpan');
    });
    await waitFor(() => expect(document.body.querySelector('[data-eui-message]')?.textContent).toContain('Berhasil'), { timeout: 3000 });
  }, 15000);
});
