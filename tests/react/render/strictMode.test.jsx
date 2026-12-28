// StrictMode: every docs demo mounted inside <StrictMode> (effects run, clean up and run again), then
// unmounted. Nothing may throw or print a React warning, and nothing may stay behind: no nodes left on
// <body> (portals, overlays), no scroll lock left on <body>/<html>, no timers still scheduled.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode, useState } from 'react';
import { createPortal } from 'react-dom';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Drawer, Dropdown, Modal, Popover, Tooltip, message, notification } from '@/components';
import { demos } from './_demos.js';

// React adds its own event listeners to the document and to every portal container (here <body>) the
// first time it renders there, and keeps them: let that happen before any listener is tracked.
beforeAll(() => {
  render(createPortal(<span />, document.body));
  cleanup();
});

let consoleError;
beforeEach(() => {
  consoleError = vi.spyOn(console, 'error');
});
let stopTracking = null; // set while trackGlobalListeners() records; a failed test still restores
afterEach(() => {
  stopTracking?.();
  vi.useRealTimers();
});

const errors = () => consoleError.mock.calls.map((args) => args.map(String).join(' ').slice(0, 400));
const pageState = () => ({
  body: document.body.innerHTML,
  bodyStyle: document.body.getAttribute('style') ?? '',
  htmlStyle: document.documentElement.getAttribute('style') ?? '',
});

/**
 * Records the listeners added to window / document / body from now on and not removed again: a
 * component must take its global listeners away when it unmounts (StrictMode mounts twice, so a
 * missed cleanup shows up as a leftover). Returns a function that stops recording and lists them.
 */
function trackGlobalListeners() {
  const live = new Map(); // listener -> description
  const restore = [];
  for (const [name, target] of [['window', window], ['document', document], ['body', document.body]]) {
    const add = target.addEventListener;
    const remove = target.removeEventListener;
    const keyOf = (type, listener, options) => {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      return `${name} ${type}${capture ? ' (capture)' : ''}`;
    };
    target.addEventListener = function addTracked(type, listener, options) {
      if (listener) {
        const key = keyOf(type, listener, options);
        const set = live.get(listener) ?? new Set();
        set.add(key);
        live.set(listener, set);
      }
      return add.call(this, type, listener, options);
    };
    target.removeEventListener = function removeTracked(type, listener, options) {
      live.get(listener)?.delete(keyOf(type, listener, options));
      return remove.call(this, type, listener, options);
    };
    restore.push(() => {
      target.addEventListener = add;
      target.removeEventListener = remove;
    });
  }
  stopTracking = () => {
    restore.splice(0).forEach((r) => r());
    stopTracking = null;
  };
  return () => {
    stopTracking?.();
    return [...live.values()].flatMap((set) => [...set]).sort();
  };
}

describe('every demo in StrictMode', () => {
  for (const { id, load, props } of demos) {
    it(id, async () => {
      const { default: Demo } = await load();
      const before = pageState();
      vi.useFakeTimers();
      const listeners = trackGlobalListeners();
      render(
        <StrictMode>
          <Demo {...props} />
        </StrictMode>
      );
      // let mount-time timers run (pretend loading, animations), but not forever
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      cleanup();
      const leftover = listeners();
      expect(errors()).toEqual([]);
      expect(leftover).toEqual([]);
      expect(pageState()).toEqual(before);
      expect(vi.getTimerCount()).toBe(0);
    }, 20000); // heavy demos (SCurveSchedule, templates) pass alone in about 1 s but can exceed 5 s when every test file runs at once
  }
});

// ---- overlays opened and closed inside StrictMode ---------------------------------------------
// StrictMode runs every effect twice on mount: a missed cleanup would show up as two portals, two
// Esc handlers (onCancel twice), or a scroll lock counted twice (the page stays locked after closing).

/** Renders `ui` in StrictMode with fake timers; returns a check that everything is gone after unmount. */
function mountStrict(ui) {
  const before = pageState();
  vi.useFakeTimers();
  const listeners = trackGlobalListeners();
  const view = render(<StrictMode>{ui}</StrictMode>);
  return {
    ...view,
    unmountAndCheck() {
      cleanup();
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(listeners()).toEqual([]);
      expect(pageState()).toEqual(before);
      expect(vi.getTimerCount()).toBe(0);
      expect(errors()).toEqual([]);
    },
  };
}

const wait = (ms) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const escape = () => fireEvent.keyDown(document, { key: 'Escape' });
const popups = () => document.querySelectorAll('[data-popup]');
const shownDialogs = () => [...document.querySelectorAll('[role="dialog"]')].filter((d) => !d.closest('.hidden'));

function OverlayHarness({ Overlay, initial = false, onClose, closeProp, ...props }) {
  const [open, setOpen] = useState(initial);
  const close = () => {
    onClose();
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Buka
      </button>
      <Overlay open={open} title="Judul" {...{ [closeProp]: close }} {...props}>
        <p>Isi dialog</p>
      </Overlay>
    </>
  );
}

describe('overlays in StrictMode', () => {
  for (const [name, Overlay, closeProp] of [
    ['Modal', Modal, 'onCancel'],
    ['Drawer', Drawer, 'onClose'],
  ]) {
    for (const initial of [false, true]) {
      it(`${name} (${initial ? 'open on mount' : 'opened by a click'}) opens once, Esc closes once, unlocks the page`, () => {
        const onClose = vi.fn();
        const view = mountStrict(<OverlayHarness Overlay={Overlay} initial={initial} onClose={onClose} closeProp={closeProp} />);
        for (let round = 0; round < 2; round++) {
          if (round > 0 || !initial) fireEvent.click(screen.getByRole('button', { name: 'Buka' }));
          expect(shownDialogs()).toHaveLength(1);
          expect(document.body.style.overflow).toBe('hidden');
          escape();
          expect(onClose).toHaveBeenCalledTimes(round + 1);
          wait(400);
          expect(shownDialogs()).toHaveLength(0);
          expect(document.body.style.overflow).toBe('');
          escape(); // no stale Esc handler left
          expect(onClose).toHaveBeenCalledTimes(round + 1);
        }
        view.unmountAndCheck();
      });
    }
  }

  it('Modal unmounted while open unlocks the page', () => {
    const view = mountStrict(<OverlayHarness Overlay={Modal} initial onClose={() => {}} closeProp="onCancel" />);
    expect(document.body.style.overflow).toBe('hidden');
    view.unmountAndCheck();
  });

  it('Dropdown (click) opens one menu; Esc and an outside click close it', () => {
    const view = mountStrict(
      <Dropdown trigger={['click']} menu={{ items: [{ key: 'a', label: 'Setujui' }, { key: 'b', label: 'Tolak' }] }}>
        <button type="button">Aksi</button>
      </Dropdown>
    );
    const trigger = screen.getByRole('button', { name: 'Aksi' });
    fireEvent.click(trigger);
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(popups()).toHaveLength(1);
    escape();
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(trigger);
    view.unmountAndCheck(); // unmounted while open
  });

  it('Dropdown (hover) unmounted before its open delay does not open later', () => {
    const view = mountStrict(
      <Dropdown menu={{ items: [{ key: 'a', label: 'Setujui' }] }}>
        <button type="button">Aksi</button>
      </Dropdown>
    );
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Aksi' }).parentElement);
    // regression: the pending hover timer was not cleared on unmount and then read the gone trigger
    view.unmountAndCheck();
  });

  for (const [name, Floating, roleName, props] of [
    ['Popover', Popover, 'dialog', { content: 'Isi popover', title: 'Judul' }],
    ['Tooltip', Tooltip, 'tooltip', { title: 'Isi tooltip' }],
  ]) {
    it(`${name} (hover) opens one bubble and closes it fully`, () => {
      const view = mountStrict(
        <Floating {...props}>
          <button type="button">Info</button>
        </Floating>
      );
      const trigger = screen.getByRole('button', { name: 'Info' }).parentElement;
      fireEvent.mouseEnter(trigger);
      wait(200);
      expect(popups()).toHaveLength(1);
      if (roleName === 'tooltip') expect(screen.getAllByRole('tooltip')).toHaveLength(1);
      fireEvent.mouseLeave(trigger);
      wait(200);
      expect(popups()).toHaveLength(0);
      fireEvent.mouseEnter(trigger);
      wait(200);
      expect(popups()).toHaveLength(1);
      escape();
      expect(popups()).toHaveLength(0);
      fireEvent.mouseLeave(trigger);
      fireEvent.mouseEnter(trigger);
      view.unmountAndCheck(); // unmounted with the open delay pending
    });
  }

  for (const [name, api, open] of [
    ['message', message, () => message.success('Tersimpan')],
    ['notification', notification, () => notification.info({ title: 'PO disetujui', description: 'PO-2026-0012' })],
  ]) {
    it(`${name} opened from a StrictMode component shows once and closes by itself`, () => {
      const onClose = vi.fn();
      vi.useFakeTimers();
      const listeners = trackGlobalListeners();
      render(
        <StrictMode>
          <button type="button" onClick={() => open().then(onClose)}>
            Kirim
          </button>
        </StrictMode>
      );
      fireEvent.click(screen.getByRole('button', { name: 'Kirim' }));
      wait(150);
      const toasts = () => document.querySelectorAll(`[data-slot="${name}"]`);
      expect(toasts()).toHaveLength(1);
      wait(11000); // duration: 10 s (message) / 4.5 s (notification)
      wait(300); // exit animation
      expect(toasts()).toHaveLength(0);
      act(() => {
        api.destroy();
      });
      cleanup();
      expect(vi.getTimerCount()).toBe(0);
      expect(listeners()).toEqual([]);
      expect(errors()).toEqual([]);
      return Promise.resolve().then(() => expect(onClose).toHaveBeenCalledTimes(1));
    });
  }
});
