// BottomSheet behaviour: on-screen keyboard (visual viewport), close reasons and onBeforeClose,
// resizing without the handle or a drag, and the arrow keys never closing the sheet.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import BottomSheet from '@/components/BottomSheet/BottomSheet.tsx';

const part = (name) => document.body.querySelector(`[data-slot="${name}"]`);

/** A fake visual viewport, as phones report it. */
function fakeViewport(height, offsetTop = 0) {
  const vv = new EventTarget();
  Object.assign(vv, { height, offsetTop, scale: 1, width: 400 });
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv });
  return vv;
}

afterEach(() => {
  delete window.visualViewport;
});

describe('BottomSheet on-screen keyboard', () => {
  it('measures the snap points from the visual viewport and sits above the keyboard', async () => {
    const full = window.innerHeight;
    const vv = fakeViewport(full);
    render(
      <BottomSheet open title="Form" snapPoints={[0.5]}>
        <input aria-label="Catatan" />
      </BottomSheet>
    );
    const panel = part('bottom-sheet');
    expect(panel.style.height).toBe(`${Math.round(full / 2)}px`);
    expect(panel.style.bottom).toBe('');

    // the keyboard opens and covers 300 px
    act(() => {
      vv.height = full - 300;
      vv.dispatchEvent(new Event('resize'));
    });
    await waitFor(() => expect(panel.style.bottom).toBe('300px'));
    expect(panel.style.height).toBe(`${Math.round((full - 300) / 2)}px`);

    // and closes again: back to the first height in one step
    act(() => {
      vv.height = full;
      vv.dispatchEvent(new Event('resize'));
    });
    await waitFor(() => expect(panel.style.bottom).toBe(''));
    expect(panel.style.height).toBe(`${Math.round(full / 2)}px`);
  });

  it('ignores a pinch zoom', async () => {
    const full = window.innerHeight;
    const vv = fakeViewport(full);
    render(<BottomSheet open title="Form" snapPoints={[0.5]} />);
    act(() => {
      Object.assign(vv, { height: full / 2, scale: 2 });
      vv.dispatchEvent(new Event('resize'));
    });
    expect(part('bottom-sheet').style.bottom).toBe('');
    expect(part('bottom-sheet').style.height).toBe(`${Math.round(full / 2)}px`);
  });
});

describe('BottomSheet closing', () => {
  it('tells onClose why it closes', () => {
    const onClose = vi.fn();
    render(<BottomSheet open title="A" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose.mock.calls[0][1]).toBe('close');
    fireEvent.click(part('bottom-sheet-mask'));
    expect(onClose.mock.calls[1][1]).toBe('mask');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose.mock.calls[2][1]).toBe('esc');
  });

  it('onBeforeClose can keep it open, also after a Promise', async () => {
    const onClose = vi.fn();
    const answer = false;
    const onBeforeClose = vi.fn(() => answer);
    const { rerender } = render(<BottomSheet open title="A" onClose={onClose} onBeforeClose={onBeforeClose} />);
    fireEvent.click(part('bottom-sheet-mask'));
    expect(onBeforeClose).toHaveBeenCalledWith('mask');
    expect(onClose).not.toHaveBeenCalled();

    let resolve;
    const later = vi.fn(() => new Promise((r) => (resolve = r)));
    rerender(<BottomSheet open title="A" onClose={onClose} onBeforeClose={later} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' })); // repeat click while asking
    expect(later).toHaveBeenCalledTimes(1);
    await act(async () => resolve(true));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose.mock.calls[0][1]).toBe('close');
  });
});

describe('BottomSheet resizing', () => {
  it('the arrow keys never close it, and the handle explains them', () => {
    const onClose = vi.fn();
    render(<BottomSheet open title="A" onClose={onClose} />);
    const handle = part('bottom-sheet-handle');
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    fireEvent.keyDown(handle, { key: 'PageDown' });
    expect(onClose).not.toHaveBeenCalled();
    const hint = document.getElementById(handle.getAttribute('aria-describedby'));
    expect(hint.textContent).toBe('Up and down arrows change the height.');
  });

  it('without the handle, a header button still changes the height', () => {
    const onSnapChange = vi.fn();
    render(<BottomSheet open title="A" handle={false} onSnapChange={onSnapChange} />);
    expect(part('bottom-sheet-handle')).toBeNull();
    const btn = screen.getByRole('button', { name: /Resize sheet/ });
    fireEvent.click(btn);
    expect(onSnapChange).toHaveBeenCalledWith(1);
  });

  it('with one snap point and no handle there is nothing to resize', () => {
    render(<BottomSheet open title="A" handle={false} snapPoints={[300]} />);
    expect(screen.queryByRole('button', { name: /Resize sheet/ })).toBeNull();
  });

  it('the content scrolls with the wheel below the top point', () => {
    render(<BottomSheet open title="A">x</BottomSheet>);
    expect(part('bottom-sheet-body').className).toContain('overflow-y-auto');
  });
});
