// Image: alt is required (decorative only on purpose), pan without dragging, clear counter, errors with "Try again",
// honest fallback, focus kept at the ends of a group, preview always visible on touch screens.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Image from '@/components/Image/Image.tsx';

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Image alt and preview trigger', () => {
  it('warns when alt is missing and gives no preview button', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<Image src="a.png" />);
    fireEvent.load(slot(container, 'image-img'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('alt is missing'));
    expect(container.querySelector('button')).toBeNull();
  });

  it('alt="" is decorative: no preview unless set on purpose with a label', () => {
    const { container, rerender } = render(<Image src="a.png" alt="" />);
    fireEvent.load(slot(container, 'image-img'));
    expect(container.querySelector('button')).toBeNull();
    rerender(<Image src="a.png" alt="" preview={{ label: 'Delivery note' }} />);
    expect(screen.getByRole('button', { name: 'View preview of Delivery note' })).toBeTruthy();
  });

  it('names the trigger after the alt and shows an always-visible preview badge', () => {
    const { container } = render(<Image src="a.png" alt="Chair" />);
    fireEvent.load(slot(container, 'image-img'));
    const btn = screen.getByRole('button', { name: 'View preview of Chair' });
    expect(btn).toBeTruthy();
    expect(container.querySelector('span[aria-hidden="true"].pointer-events-none')).toBeTruthy();
  });

  it('fallback picture: honest alt and no preview', () => {
    const { container } = render(<Image src="bad.png" fallback="fb.png" alt="Chair" />);
    const img = slot(container, 'image-img');
    fireEvent.error(img);
    const shown = slot(container, 'image-img');
    expect(shown.getAttribute('src')).toBe('fb.png');
    fireEvent.load(shown);
    expect(shown.getAttribute('alt')).toBe('Image failed to load: Chair');
    expect(container.querySelector('button')).toBeNull();
  });

  it('error says what failed and "Try again" loads src again', () => {
    // the test DOM marks every image complete at once; a real browser starts the new request as not complete
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false);
    const { container } = render(<Image src="bad.png" alt="Chair" />);
    const first = slot(container, 'image-img');
    fireEvent.error(first);
    expect(slot(container, 'image-error').textContent).toContain('Image failed to load: Chair');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    const second = slot(container, 'image-img');
    expect(second).not.toBe(first); // remounted, so the browser fetches again
    expect(slot(container, 'image-error')).toBeNull();
    fireEvent.load(second);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'View preview of Chair' }));
  });
});

describe('Image preview', () => {
  const items = [
    { src: 'a.png', alt: 'A' },
    { src: 'b.png', alt: 'B' },
    { src: 'c.png', alt: 'C' },
  ];

  it('announces "Image 2 of 3: B" and PageDown / PageUp step through the group', () => {
    render(<Image.PreviewGroup items={items} preview={{ open: true }} />);
    const dialog = screen.getByRole('dialog');
    const live = dialog.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('Image 1 of 3: A');
    fireEvent.keyDown(dialog, { key: 'PageDown' });
    expect(live.textContent).toBe('Image 2 of 3: B');
    fireEvent.keyDown(dialog, { key: 'PageUp' });
    expect(live.textContent).toBe('Image 1 of 3: A');
  });

  it('keeps the focus in the dialog when the next button reaches the last image', () => {
    render(<Image.PreviewGroup items={items} preview={{ open: true }} />);
    const next = screen.getByRole('button', { name: 'Next image' });
    next.focus();
    fireEvent.click(next);
    fireEvent.click(next);
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Previous image' }));
  });

  it('zoomed in: arrows and pan buttons move the image, without dragging', () => {
    const size = (w, h) => (el) => (el.tagName === 'IMG' ? { w: 400, h: 300 } : { w, h });
    const dims = size(800, 600);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function () {
      return dims(this).w;
    });
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function () {
      return dims(this).h;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function () {
      return dims(this).w;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () {
      return dims(this).h;
    });
    render(<Image.PreviewGroup items={items} preview={{ open: true }} />);
    const dialog = screen.getByRole('dialog');
    const img = dialog.querySelector('img');
    expect(screen.queryByRole('button', { name: 'Pan right' })).toBeNull();
    act(() => {
      for (let i = 0; i < 3; i++) fireEvent.keyDown(dialog, { key: '+' }); // 3.375x: 1350 px wide, may move 275 px
    });
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(img.style.transform).toContain('translate3d(-80px, 0px');
    fireEvent.click(screen.getByRole('button', { name: 'Pan left' }));
    expect(img.style.transform).toContain('translate3d(0px, 0px');
    fireEvent.keyDown(dialog, { key: 'ArrowDown' });
    expect(img.style.transform).toContain('translate3d(0px, -60px');
    // arrows pan, so the image did not change
    expect(dialog.querySelector('[aria-live="polite"]').textContent).toBe('Image 1 of 3: A');
  });

  it('a zoom button at its limit stays focusable (aria-disabled)', () => {
    render(<Image.PreviewGroup items={items} preview={{ open: true }} />);
    const out = screen.getByRole('button', { name: 'Zoom out' });
    for (let i = 0; i < 6; i++) fireEvent.click(out);
    expect(out.getAttribute('aria-disabled')).toBe('true');
    expect(out.disabled).toBe(false);
  });

  it('a preview that fails shows the reason and "Try again"', () => {
    render(<Image src="a.png" alt="Chair" preview={{ open: true }} />);
    const dialog = screen.getByRole('dialog');
    fireEvent.error(dialog.querySelector('img'));
    expect(screen.getByRole('alert').textContent).toContain('Image failed to load: Chair');
    expect(dialog.querySelector('img')).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));
    expect(dialog.querySelector('img')).toBeTruthy();
    expect(document.activeElement).toBe(dialog);
  });

  it('the flip buttons say whether they are on', () => {
    const { container } = render(<Image src="a.png" alt="Chair" />);
    fireEvent.load(slot(container, 'image-img'));
    fireEvent.click(screen.getByRole('button', { name: 'View preview of Chair' }));
    const flip = screen.getByRole('button', { name: 'Flip horizontally' });
    expect(flip.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(flip);
    expect(flip.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Rotate left' }).hasAttribute('aria-pressed')).toBe(false);
  });
});
