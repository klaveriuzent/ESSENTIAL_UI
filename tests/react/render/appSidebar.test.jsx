// AppSidebar: icon-mode tooltips and current-page marker, buttons for non-links, keyboard, loading / empty,
// disabled reasons, group labels and the fallback logo.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import AdminLayout from '@/components/AdminLayout/AdminLayout.tsx';
import AppSidebar from '@/components/AppSidebar/AppSidebar.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const items = [
  { key: 'home', label: 'Home', href: '/home' },
  { key: 'pr', label: 'Requests', extra: <b>3</b>, children: [{ key: 'pr-list', label: 'List' }, { key: 'pr-new', label: 'New' }] },
  { type: 'group', label: 'Other', children: [{ key: 'help', label: 'Help', disabled: true, disabledReason: 'Under repair' }] },
];

const shell = (sider, layout = {}) => render(<AdminLayout {...layout} sider={sider}>x</AdminLayout>);
const item = (c, key) => c.querySelector(`[data-menu-key="${key}"]`);

// jsdom has no layout: getFocusable() skips elements without client rects
let rects;
beforeEach(() => {
  rects = vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(() => [{}]);
});
afterEach(() => {
  rects.mockRestore();
  vi.useRealTimers();
});

describe('AppSidebar', () => {
  it('uses buttons for submenu parents and items without href, links for the rest', () => {
    const { container } = shell(<AppSidebar items={[...items, { key: 'nohref', label: 'No link' }]} />);
    expect(item(container, 'home').tagName).toBe('A');
    expect(item(container, 'home').getAttribute('href')).toBe('/home');
    expect(item(container, 'pr').tagName).toBe('BUTTON');
    expect(item(container, 'pr').getAttribute('type')).toBe('button');
    expect(item(container, 'nohref').tagName).toBe('BUTTON');
    expect(item(container, 'pr').getAttribute('aria-controls')).toBe(container.querySelector('[data-submenu] ul').id);
  });

  it('click on an item without href still selects it and calls onClick', () => {
    const onClick = vi.fn();
    const onSelect = vi.fn();
    const { container } = shell(<AppSidebar items={[{ key: 'a', label: 'A' }]} onClick={onClick} onSelect={onSelect} />);
    fireEvent.click(item(container, 'a'));
    expect(onClick.mock.calls[0][0].key).toBe('a');
    expect(onSelect.mock.calls[0][0].selectedKeys).toEqual(['a']);
    expect(item(container, 'a').getAttribute('aria-current')).toBe('page');
  });

  it('icon mode: aria-expanded is false, the parent of the current page gets aria-current and a mark', () => {
    const { container } = shell(<AppSidebar items={items} defaultSelectedKeys={['pr-list']} />, { defaultCollapsed: true });
    const pr = item(container, 'pr');
    expect(pr.getAttribute('aria-expanded')).toBe('false');
    expect(pr.getAttribute('aria-current')).toBe('true');
    expect(pr.dataset.selectedChild).toBe('true');
    expect(pr.className).toContain('bg-primary');
    expect(pr.querySelector('.rounded-full')).toBeTruthy();
    expect(pr.hasAttribute('title')).toBe(false);
    expect(container.querySelector('[data-submenu]').hasAttribute('inert')).toBe(true);
  });

  it('wide mode: the open parent has aria-expanded true and no aria-current', () => {
    const { container } = shell(<AppSidebar items={items} defaultSelectedKeys={['pr-list']} />);
    const pr = item(container, 'pr');
    expect(pr.getAttribute('aria-expanded')).toBe('true');
    expect(pr.hasAttribute('aria-current')).toBe(false);
    expect(item(container, 'pr-list').getAttribute('aria-current')).toBe('page');
  });

  it('icon mode: focus shows the label with its extra in a tooltip, also for a ReactNode label', () => {
    const { container } = shell(
      <AppSidebar items={[{ key: 'x', label: <em>Rich label</em>, extra: <b>7</b> }]} menuItemRender={(it) => <span>R:{it.label}</span>} />,
      { defaultCollapsed: true }
    );
    act(() => item(container, 'x').focus());
    const tip = document.body.querySelector('[role="tooltip"]');
    expect(tip).toBeTruthy();
    expect(tip.textContent).toBe('R:Rich label7');
    // the name is still in the item itself for screen readers
    expect(item(container, 'x').textContent).toContain('Rich label');
    act(() => item(container, 'x').blur());
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('wide mode: no label tooltip; long labels wrap instead of being cut', () => {
    const { container } = shell(<AppSidebar items={[{ key: 'x', label: 'A very long menu label that goes on and on' }]} />);
    act(() => item(container, 'x').focus());
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull();
    const label = container.querySelector('[data-slot="app-sidebar-label"]');
    expect(label.className).toContain('break-words');
    expect(label.className).not.toContain('truncate');
    expect(item(container, 'x').className).not.toContain('whitespace-nowrap');
  });

  it('items are at least 44px tall and show a focus ring', () => {
    const { container } = shell(<AppSidebar title="P" items={items} />);
    const cls = item(container, 'home').className;
    expect(cls).toContain('min-h-11');
    expect(cls).toContain('focus-visible:ring-2');
    expect(container.querySelector('[data-slot="app-sidebar-brand"]').className).toContain('focus-visible:ring-2');
  });

  it('disabled item with a reason: focusable, described, tooltip; without a reason it stays out of Tab', () => {
    const { container } = shell(<AppSidebar items={[...items, { key: 'off', label: 'Off', disabled: true }]} />);
    const help = item(container, 'help');
    expect(help.getAttribute('aria-disabled')).toBe('true');
    expect(help.hasAttribute('tabindex')).toBe(false);
    const desc = document.getElementById(help.getAttribute('aria-describedby'));
    expect(desc.textContent).toBe('Under repair');
    act(() => help.focus());
    expect(document.body.querySelector('[role="tooltip"]').textContent).toBe('Under repair');
    expect(item(container, 'off').getAttribute('tabindex')).toBe('-1');
    expect(item(container, 'off').hasAttribute('aria-describedby')).toBe(false);
    fireEvent.click(help);
    expect(help.hasAttribute('aria-current')).toBe(false);
  });

  it('group titles label their list', () => {
    const { container } = shell(<AppSidebar items={items} />);
    const title = container.querySelector('[data-slot="app-sidebar-group-title"]');
    const list = container.querySelector('[data-slot="app-sidebar-group"] > ul');
    expect(title.id).toBeTruthy();
    expect(list.getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('Right on an open submenu moves into it, Left goes back to the parent; icon mode Left does not expand', () => {
    const { container } = shell(<AppSidebar items={items} defaultOpenKeys={['pr']} />);
    const nav = container.querySelector('nav');
    const pr = item(container, 'pr');
    act(() => pr.focus());
    fireEvent.keyDown(nav, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(item(container, 'pr-list'));
    fireEvent.keyDown(nav, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(pr);
    fireEvent.keyDown(nav, { key: 'ArrowLeft' });
    expect(pr.getAttribute('aria-expanded')).toBe('false');
  });

  it('icon mode: Left on a parent keeps the sidebar collapsed', () => {
    const onCollapse = vi.fn();
    const { container } = shell(<AppSidebar items={items} defaultOpenKeys={['pr']} />, { defaultCollapsed: true, onCollapse });
    const pr = item(container, 'pr');
    act(() => pr.focus());
    fireEvent.keyDown(container.querySelector('nav'), { key: 'ArrowLeft' });
    expect(onCollapse).not.toHaveBeenCalled();
    expect(pr.getAttribute('aria-expanded')).toBe('false');
  });

  it('loading shows placeholder rows and a status; empty items show the locale text', () => {
    const { container, rerender } = render(
      <AdminLayout sider={<AppSidebar items={items} loading />}>x</AdminLayout>
    );
    const nav = container.querySelector('nav');
    expect(nav.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelectorAll('[data-slot="app-sidebar-skeleton"]').length).toBeGreaterThan(0);
    expect(nav.querySelector('[role="status"]').textContent).toBe('Loading menu…');
    expect(item(container, 'home')).toBeNull();
    rerender(<AdminLayout sider={<AppSidebar items={[]} />}>x</AdminLayout>);
    expect(nav.hasAttribute('aria-busy')).toBe(false);
    expect(container.querySelector('[data-slot="app-sidebar-empty"]').textContent).toBe('No menu items');
    rerender(
      <ConfigProvider locale={idID}>
        <AdminLayout sider={<AppSidebar />}>x</AdminLayout>
      </ConfigProvider>
    );
    expect(container.querySelector('[data-slot="app-sidebar-empty"]').textContent).toBe('Belum ada menu');
  });

  it('fallback logo: first letter of a text title, hidden from screen readers; nothing for a non-text title', () => {
    const { container, rerender } = shell(<AppSidebar title="  portal" />);
    const logo = container.querySelector('[data-slot="app-sidebar-logo"]');
    expect(logo.textContent).toBe('p');
    expect(logo.getAttribute('aria-hidden')).toBe('true');
    rerender(<AdminLayout sider={<AppSidebar title={<b>Portal</b>} />}>x</AdminLayout>);
    expect(container.querySelector('[data-slot="app-sidebar-logo"]')).toBeNull();
    rerender(<AdminLayout sider={<AppSidebar title="" />}>x</AdminLayout>);
    expect(container.querySelector('[data-slot="app-sidebar-logo"]')).toBeNull();
  });
});
