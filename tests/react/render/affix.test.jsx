// Affix: room kept for focus while stuck (scroll-padding), and content too large for the screen does not stick.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import Affix from '@/components/Affix/Affix.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const rect = (top, height, width = 300) => () => ({ top, bottom: top + height, left: 0, right: width, width, height });
const scroll = (target = window) =>
  act(() => {
    target.dispatchEvent(new Event('scroll'));
  });
const sized = (el, h) => Object.defineProperty(el, 'offsetHeight', { configurable: true, value: h });

afterEach(() => {
  document.documentElement.removeAttribute('style');
  vi.restoreAllMocks();
});

describe('Affix', () => {
  it('while stuck at the bottom the scroll area keeps room for it; given back after', () => {
    const area = document.createElement('div');
    area.style.scrollPaddingBottom = '4px';
    area.getBoundingClientRect = rect(0, 600);
    document.body.append(area);
    const { container, unmount } = render(
      <Affix offsetBottom={8} target={() => area}>
        <div>Bar</div>
      </Affix>
    );
    const root = part(container, 'affix');
    sized(part(container, 'affix-affix'), 50);
    root.getBoundingClientRect = rect(900, 50);
    scroll(area);
    expect(part(container, 'affix-affix').style.position).toBe('fixed');
    expect(area.style.scrollPaddingBottom).toBe('58px');
    root.getBoundingClientRect = rect(100, 50);
    scroll(area);
    expect(area.style.scrollPaddingBottom).toBe('4px');
    root.getBoundingClientRect = rect(900, 50);
    scroll(area);
    expect(area.style.scrollPaddingBottom).toBe('58px');
    unmount();
    expect(area.style.scrollPaddingBottom).toBe('4px');
    area.remove();
  });

  it('stuck at the top of the page: scroll-padding-top on the document', () => {
    const { container } = render(
      <Affix offsetTop={10}>
        <div>Bar</div>
      </Affix>
    );
    sized(part(container, 'affix-affix'), 40);
    part(container, 'affix').getBoundingClientRect = rect(-5, 40, window.innerWidth);
    scroll();
    expect(document.documentElement.style.scrollPaddingTop).toBe('50px');
  });

  it('content that would cover more than a quarter of the area scrolls with it (maxCoverage)', () => {
    const onChange = vi.fn();
    const area = document.createElement('div');
    area.getBoundingClientRect = rect(0, 400);
    document.body.append(area);
    const { container, rerender } = render(
      <Affix offsetTop={0} target={() => area} onChange={onChange}>
        <div>Tall</div>
      </Affix>
    );
    sized(part(container, 'affix-affix'), 150);
    part(container, 'affix').getBoundingClientRect = rect(-20, 150);
    scroll(area);
    expect(part(container, 'affix-affix').style.position).toBe('');
    expect(onChange).not.toHaveBeenCalledWith(true);
    rerender(
      <Affix offsetTop={0} target={() => area} onChange={onChange} maxCoverage={1}>
        <div>Tall</div>
      </Affix>
    );
    scroll(area);
    expect(part(container, 'affix-affix').style.position).toBe('fixed');
    area.remove();
  });
});
