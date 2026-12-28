// Popups aimed at <body> render inside the full-screen element while one is in full screen.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { createPortal } from '@/components/ConfigProvider/portal.tsx';

function Pop({ target }) {
  return createPortal(<p data-testid="pop">Hi</p>, target);
}

afterEach(() => {
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null });
});

describe('createPortal and full screen', () => {
  it('renders on body when nothing is in full screen', () => {
    const { getByTestId } = render(<Pop target={document.body} />);
    const p = getByTestId('pop');
    expect([p.parentElement, p.parentElement.parentElement]).toContain(document.body);
  });

  it('renders inside the full-screen element instead of body', () => {
    const box = document.createElement('div');
    document.body.appendChild(box);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => box });
    const { getByTestId } = render(<Pop target={document.body} />);
    expect(box.contains(getByTestId('pop'))).toBe(true);
    box.remove();
  });

  it('keeps an explicit container that is not body', () => {
    const box = document.createElement('div');
    const own = document.createElement('section');
    document.body.append(box, own);
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => box });
    const { getByTestId } = render(<Pop target={own} />);
    expect(own.contains(getByTestId('pop'))).toBe(true);
    box.remove();
    own.remove();
  });
});
