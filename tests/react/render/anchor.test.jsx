// Anchor: links to sections, the section at the top is marked while scrolling, a click scrolls there,
// non-hash links stay plain links, ConfigProvider locale.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Anchor from '@/components/Anchor/Anchor.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const items = [
  { href: '#vendor', title: 'Vendor' },
  { href: '#lines', title: 'Lines', children: [{ href: '#tax', title: 'Tax' }] },
  { href: '/help', title: 'Help' },
];

// sections whose screen position the test sets (happy-dom does no layout)
let tops;
function sections() {
  for (const id of ['vendor', 'lines', 'tax']) {
    const el = document.createElement('section');
    el.id = id;
    el.getBoundingClientRect = () => ({ top: tops[id], bottom: tops[id] + 100, left: 0, right: 0, width: 0, height: 100 });
    document.body.append(el);
  }
}
const scroll = async (next) => {
  tops = { ...tops, ...next };
  await act(async () => {
    window.dispatchEvent(new Event('scroll'));
    await new Promise((r) => setTimeout(r, 30));
  });
};

// Sets the address without an event, as browsers do: happy-dom also fires a late hashchange for replaceState.
const setAddress = async (hash) => {
  const swallow = (e) => e.stopImmediatePropagation();
  window.addEventListener('hashchange', swallow, { capture: true });
  window.history.replaceState(null, '', hash);
  await new Promise((r) => setTimeout(r, 20));
  window.removeEventListener('hashchange', swallow, { capture: true });
};

beforeEach(() => {
  window.history.replaceState(null, '', window.location.pathname);
  tops = { vendor: 0, lines: 800, tax: 1200 };
  sections();
  window.scrollTo = vi.fn();
  vi.spyOn(window.history, 'pushState');
  vi.spyOn(window.history, 'replaceState');
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('Anchor', () => {
  it('a labelled nav of links; nested links indented; sticky by default', () => {
    const { container } = render(<Anchor items={items} offsetTop={64} id="toc" />);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(nav.id).toBe('toc');
    expect(nav.className).toContain('sticky');
    expect(nav.style.top).toBe('64px');
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#vendor', '#lines', '#tax', '/help']);
    expect(links[2].style.paddingLeft).toBe('24px');
    expect(part(container, 'anchor-list').className).toContain('border-l');
  });

  it('the section at the top is marked while scrolling; onChange', async () => {
    const onChange = vi.fn();
    render(<Anchor items={items} onChange={onChange} />);
    await scroll({});
    expect(screen.getByRole('link', { name: 'Vendor' }).getAttribute('aria-current')).toBe('location');
    expect(onChange).toHaveBeenLastCalledWith('#vendor');
    await scroll({ vendor: -900, lines: 2, tax: 400 });
    expect(screen.getByRole('link', { name: 'Lines' }).getAttribute('aria-current')).toBe('location');
    expect(screen.getByRole('link', { name: 'Vendor' }).hasAttribute('aria-current')).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith('#lines');
  });

  it('a click scrolls to the section and writes the hash; replace / updateHash', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Anchor items={items} offsetTop={64} onClick={onClick} />);
    fireEvent.click(screen.getByRole('link', { name: 'Tax' }));
    expect(onClick).toHaveBeenCalledWith(expect.anything(), { href: '#tax', title: 'Tax' });
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1200 - 64, behavior: expect.any(String) });
    expect(window.history.pushState).toHaveBeenCalledWith(null, '', '#tax');
    expect(screen.getByRole('link', { name: 'Tax' }).getAttribute('aria-current')).toBe('location');

    rerender(<Anchor items={items} replace />);
    fireEvent.click(screen.getByRole('link', { name: 'Vendor' }));
    expect(window.history.replaceState).toHaveBeenCalledWith(null, '', '#vendor');

    window.history.pushState.mockClear();
    rerender(<Anchor items={items} updateHash={false} />);
    fireEvent.click(screen.getByRole('link', { name: 'Lines' }));
    expect(window.history.pushState).not.toHaveBeenCalled();
  });

  it('plain links, missing sections, prevented clicks and new-tab clicks are left alone', () => {
    const onClick = vi.fn((e, link) => link.href === '#lines' && e.preventDefault());
    render(<Anchor items={[...items, { href: '#nowhere', title: 'Nowhere' }]} onClick={onClick} />);
    for (const name of ['Help', 'Nowhere', 'Lines']) {
      const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      screen.getByRole('link', { name }).dispatchEvent(ev);
      if (name !== 'Lines') expect(ev.defaultPrevented).toBe(false);
    }
    fireEvent.click(screen.getByRole('link', { name: 'Tax' }), { ctrlKey: true });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('horizontal: one row, no nesting; affix off; getCurrentAnchor; locale', async () => {
    const { container } = render(
      <ConfigProvider locale={{ Anchor: { label: 'Di halaman ini' } }}>
        <Anchor items={items} direction="horizontal" affix={false} getCurrentAnchor={() => '#lines'} />
      </ConfigProvider>
    );
    const nav = screen.getByRole('navigation', { name: 'Di halaman ini' });
    expect(nav.className).not.toContain('sticky');
    expect(part(container, 'anchor-list').className).toContain('overflow-x-auto');
    expect(screen.queryByRole('link', { name: 'Tax' })).toBeNull();
    await scroll({});
    expect(screen.getByRole('link', { name: 'Lines' }).getAttribute('aria-current')).toBe('location');
  });

  it('a scroll area of its own', async () => {
    const area = document.createElement('div');
    area.getBoundingClientRect = () => ({ top: 0 });
    area.scrollTo = vi.fn();
    document.body.append(area);
    render(<Anchor items={items} getContainer={() => area} />);
    fireEvent.click(screen.getByRole('link', { name: 'Lines' }));
    expect(area.scrollTo).toHaveBeenCalledWith({ top: 800, behavior: expect.any(String) });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('a click moves focus to the section (tabindex -1 when needed), without scrolling again', () => {
    render(<Anchor items={items} />);
    const tax = document.getElementById('tax');
    fireEvent.click(screen.getByRole('link', { name: 'Tax' }));
    expect(tax.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(tax);
  });

  it('no links: no nav', () => {
    const { container } = render(<Anchor items={[]} />);
    expect(container.querySelector('nav')).toBeNull();
    render(<Anchor items={[{ title: 'no href' }]} />);
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('a link to a missing section warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Anchor items={[{ href: '#missing-once', title: 'Missing' }]} />);
    fireEvent.click(screen.getByRole('link', { name: 'Missing' }));
    fireEvent.click(screen.getByRole('link', { name: 'Missing' }));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('missing-once');
  });

  it('sticky vertical list fits the screen and scrolls itself; horizontal titles as tooltips', () => {
    const { rerender } = render(<Anchor items={items} offsetTop={64} />);
    const nav = screen.getByRole('navigation');
    expect(nav.style.maxHeight).toBe('calc(100vh - 64px)');
    expect(nav.style.overflowY).toBe('auto');
    expect(screen.getByRole('link', { name: 'Vendor' }).className).not.toContain('truncate');
    expect(screen.getByRole('link', { name: 'Vendor' }).hasAttribute('title')).toBe(false);
    rerender(<Anchor items={items} direction="horizontal" />);
    expect(screen.getByRole('navigation').style.maxHeight).toBe('');
    expect(screen.getByRole('link', { name: 'Vendor' }).getAttribute('title')).toBe('Vendor');
  });

  it('the hash on load and after Back scrolls to its section (updateHash on only)', async () => {
    await setAddress('#lines');
    const { unmount } = render(<Anchor items={items} offsetTop={10} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 800 - 10, behavior: 'auto' });
    expect(screen.getByRole('link', { name: 'Lines' }).getAttribute('aria-current')).toBe('location');
    await setAddress('#tax');
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 1200 - 10, behavior: expect.any(String) });
    unmount();

    window.scrollTo.mockClear();
    render(<Anchor items={items} updateHash={false} />);
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('clicking the link already in the address adds no history entry', () => {
    window.history.replaceState(null, '', '#vendor');
    window.history.pushState.mockClear();
    render(<Anchor items={items} />);
    fireEvent.click(screen.getByRole('link', { name: 'Vendor' }));
    expect(window.history.pushState).not.toHaveBeenCalled();
  });
});
