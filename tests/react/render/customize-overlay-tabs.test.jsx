// Customization contract for Modal, Drawer and Tabs: data-slot on every part (Modal / Drawer render
// in a portal, so parts are looked up in document.body), classNames / styles per part, ConfigProvider
// `components` presets, and the render props (footer, closeIcon, modalRender, tabRender, indicator).
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Modal from '@/components/Modal/Modal.tsx';
import Drawer from '@/components/Drawer/Drawer.tsx';
import Tabs from '@/components/Tabs/Tabs.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('Modal', () => {
  it('marks its parts in the portal; className stays on the dialog panel', () => {
    render(
      <Modal
        open
        title="Setujui PR-0012"
        id="m1"
        className="rounded-none"
        style={{ top: 10 }}
        classNames={{ mask: 'bg-black/70', wrapper: 'pt-4', header: 'border-b-0', title: 'text-lg', body: 'px-2', footer: 'justify-start', close: 'text-danger' }}
        styles={{ body: { color: 'red' }, footer: { gap: 4 } }}
      >
        Isi
      </Modal>
    );
    const panel = screen.getByRole('dialog');
    expect(panel.dataset.slot).toBe('modal');
    expect(panel.id).toBe('m1');
    expect(panel.className).toContain('rounded-none');
    expect(panel.className).not.toContain('rounded-lg');
    expect(panel.style.top).toBe('10px');
    expect(panel.style.width).toBe('520px'); // built-in width kept
    const b = document.body;
    expect(part(b, 'modal-mask').className).toContain('bg-black/70');
    expect(part(b, 'modal-mask').className).not.toContain('bg-black/45');
    expect(part(b, 'modal-wrapper').className).toContain('pt-4');
    expect(part(b, 'modal-wrapper').className).not.toContain('pt-[100px]');
    expect(part(b, 'modal-header').className).toContain('border-b-0');
    expect(part(b, 'modal-title').className).toContain('text-lg');
    expect(part(b, 'modal-title').className).not.toContain('text-base');
    expect(panel.getAttribute('aria-labelledby')).toBe(part(b, 'modal-title').id);
    expect(part(b, 'modal-body').className).toContain('px-2');
    expect(part(b, 'modal-body').className).not.toContain('px-6');
    expect(part(b, 'modal-body').style.color).toBe('red');
    expect(part(b, 'modal-footer').className).toContain('justify-start');
    expect(part(b, 'modal-footer').className).not.toContain('justify-end');
    expect(part(b, 'modal-footer').style.gap).toBe('4px');
    expect(part(b, 'modal-close').className).toContain('text-danger');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    render(
      <ConfigProvider components={{ Modal: { width: 640, okText: 'Simpan', classNames: { body: 'bg-page' } } }}>
        <Modal open title="A" />
        <Modal open title="B" width={300} classNames={{ body: 'bg-surface' }} />
      </ConfigProvider>
    );
    const [a, b] = screen.getAllByRole('dialog');
    expect(a.style.width).toBe('640px');
    expect(b.style.width).toBe('300px');
    expect(part(a, 'modal-body').className).toContain('bg-page');
    expect(part(b, 'modal-body').className).toContain('bg-surface');
    expect(part(b, 'modal-body').className).not.toContain('bg-page');
    expect(screen.getAllByRole('button', { name: 'Simpan' })).toHaveLength(2);
  });

  it('footer as a function gets the default buttons as node and components', async () => {
    const onOk = vi.fn();
    render(
      <Modal
        open
        title="A"
        okText="Kirim"
        onOk={onOk}
        okButtonProps={{ danger: true }}
        footer={(origin, { OkBtn, CancelBtn }) => (
          <>
            <span>Catatan</span>
            <CancelBtn />
            <OkBtn />
          </>
        )}
      />
    );
    expect(screen.getByText('Catatan')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Kirim' }));
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  it('footer function returning the origin node, or null to hide', () => {
    const { rerender } = render(<Modal open title="A" footer={(origin) => origin} />);
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy();
    rerender(<Modal open title="A" footer={() => null} />);
    expect(part(document.body, 'modal-footer')).toBeNull();
  });

  it('closeIcon replaces the × icon; false hides the button', () => {
    const { rerender } = render(<Modal open title="A" closeIcon={<span>tutup</span>} />);
    expect(part(document.body, 'modal-close').textContent).toBe('tutup');
    rerender(<Modal open title="A" closeIcon={false} />);
    expect(part(document.body, 'modal-close')).toBeNull();
  });

  it('modalRender wraps the panel', () => {
    render(<Modal open title="A" modalRender={(node) => <div data-testid="wrap">{node}</div>} />);
    expect(screen.getByTestId('wrap').querySelector('[role="dialog"]')).toBeTruthy();
  });
});

describe('Drawer', () => {
  it('marks its parts in the portal; className stays on the panel', () => {
    render(
      <Drawer
        open
        title="Detail"
        extra={<button type="button">Ekspor</button>}
        footer="Kaki"
        id="d1"
        className="bg-page"
        classNames={{ mask: 'bg-black/20', header: 'py-2', title: 'text-lg', close: 'text-danger', extra: 'gap-4', body: 'p-0', footer: 'border-t-0' }}
        styles={{ body: { color: 'red' } }}
      >
        Isi
      </Drawer>
    );
    const panel = screen.getByRole('dialog');
    expect(panel.dataset.slot).toBe('drawer');
    expect(panel.id).toBe('d1');
    expect(panel.className).toContain('bg-page');
    expect(panel.className).not.toMatch(/(^| )bg-surface( |$)/);
    expect(panel.style.width).toBe('378px');
    const b = document.body;
    expect(part(b, 'drawer-mask').className).toContain('bg-black/20');
    expect(part(b, 'drawer-header').className).toContain('py-2');
    expect(part(b, 'drawer-header').className).not.toContain('py-4');
    expect(part(b, 'drawer-title').className).toContain('text-lg');
    expect(part(b, 'drawer-close').className).toContain('text-danger');
    expect(part(b, 'drawer-extra').className).toContain('gap-4');
    expect(part(b, 'drawer-extra').className).not.toContain('gap-2');
    expect(part(b, 'drawer-body').className).not.toMatch(/\bp-6\b/);
    expect(part(b, 'drawer-body').style.color).toBe('red');
    expect(part(b, 'drawer-footer').className).toContain('border-t-0');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    render(
      <ConfigProvider components={{ Drawer: { size: 'large', classNames: { body: 'p-2' } } }}>
        <Drawer open title="A" />
        <Drawer open title="B" width={500} classNames={{ body: 'p-8' }} />
      </ConfigProvider>
    );
    const [a, b] = screen.getAllByRole('dialog');
    expect(a.style.width).toBe('736px');
    expect(b.style.width).toBe('500px');
    expect(part(a, 'drawer-body').className).toContain('p-2');
    expect(part(b, 'drawer-body').className).toContain('p-8');
    expect(part(b, 'drawer-body').className).not.toContain('p-2');
  });

  it('closeIcon and drawerRender', () => {
    const { rerender } = render(<Drawer open title="A" closeIcon={<span>tutup</span>} drawerRender={(n) => <div data-testid="wrap">{n}</div>} />);
    expect(part(document.body, 'drawer-close').textContent).toBe('tutup');
    expect(screen.getByTestId('wrap').querySelector('[role="dialog"]')).toBeTruthy();
    rerender(<Drawer open title="A" closeIcon={false} />);
    expect(part(document.body, 'drawer-close')).toBeNull();
  });
});

const items = [
  { key: 'a', label: 'Semua', children: 'Isi A' },
  { key: 'b', label: 'Menunggu', children: 'Isi B', className: 'italic', classNames: { panel: 'bg-page' }, styles: { tab: { color: 'red' } } },
];

describe('Tabs', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Tabs
        items={items}
        defaultActiveKey="b"
        id="t1"
        className="gap-2"
        style={{ width: 400 }}
        tabBarExtraContent={{ left: 'L', right: 'R' }}
        classNames={{ nav: 'mb-2', list: 'gap-4', tab: 'px-1 aria-selected:text-danger', panels: 'pt-0', panel: 'p-2', extra: 'text-xs', item: 'mx-1' }}
        styles={{ panel: { color: 'blue' } }}
      />
    );
    const root = part(container, 'tabs');
    expect(root.id).toBe('t1');
    expect(root.className).toContain('gap-2');
    expect(root.style.width).toBe('400px');
    expect(part(container, 'tabs-nav').className).toContain('mb-2');
    expect(part(container, 'tabs-list').getAttribute('role')).toBe('tablist');
    expect(part(container, 'tabs-list').className).toContain('gap-4');
    expect(part(container, 'tabs-list').className).not.toContain('gap-1');
    const tabs = parts(container, 'tabs-tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].className).toContain('px-1');
    expect(tabs[0].className).not.toContain('px-3');
    expect(tabs[1].dataset.active).toBe('true');
    expect(tabs[0].dataset.active).toBeUndefined();
    expect(tabs[1].className).toContain('aria-selected:text-danger');
    // per item
    expect(tabs[1].className).toContain('italic');
    expect(tabs[1].style.color).toBe('red');
    expect(parts(container, 'tabs-item')[1].dataset.active).toBe('true');
    expect(parts(container, 'tabs-item')[0].className).toContain('mx-1');
    expect(parts(container, 'tabs-extra')).toHaveLength(2);
    expect(parts(container, 'tabs-extra')[0].className).toContain('text-xs');
    expect(part(container, 'tabs-panels').className).toContain('pt-0');
    expect(part(container, 'tabs-panels').className).not.toContain('pt-4');
    const panel = part(container, 'tabs-panel');
    expect(panel.className).toContain('p-2');
    expect(panel.className).toContain('bg-page'); // per item
    expect(panel.style.color).toBe('blue');
  });

  it('marks the add / remove buttons of editable-card', () => {
    const { container } = render(<Tabs type="editable-card" items={items} classNames={{ add: 'rounded-full', remove: 'text-danger' }} />);
    expect(part(container, 'tabs-add').className).toContain('rounded-full');
    expect(part(container, 'tabs-add').className).not.toContain('rounded-md');
    expect(parts(container, 'tabs-remove')).toHaveLength(2);
    expect(part(container, 'tabs-remove').className).toContain('text-danger');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Tabs: { size: 'small', classNames: { tab: 'font-bold' } } }}>
        <Tabs items={items} />
        <Tabs items={items} size="large" classNames={{ tab: 'font-light' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'tabs');
    expect(part(a, 'tabs-tab').className).toContain('px-2.5'); // small pills
    expect(part(a, 'tabs-tab').className).toContain('font-bold');
    expect(part(b, 'tabs-tab').className).toContain('text-base'); // large
    expect(part(b, 'tabs-tab').className).toContain('font-light');
    expect(part(b, 'tabs-tab').className).not.toContain('font-bold');
  });

  it('tabRender replaces the tab content, keeping the tab button', async () => {
    const onChange = vi.fn();
    render(<Tabs items={items} onChange={onChange} tabRender={(item, { active }) => `${item.label}${active ? ' *' : ''}`} />);
    expect(screen.getByRole('tab', { name: 'Semua *' })).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: 'Menunggu' }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tab', { name: 'Menunggu *' }).getAttribute('aria-selected')).toBe('true');
  });

  it('indicator={false} hides the ink bar of the line type', () => {
    const { container } = render(<Tabs type="line" items={items} indicator={false} />);
    expect(part(container, 'tabs-indicator')).toBeNull();
  });
});

// last: the static dialog lives in its own root and outlives the tests above
describe('Modal.confirm', () => {
  it('accepts classNames / styles in its config', async () => {
    Modal.confirm({ title: 'Hapus?', content: 'Data hilang', classNames: { footer: 'justify-center' }, styles: { body: { color: 'red' } } });
    const dialog = await screen.findByRole('alertdialog');
    expect(part(dialog, 'modal-footer').className).toContain('justify-center');
    expect(part(dialog, 'modal-body').style.color).toBe('red');
  });
});
