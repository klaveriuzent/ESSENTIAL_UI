// Tour: touch-sized buttons, Skip with a close reason, a named dialog, the step count read out, and focus that
// may leave the panel only when the page is not dimmed.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import Tour from '@/components/Tour/Tour.tsx';

const steps = [{ title: 'Langkah satu', description: 'Isi data' }, { description: 'Tanpa judul' }, { title: 'Terakhir' }];
const panel = () => document.body.querySelector('[data-slot="tour"]');

describe('Tour', () => {
  it('buttons are at least 44 px, the main one 48 px on narrow screens', () => {
    render(<Tour open steps={steps} defaultCurrent={1} />);
    for (const name of ['Skip', 'Previous', 'Next', 'Close']) expect(screen.getByRole('button', { name }).className).toMatch(/(min-h-11|size-11)/);
    expect(screen.getByRole('button', { name: 'Next' }).className).toContain('max-sm:min-h-12');
  });

  it('names the panel by the title or the fallback label and reads the step count', () => {
    const { rerender } = render(<Tour open steps={steps} current={0} />);
    const counter = screen.getByText('Step 1 of 3');
    expect(panel().getAttribute('aria-describedby').split(' ')).toContain(counter.id);
    expect(screen.getByRole('dialog', { name: 'Langkah satu' })).toBeTruthy();
    rerender(<Tour open steps={steps} current={1} />);
    expect(screen.getByRole('dialog', { name: 'Tour' })).toBeTruthy();
  });

  it('tells Skip, Finish, × and Esc apart', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Tour open steps={steps} current={0} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onClose).toHaveBeenLastCalledWith(0, 'skip');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenLastCalledWith(0, 'close');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenLastCalledWith(0, 'escape');
    rerender(<Tour open steps={steps} current={2} onClose={onClose} />);
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull(); // last step: Finish only
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(onClose).toHaveBeenLastCalledWith(2, 'finish');
  });

  it('skip={false} hides the Skip button', () => {
    render(<Tour open steps={steps} skip={false} />);
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
  });

  it('keeps Tab in the panel with a mask, lets it leave without one; focus returns to the opener', () => {
    function Demo({ mask }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Buka
          </button>
          <Tour open={open} mask={mask} steps={steps} onClose={() => setOpen(false)} />
        </>
      );
    }
    const tabFromLast = () => {
      const next = screen.getByRole('button', { name: 'Next' });
      next.focus();
      return fireEvent.keyDown(document, { key: 'Tab' }); // false = default prevented (wrapped inside the panel)
    };
    const { unmount } = render(<Demo mask />);
    fireEvent.click(screen.getByText('Buka'));
    expect(panel().getAttribute('aria-modal')).toBe('true');
    expect(tabFromLast()).toBe(false);
    unmount();

    render(<Demo mask={false} />);
    const opener = screen.getByText('Buka');
    opener.focus();
    fireEvent.click(opener);
    expect(panel().hasAttribute('aria-modal')).toBe(false);
    expect(tabFromLast()).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.activeElement).toBe(opener);
  });
});
