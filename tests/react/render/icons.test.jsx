import { describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Select from '@/components/Select/Select.tsx';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import Modal from '@/components/Modal/Modal.tsx';
import Table from '@/components/Table/Table.tsx';
import Collapse from '@/components/Collapse/Collapse.tsx';
import Pagination from '@/components/Pagination/Pagination.tsx';
import Alert from '@/components/Alert/Alert.tsx';
import { setDetachedIcons } from '@/components/ConfigProvider/icons.ts';

/** A stand-in icon that says which built-in it replaces and keeps the props it got. */
function testIcon(name) {
  const TestIcon = ({ className, size, strokeWidth, ...rest }) => (
    <svg data-icon={name} data-size={size} data-stroke={strokeWidth} className={className} {...rest} />
  );
  TestIcon.displayName = `Test${name}`;
  return TestIcon;
}

const NAMES = ['Calendar', 'Check', 'ChevronDown', 'ChevronLeft', 'ChevronRight', 'ChevronUp', 'ChevronsLeft', 'ChevronsRight', 'CircleX', 'Info', 'X'];
const ICONS = Object.fromEntries(NAMES.map((n) => [n, testIcon(n)]));

const icon = (container, name) => container.querySelector(`[data-icon="${name}"]`);
const custom = (name) => document.body.querySelectorAll(`[data-icon="${name}"]`);

describe('ConfigProvider icons', () => {
  it('Select: the arrow and the check mark of the chosen option (in the popup portal)', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ConfigProvider icons={ICONS}>
        <Select aria-label="Vendor" defaultValue="a" options={[{ value: 'a', label: 'PT Alfa' }, { value: 'b', label: 'CV Beta' }]} />
      </ConfigProvider>
    );
    expect(icon(container, 'ChevronDown')).not.toBeNull();
    await user.click(screen.getByRole('combobox', { name: 'Vendor' }));
    const list = screen.getByRole('listbox');
    expect(container.contains(list)).toBe(false); // rendered in a portal
    expect(list.querySelector('[data-icon="Check"]')).not.toBeNull();
  });

  it('DatePicker: the field icon and the month arrows in the popup', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ConfigProvider icons={ICONS}>
        <DatePicker aria-label="Tanggal" defaultValue="2026-01-10" />
      </ConfigProvider>
    );
    expect(icon(container, 'Calendar')).not.toBeNull();
    await user.click(screen.getByRole('combobox', { name: 'Tanggal' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('[data-icon="ChevronLeft"]')).not.toBeNull();
    expect(dialog.querySelector('[data-icon="ChevronsRight"]')).not.toBeNull();
  });

  it('Modal: the close button (portal)', () => {
    render(
      <ConfigProvider icons={ICONS}>
        <Modal open title="Persetujuan" onCancel={() => {}}>
          Isi
        </Modal>
      </ConfigProvider>
    );
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.querySelector('[data-icon="X"]')).not.toBeNull();
  });

  it('Modal.info: the type icon, in its own root, from the app provider', async () => {
    render(<ConfigProvider icons={ICONS}>app</ConfigProvider>);
    let dlg;
    await act(async () => {
      dlg = Modal.info({ title: 'Info', content: 'Tersimpan' });
    });
    await waitFor(() => expect(custom('Info').length).toBe(1));
    await act(async () => dlg.destroy());
    setDetachedIcons(null);
  });

  it('Table: the sort arrows', () => {
    const { container } = render(
      <ConfigProvider icons={ICONS}>
        <Table rowKey="id" columns={[{ title: 'Nomor', dataIndex: 'no', sorter: (a, b) => a.no.localeCompare(b.no) }]} dataSource={[{ id: 1, no: 'PO-1' }]} />
      </ConfigProvider>
    );
    expect(icon(container, 'ChevronUp')).not.toBeNull();
    expect(icon(container, 'ChevronDown')).not.toBeNull();
  });

  it('Collapse: the expand arrow, with the props a built-in icon gets', () => {
    const { container } = render(
      <ConfigProvider icons={ICONS}>
        <Collapse items={[{ key: '1', label: 'Syarat pembayaran', children: '30 hari' }]} />
      </ConfigProvider>
    );
    const el = icon(container, 'ChevronRight');
    expect(el).not.toBeNull();
    expect(el.getAttribute('class')).toContain('size-4');
  });

  it('Pagination: previous / next', () => {
    const { container } = render(
      <ConfigProvider icons={ICONS}>
        <Pagination total={100} />
      </ConfigProvider>
    );
    expect(icon(container, 'ChevronLeft')).not.toBeNull();
    expect(icon(container, 'ChevronRight')).not.toBeNull();
  });

  it('nested providers merge per name; own icon props still win; no provider keeps the built-ins', () => {
    const Other = testIcon('OtherX');
    const { container } = render(
      <>
        <ConfigProvider icons={{ Info: ICONS.Info }}>
          <ConfigProvider icons={{ X: Other }}>
            <Alert message="Catatan" showIcon closable />
          </ConfigProvider>
          <Alert message="Catatan" showIcon closable closeIcon={<b data-own="close">x</b>} />
        </ConfigProvider>
        <section data-testid="plain">
          <Alert message="Biasa" showIcon closable />
        </section>
      </>
    );
    expect(container.querySelectorAll('[data-icon="Info"]').length).toBe(2);
    expect(container.querySelectorAll('[data-icon="OtherX"]').length).toBe(1);
    expect(container.querySelector('[data-own="close"]')).not.toBeNull();
    const plain = screen.getByTestId('plain');
    expect(plain.querySelector('[data-icon]')).toBeNull();
    expect(plain.querySelectorAll('svg').length).toBe(2);
  });
});

describe('Icon names', () => {
  it('aria-label or title makes a named image; without a name it stays hidden', async () => {
    const { Check } = await import('@/lib/icons.tsx');
    const { container } = render(
      <>
        <Check aria-label="Selesai" data-t="label" />
        <Check title="Selesai" data-t="title" />
        <Check data-t="plain" />
        <Check aria-hidden="true" role="presentation" data-t="own" />
      </>
    );
    const svg = (t) => container.querySelector(`[data-t="${t}"]`);
    expect(svg('label').getAttribute('role')).toBe('img');
    expect(svg('label').getAttribute('aria-label')).toBe('Selesai');
    expect(svg('label').hasAttribute('aria-hidden')).toBe(false);
    expect(svg('title').getAttribute('role')).toBe('img');
    expect(svg('title').hasAttribute('title')).toBe(false);
    expect(svg('title').querySelector('title').textContent).toBe('Selesai');
    expect(svg('title').hasAttribute('aria-hidden')).toBe(false);
    expect(screen.getAllByRole('img', { name: 'Selesai' }).length).toBe(2);
    expect(svg('plain').getAttribute('aria-hidden')).toBe('true');
    expect(svg('plain').hasAttribute('role')).toBe(false);
    expect(svg('plain').querySelector('title')).toBeNull();
    expect(svg('own').getAttribute('role')).toBe('presentation');
  });
});
