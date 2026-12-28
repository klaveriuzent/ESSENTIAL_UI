// Purchase request detail page template: approve asks first, the status stays honest until the last step,
// a failed save keeps the dialog and its input, and the loading / not found / no permission states.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-pr-detail/01-pr-detail.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const header = () => document.querySelector('[data-slot="document-header"]');
const approveButton = () => screen.getAllByRole('button', { name: /^Setujui$/ })[0];
// a closed Modal stays in the page with the hidden class (no stylesheet in the test page)
const shown = (els) => els.filter((el) => !el.closest('.hidden'));
const dialog = () => shown(screen.getAllByRole('dialog'))[0];

describe('purchase request detail template', () => {
  it('asks before approving; Cancel and Esc change nothing', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(approveButton());
    expect(await screen.findByText('Setujui PR-2026-0158?')).toBeTruthy();
    expect(within(dialog()).getByText('Rp 11.279.820')).toBeTruthy();
    expect(within(dialog()).getByText(/Agus Salim/)).toBeTruthy();
    await user.click(within(dialog()).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(shown(screen.queryAllByRole('dialog'))).toHaveLength(0));
    await user.click(approveButton());
    await screen.findByText('Setujui PR-2026-0158?');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(shown(screen.queryAllByRole('dialog'))).toHaveLength(0));
    expect(within(header()).getByText('Diajukan')).toBeTruthy();
    expect(within(header()).getByText(/Rina Kartika · Manajer purchasing/)).toBeTruthy();
  }, 20000);

  it('stays Diajukan and waits for the finance director after the manager approves', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(approveButton());
    await screen.findByText('Setujui PR-2026-0158?');
    await user.click(within(dialog()).getByRole('button', { name: 'Setujui' }));
    expect(await screen.findByText('PR-2026-0158 disetujui, diteruskan ke Agus Salim')).toBeTruthy();
    expect(within(header()).getByText('Diajukan')).toBeTruthy();
    expect(within(header()).queryByText('Disetujui')).toBeNull();
    expect(within(header()).getByText(/Agus Salim · Direktur keuangan/)).toBeTruthy();
    // the decision buttons give way to a note of the decision
    await waitFor(() => expect(shown(screen.queryAllByRole('button', { name: /^Setujui$/ }))).toHaveLength(0));
    expect(within(header()).getByText(/Anda menyetujui PR ini pada/)).toBeTruthy();
  }, 20000);

  it('records the reject reason in the history and keeps the input when saving fails', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Demo keadaan="gagal simpan" />);
    await user.click(screen.getAllByRole('button', { name: /^Tolak$/ }).at(-1));
    await user.click(await screen.findByRole('button', { name: 'Bukan prioritas' }));
    await user.click(within(dialog()).getByRole('button', { name: 'Tolak' }));
    expect(await screen.findByText(/Penolakan belum terkirim/, {}, { timeout: 5000 })).toBeTruthy();
    expect(within(dialog()).getByRole('button', { name: 'Bukan prioritas', pressed: true })).toBeTruthy();
    unmount();

    render(<Demo />);
    await user.click(screen.getAllByRole('button', { name: /^Tolak$/ }).at(-1));
    await user.click(await screen.findByRole('button', { name: 'Bukan prioritas' }));
    await user.click(within(dialog()).getByRole('button', { name: 'Tolak' }));
    expect(await screen.findByText('PR-2026-0158 ditolak, Budi Santoso diberi tahu', {}, { timeout: 5000 })).toBeTruthy();
    expect(within(header()).getByText('Ditolak')).toBeTruthy();
    expect(screen.getAllByText('Alasan: Bukan prioritas').length).toBeGreaterThan(0);
  }, 20000);

  it('shows the loading, not found and no permission states', () => {
    const { unmount } = render(<Demo keadaan="memuat" />);
    expect(screen.getByLabelText('Memuat PR').getAttribute('aria-busy')).toBe('true');
    unmount();
    const second = render(<Demo keadaan="tidak ditemukan" />);
    expect(screen.getAllByText('PR tidak ditemukan').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Kembali ke daftar PR' })).toBeTruthy();
    second.unmount();
    render(<Demo keadaan="tidak berhak" />);
    expect(screen.getByText(/tidak berhak memutuskan/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Setujui$/ })).toBeNull();
  }, 20000);
});
