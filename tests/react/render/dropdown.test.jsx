// Dropdown (React): the menu pattern from the keyboard and for screen readers (aria on the focusable
// trigger, items out of the Tab order, Tab / pick / Esc focus handling, type-ahead, Esc one submenu
// level), disabledReason, group labels, long menus and the submenu hover delay.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import Dropdown from '@/components/Dropdown/Dropdown.tsx';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const items = [
  { key: 'edit', label: 'Ubah', extra: 'Ctrl+E' },
  { key: 'copy', label: 'Salin' },
  { key: 'off', label: 'Arsipkan', disabled: true, disabledReason: 'Dokumen masih draf' },
  { type: 'divider' },
  { type: 'group', label: 'Bagikan', children: [{ key: 'mail', label: 'Surel' }] },
  { key: 'more', label: 'Lainnya', children: [{ key: 'print', label: 'Cetak' }, { key: 'pdf', label: 'Ekspor PDF' }] },
  { key: 'delete', label: 'Hapus', danger: true },
];

function setup(props = {}) {
  const onClick = vi.fn();
  render(
    <div>
      <Dropdown trigger={['click']} menu={{ items, onClick }} {...props}>
        <button type="button">Aksi</button>
      </Dropdown>
      <button type="button">Sesudah</button>
    </div>
  );
  const trigger = screen.getByRole('button', { name: 'Aksi' });
  return { trigger, onClick };
}
const focused = () => document.activeElement?.textContent;
const key = (k, target = document.activeElement) => fireEvent.keyDown(target, { key: k });

describe('Dropdown keyboard and screen reader', () => {
  it('puts aria-haspopup / aria-expanded / aria-controls on the focusable trigger, not on the wrapper', () => {
    const { trigger } = setup();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    expect(trigger.parentElement.hasAttribute('aria-haspopup')).toBe(false);
    fireEvent.click(trigger, { detail: 1 });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = screen.getByRole('menu');
    expect(trigger.getAttribute('aria-controls')).toBe(menu.id);
    expect(menu.id).not.toBe('');
  });

  it('falls back to the wrapper when the trigger has no focusable part', () => {
    render(
      <Dropdown menu={{ items }}>
        <span>Teks</span>
      </Dropdown>
    );
    expect(screen.getByText('Teks').parentElement.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('items are out of the Tab order; Enter on a click trigger opens and focuses the first item', () => {
    const { trigger } = setup();
    trigger.focus();
    fireEvent.click(trigger, { detail: 0 }); // what Enter / Space on a button fires
    expect(focused()).toContain('Ubah');
    for (const item of screen.getAllByRole('menuitem')) expect(item.tabIndex).toBe(-1);
  });

  it('a mouse click opens without moving focus; ArrowDown while open focuses the first item', () => {
    const { trigger } = setup();
    trigger.focus();
    fireEvent.click(trigger, { detail: 1 });
    expect(document.activeElement).toBe(trigger);
    key('ArrowDown', trigger);
    expect(focused()).toContain('Ubah');
  });

  it('arrows stop on disabled items, so their reason is read, and enter groups; type-ahead jumps by letters', () => {
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 0 });
    key('ArrowDown');
    key('ArrowDown');
    expect(document.activeElement).toHaveAttribute('aria-disabled', 'true');
    expect(document.activeElement).toHaveAccessibleDescription('Dokumen masih draf');
    key('ArrowDown');
    expect(focused()).toBe('Surel');
    key('h');
    expect(focused()).toBe('Hapus');
    key('u');
    expect(focused()).toBe('Hapus'); // "hu" matches nothing: stays
  });

  it('type-ahead letters are forgotten after a pause', () => {
    vi.useFakeTimers();
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 0 });
    key('s');
    expect(focused()).toBe('Salin');
    act(() => vi.advanceTimersByTime(600));
    key('s');
    expect(focused()).toBe('Surel');
  });

  it('Tab on an item closes the menu and puts focus on the trigger, so Tab goes on from there', () => {
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 0 });
    key('Tab');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('picking an item with the keyboard gives focus back to the trigger', () => {
    const { trigger, onClick } = setup();
    fireEvent.click(trigger, { detail: 0 });
    fireEvent.click(document.activeElement, { detail: 0 });
    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({ key: 'edit' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('an item handler that moves focus elsewhere keeps it there', () => {
    render(
      <div>
        <Dropdown trigger={['click']} menu={{ items: [{ key: 'a', label: 'Cari', onClick: () => document.getElementById('cari').focus() }] }}>
          <button type="button">Aksi</button>
        </Dropdown>
        <input id="cari" />
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Aksi' }), { detail: 0 });
    fireEvent.click(document.activeElement, { detail: 0 });
    expect(document.activeElement.id).toBe('cari');
  });

  it('Esc in a submenu closes that level only; Esc on the top level closes the menu', () => {
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 0 });
    key('l'); // Lainnya
    key('ArrowRight');
    expect(focused()).toBe('Cetak');
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    key('Escape');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(focused()).toContain('Lainnya');
    // the document-level Esc layer
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Dropdown menu content', () => {
  it('disabledReason shows under the disabled item and describes it', () => {
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 1 });
    const off = screen.getByRole('menuitem', { name: 'Arsipkan' });
    const reason = document.getElementById(off.getAttribute('aria-describedby'));
    expect(reason.textContent).toBe('Dokumen masih draf');
    expect(reason.getAttribute('data-slot')).toBe('dropdown-disabled-reason');
    // only on disabled items
    expect(screen.getByRole('menuitem', { name: /Ubah/ }).hasAttribute('aria-describedby')).toBe(false);
  });

  it('a group is labelled by its title', () => {
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 1 });
    expect(screen.getByRole('group', { name: 'Bagikan' })).toBeTruthy();
  });

  it('a level without submenus scrolls when long; a level with submenus does not (it would cut them off)', () => {
    render(
      <Dropdown open menu={{ items: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }] }}>
        <button type="button">Satu</button>
      </Dropdown>
    );
    expect(screen.getByRole('menu').className).toContain('overflow-y-auto');
    expect(screen.getByRole('menu').className).toContain('max-w-[calc(100vw-16px)]');
    cleanup();
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 1 });
    expect(screen.getByRole('menu').className).not.toContain('overflow-y-auto');
  });

  it('the pointer crossing another item waits before switching an open submenu', () => {
    vi.useFakeTimers();
    const { trigger } = setup();
    fireEvent.click(trigger, { detail: 1 });
    const li = (name) => screen.getByRole('menuitem', { name: new RegExp(name) }).parentElement;
    fireEvent.mouseEnter(li('Lainnya'));
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    fireEvent.mouseEnter(li('Hapus'));
    expect(screen.getAllByRole('menu')).toHaveLength(2); // still open for a moment
    fireEvent.mouseEnter(li('Lainnya')); // reached the submenu: stays open
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    fireEvent.mouseEnter(li('Hapus'));
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });
});
