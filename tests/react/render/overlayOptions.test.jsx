// Overlays: changing options while open leaves the overlay alone; Modal.info runs onOk once.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from '@/components/Modal/Modal.tsx';
import Drawer from '@/components/Drawer/Drawer.tsx';
import Select from '@/components/Select/Select.tsx';

describe('useOverlay options while open', () => {
  it('changing keyboard keeps the focus and the scroll lock, and is read live', () => {
    const onCancel = vi.fn();
    const view = (keyboard) => (
      <Modal open keyboard={keyboard} title="Catatan" onCancel={onCancel} footer={null}>
        <input data-testid="note" />
      </Modal>
    );
    const { rerender, unmount } = render(view(true));
    const input = screen.getByTestId('note');
    input.focus();
    expect(document.body.style.overflow).toBe('hidden');
    rerender(view(false));
    expect(document.activeElement).toBe(input);
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
    rerender(view(true));
    expect(document.activeElement).toBe(input);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('Esc in a Select inside a Modal still closes only the list after the Modal options change', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const view = (keyboard) => (
      <Modal open keyboard={keyboard} title="Pilih" onCancel={onCancel} footer={null}>
        <Select aria-label="Gudang" options={[{ value: 'a', label: 'Gudang A' }]} />
      </Modal>
    );
    const { rerender } = render(view(true));
    await user.click(screen.getByRole('combobox', { name: 'Gudang' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    // toggled while the list is open: the dialog must not move above the list
    rerender(view(false));
    rerender(view(true));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('a Drawer keeps the focus in its input when mask changes, and the page unlocks with it', () => {
    const view = (mask) => (
      <Drawer open mask={mask} title="Filter" onClose={() => {}}>
        <input data-testid="q" />
      </Drawer>
    );
    const { rerender, unmount } = render(view(true));
    const input = screen.getByTestId('q');
    input.focus();
    expect(document.body.style.overflow).toBe('hidden');
    rerender(view(false));
    expect(document.activeElement).toBe(input);
    expect(document.body.style.overflow).toBe('');
    rerender(view(true));
    expect(document.activeElement).toBe(input);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('Modal.info and friends', () => {
  it('Esc only closes: onCancel runs, onOk never does', async () => {
    const onOk = vi.fn();
    const onCancel = vi.fn();
    act(() => {
      Modal.info({ title: 'Tersimpan', onOk, onCancel });
    });
    await act(async () => {});
    await act(async () => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(onOk).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('OK pressed again and Esc while onOk is pending run nothing more', async () => {
    const onOk = vi.fn(() => new Promise(() => {}));
    let dlg;
    act(() => {
      dlg = Modal.info({ title: 'Tersimpan', onOk });
    });
    await act(async () => {});
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /OK/ }));
    });
    for (let k = 0; k < 3; k++) {
      await act(async () => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
    }
    fireEvent.click(screen.getByRole('button', { name: /OK/ }));
    expect(onOk).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alertdialog')).toBeTruthy(); // Esc did not close it mid-submit
    act(() => dlg.destroy());
  });

  it('a rejected onOk lets OK run again', async () => {
    let fail = true;
    const onOk = vi.fn(() => (fail ? Promise.reject(new Error('x')) : undefined));
    act(() => {
      Modal.success({ title: 'Kirim', onOk });
    });
    await act(async () => {});
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /OK/ }));
    });
    fail = false;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /OK/ }));
    });
    expect(onOk).toHaveBeenCalledTimes(2); // the second one closes the dialog
  });
});
