// Popconfirm: focus starts on Cancel, the alertdialog is named and described, a failed onConfirm says why and can be
// retried, Esc / an outside click call onCancel (not while waiting), and focus survives a deleted trigger row.
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import Popconfirm from '@/components/Popconfirm/Popconfirm.tsx';
import { resetPopconfirmWarning } from '@klaveriuzent/essential-ui-core/Popconfirm/focus.js';

const panel = () => document.body.querySelector('[data-slot="popconfirm"]');
const buttons = () => [...panel().querySelectorAll('[data-slot="popconfirm-buttons"] button')];
const esc = () => fireEvent.keyDown(document, { key: 'Escape' });

afterEach(() => {
  vi.restoreAllMocks();
  resetPopconfirmWarning();
});

describe('Popconfirm', () => {
  it('danger: focus on Cancel, Enter there does not confirm; named by the title, described by the description', async () => {
    const onConfirm = vi.fn();
    const { getByRole } = render(
      <Popconfirm title="Hapus PO-0001?" description="PO akan dihapus permanen." okText="Hapus PO" okButtonProps={{ danger: true }} onConfirm={onConfirm}>
        <button type="button">Hapus</button>
      </Popconfirm>
    );
    fireEvent.click(getByRole('button', { name: 'Hapus' }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Cancel'));
    const [cancel] = buttons();
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: 'Enter' });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(panel().getAttribute('role')).toBe('alertdialog');
    expect(document.getElementById(panel().getAttribute('aria-labelledby'))?.textContent).toBe('Hapus PO-0001?');
    expect(document.getElementById(panel().getAttribute('aria-describedby'))?.textContent).toBe('PO akan dihapus permanen.');
  });

  it('a rejected onConfirm keeps it open with role="alert", OK works again and a retry calls onConfirm once more', async () => {
    let fail;
    let finish;
    const onConfirm = vi
      .fn()
      .mockImplementationOnce(() => new Promise((_, reject) => (fail = reject)))
      .mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const { getByRole } = render(
      <Popconfirm title="Ajukan PR?" okText="Ajukan" onConfirm={onConfirm}>
        <button type="button">Ajukan</button>
      </Popconfirm>
    );
    fireEvent.click(getByRole('button', { name: 'Ajukan' }));
    await waitFor(() => expect(panel()).not.toBeNull());
    fireEvent.click(buttons()[1]);
    // Esc and an outside click while waiting do not close it
    esc();
    fireEvent.mouseDown(document.body);
    await act(async () => fail(new Error('Server tidak menjawab')));
    expect(panel()).not.toBeNull();
    const alert = panel().querySelector('[role="alert"]');
    expect(alert.textContent).toBe('Server tidak menjawab');
    expect(panel().contains(document.activeElement)).toBe(true);
    expect(buttons()[1].disabled).toBe(false);
    fireEvent.click(buttons()[1]);
    expect(onConfirm).toHaveBeenCalledTimes(2);
    expect(panel().querySelector('[role="alert"]').textContent).toBe('');
    await act(async () => finish());
    await waitFor(() => expect(panel()).toBeNull());
  });

  it('a rejection without a message shows the locale text', async () => {
    const { getByRole } = render(
      <Popconfirm title="Kirim?" okText="Kirim" onConfirm={() => Promise.reject(null)}>
        <button type="button">Kirim</button>
      </Popconfirm>
    );
    fireEvent.click(getByRole('button', { name: 'Kirim' }));
    await waitFor(() => expect(panel()).not.toBeNull());
    fireEvent.click(buttons()[1]);
    await waitFor(() => expect(panel().querySelector('[role="alert"]').textContent).toBe('Something went wrong. Please try again.'));
  });

  it('Esc and an outside click call onCancel', async () => {
    const onCancel = vi.fn();
    const { getByRole } = render(
      <Popconfirm title="Batalkan PO?" okText="Batalkan PO" onCancel={onCancel}>
        <button type="button">Batalkan</button>
      </Popconfirm>
    );
    const trigger = getByRole('button', { name: 'Batalkan' });
    fireEvent.click(trigger);
    await waitFor(() => expect(panel()).not.toBeNull());
    esc();
    await waitFor(() => expect(panel()).toBeNull());
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(trigger);
    await waitFor(() => expect(panel()).not.toBeNull());
    fireEvent.mouseDown(document.body);
    await waitFor(() => expect(panel()).toBeNull());
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('warns in development when a danger OK keeps the default text', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Popconfirm title="Hapus?" okButtonProps={{ danger: true }}>
        <button type="button">Hapus</button>
      </Popconfirm>
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('okText'));
  });

  it('OK deletes the trigger row: focus moves to the next row, not <body>', async () => {
    function Rows() {
      const [rows, setRows] = useState(['PO-1', 'PO-2']);
      return (
        <ul>
          {rows.map((r) => (
            <li key={r}>
              <Popconfirm title={`Hapus ${r}?`} okText={`Hapus ${r}`} okButtonProps={{ danger: true }} onConfirm={() => setRows((list) => list.filter((x) => x !== r))}>
                <button type="button">{`Hapus ${r}`}</button>
              </Popconfirm>
            </li>
          ))}
        </ul>
      );
    }
    const { getByRole } = render(<Rows />);
    fireEvent.click(getByRole('button', { name: 'Hapus PO-1' }));
    await waitFor(() => expect(panel()).not.toBeNull());
    const ok = buttons()[1];
    ok.focus();
    fireEvent.click(ok);
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Hapus PO-2'));
  });

  it('okButtonProps.loading={false} does not hide the spinner of a pending onConfirm', async () => {
    let done;
    const { getByRole } = render(
      <Popconfirm title="Kirim PO?" okText="Kirim PO" okButtonProps={{ loading: false }} onConfirm={() => new Promise((r) => (done = r))}>
        <button type="button">Kirim</button>
      </Popconfirm>
    );
    fireEvent.click(getByRole('button', { name: 'Kirim' }));
    await waitFor(() => expect(panel()).not.toBeNull());
    const ok = () => buttons().at(-1);
    expect(ok().querySelector('.animate-spin')).toBeNull();
    fireEvent.click(ok());
    await waitFor(() => expect(ok().querySelector('.animate-spin')).not.toBeNull());
    await act(async () => done());
    await waitFor(() => expect(panel()).toBeNull());
  });
});
