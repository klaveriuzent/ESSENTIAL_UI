// DiffViewer: signs read aloud, column headings in text mode, fold toggle, change navigation, narrow view, value format.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import DiffViewer from '@/components/DiffViewer/DiffViewer.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';

const part = (el, name) => el.querySelector(`[data-slot="${name}"]`);
const parts = (el, name) => [...el.querySelectorAll(`[data-slot="${name}"]`)];

describe('DiffViewer accessibility', () => {
  it('reads every added / removed line, also whole new or gone lines, in both views', () => {
    for (const splitView of [true, false]) {
      const { container, unmount } = render(<DiffViewer oldValue={'a\nb\nold only'} newValue={'a\nB\nnew one\nnew two'} splitView={splitView} responsive={false} />);
      const signs = parts(container, 'diff-viewer-sign').filter((s) => s.textContent);
      expect(signs.every((s) => !s.closest('[aria-hidden="true"]'))).toBe(true);
      const read = signs.map((s) => s.querySelector('.sr-only')?.textContent);
      expect(read.filter((t) => t === 'added')).toHaveLength(3);
      expect(read.filter((t) => t === 'removed')).toHaveLength(2);
      // the visible sign stays, hidden from screen readers (the text above says it)
      expect(signs[0].querySelector('[aria-hidden="true"]').textContent).toMatch(/[+−]/);
      expect(signs[0].className).toMatch(/text-(danger|success)-strong/);
      unmount();
    }
  });

  it('text mode has column headings for every cell', () => {
    const { container, unmount } = render(<DiffViewer oldValue={'a\nb'} newValue={'a\nc'} oldTitle="V1" newTitle="V2" />);
    const ths = [...container.querySelectorAll('thead th[scope="col"]')];
    expect(ths.map((t) => t.textContent)).toEqual(['V1', 'V2']);
    expect(ths.map((t) => t.colSpan)).toEqual([3, 3]);
    unmount();
    const one = render(<DiffViewer oldValue={'a\nb'} newValue={'a\nc'} splitView={false} />).container;
    expect([...one.querySelectorAll('thead th[scope="col"]')].map((t) => t.textContent)).toEqual(['Before', 'After', 'Before / After']);
  });

  it('keeps the strike / underline on changed words', () => {
    const { container } = render(<DiffViewer oldValue="price 11" newValue="price 12" />);
    expect(container.querySelector('del').className).not.toContain('no-underline');
    expect(container.querySelector('ins').className).not.toContain('no-underline');
  });

  it('a fold opens and shuts with aria-expanded, and the button keeps focus', () => {
    const text = (last) => Array.from({ length: 12 }, (_, i) => (i === 11 ? last : `line ${i}`)).join('\n');
    const { container } = render(<DiffViewer oldValue={text('x')} newValue={text('y')} context={1} />);
    const button = part(container, 'diff-viewer-fold');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    const before = parts(container, 'diff-viewer-line').length;
    button.focus();
    fireEvent.click(button);
    expect(part(container, 'diff-viewer-fold')).toBe(button);
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(parts(container, 'diff-viewer-line').length).toBeGreaterThan(before);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(parts(container, 'diff-viewer-line')).toHaveLength(before);
  });

  it('moves to the next / previous change and announces "n of m"', () => {
    const text = (a, b) => ['x', a, 'x', 'x', 'x', 'x', b, 'x'].join('\n');
    const { container } = render(<DiffViewer oldValue={text('1', '2')} newValue={text('one', 'two')} context={Infinity} />);
    const prev = screen.getByRole('button', { name: 'Previous change' });
    const next = screen.getByRole('button', { name: 'Next change' });
    expect(prev.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(next);
    expect(screen.getByRole('status').textContent).toBe('Change 1 of 2');
    expect(container.querySelector('[data-change="0"]').className).toContain('outline-primary');
    fireEvent.click(next);
    expect(screen.getByRole('status').textContent).toBe('Change 2 of 2');
    expect(next.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(next); // at the end: nothing happens
    expect(screen.getByRole('status').textContent).toBe('Change 2 of 2');
    fireEvent.keyDown(next, { key: 'p' });
    expect(screen.getByRole('status').textContent).toBe('Change 1 of 2');
    expect(document.activeElement === next || document.activeElement === document.body).toBe(true);
  });

  it('no navigation without changes or when turned off', () => {
    render(<DiffViewer oldValue="a" newValue="a" />);
    expect(screen.queryByRole('button', { name: 'Next change' })).toBeNull();
    render(<DiffViewer oldValue="a" newValue="b" showNavigation={false} />);
    expect(screen.queryByRole('button', { name: 'Next change' })).toBeNull();
  });

  it('a narrow split view shows one column', () => {
    const rect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      return this.getAttribute?.('data-slot') === 'diff-viewer' ? { width: 375, height: 300, top: 0, left: 0, right: 375, bottom: 300, x: 0, y: 0 } : rect.call(this);
    };
    try {
      const { container, unmount } = render(<DiffViewer oldValue={'a\nb'} newValue={'a\nc'} />);
      expect(container.querySelectorAll('thead th')).toHaveLength(3); // one column: old no., new no., text
      unmount();
      const wide = render(<DiffViewer oldValue={'a\nb'} newValue={'a\nc'} responsive={300} />).container;
      expect(wide.querySelectorAll('thead th')).toHaveLength(2);
    } finally {
      Element.prototype.getBoundingClientRect = rect;
    }
  });

  it('record mode formats numbers and dates without render', () => {
    const { container, unmount } = render(<DiffViewer oldValue={{ total: 12450000, due: new Date(2026, 0, 5) }} newValue={{ total: 12200000, due: new Date(2026, 0, 9) }} />);
    expect(container.textContent).toContain('12.450.000');
    expect(container.textContent).toContain('12.200.000');
    expect(container.textContent).toContain('−250.000');
    expect(container.textContent).toContain('5 Januari 2026');
    unmount();
    const en = render(
      <ConfigProvider locale={{ global: { numberLocale: 'en-US' } }}>
        <DiffViewer oldValue={{ total: 1500 }} newValue={{ total: 2500 }} />
      </ConfigProvider>
    ).container;
    expect(en.textContent).toContain('1,500');
  });
});
