// Purchase request form page template: leaving with changes asks first, the error summary takes focus,
// submitting waits and ignores a second click, failure keeps the values with "Coba lagi", success shows the number.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, message } from '@/components';
import Demo from '../../../src/docs/demos/templates-pr-form/01-pr-form.jsx';

afterEach(() => {
  act(() => {
    message.destroy();
    Modal.destroyAll?.();
  });
  window.localStorage.clear();
});

const titleField = () => screen.getByRole('textbox', { name: /Judul permintaan/ });

describe('purchase request form template', () => {
  it('Batal with changes asks first; "Lanjut mengisi" has the focus and keeps the values', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(titleField(), 'Kabel rapat');
    await user.click(screen.getAllByRole('button', { name: 'Batal' })[0]);
    const keep = await screen.findByRole('button', { name: 'Lanjut mengisi' });
    await waitFor(() => expect(document.activeElement).toBe(keep));
    await user.click(keep);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Buang perubahan' })).toBeNull());
    expect(titleField().value).toBe('Kabel rapat');

    await user.click(screen.getAllByRole('button', { name: 'Batal' })[0]);
    await user.click(await screen.findByRole('button', { name: 'Buang perubahan' }));
    await waitFor(() => expect(titleField().value).toBe(''));
  }, 20000);

  it('the side menu asks before leaving with changes', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.type(titleField(), 'Cat dinding');
    await user.click(screen.getByRole('button', { name: /Daftar PR/ }));
    expect(await screen.findByRole('button', { name: 'Buang perubahan' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Lanjut mengisi' }));
    expect(titleField().value).toBe('Cat dinding');
  }, 20000);

  it('a submit with errors shows a linked summary with focus, naming the incomplete line', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    const summary = await waitFor(() => {
      const el = document.querySelector('[data-slot="form-error-summary"]');
      expect(el).toBeTruthy();
      return el;
    });
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(screen.getByRole('link', { name: 'Judul wajib diisi' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Baris 1: barang dan harga belum diisi' })).toBeTruthy();
    expect(summary.textContent).not.toMatch(/merah/);
  }, 20000);

  it('offers only the cost centers of the chosen department and drops one that no longer fits', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const pick = async (label, option) => {
      await user.click(screen.getByRole('combobox', { name: label }));
      await user.click(await screen.findByRole('option', { name: option }));
    };
    await pick(/Departemen/, 'Produksi');
    await user.click(screen.getByRole('combobox', { name: /Pusat biaya/ }));
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual(['CC-101-10 · Produksi Line 1', 'CC-101-20 · Produksi Line 2']);
    await user.click(screen.getByRole('option', { name: /Line 2/ }));
    // IT has one cost center: it replaces the one of Produksi
    await pick(/Departemen/, 'IT');
    expect(await screen.findByText('CC-301-00 · IT')).toBeTruthy();
    expect(screen.queryByText('CC-101-20 · Produksi Line 2')).toBeNull();
  }, 20000);

  it('offers the saved draft back and shows when it was saved', async () => {
    const user = userEvent.setup();
    seedDraft();
    render(<Demo />);
    await user.click(await screen.findByRole('button', { name: 'Lanjutkan draf' }));
    await waitFor(() => expect(titleField().value).toBe('Perlengkapan rapat'));
    expect(screen.getByText(/^Draf tersimpan \d/)).toBeTruthy();
  }, 20000);

  it('a failed send keeps the values and offers "Coba lagi"; a retry that works shows the number with "Lihat PR"', async () => {
    const user = userEvent.setup();
    seedDraft();
    render(<Demo />);
    await user.click(await screen.findByRole('button', { name: 'Lanjutkan draf' }));
    await user.click(screen.getByRole('checkbox', { name: /server gagal/ }));
    await user.click(screen.getByRole('button', { name: 'Ajukan' }));
    // waiting: the button says so, and a second click sends nothing more
    expect(await screen.findByRole('button', { name: /Mengajukan/ })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Mengajukan/ }));
    const retry = await screen.findByRole('button', { name: 'Coba lagi' }, { timeout: 5000 });
    expect(titleField().value).toBe('Perlengkapan rapat');
    await waitFor(() => expect(retry.closest('[tabindex="-1"]')).toBe(document.activeElement));

    await user.click(screen.getByRole('checkbox', { name: /server gagal/ }));
    await user.click(retry);
    expect(await screen.findByText(/PR-2026-0153 "Perlengkapan rapat" diajukan/, undefined, { timeout: 5000 })).toBeTruthy();
    expect(screen.getAllByText(/PR-2026-01\d\d/)).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Lihat PR' })).toBeTruthy();
    // sent: the form is empty again, so the same request cannot go out twice
    expect(titleField().value).toBe('');
  }, 20000);
});

/** A complete request kept as a draft in the browser, as the page saves it. */
function seedDraft() {
  const values = {
    title: 'Perlengkapan rapat',
    department: 'IT',
    costCenter: 'CC-301-00',
    needBy: '2026-12-20',
    priority: 'Normal',
    lines: [{ key: 1, item: 'Kabel HDMI 5 m', qty: 2, unit: 'Pcs', price: 150000 }],
  };
  window.localStorage.setItem('docs-template-pr-form', JSON.stringify({ v: 1, savedAt: Date.now(), values }));
}
