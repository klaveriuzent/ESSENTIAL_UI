// Quotation page template: a send with errors shows the linked summary with focus, a valid send asks first with the
// recipient, total and validity date, a sent quotation is locked until "Buat revisi", and a failed send keeps the dialog open.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, message } from '@/components';
import Demo from '../../../src/docs/demos/templates-sales-quotation/01-quotation.jsx';

afterEach(() => {
  act(() => {
    message.destroy();
    Modal.destroyAll?.();
  });
});

const discountField = () => screen.getByRole('spinbutton', { name: /Diskon/ });
const termsField = () => screen.getByRole('textbox', { name: /Ditampilkan di bawah penawaran/ });

/** Discount 5%: no approval needed, so the main button sends to the customer. */
async function withoutApproval(user) {
  await user.clear(discountField());
  await user.type(discountField(), '5');
  await user.tab();
  return screen.findByRole('button', { name: 'Kirim ke pelanggan' });
}

describe('quotation template', () => {
  it('a send with errors shows a linked summary with focus, in words', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    while (screen.queryAllByRole('button', { name: /^Hapus baris/ }).length) await user.click(screen.queryAllByRole('button', { name: /^Hapus baris/ })[0]);
    await user.click(screen.getByRole('button', { name: 'Ajukan approval' }));
    const summary = await waitFor(() => {
      const el = document.querySelector('[data-slot="form-error-summary"]');
      expect(el).toBeTruthy();
      return el;
    });
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(within(summary).getByRole('link', { name: 'Tambahkan minimal satu produk' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 20000);

  it('a valid send asks first with recipient, total and date; Batal sends nothing and focus goes back', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const send = await withoutApproval(user);
    await user.click(send);
    const dialog = await screen.findByRole('dialog', { name: /Kirim QUO-2026-0087 ke pelanggan/ });
    expect(dialog.textContent).toMatch(/Kepada/);
    expect(dialog.textContent).toMatch(/Total penawaran/);
    expect(dialog.textContent).toMatch(/Berlaku sampai/);
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Kirim ke pelanggan' })));
    expect(screen.queryByText(/Penawaran terkirim/)).toBeNull();
  }, 20000);

  it('a sent quotation is locked; "Buat revisi" opens Rev. 1 as an editable draft', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(await withoutApproval(user));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Kirim penawaran' }));
    expect(await screen.findByText(/Penawaran terkirim ke/, {}, { timeout: 5000 })).toBeTruthy();
    expect(termsField().disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Simpan draf' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Buat revisi' }));
    const ask = await screen.findByRole('dialog', { name: 'Buat revisi QUO-2026-0087?' });
    await user.click(within(ask).getByRole('button', { name: 'Buat revisi' }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'QUO-2026-0087 Rev. 1' })).toBeTruthy());
    expect(termsField().disabled).toBe(false);
    expect(screen.getByText(/Riwayat versi \(3\)/)).toBeTruthy();
  }, 20000);

  it('a failed send keeps the dialog open with "Coba lagi"', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /server gagal/ }));
    await user.click(await withoutApproval(user));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Kirim penawaran' }));
    expect(await within(dialog).findByRole('button', { name: 'Coba lagi' }, { timeout: 5000 })).toBeTruthy();
    expect(dialog.textContent).toMatch(/belum terkirim/);
    expect(termsField().disabled).toBe(false);
  }, 20000);
});
