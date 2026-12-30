// Quotation comparison page template: no winner at first, a reason when the winner is not the cheapest,
// focus to the result after submitting, withdraw until the manager approves, subtotal and VAT rows,
// and the partial / empty / failed states.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-rfq-compare/01-rfq-compare.jsx';

afterEach(() => {
  act(() => message.destroy());
});

const winnerGroup = () => screen.getByRole('radiogroup', { name: /Pemenang/ });
const submitButton = () => screen.getByRole('button', { name: /Ajukan pemenang/ });
const header = () => document.querySelector('[data-slot="document-header"]');

describe('quotation comparison template', () => {
  it('starts without a winner and asks for one on submit', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    expect(within(winnerGroup()).getAllByRole('radio').every((r) => !r.checked)).toBe(true);
    await user.click(submitButton());
    expect(await screen.findByText('Pilih pemenang')).toBeTruthy();
    await waitFor(() => expect(winnerGroup().contains(document.activeElement)).toBe(true));
  }, 20000);

  it('asks for a reason when the winner is not the cheapest, and hides "lowest price"', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: /PT Oscar Perkasa Abadi/ }));
    expect(screen.queryByRole('checkbox', { name: 'Harga total paling rendah' })).toBeNull();
    await user.click(submitButton());
    expect(await screen.findByText('Pilih minimal satu alasan atau tulis catatan')).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.getAttribute('type')).toBe('checkbox'));
  }, 20000);

  it('moves focus to the result, withdraws with the keyboard, and keeps the earlier input', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: /PT Oscar Perkasa Abadi/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Waktu kirim paling cepat' }));
    await user.click(submitButton());
    const withdraw = await screen.findByRole('button', { name: 'Tarik pengajuan' });
    await waitFor(() => expect(document.activeElement?.contains(withdraw)).toBe(true));
    expect(within(header()).getByText('Menunggu persetujuan')).toBeTruthy();
    withdraw.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tarik pengajuan' })).toBeNull());
    expect(within(header()).getAllByText('Penawaran masuk').length).toBeGreaterThan(0);
    const oscar = screen.getByRole('radio', { name: /PT Oscar Perkasa Abadi/ });
    expect(oscar.checked).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'Waktu kirim paling cepat' }).checked).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(oscar));
  }, 20000);

  it('hides withdraw once the manager approved and says why', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    // the cheapest vendor needs no reason
    const cheapest = within(winnerGroup()).getByRole('radio', { name: /harga terendah/ });
    await user.click(cheapest);
    await user.click(submitButton());
    await screen.findByRole('button', { name: 'Tarik pengajuan' });
    await user.click(screen.getByRole('button', { name: 'Manajer menyetujui' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tarik pengajuan' })).toBeNull());
    expect(screen.getByText(/tidak bisa ditarik lagi/)).toBeTruthy();
  }, 20000);

  it('warns when the chosen quotation may expire before the approval ends', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: /PT Oscar Perkasa Abadi/ }));
    expect(screen.queryByText(/bisa habis sebelum disetujui/)).toBeNull();
    await user.click(screen.getByRole('radio', { name: /CV November Jaya/ }));
    expect(await screen.findByText(/bisa habis sebelum disetujui \(berlaku sampai 14 Des 2026\)/)).toBeTruthy();
  }, 20000);

  it('shows subtotal and VAT before the total', () => {
    render(<Demo />);
    const labels = screen.getAllByRole('row').map((r) => r.querySelector('td')?.textContent ?? '');
    const at = (t) => labels.findIndex((l) => l.startsWith(t));
    expect(at('Subtotal')).toBeGreaterThan(0);
    expect(at('PPN 11%')).toBeGreaterThan(at('Subtotal'));
    expect(at('Total termasuk PPN 11%')).toBeGreaterThan(at('PPN 11%'));
  });

  it('marks a vendor that has not replied and an item not offered, and shows the empty and failed states', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Sebagian' }));
    expect(await screen.findByText('Belum mengirim')).toBeTruthy();
    expect(screen.getByText('Tidak ditawarkan')).toBeTruthy();
    expect(screen.getByText('2 dari 3 vendor')).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(await screen.findByText(/Belum ada penawaran masuk/)).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: 'Gagal' }));
    const retry = await screen.findByRole('button', { name: /Muat ulang/ });
    await user.click(retry);
    expect(await screen.findByText('3 dari 3 vendor')).toBeTruthy();
  }, 20000);
});
