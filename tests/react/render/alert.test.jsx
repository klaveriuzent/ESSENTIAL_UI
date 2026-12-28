// Alert: role per type, icon and hidden type prefix by default, close button name and size, focus after closing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Alert from '@/components/Alert/Alert.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Alert', () => {
  let rects;
  beforeEach(() => {
    // happy-dom has no layout: count every element as shown, so focus helpers can find them
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ width: 1, height: 1 }]);
  });
  afterEach(() => rects.mockRestore());

  it('role: status by default, alert for errors, own role wins, empty role sets none', () => {
    const { container } = render(
      <>
        <Alert data-testid="info" type="info" message="A" />
        <Alert data-testid="error" type="error" message="B" />
        <Alert data-testid="own" type="error" role="status" message="C" />
        <Alert data-testid="none" role="" message="D" />
      </>
    );
    expect(screen.getByTestId('info').getAttribute('role')).toBe('status');
    expect(screen.getByTestId('error').getAttribute('role')).toBe('alert');
    expect(screen.getByTestId('own').getAttribute('role')).toBe('status');
    expect(screen.getByTestId('none').hasAttribute('role')).toBe(false);
    expect(container.querySelectorAll('[role="alert"]').length).toBe(1);
  });

  it('shows the icon by default and reads a type prefix before the message', () => {
    const { container, rerender } = render(<Alert type="warning" message="Budget almost used up" />);
    expect(part(container, 'alert-icon').querySelector('svg')).not.toBeNull();
    expect(part(container, 'alert-icon').className).toContain('text-amber-700');
    expect(part(container, 'alert-content').textContent).toBe('Warning: Budget almost used up');
    rerender(<Alert type="warning" showIcon={false} message="x" />);
    expect(part(container, 'alert-icon')).toBeNull();
    expect(container.querySelector('.sr-only').textContent).toBe('Warning: ');
  });

  it('Indonesian texts: prefix and close button name', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Alert type="error" message="Email gagal terkirim" closable />
      </ConfigProvider>
    );
    expect(container.querySelector('.sr-only').textContent).toBe('Galat: ');
    expect(part(container, 'alert-close').getAttribute('aria-label')).toBe('Tutup pesan');
  });

  it('close button: 24 px with a 44 px hit area, described by the message; solid texts keep full color', () => {
    const { container } = render(<Alert variant="solid" type="success" message="Saved" description="All rows" closable />);
    const btn = part(container, 'alert-close');
    expect(btn.getAttribute('aria-label')).toBe('Close message');
    expect(btn.className).toContain('size-6');
    expect(btn.className).toContain('before:-inset-2.5');
    expect(btn.className).not.toContain('opacity-70');
    expect(document.getElementById(btn.getAttribute('aria-describedby')).textContent).toBe('Saved');
    expect(part(container, 'alert-description').className).not.toContain('opacity');
  });

  it('long text wraps and is not clipped while open; the action moves under the text on narrow screens', () => {
    const { container } = render(<Alert message="A" action={<button type="button">Go</button>} />);
    expect(part(container, 'alert-content').className).toContain('break-words');
    expect(part(container, 'alert-box').parentElement.className).not.toContain('overflow-hidden');
    expect(part(container, 'alert-action').className).toContain('max-sm:basis-full');
  });

  it('after the × closes it, the focus moves to the next focusable element (not the body)', () => {
    render(
      <div>
        <Alert message="Saved" closable />
        <button type="button">Next</button>
      </div>
    );
    const btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
  });

  it('returnFocus: an element, a function, or false', () => {
    const target = document.createElement('button');
    document.body.append(target);
    const { rerender } = render(<Alert key="a" message="A" closable returnFocus={target} />);
    let btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(target);

    rerender(<Alert key="b" message="B" closable returnFocus={() => target} />);
    btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(target);

    rerender(<Alert key="c" message="C" closable returnFocus={false} />);
    btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(btn);
    target.remove();
  });

  it('with nothing else to focus, the focus goes to the parent instead of the body', () => {
    const { container } = render(<Alert message="Saved" closable />);
    const btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(container);
  });

  it('a prevented close keeps the focus on the button', () => {
    render(
      <div>
        <Alert message="Saved" closable onClose={(e) => e.preventDefault()} />
        <button type="button">Next</button>
      </div>
    );
    const btn = screen.getByRole('button', { name: 'Close message' });
    btn.focus();
    fireEvent.click(btn);
    expect(document.activeElement).toBe(btn);
  });
});
