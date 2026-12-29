// Tooltip for keyboard and screen reader users: a disabled button's reason reached with Tab, the child's own
// aria-describedby kept, a warning for a trigger that cannot take focus, and readable text on custom colors.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import Tooltip from '@/components/Tooltip/Tooltip.tsx';
import Button from '@/components/Button/Button.tsx';
import { resetTooltipWarning, tooltipLook } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';

const description = (el) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(' | ');

afterEach(() => {
  vi.restoreAllMocks();
  resetTooltipWarning();
});

describe('Tooltip', () => {
  it('a native disabled button: the wrapper takes the Tab stop, opens on focus and is described by the hint', async () => {
    const { container } = render(
      <Tooltip title="Printing is not available yet">
        <button type="button" disabled aria-label="Print">
          P
        </button>
      </Tooltip>
    );
    const button = container.querySelector('button');
    const wrapper = button.parentElement;
    await waitFor(() => expect(wrapper.getAttribute('tabindex')).toBe('0'));
    expect(wrapper.className).toContain('focus-visible:ring-2');
    fireEvent.focus(wrapper);
    const tip = await waitFor(() => {
      const el = document.querySelector('[role="tooltip"]');
      expect(el).not.toBeNull();
      return el;
    });
    expect(description(wrapper)).toBe('Printing is not available yet');
    expect(button.hasAttribute('aria-describedby')).toBe(false);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(document.querySelector('[role="tooltip"]')).toBeNull());
    expect(tip.isConnected).toBe(false);
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false);
  });

  it('a Button with disabledReason stays the only Tab stop (no extra wrapper stop)', async () => {
    const { container } = render(
      <Tooltip title="Zoom">
        <Button disabled disabledReason="Already at the largest zoom" aria-label="Zoom in">
          +
        </Button>
      </Tooltip>
    );
    const button = container.querySelector('button');
    await waitFor(() => expect(button.parentElement.hasAttribute('tabindex')).toBe(false));
    expect(button.disabled).toBe(false);
  });

  it("keeps the child's own aria-describedby and adds the hint while open", async () => {
    const { container } = render(
      <>
        <p id="own-hint">Saved yesterday</p>
        <Tooltip title="Edit purchase order" mouseEnterDelay={0}>
          <button type="button" aria-describedby="own-hint">
            Edit
          </button>
        </Tooltip>
      </>
    );
    const button = container.querySelector('button');
    expect(button.getAttribute('aria-describedby')).toBe('own-hint');
    fireEvent.focus(button);
    await waitFor(() => expect(description(button)).toBe('Saved yesterday | Edit purchase order'));
    fireEvent.blur(button);
    await waitFor(() => expect(button.getAttribute('aria-describedby')).toBe('own-hint'));
  });

  it('warns once in development when nothing inside can take focus; a tabIndex span does not warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Tooltip title="Hint">
        <span tabIndex={0}>Focusable text</span>
      </Tooltip>
    );
    expect(warn).not.toHaveBeenCalled();
    render(
      <Tooltip title="Hint">
        <span>Plain text</span>
      </Tooltip>
    );
    render(
      <Tooltip title="Hint">
        <span>Another plain text</span>
      </Tooltip>
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('Tooltip');
  });

  it('a controlled tooltip does not warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Tooltip title="Hint" open={false}>
        <span>Plain text</span>
      </Tooltip>
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('a light custom color gets dark text, a dark one white, presets stay as they were', () => {
    expect(tooltipLook('#fde68a').className).toContain('text-ink');
    expect(tooltipLook('#0f766e').className).toContain('text-white');
    expect(tooltipLook('rgb(250, 250, 250)').className).toContain('text-white'); // not measured: keeps white
    expect(tooltipLook('warning').className).toContain('text-ink');
    expect(tooltipLook('danger').className).toContain('text-white');
    expect(tooltipLook().className).toContain('bg-neutral-800');
  });

  it('renders a light custom color with dark text', async () => {
    const { container } = render(
      <Tooltip title="Kuning muda" color="#fef9c3" open>
        <button type="button">A</button>
      </Tooltip>
    );
    expect(container.querySelector('button')).not.toBeNull();
    const tip = await waitFor(() => {
      const el = document.querySelector('[role="tooltip"]');
      expect(el).not.toBeNull();
      return el;
    });
    expect(tip.className).toContain('text-ink');
    expect(tip.className).not.toContain('text-white');
  });

  it('opened by keyboard focus: the pointer passing over and away keeps it open, blur closes it', async () => {
    const { container } = render(
      <Tooltip title="Cetak PO" mouseEnterDelay={0} mouseLeaveDelay={0}>
        <button type="button">Cetak</button>
      </Tooltip>
    );
    const button = container.querySelector('button');
    const tip = () => document.querySelector('[role="tooltip"]');
    const wait = () => act(() => new Promise((r) => setTimeout(r, 20)));
    const matches = button.matches.bind(button);
    let keyboard = true;
    button.matches = (s) => (s === ':focus-visible' ? keyboard : matches(s));
    act(() => button.focus());
    expect(tip()).not.toBeNull();
    fireEvent.mouseEnter(button.parentElement);
    fireEvent.mouseLeave(button.parentElement);
    await wait();
    expect(tip()).not.toBeNull();
    act(() => button.blur());
    expect(tip()).toBeNull();

    // focus from a click (no :focus-visible): the pointer leaving closes it as before
    keyboard = false;
    act(() => button.focus());
    fireEvent.mouseLeave(button.parentElement);
    await wait();
    expect(tip()).toBeNull();
  });
});
