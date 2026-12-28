// AdminLayout accessibility: the open mobile sidebar is a modal dialog (Tab trapped, page behind inert),
// desktop is unchanged, `main` is busy while loading and the end of loading is announced; AppFooter
// keeps `extra` on narrow screens.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminLayout, { useAdminLayout } from '@/components/AdminLayout/AdminLayout.tsx';
import AppFooter from '@/components/AppFooter/AppFooter.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

function mockScreen(mobile) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: mobile,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

function Toggle() {
  const { toggle, mobileOpen, collapsed, isMobile, siderId } = useAdminLayout();
  return (
    <button type="button" data-testid="toggle" onClick={toggle} aria-controls={siderId} aria-expanded={isMobile ? mobileOpen : !collapsed}>
      menu
    </button>
  );
}

const Sider = () => (
  <aside>
    <a href="#a" data-testid="first">
      A
    </a>
    <a href="#b" data-testid="last">
      B
    </a>
  </aside>
);

const shell = (props = {}) => (
  <AdminLayout header={<Toggle />} sider={<Sider />} {...props}>
    <button type="button" data-testid="content">
      content
    </button>
  </AdminLayout>
);

const slot = (c, name) => c.querySelector(`[data-slot="${name}"]`);

describe('AdminLayout on mobile', () => {
  let rects;
  beforeEach(() => {
    mockScreen(true);
    // getFocusable skips elements without a box; give every element one
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{ width: 1, height: 1 }]);
  });
  afterEach(() => {
    rects.mockRestore();
    vi.restoreAllMocks();
  });

  it('the open menu is a named modal dialog, the page behind it is inert, Tab cycles inside the menu', () => {
    const { container, getByTestId } = render(shell());
    const toggle = getByTestId('toggle');
    const wrapper = container.querySelector('#' + CSS.escape(toggle.getAttribute('aria-controls')));
    expect(wrapper).toBeTruthy();
    expect(wrapper.contains(getByTestId('first'))).toBe(true);
    expect(wrapper.getAttribute('role')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(wrapper.getAttribute('role')).toBe('dialog');
    expect(wrapper.getAttribute('aria-modal')).toBe('true');
    expect(wrapper.getAttribute('aria-label')).toBe('Main menu');
    expect(slot(container, 'admin-layout-body').hasAttribute('inert')).toBe(true);

    const first = getByTestId('first');
    const last = getByTestId('last');
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('Escape closes the menu, focus goes back to the menu button, the trap and inert end', () => {
    const { container, getByTestId } = render(shell());
    const toggle = getByTestId('toggle');
    toggle.focus();
    fireEvent.click(toggle);
    getByTestId('first').focus();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
    expect(slot(container, 'admin-layout-body').hasAttribute('inert')).toBe(false);
    const wrapper = container.querySelector('#' + CSS.escape(toggle.getAttribute('aria-controls')));
    expect(wrapper.getAttribute('role')).toBeNull();
    // Tab is no longer kept inside the menu
    const content = getByTestId('content');
    content.focus();
    const e = fireEvent.keyDown(content, { key: 'Tab' });
    expect(e).toBe(true); // not prevented
    expect(document.activeElement).toBe(content);
  });

  it('the dialog name follows the locale', () => {
    const { container, getByTestId } = render(<ConfigProvider locale={idID}>{shell()}</ConfigProvider>);
    fireEvent.click(getByTestId('toggle'));
    expect(container.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('Menu utama');
  });
});

describe('AdminLayout on desktop', () => {
  beforeEach(() => mockScreen(false));
  afterEach(() => vi.restoreAllMocks());

  it('no dialog, no trap, content not inert; aria-expanded follows collapsed', () => {
    const onCollapse = vi.fn();
    const { container, getByTestId } = render(shell({ onCollapse }));
    const toggle = getByTestId('toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(onCollapse).toHaveBeenCalledWith(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(slot(container, 'admin-layout-body').hasAttribute('inert')).toBe(false);
    const last = getByTestId('last');
    last.focus();
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(true);
  });
});

describe('AdminLayout loading', () => {
  it('main is aria-busy while loading; the end is announced in a status line; the bar is named from the locale', async () => {
    const { container, rerender } = render(<AdminLayout>x</AdminLayout>);
    const main = slot(container, 'admin-layout-main');
    const status = () => document.querySelector('[role="status"]');
    expect(main.hasAttribute('aria-busy')).toBe(false);
    expect(status().textContent).toBe('');

    rerender(
      <ConfigProvider locale={idID}>
        <AdminLayout loading>x</AdminLayout>
      </ConfigProvider>
    );
    expect(slot(document.body, 'admin-layout-main').getAttribute('aria-busy')).toBe('true');
    // the bar itself shows after its 200 ms delay
    expect((await screen.findByRole('progressbar', {}, { timeout: 1000 })).getAttribute('aria-label')).toBe('Memuat…');
    expect(status().textContent).toBe('');

    rerender(
      <ConfigProvider locale={idID}>
        <AdminLayout loading={false}>x</AdminLayout>
      </ConfigProvider>
    );
    expect(slot(document.body, 'admin-layout-main').hasAttribute('aria-busy')).toBe(false);
    expect(status().textContent).toBe('Halaman selesai dimuat');
  });

  it('nothing is announced when it never loaded', () => {
    render(<AdminLayout loading={false}>x</AdminLayout>);
    expect(document.querySelector('[role="status"]').textContent).toBe('');
  });
});

describe('AppFooter', () => {
  it('extra stays visible on narrow screens: the row wraps instead', () => {
    const { container } = render(<AppFooter extra="v1.2">© 2026</AppFooter>);
    const root = slot(container, 'app-footer');
    expect(root.className).toContain('flex-wrap');
    const extra = slot(container, 'app-footer-extra');
    expect(extra.textContent).toBe('v1.2');
    expect(extra.className).not.toContain('hidden');
  });

  it('no extra element without extra; 0 still shows', () => {
    const { container, rerender } = render(<AppFooter>x</AppFooter>);
    expect(slot(container, 'app-footer-extra')).toBeNull();
    rerender(<AppFooter extra={0}>x</AppFooter>);
    expect(slot(container, 'app-footer-extra').textContent).toBe('0');
  });
});
