import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import process from 'node:process';
import ReasonModal from '@/components/ReasonModal/ReasonModal.tsx';

afterEach(() => cleanup());

function Harness({ onOk = () => {}, ...props }) {
  const [open, setOpen] = useState(true);
  return <ReasonModal open={open} title="Tolak PR-0012?" okText="Tolak permintaan" onOk={onOk} onCancel={() => setOpen(false)} {...props} />;
}

describe('ReasonModal', () => {
  it('says what is required as text and links hints and errors to the note', async () => {
    render(<Harness reasons={['Harga terlalu tinggi']} minLength={10} />);
    const note = await screen.findByRole('textbox', { name: 'Note' });
    expect(screen.getByText('Required: pick a reason or write a note')).toBeInTheDocument();
    expect(note).toHaveAccessibleDescription(expect.stringContaining('At least 10 characters'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tolak permintaan' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Pick at least one reason or write a note');
    expect(note).toHaveAttribute('aria-invalid', 'true');
    expect(note).toHaveAccessibleDescription(expect.stringContaining('Pick at least one reason or write a note'));
    expect(note).toHaveFocus();
    fireEvent.change(note, { target: { value: 'abc' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tolak permintaan' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Write at least 10 characters');
  });

  it('a click outside does not drop typed input; Esc asks first and Keep editing keeps it', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const note = await screen.findByRole('textbox', { name: 'Reason' });
    await user.type(note, 'Harga terlalu tinggi');
    const mask = document.querySelector('[data-slot="modal-wrapper"]');
    Object.defineProperty(mask, 'clientWidth', { configurable: true, value: 500 }); // jsdom has no layout
    fireEvent.mouseDown(mask);
    expect(screen.getByRole('dialog', { name: 'Tolak PR-0012?' })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByRole('textbox', { name: 'Reason' })).toHaveValue('Harga terlalu tinggi');
  });

  it('without input a click outside closes', async () => {
    const onCancel = vi.fn();
    render(<ReasonModal open title="Tolak?" onCancel={onCancel} />);
    await screen.findByRole('dialog');
    const mask = document.querySelector('[data-slot="modal-wrapper"]');
    Object.defineProperty(mask, 'clientWidth', { configurable: true, value: 500 });
    fireEvent.mouseDown(mask);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('without input Cancel closes at once', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ReasonModal open title="Tolak?" onCancel={onCancel} />);
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('a rejected onOk keeps the dialog and input, says why, and is not thrown again', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      let calls = 0;
      const onOk = vi.fn(() => (++calls === 1 ? Promise.reject(new Error('Server tidak menjawab')) : Promise.resolve()));
      render(<Harness onOk={onOk} />);
      const note = await screen.findByRole('textbox', { name: 'Reason' });
      fireEvent.change(note, { target: { value: 'Stok masih ada' } });
      const ok = screen.getByRole('button', { name: 'Tolak permintaan' });
      await act(async () => {
        fireEvent.click(ok);
      });
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Server tidak menjawab.');
      expect(alert).toHaveTextContent('please try again');
      expect(note).toHaveValue('Stok masih ada');
      expect(ok).not.toHaveAttribute('aria-busy');
      await act(async () => {
        fireEvent.click(ok);
      });
      expect(onOk).toHaveBeenCalledTimes(2);
      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
      await new Promise((r) => setTimeout(r, 20));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('a throwing onOk shows the locale text when the error has no message; OK pressed twice while pending runs once', async () => {
    render(
      <Harness
        reasons={['A']}
        onOk={() => {
          throw undefined;
        }}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: 'A' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tolak permintaan' }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save. Your input is still here, please try again.');
    cleanup();
    const pending = vi.fn(() => new Promise(() => {}));
    render(<Harness reasons={['A']} onOk={pending} />);
    fireEvent.click(await screen.findByRole('button', { name: 'A' }));
    const ok = screen.getByRole('button', { name: 'Tolak permintaan' });
    await act(async () => {
      fireEvent.click(ok);
      fireEvent.click(ok);
    });
    expect(pending).toHaveBeenCalledTimes(1);
  });

  it('OK text follows the locale when okText is not given', async () => {
    render(<ReasonModal open title="Tolak?" />);
    expect(await screen.findByRole('button', { name: 'OK' })).toBeInTheDocument();
  });

  it('the description describes the dialog and the quick reasons are a named group', async () => {
    render(<Harness description="Permintaan dari Gudang" reasons={['Harga terlalu tinggi']} />);
    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription('Permintaan dari Gudang');
    expect(screen.getByRole('group', { name: 'Common reasons' })).toContainElement(screen.getByRole('button', { name: 'Harga terlalu tinggi' }));
  });
});
