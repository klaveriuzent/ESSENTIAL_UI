// SwipeAction: visible actions button with a menu, no long swipe on a danger side unless asked, onAction tells a
// long swipe apart, focus goes back to the row, focus leaving closes the row, disabled actions, names.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import SwipeAction from '@/components/SwipeAction/SwipeAction.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const left = [{ key: 'ok', text: 'Setujui', color: 'success' }];
const right = [
  { key: 'hold', text: 'Tahan' },
  { key: 'no', text: 'Tolak', color: 'danger', ariaLabel: 'Tolak PO-001' },
];

// a row 300px wide, 80px actions
const mockWidths = () =>
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function width() {
    return this.dataset.slot === 'swipe-action' ? 300 : this.dataset.slot === 'swipe-action-action' ? 80 : 0;
  });

const swipe = (row, from, to) => {
  const at = (type, clientX) => row.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY: 10, button: 0, pointerType: 'touch' }));
  act(() => {
    at('pointerdown', from);
    at('pointermove', from + Math.sign(to - from) * 10);
    at('pointermove', to);
    at('pointerup', to);
  });
};

describe('SwipeAction', () => {
  it('actionsButton opens a menu with every action, run with one click', async () => {
    const onAction = vi.fn();
    render(
      <SwipeAction leftActions={left} rightActions={right} actionsButton label="PO-001" onAction={onAction}>
        PO-001
      </SwipeAction>
    );
    const button = screen.getByRole('button', { name: 'Actions for PO-001' });
    fireEvent.click(button);
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['Setujui', 'Tahan', 'Tolak']);
    fireEvent.click(items[2]);
    expect(onAction).toHaveBeenCalledWith(right[1], 'right', { full: false });
  });

  it('a long swipe on a danger side only opens it unless fullSwipe is set, and tells onAction it was a long swipe', () => {
    vi.useFakeTimers();
    const spy = mockWidths();
    try {
      const onAction = vi.fn();
      const onOpenChange = vi.fn();
      const { container } = render(<SwipeAction leftActions={left} rightActions={right} onAction={onAction} onOpenChange={onOpenChange} />);
      const row = part(container, 'swipe-action-content');
      swipe(row, 290, 20); // far left: the Reject side
      act(() => vi.advanceTimersByTime(300));
      expect(onAction).not.toHaveBeenCalled();
      expect(onOpenChange).toHaveBeenLastCalledWith('right');
      act(() => fireEvent.keyDown(row, { key: 'Escape' }));
      swipe(row, 10, 280); // far right: Approve still runs
      act(() => vi.advanceTimersByTime(300));
      expect(onAction).toHaveBeenLastCalledWith(left[0], 'left', { full: true });

      const once = vi.fn();
      const { container: c2 } = render(<SwipeAction rightActions={right} fullSwipe="right" onAction={once} />);
      swipe(part(c2, 'swipe-action-content'), 290, 20);
      act(() => vi.advanceTimersByTime(300));
      expect(once).toHaveBeenCalledWith(right[1], 'right', { full: true });
    } finally {
      spy.mockRestore();
      vi.useRealTimers();
    }
  });

  it('after Esc or an action the focus is on the row, not on a covered button', () => {
    const spy = mockWidths();
    try {
      const { container } = render(<SwipeAction rightActions={right} fullSwipe={false} />);
      const content = part(container, 'swipe-action-content');
      expect(content.tabIndex).toBe(-1);
      const [hold] = parts(container, 'swipe-action-action');
      act(() => hold.focus()); // opens the side
      expect(content.style.transform).not.toContain('translate3d(0px');
      fireEvent.keyDown(hold, { key: 'Escape' });
      expect(document.activeElement).toBe(content);
      act(() => hold.focus());
      fireEvent.click(hold);
      expect(document.activeElement).toBe(content);
    } finally {
      spy.mockRestore();
    }
  });

  it('focus from the keyboard or a screen reader opens the side; focus leaving the row closes it', async () => {
    const spy = mockWidths();
    try {
      const onOpenChange = vi.fn();
      render(
        <>
          <SwipeAction rightActions={right} onOpenChange={onOpenChange} />
          <button type="button">Berikutnya</button>
        </>
      );
      const [hold] = screen.getAllByRole('button', { name: /Tahan/ });
      act(() => hold.focus());
      await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith('right'));
      act(() => screen.getByRole('button', { name: 'Berikutnya' }).focus());
      await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(null));
    } finally {
      spy.mockRestore();
    }
  });

  it('disabled actions cannot be run; names and touch size', () => {
    const onAction = vi.fn();
    const { container } = render(<SwipeAction rightActions={right} disabled label="PO-001" onAction={onAction} />);
    const group = part(container, 'swipe-action-actions');
    expect(group.hasAttribute('inert')).toBe(true);
    expect(group.getAttribute('aria-label')).toBe('Actions for PO-001');
    const [hold, no] = parts(container, 'swipe-action-action');
    expect(hold.disabled).toBe(true);
    fireEvent.click(hold);
    expect(onAction).not.toHaveBeenCalled();
    expect(no.getAttribute('aria-label')).toBe('Tolak PO-001');
    expect(no.className).toContain('min-h-11');
  });
});
