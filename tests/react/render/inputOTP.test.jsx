// InputOTP: pasting / autofilling a whole code, linked messages, status without color alone, focus handle.
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import Form from '@/components/Form/Form.tsx';
import InputOTP from '@/components/InputOTP/InputOTP.tsx';

const boxes = (container) => [...container.querySelectorAll('[data-slot="input-otp-cell"]')];
const values = (container) => boxes(container).map((b) => b.value).join('');
const paste = (el, text) => fireEvent.paste(el, { clipboardData: { getData: () => text } });

describe('InputOTP paste and autofill', () => {
  it('a whole code pasted into box 3 replaces every box, focuses the last box, onComplete once', () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    const { container } = render(<InputOTP aria-label="Kode" defaultValue="12" onChange={onChange} onComplete={onComplete} />);
    const b = boxes(container);
    paste(b[2], '987654');
    expect(values(container)).toBe('987654');
    expect(document.activeElement).toBe(b[5]);
    expect(onChange).toHaveBeenLastCalledWith('987654');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('987654');
  });

  it('replaces a full wrong code too, and finds the code inside a message', () => {
    const { container } = render(<InputOTP aria-label="Kode" defaultValue="111111" />);
    paste(boxes(container)[4], 'Berlaku 10 menit, kode 482913');
    expect(values(container)).toBe('482913');
  });

  it('a shorter paste still fills from the first empty box', () => {
    const { container } = render(<InputOTP aria-label="Kode" defaultValue="12" />);
    paste(boxes(container)[4], '34');
    expect(values(container)).toBe('1234');
  });

  it('an autofill of the whole code into a filled box replaces every box', () => {
    const onComplete = vi.fn();
    const { container } = render(<InputOTP aria-label="Kode" defaultValue="98" onComplete={onComplete} />);
    fireEvent.change(boxes(container)[0], { target: { value: '987654' } });
    expect(values(container)).toBe('987654');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('typing over a filled box still replaces only that box', () => {
    const { container } = render(<InputOTP aria-label="Kode" defaultValue="123" />);
    fireEvent.change(boxes(container)[0], { target: { value: '15' } });
    expect(values(container)).toBe('523');
  });
});

describe('InputOTP messages and status', () => {
  it('passes aria-describedby to every box and names numeric boxes as digits', () => {
    const { container } = render(
      <>
        <InputOTP aria-label="Kode" length={4} aria-describedby="msg" status="error" />
        <p id="msg">Kode salah</p>
      </>
    );
    const b = boxes(container);
    for (const box of b) {
      expect(box).toHaveAttribute('aria-describedby', 'msg');
      expect(box).toHaveAttribute('aria-invalid', 'true');
    }
    expect(b[1]).toHaveAccessibleName('Digit 2 of 4');
    // a linked message tells the status: no extra icon
    expect(container.querySelector('[data-slot="input-otp-status"]')).toBeNull();
  });

  it('keeps "Character" for other types and for a locale prop that only sets digit', () => {
    const { container } = render(
      <>
        <InputOTP aria-label="A" length={2} type="alphanumeric" />
        <InputOTP aria-label="B" length={2} locale={{ digit: (i, n) => `Kotak ${i}/${n}` }} />
      </>
    );
    const b = boxes(container);
    expect(b[0]).toHaveAccessibleName('Character 1 of 2');
    expect(b[2]).toHaveAccessibleName('Kotak 1/2');
  });

  it('an own status without a message shows an icon and a word linked to the boxes', () => {
    const { container, rerender } = render(<InputOTP aria-label="Kode" length={2} status="warning" />);
    const icon = container.querySelector('[data-slot="input-otp-status"]');
    expect(icon).not.toBeNull();
    expect(boxes(container)[0]).toHaveAccessibleDescription('Warning');
    // no primary focus line over the status line
    expect(boxes(container)[0].className).not.toContain('focus:border-primary');
    rerender(<InputOTP aria-label="Kode" length={2} />);
    expect(container.querySelector('[data-slot="input-otp-status"]')).toBeNull();
    expect(boxes(container)[0].className).toContain('focus:border-primary');
  });

  it('a custom mask character shows in text boxes; mask true keeps password boxes', () => {
    const { container } = render(
      <>
        <InputOTP aria-label="A" length={2} mask="*" defaultValue="12" />
        <InputOTP aria-label="B" length={2} mask defaultValue="12" />
      </>
    );
    const b = boxes(container);
    expect(b[0]).toHaveAttribute('type', 'text');
    expect(b[0]).toHaveValue('*');
    expect(b[2]).toHaveAttribute('type', 'password');
  });

  it('inside Form.Item the error message is linked to every box, with aria-invalid and aria-required', async () => {
    const { container } = render(
      <Form>
        <Form.Item name="otp" label="Kode" rules={[{ required: true, message: 'Isi kode verifikasi' }]}>
          <InputOTP length={3} />
        </Form.Item>
      </Form>
    );
    await act(async () => {
      fireEvent.submit(container.querySelector('form'));
    });
    await waitFor(() => expect(container.querySelector('[data-slot="form-item-help"]')).not.toBeNull());
    const help = container.querySelector('[data-slot="form-item-help"]');
    expect(help).toHaveTextContent('Isi kode verifikasi');
    await waitFor(() => {
      for (const box of boxes(container)) {
        expect((box.getAttribute('aria-describedby') ?? '').split(' ')).toContain(help.id);
        expect(box).toHaveAttribute('aria-invalid', 'true');
        expect(box).toHaveAttribute('aria-required', 'true');
      }
    });
  }, 15000);
});

describe('InputOTP ref', () => {
  it('focus() goes to the first empty box, or box 1 when all are filled', () => {
    const ref = createRef();
    const { container, rerender } = render(<InputOTP ref={ref} aria-label="Kode" length={4} value="12" />);
    act(() => ref.current.focus());
    expect(document.activeElement).toBe(boxes(container)[2]);
    rerender(<InputOTP ref={ref} aria-label="Kode" length={4} value="1234" />);
    act(() => ref.current.focus());
    expect(document.activeElement).toBe(boxes(container)[0]);
    expect(ref.current.nativeElement).toBe(container.querySelector('[data-slot="input-otp"]'));
    act(() => ref.current.blur());
    expect(document.activeElement).toBe(document.body);
  });
});
