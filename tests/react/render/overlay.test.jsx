import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from '@/components/Modal/Modal.tsx';
import Tabs from '@/components/Tabs/Tabs.tsx';
import Select from '@/components/Select/Select.tsx';

function ModalHarness({ onOk, onCancel, children, ...props }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Buka dialog
      </button>
      <Modal
        open={open}
        title="Setujui PR-2026-0012"
        onOk={() => {
          onOk?.();
          setOpen(false);
        }}
        onCancel={() => {
          onCancel?.();
          setOpen(false);
        }}
        {...props}
      >
        {children ?? <p>Total Rp 4.828.500</p>}
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Modal open={false} title="Judul" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens as a labelled modal dialog and moves focus into it', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Buka dialog' }));
    const dialog = screen.getByRole('dialog', { name: 'Setujui PR-2026-0012' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent('Total Rp 4.828.500');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('Escape calls onCancel, closes, and returns focus to the opener', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ModalHarness onCancel={onCancel} />);
    const opener = screen.getByRole('button', { name: 'Buka dialog' });
    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    // the content stays mounted (keepAlive) inside a hidden wrapper, out of the accessibility tree
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.getByRole('dialog', { hidden: true }).closest('[hidden]')).not.toBeNull());
    expect(opener).toHaveFocus();
  });

  it('keyboard={false}: Escape does not close', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ModalHarness onCancel={onCancel} keyboard={false} />);
    await user.click(screen.getByRole('button', { name: 'Buka dialog' }));
    await user.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('OK, Cancel and the close button call their handlers', async () => {
    const user = userEvent.setup();
    const onOk = vi.fn();
    const onCancel = vi.fn();
    render(<ModalHarness onOk={onOk} onCancel={onCancel} />);
    const opener = screen.getByRole('button', { name: 'Buka dialog' });

    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(onOk).toHaveBeenCalledTimes(1);

    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('Tab stays inside the dialog', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Buka dialog' }));
    const dialog = screen.getByRole('dialog');
    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('Escape in a Select inside the Modal closes only the Select list', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <ModalHarness onCancel={onCancel}>
        <Select aria-label="Vendor" options={[{ value: 'alfa', label: 'PT Alfa Komputer' }]} />
      </ModalHarness>
    );
    await user.click(screen.getByRole('button', { name: 'Buka dialog' }));
    await user.click(screen.getByRole('combobox', { name: 'Vendor' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('a controlled Modal set back to closed leaves the accessibility tree at once, without CSS or transition events', async () => {
    const { rerender } = render(<Modal open title="Setujui" />);
    expect(screen.getByRole('dialog', { name: 'Setujui' })).toBeInTheDocument();
    rerender(<Modal open={false} title="Setujui" />);
    expect(screen.queryByRole('dialog')).toBeNull(); // inert + aria-hidden while it animates out
    await waitFor(() => expect(screen.getByRole('dialog', { hidden: true }).closest('[hidden]')).not.toBeNull());
  });

  it('footer={null} hides the buttons', async () => {
    render(<Modal open title="Info" footer={null} />);
    expect(screen.queryByRole('button', { name: 'OK' })).toBeNull();
  });
});

const TABS = [
  { key: 'detail', label: 'Detail', children: 'Isi detail' },
  { key: 'items', label: 'Barang', children: 'Isi barang' },
  { key: 'history', label: 'Riwayat', children: 'Isi riwayat', disabled: true },
  { key: 'files', label: 'Lampiran', children: 'Isi lampiran' },
];

describe('Tabs', () => {
  it('first tab is selected, linked to its panel, and the only one in the Tab order', () => {
    render(<Tabs items={TABS} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent('Isi detail');
    expect(panel).toHaveAttribute('aria-labelledby', tabs[0].id);
    expect(tabs[0]).toHaveAttribute('aria-controls', panel.id);
  });

  it('click selects a tab and reports onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs items={TABS} onChange={onChange} />);
    await user.click(screen.getByRole('tab', { name: 'Barang' }));
    expect(onChange).toHaveBeenCalledWith('items');
    expect(screen.getByRole('tab', { name: 'Barang' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Isi barang');
  });

  it('arrow keys move (skipping disabled tabs, wrapping), Home / End jump', async () => {
    const user = userEvent.setup();
    render(<Tabs items={TABS} />);
    screen.getByRole('tab', { name: 'Detail' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Barang' })).toHaveFocus();
    await user.keyboard('{ArrowRight}'); // Riwayat is disabled
    expect(screen.getByRole('tab', { name: 'Lampiran' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Lampiran' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}'); // wraps
    expect(screen.getByRole('tab', { name: 'Detail' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Lampiran' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Detail' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Lampiran' })).toHaveAttribute('aria-selected', 'true');
  });

  it('a disabled tab cannot be clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs items={TABS} onChange={onChange} />);
    // aria-disabled (not disabled): the tab stays readable and can show why it is off
    expect(screen.getByRole('tab', { name: 'Riwayat' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('tab', { name: 'Riwayat' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('controlled activeKey wins over clicks until the parent changes it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs items={TABS} activeKey="items" onChange={onChange} />);
    await user.click(screen.getByRole('tab', { name: 'Detail' }));
    expect(onChange).toHaveBeenCalledWith('detail');
    expect(screen.getByRole('tab', { name: 'Barang' })).toHaveAttribute('aria-selected', 'true');
  });

  it('visited panes stay mounted but hidden; destroyOnHidden unmounts them', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Tabs items={TABS} />);
    await user.click(screen.getByRole('tab', { name: 'Barang' }));
    expect(screen.getByText('Isi detail').closest('[role="tabpanel"]')).toHaveAttribute('hidden');
    unmount();
    render(<Tabs items={TABS} destroyOnHidden />);
    await user.click(screen.getByRole('tab', { name: 'Barang' }));
    expect(screen.queryByText('Isi detail')).toBeNull();
  });

  it('editable-card: close and add buttons report onEdit', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<Tabs type="editable-card" items={TABS.slice(0, 2)} onEdit={onEdit} />);
    await user.click(screen.getByRole('button', { name: 'Close Barang' }));
    expect(onEdit).toHaveBeenCalledWith('items', 'remove');
    await user.click(screen.getByRole('button', { name: 'Add tab' }));
    expect(onEdit).toHaveBeenCalledWith(undefined, 'add');
  });
});
