// Sign-in and forgot password page templates: focus follows the step, resend waits, wrong codes are limited,
// a network failure keeps the fields, and Caps Lock is pointed out.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import SignIn from '../../../src/docs/demos/templates-auth/01-sign-in.jsx';
import Forgot from '../../../src/docs/demos/templates-auth/02-forgot-password.jsx';
import Errors from '../../../src/docs/demos/templates-auth/03-errors.jsx';

afterEach(() => {
  act(() => message.destroy());
});

// a key event whose getModifierState reports Caps Lock (the test DOM does not take it from the event init)
const key = (type, caps) => {
  const ev = new KeyboardEvent(type, { bubbles: true, key: 'A' });
  Object.defineProperty(ev, 'getModifierState', { value: (k) => k === 'CapsLock' && caps });
  return ev;
};
const codeBoxes = () => screen.getAllByRole('textbox').filter((el) => /Angka|Digit/.test(el.getAttribute('aria-label') ?? ''));

async function toCodeStep(user) {
  render(<Forgot />);
  await user.type(screen.getByLabelText('Email kantor'), 'hana@contoh.example');
  await user.click(screen.getByRole('button', { name: 'Kirim kode' }));
  const heading = await screen.findByRole('heading', { name: 'Langkah 2 dari 3: Kode' }, { timeout: 5000 });
  return heading;
}

describe('forgot password template', () => {
  it('moves focus to the new step heading and waits before a resend', async () => {
    const user = userEvent.setup();
    const heading = await toCodeStep(user);
    await waitFor(() => expect(document.activeElement).toBe(heading));
    const resend = screen.getByRole('button', { name: /Kirim ulang kode \(\d:\d\d\)/ });
    expect(resend.disabled).toBe(true);
    expect(screen.getByText(/Bila email ini terdaftar/)).toBeTruthy();
  }, 20000);

  it('cancels the code after five wrong tries', async () => {
    const user = userEvent.setup();
    await toCodeStep(user);
    for (let i = 1; i <= 5; i++) {
      await user.click(codeBoxes()[0]);
      await user.keyboard('000000');
      if (i < 5) expect(await screen.findByText(`Periksa lagi email Anda. Sisa ${5 - i} kali percobaan.`, {}, { timeout: 5000 })).toBeTruthy();
    }
    expect(await screen.findByText('Kode dibatalkan. Kirim kode baru.', {}, { timeout: 5000 })).toBeTruthy();
    expect(codeBoxes().every((el) => el.disabled)).toBe(true);
  }, 30000);

  it('keeps the email when the server cannot be reached', async () => {
    const user = userEvent.setup();
    render(<Forgot />);
    await user.type(screen.getByLabelText('Email kantor'), 'gagal@contoh.example');
    await user.click(screen.getByRole('button', { name: 'Kirim kode' }));
    expect(await screen.findByText('Tidak bisa terhubung', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByLabelText('Email kantor').value).toBe('gagal@contoh.example');
  }, 20000);
});

describe('new password step', () => {
  it('asks for length instead of letter patterns, and refuses the name in the email', async () => {
    const user = userEvent.setup();
    await toCodeStep(user);
    await user.click(codeBoxes()[0]);
    await user.keyboard('123456');
    const field = await screen.findByLabelText('Kata sandi baru', {}, { timeout: 5000 });
    await user.type(field, 'hana suka kopi pagi');
    expect(screen.queryByText('Semua syarat terpenuhi.')).toBeNull();
    await user.clear(field);
    await user.type(field, 'sepeda biru di teras');
    expect(screen.getByText('Semua syarat terpenuhi.')).toBeTruthy();
  }, 20000);
});

describe('sign-in template', () => {
  it('says when Caps Lock is on', () => {
    render(<SignIn />);
    const field = screen.getByLabelText('Kata sandi');
    fireEvent(field, key('keydown', true));
    expect(screen.getByText('Caps Lock aktif')).toBeTruthy();
    fireEvent(field, key('keyup', false));
    expect(screen.queryByText('Caps Lock aktif')).toBeNull();
  });

  it('shows a connection error and keeps the fields', async () => {
    const user = userEvent.setup();
    render(<SignIn />);
    const email = screen.getByLabelText('Email kantor');
    await user.clear(email);
    await user.type(email, 'gagal@contoh.example');
    await user.type(screen.getByLabelText('Kata sandi'), 'rahasia');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(await screen.findByText('Tidak bisa terhubung', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByLabelText('Kata sandi').value).toBe('rahasia');
  }, 20000);
});

describe('error pages template', () => {
  it('has session expired and maintenance pages without the app frame', () => {
    const { unmount } = render(<Errors status="sesi-berakhir" />);
    expect(screen.getByRole('heading', { level: 1, name: /Sesi Anda berakhir/ })).toBeTruthy();
    unmount();
    render(<Errors status="perbaikan" />);
    expect(screen.getByRole('heading', { level: 1, name: /Sedang ada perbaikan/ })).toBeTruthy();
  });

  it('404 names the page once as h1 and shows the address that was asked for', () => {
    render(<Errors status="404" />);
    expect(screen.getAllByText('Halaman tidak ditemukan')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([expect.stringMatching(/Halaman tidak ditemukan$/)]);
    expect(screen.getByText('/pembelian/pesanan/PO-2026-9999')).toBeTruthy();
    expect(document.title).toContain('Halaman tidak ditemukan');
  });
});

describe('sign-in page outline', () => {
  it('starts at the h1 and names the browser tab', () => {
    const before = document.title;
    const { unmount } = render(<SignIn />);
    expect(screen.getAllByRole('heading')[0].tagName).toBe('H1');
    expect(document.title).toMatch(/^Masuk · /);
    unmount();
    expect(document.title).toBe(before);
  });
});
