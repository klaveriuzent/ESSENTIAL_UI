// Popover for keyboard and screen reader users: the trigger announces the dialog, focus moves in on a click and
// back on close, Tab reaches a hover panel, the dialog is named by its title, and hover with links warns.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import Popover from '@/components/Popover/Popover.tsx';
import { resetPopoverWarning } from '@klaveriuzent/essential-ui-core/Popover/keyboard.js';

const panel = () => document.body.querySelector('[data-slot="popover"]');

afterEach(() => {
  vi.restoreAllMocks();
  resetPopoverWarning();
});

describe('Popover', () => {
  it('click trigger: aria-haspopup / aria-expanded before opening, aria-controls = panel id once open; named by the title', async () => {
    const { getByRole } = render(
      <Popover title="PT Alfa Jaya" content="Termin 30 hari" trigger="click">
        <button type="button">Vendor</button>
      </Popover>
    );
    const button = getByRole('button', { name: 'Vendor' });
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.hasAttribute('aria-controls')).toBe(false);
    fireEvent.click(button);
    await waitFor(() => expect(panel()).not.toBeNull());
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(panel().id);
    expect(panel().getAttribute('role')).toBe('dialog');
    const title = document.getElementById(panel().getAttribute('aria-labelledby'));
    expect(title?.textContent).toBe('PT Alfa Jaya');
  });

  it('click trigger with a link: focus moves to the link; Esc and an outside click give focus back to the trigger', async () => {
    const { getByRole } = render(
      <Popover title="PT Alfa Jaya" content={<a href="#vendor">Buka halaman vendor</a>} trigger="click">
        <button type="button">Vendor</button>
      </Popover>
    );
    const button = getByRole('button', { name: 'Vendor' });
    button.focus();
    fireEvent.click(button);
    const link = await waitFor(() => {
      const a = panel()?.querySelector('a');
      expect(document.activeElement).toBe(a);
      return a;
    });
    fireEvent.keyDown(link, { key: 'Escape' });
    await waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    await waitFor(() => expect(document.activeElement).toBe(panel()?.querySelector('a')));
    act(() => {
      fireEvent.mouseDown(document.body);
    });
    await waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(button);
  });

  it('hover / focus with text only: a tooltip that describes the trigger, no dialog attributes', async () => {
    const { getByRole } = render(
      <Popover title="PR-0012" content="Kursi kantor, 12 unit" mouseEnterDelay={0}>
        <button type="button">Detail</button>
      </Popover>
    );
    const button = getByRole('button', { name: 'Detail' });
    act(() => button.focus());
    await waitFor(() => expect(panel()).not.toBeNull());
    expect(panel().getAttribute('role')).toBe('tooltip');
    expect(button.getAttribute('aria-describedby')).toBe(panel().id);
    expect(button.hasAttribute('aria-haspopup')).toBe(false);
  });

  it('hover with a link: warns once, becomes a dialog, and Tab moves into the panel and on to the element after the trigger', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { getByRole } = render(
      <div>
        <Popover title="PT Alfa Jaya" content={<a href="#vendor">Buka halaman vendor</a>}>
          <button type="button">Vendor</button>
        </Popover>
        <button type="button">Sesudah</button>
      </div>
    );
    const button = getByRole('button', { name: 'Vendor' });
    act(() => button.focus());
    await waitFor(() => expect(panel()?.getAttribute('role')).toBe('dialog'));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('hover only');
    expect(button.getAttribute('aria-expanded')).toBe('true');

    const link = panel().querySelector('a');
    fireEvent.keyDown(button, { key: 'Tab' });
    expect(document.activeElement).toBe(link);
    fireEvent.keyDown(link, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(button);
    fireEvent.keyDown(button, { key: 'Tab' });
    fireEvent.keyDown(link, { key: 'Tab' });
    expect(document.activeElement).toBe(getByRole('button', { name: 'Sesudah' }));
    await waitFor(() => expect(panel()).toBeNull());
  });

  it('a trigger with its own aria-expanded keeps it; aria-label replaces the title as the name', async () => {
    const { getByRole } = render(
      <Popover title="Judul" content="Isi" trigger="click" aria-label="Info vendor" open>
        <button type="button" aria-expanded="true">
          Info
        </button>
      </Popover>
    );
    const button = getByRole('button', { name: 'Info' });
    expect(button.hasAttribute('aria-haspopup')).toBe(false);
    await waitFor(() => expect(panel()).not.toBeNull());
    expect(panel().getAttribute('aria-label')).toBe('Info vendor');
    expect(panel().hasAttribute('aria-labelledby')).toBe(false);
  });

  it('click trigger: Tab out closes it and keeps the focus where Tab went; focus moved by the app does not close it', async () => {
    const onOpenChange = vi.fn();
    const { getByRole } = render(
      <>
        <Popover title="Vendor" content={<a href="#v">Buka profil</a>} trigger="click" onOpenChange={onOpenChange}>
          <button type="button">Info</button>
        </Popover>
        <button type="button">Sesudah</button>
      </>
    );
    fireEvent.click(getByRole('button', { name: 'Info' }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Buka profil'));
    const link = document.activeElement;
    const next = getByRole('button', { name: 'Sesudah' });
    act(() => next.focus());
    expect(panel()).not.toBeNull();

    act(() => link.focus());
    fireEvent.keyDown(link, { key: 'Tab', shiftKey: true }); // back to the trigger: still open
    expect(document.activeElement).toBe(getByRole('button', { name: 'Info' }));
    expect(panel()).not.toBeNull();

    act(() => link.focus());
    fireEvent.keyDown(link, { key: 'Tab' });
    await waitFor(() => expect(panel()).toBeNull());
    expect(document.activeElement).toBe(next);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});
