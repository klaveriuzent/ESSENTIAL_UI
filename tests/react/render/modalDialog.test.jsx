import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from '@/components/Modal/Modal.tsx';
import { setDetachedModalLocale } from '@/components/Modal/detached.ts';

// closes the static dialogs a test left open
const handles = [];
const open = (fn, config) => {
  let h;
  act(() => {
    h = fn(config);
  });
  handles.push(h);
  return h;
};
afterEach(async () => {
  for (const h of handles.splice(0)) act(() => h.destroy());
  setDetachedModalLocale(null);
  await act(async () => {});
});

describe('Modal.confirm', () => {
  it('is an alertdialog named by its title and described by its content, focus on Cancel', async () => {
    open(Modal.confirm, { title: 'Hapus PO-0012?', content: 'PO ini akan dihapus.' });
    const dialog = await screen.findByRole('alertdialog', { name: 'Hapus PO-0012?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('PO ini akan dihapus.');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  });

  it('a rejected onOk keeps it open, stops the spinner and shows the error inside', async () => {
    open(Modal.confirm, { title: 'Kirim PO?', onOk: () => Promise.reject(new Error('Server tidak menjawab')) });
    const dialog = await screen.findByRole('alertdialog');
    const ok = screen.getByRole('button', { name: 'OK' });
    ok.focus();
    await act(async () => {
      fireEvent.click(ok);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Server tidak menjawab');
    expect(dialog.contains(screen.getByRole('alert'))).toBe(true);
    expect(ok).not.toHaveAttribute('aria-busy');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('a rejection without a message shows the locale text', async () => {
    open(Modal.confirm, { title: 'Kirim PO?', onOk: () => Promise.reject(undefined) });
    await screen.findByRole('alertdialog');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong. Please try again.');
  });

  it('Cancel while onOk is pending says so and keeps the dialog', async () => {
    const onCancel = vi.fn();
    open(Modal.confirm, { title: 'Kirim PO?', onOk: () => new Promise(() => {}), onCancel });
    await screen.findByRole('alertdialog');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Still working. Please wait.');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('texts come from the Modal locale handed over by a provider', async () => {
    setDetachedModalLocale({ okText: 'Lanjutkan', cancelText: 'Batal' });
    open(Modal.confirm, { title: 'Hapus?' });
    await screen.findByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Batal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lanjutkan' })).toBeInTheDocument();
  });
});

function DirtyHarness({ onCancel }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Barang baru
      </button>
      <Modal
        open={open}
        title="Barang baru"
        dirty={name !== ''}
        onOk={() => setOpen(false)}
        onCancel={(e, trigger) => {
          onCancel(trigger);
          setOpen(false);
        }}
      >
        <input aria-label="Nama barang" value={name} onChange={(e) => setName(e.target.value)} />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('focuses the first field when it opens', async () => {
    const user = userEvent.setup();
    render(<DirtyHarness onCancel={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Barang baru' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nama barang' })).toHaveFocus());
  });

  it('onCancel gets the trigger', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<DirtyHarness onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Barang baru' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenLastCalledWith('close');
  });

  it('dirty: a mask click does nothing, Esc asks, Keep editing keeps the input, Discard closes', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<DirtyHarness onCancel={onCancel} />);
    await user.click(screen.getByRole('button', { name: 'Barang baru' }));
    await user.type(screen.getByRole('textbox', { name: 'Nama barang' }), 'Helm');

    const wrapper = document.querySelector('[data-slot="modal-wrapper"]');
    fireEvent.mouseDown(wrapper);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await user.keyboard('{Escape}');
    const ask = await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(ask.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByRole('textbox', { name: 'Nama barang' })).toHaveValue('Helm');
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(onCancel).toHaveBeenCalledWith('cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Barang baru' })).toHaveFocus());
  }, 15000);

  it('focus goes near the opener when the opener left the page', async () => {
    const user = userEvent.setup();
    function Rows() {
      const [rows, setRows] = useState(['PO-1', 'PO-2']);
      const [open, setOpen] = useState(null);
      return (
        <div>
          <ul>
            {rows.map((r) => (
              <li key={r}>
                <button type="button" onClick={() => setOpen(r)}>
                  Hapus {r}
                </button>
              </li>
            ))}
          </ul>
          <Modal
            open={open !== null}
            title="Hapus?"
            onOk={() => {
              setRows((list) => list.filter((r) => r !== open));
              setOpen(null);
            }}
            onCancel={() => setOpen(null)}
          />
        </div>
      );
    }
    render(<Rows />);
    await user.click(screen.getByRole('button', { name: 'Hapus PO-1' }));
    await user.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    expect(screen.getByRole('button', { name: 'Hapus PO-2' })).toHaveFocus();
  });
});
