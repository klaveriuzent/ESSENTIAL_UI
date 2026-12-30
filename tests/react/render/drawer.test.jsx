import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Drawer from '@/components/Drawer/Drawer.tsx';

function Harness({ onClose = () => {}, mask, dirtyForm = false, title = 'Vendor baru', ...props }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Buka
      </button>
      <input aria-label="Cari di halaman" />
      <button type="button" onClick={() => setOpen(false)}>
        Tutup dari luar
      </button>
      <Drawer
        open={open}
        title={title}
        mask={mask}
        dirty={dirtyForm && name !== ''}
        onClose={(e, trigger) => {
          onClose(trigger);
          setOpen(false);
        }}
        {...props}
      >
        <input aria-label="Nama vendor" value={name} onChange={(e) => setName(e.target.value)} />
      </Drawer>
    </>
  );
}

describe('Drawer', () => {
  it('is a dialog named by its title; focus goes to the first field and back to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Buka' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Vendor baru' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nama vendor' })).toHaveFocus());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('initialFocus="panel" leaves focus on the panel', async () => {
    const user = userEvent.setup();
    render(<Harness initialFocus="panel" />);
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('without a title it is named by aria-label, or by the locale label', () => {
    const { rerender } = render(
      <Drawer open aria-label="Detail vendor">
        Isi
      </Drawer>
    );
    expect(screen.getByRole('dialog', { name: 'Detail vendor' })).toBeInTheDocument();
    rerender(<Drawer open>Isi</Drawer>);
    expect(screen.getByRole('dialog', { name: 'Panel' })).toBeInTheDocument();
    rerender(
      <Drawer open locale={{ label: 'Panel filter' }}>
        Isi
      </Drawer>
    );
    expect(screen.getByRole('dialog', { name: 'Panel filter' })).toBeInTheDocument();
  });

  it('a closed drawer is inert and hidden from screen readers', async () => {
    const { rerender } = render(<Drawer open title="Detail">Isi</Drawer>);
    rerender(<Drawer open={false} title="Detail">Isi</Drawer>);
    const root = document.querySelector('[data-slot="drawer"]').parentElement;
    expect(root).toHaveAttribute('inert');
    expect(root).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(root).toHaveAttribute('hidden'), { timeout: 2000 });
  });

  it('onClose gets the trigger', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenLastCalledWith('close');
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    fireEvent.click(document.querySelector('[data-slot="drawer-mask"]'));
    expect(onClose).toHaveBeenLastCalledWith('mask');
  });

  it('dirty: a mask click does nothing, Esc asks, Keep editing keeps the input, Discard closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} dirtyForm />);
    const opener = screen.getByRole('button', { name: 'Buka' });
    await user.click(opener);
    await user.type(screen.getByRole('textbox', { name: 'Nama vendor' }), 'CV Contoh');

    fireEvent.click(document.querySelector('[data-slot="drawer-mask"]'));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await user.keyboard('{Escape}');
    await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByRole('textbox', { name: 'Nama vendor' })).toHaveValue('CV Contoh');
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledWith('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(opener).toHaveFocus());
  }, 15000);

  it('footer as a function: Cancel asks when dirty, and closes at once when not', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Harness
        onClose={onClose}
        dirtyForm
        footer={(requestClose) => (
          <button type="button" onClick={requestClose}>
            Batal
          </button>
        )}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    expect(onClose).toHaveBeenLastCalledWith('cancel');
    await user.click(screen.getByRole('button', { name: 'Buka' }));
    await user.type(screen.getByRole('textbox', { name: 'Nama vendor' }), 'CV');
    await user.click(screen.getByRole('button', { name: 'Batal' }));
    await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    expect(onClose).toHaveBeenCalledTimes(1);
  }, 15000);

  describe('without a mask', () => {
    it('is a named complementary region and leaves focus on the opener', async () => {
      const user = userEvent.setup();
      render(<Harness mask={false} />);
      const opener = screen.getByRole('button', { name: 'Buka' });
      await user.click(opener);
      const panel = screen.getByRole('complementary', { name: 'Vendor baru' });
      expect(panel).not.toHaveAttribute('aria-modal');
      await act(async () => {});
      expect(opener).toHaveFocus();
      expect(document.body.style.overflow).toBe('');
    });

    it('closing keeps focus in the page field the person is typing in', async () => {
      const user = userEvent.setup();
      render(<Harness mask={false} />);
      await user.click(screen.getByRole('button', { name: 'Buka' }));
      const field = screen.getByRole('textbox', { name: 'Cari di halaman' });
      await user.click(field);
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('complementary')).toBeNull();
      expect(field).toHaveFocus();
    });

    it('closing from inside returns focus to the opener', async () => {
      const user = userEvent.setup();
      render(<Harness mask={false} />);
      const opener = screen.getByRole('button', { name: 'Buka' });
      await user.click(opener);
      await user.click(screen.getByRole('textbox', { name: 'Nama vendor' }));
      await user.keyboard('{Escape}');
      await waitFor(() => expect(opener).toHaveFocus());
    });
  });

  it('afterOpenChange reports the opening and the closing once, also when closed before it finished opening', async () => {
    const user = userEvent.setup();
    const after = vi.fn();
    render(<Harness afterOpenChange={after} />);
    const opener = screen.getByRole('button', { name: 'Buka' });
    await user.click(opener);
    await waitFor(() => expect(after.mock.calls).toEqual([[true]]));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(after.mock.calls).toEqual([[true], [false]]));

    after.mockClear();
    await user.click(opener);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(after.mock.calls.at(-1)).toEqual([false]));
    await act(() => new Promise((r) => setTimeout(r, 400)));
    expect(after.mock.calls.filter(([o]) => o === false)).toHaveLength(1);
  });
});
