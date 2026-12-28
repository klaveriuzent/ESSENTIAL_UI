// QRCode expiry, live status and text under the code; Barcode empty and invalid values; Watermark label and print.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import QRCode from '@/components/QRCode/QRCode.tsx';
import Barcode from '@/components/Barcode/Barcode.tsx';
import Watermark from '@/components/Watermark/Watermark.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('QRCode', () => {
  afterEach(() => vi.useRealTimers());

  it('default name does not read the raw value; svg hidden while not active', () => {
    const { container, rerender } = render(<QRCode value="https://example.com/po/1" />);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('QR code');
    rerender(<QRCode value="https://example.com/po/1" status="loading" />);
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it('live region is in the page before the status changes and gets the text once', () => {
    const { rerender } = render(<QRCode value="A" />);
    const live = screen.getByRole('status');
    expect(live.textContent).toBe('');
    rerender(<QRCode value="A" status="expired" onRefresh={() => {}} />);
    expect(screen.getByRole('status')).toBe(live);
    expect(live.textContent).toBe('QR code expired');
    // the visible copy is hidden from screen readers, so it is not read twice
    expect(screen.getAllByText('QR code expired').filter((el) => !el.closest('[aria-hidden="true"]'))).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Refresh' }).className).toContain('text-primary-strong');
  });

  it('expiresAt: calm time left, warning with Extend, then expired', () => {
    vi.useFakeTimers({ now: 0 });
    const onExtend = vi.fn();
    function Demo() {
      const [until, setUntil] = useState(5 * 60000);
      return (
        <ConfigProvider locale={idID}>
          <QRCode value="A" expiresAt={until} onExtend={() => (onExtend(), setUntil((u) => u + 5 * 60000))} />
        </ConfigProvider>
      );
    }
    const { container } = render(<Demo />);
    expect(part(container, 'qrcode-timer').textContent).toBe('Berlaku 5:00 lagi');
    expect(screen.queryByRole('button', { name: 'Perpanjang' })).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');

    act(() => vi.advanceTimersByTime(3 * 60000));
    expect(part(container, 'qrcode-timer').textContent).toContain('Berlaku 2:00 lagi');
    expect(screen.getByRole('status').textContent).toBe('Kode QR akan segera kedaluwarsa');
    fireEvent.click(screen.getByRole('button', { name: 'Perpanjang' }));
    expect(onExtend).toHaveBeenCalledTimes(1);
    expect(part(container, 'qrcode-timer').textContent).toBe('Berlaku 7:00 lagi');
    expect(screen.getByRole('status').textContent).toBe('');

    act(() => vi.advanceTimersByTime(7 * 60000));
    expect(part(container, 'qrcode-timer')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Kode QR kedaluwarsa');
  });

  it('showValue shows a link, caption replaces it; rest goes to the wrapper', () => {
    const { container, rerender } = render(<QRCode value="https://example.com/a" showValue data-testid="w" />);
    expect(screen.getByRole('link', { name: 'https://example.com/a' }).getAttribute('href')).toBe('https://example.com/a');
    expect(screen.getByTestId('w').dataset.slot).toBe('qrcode-wrapper');
    rerender(<QRCode value="https://example.com/a" caption="Buka detail PO" />);
    expect(part(container, 'qrcode-caption').textContent).toBe('Buka detail PO');
  });

  it('quiet zone of 4 modules by default and error level at least Q with an icon', () => {
    const a = render(<QRCode value="A" />).container.querySelector('svg');
    const b = render(<QRCode value="A" margin={1} />).container.querySelector('svg');
    expect(Number(a.getAttribute('viewBox').split(' ')[2]) - Number(b.getAttribute('viewBox').split(' ')[2])).toBe(6);
    const withIcon = render(<QRCode value="ABCDEFGHIJKLMNOPQRSTUVWXYZ" icon="x.png" errorLevel="L" />).container.querySelector('svg');
    const atQ = render(<QRCode value="ABCDEFGHIJKLMNOPQRSTUVWXYZ" errorLevel="Q" />).container.querySelector('svg');
    expect(withIcon.getAttribute('viewBox')).toBe(atQ.getAttribute('viewBox'));
    const big = render(<QRCode value="A" icon="x.png" iconSize={500} size={100} margin={0} />).container.querySelector('image');
    const span = 21;
    expect(Number(big.getAttribute('width'))).toBeCloseTo(span * 0.3);
  });
});

describe('Barcode', () => {
  it('empty value shows a text instead of bars', () => {
    const { container } = render(<Barcode value="" />);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('No value for the barcode yet');
    expect(part(container, 'barcode-empty')).not.toBeNull();
  });

  it('names the character that cannot be used', () => {
    render(
      <ConfigProvider locale={idID}>
        <Barcode value="Helm ✓" />
      </ConfigProvider>
    );
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Karakter "✓" tidak bisa dipakai. Gunakan huruf, angka, spasi, atau tanda baca biasa.');
  });

  it('does not shrink below 1 px per narrowest bar', () => {
    const { container } = render(<Barcode value="GR-1" />);
    const svg = container.querySelector('svg');
    expect(parseFloat(svg.style.minWidth)).toBe(Number(svg.getAttribute('width')) / 2);
  });
});

describe('Watermark', () => {
  it('reads the meaning once before the content; label replaces it, empty label reads nothing', () => {
    const { container, rerender } = render(
      <Watermark content="RAHASIA">
        <p>Isi</p>
      </Watermark>
    );
    const root = part(container, 'watermark');
    expect(root.firstElementChild.className).toBe('sr-only');
    expect(root.firstElementChild.textContent).toBe('RAHASIA');
    rerender(
      <Watermark content="RAHASIA" label="Dokumen rahasia">
        <p>Isi</p>
      </Watermark>
    );
    expect(screen.getByText('Dokumen rahasia').className).toBe('sr-only');
    rerender(
      <Watermark content="RAHASIA" label="">
        <p>Isi</p>
      </Watermark>
    );
    expect(container.querySelector('.sr-only')).toBeNull();
  });

  it('the mark layer asks the browser to print its background', async () => {
    const ctx = { save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, fillText() {}, drawImage() {}, measureText: () => ({ width: 50 }) };
    const get = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    const url = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AA==');
    try {
      const { container } = render(<Watermark content="DRAFT" />);
      await vi.waitFor(() => expect(part(container, 'watermark-layer')).not.toBeNull());
      expect(part(container, 'watermark-layer').getAttribute('style')).toContain('print-color-adjust: exact');
    } finally {
      get.mockRestore();
      url.mockRestore();
    }
  });
});
