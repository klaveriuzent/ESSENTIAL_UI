// InputNumber: out-of-range message, locale separators, paste, keyboard, stacked buttons.
// Slider: locale names, aria-valuetext, Escape on the bubble, vertical mode, touch taps.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import InputNumber from '@/components/InputNumber/InputNumber.tsx';
import Slider from '@/components/Slider/Slider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const type = (input, value) => fireEvent.change(input, { target: { value } });

describe('InputNumber', () => {
  it('a number over max is not taken: aria-invalid and "Maksimal 100" at once; blur changes it with a notice', () => {
    const onChange = vi.fn();
    const { container } = render(
      <ConfigProvider locale={idID}>
        <InputNumber aria-label="Qty" min={0} max={100} defaultValue={5} onChange={onChange} />
      </ConfigProvider>
    );
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    type(input, '150');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const msg = part(container, 'input-number-message');
    expect(msg).toHaveAttribute('role', 'status');
    expect(msg.textContent).toBe('Maksimal 100');
    expect(input.getAttribute('aria-describedby')).toContain(msg.id);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(100);
    expect(input.value).toBe('100');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(msg.textContent).toBe('Diubah ke 100 (batas maksimal)');
    // typing again clears the notice
    fireEvent.focus(input);
    type(input, '50');
    expect(msg.textContent).toBe('');
    expect(msg.className).toContain('sr-only');
  });

  it('below min: "Minimum 1" in English; Enter changes it to the bound', () => {
    const onChange = vi.fn();
    render(<InputNumber aria-label="Qty" min={1} max={10} defaultValue={3} onChange={onChange} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    type(input, '-5');
    expect(screen.getByRole('status').textContent).toBe('Minimum 1');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('status').textContent).toBe('Changed to 1 (the minimum)');
  });

  it('id_ID: "1.000" is 1000 and "2,5" is 2.5; the decimal comma shows after blur; format groups the digits', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ConfigProvider locale={idID}>
        <InputNumber aria-label="N" onChange={onChange} />
      </ConfigProvider>
    );
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    type(input, '1.000');
    expect(onChange).toHaveBeenLastCalledWith(1000);
    type(input, '2,5');
    expect(onChange).toHaveBeenLastCalledWith(2.5);
    fireEvent.blur(input);
    expect(input.value).toBe('2,5');
    expect(input).toHaveAttribute('aria-valuetext', '2,5');
    rerender(
      <ConfigProvider locale={idID}>
        <InputNumber aria-label="N" format="thousands" value={1250000.5} />
      </ConfigProvider>
    );
    expect(input.value).toBe('1.250.000,5');
    expect(input).toHaveAttribute('aria-valuetext', '1.250.000,5');
    fireEvent.focus(input);
    expect(input.value).toBe('1250000,5');
  });

  it('without a locale it works as before: "2.5" shows with a dot, "2,5" is still read', () => {
    const onChange = vi.fn();
    render(<InputNumber aria-label="N" onChange={onChange} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    type(input, '2,5');
    expect(onChange).toHaveBeenLastCalledWith(2.5);
    fireEvent.blur(input);
    expect(input.value).toBe('2.5');
    expect(input).not.toHaveAttribute('aria-valuetext');
  });

  it('pasted text is cleaned ("Rp 1.250.000"); text without a number shows a message', () => {
    const onChange = vi.fn();
    render(
      <ConfigProvider locale={idID}>
        <InputNumber aria-label="N" onChange={onChange} />
      </ConfigProvider>
    );
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    fireEvent.paste(input, { clipboardData: { getData: () => 'Rp 1.250.000' } });
    expect(onChange).toHaveBeenLastCalledWith(1250000);
    expect(input.value).toBe('1.250.000');
    fireEvent.paste(input, { clipboardData: { getData: () => 'tidak ada' } });
    expect(screen.getByRole('status').textContent).toBe('Teks yang ditempel tidak berisi angka');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('unreadable text on blur keeps the last value with a message', () => {
    const onChange = vi.fn();
    render(<InputNumber aria-label="N" defaultValue={7} onChange={onChange} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    type(input, '1.2.3');
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe('7');
    expect(screen.getByRole('status').textContent).toBe('Not a valid number; the last value is kept');
  });

  it('keyboard: PageUp / PageDown step ×10, Home / End go to the bounds, Escape undoes the typing', () => {
    const onChange = vi.fn();
    render(<InputNumber aria-label="N" min={0} max={100} defaultValue={50} onChange={onChange} />);
    const input = screen.getByRole('spinbutton');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(60);
    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.keyDown(input, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(100);
    fireEvent.keyDown(input, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    type(input, '150');
    // a dialog listens on the document
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('0');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(outer).not.toHaveBeenCalled();
    // nothing typed: Escape goes on to the dialog
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(outer).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', outer);
  });

  it('Home / End move the caret when there is no bound', () => {
    render(<InputNumber aria-label="N" defaultValue={5} />);
    const input = screen.getByRole('spinbutton');
    expect(fireEvent.keyDown(input, { key: 'Home' })).toBe(true); // not prevented
  });

  it('stacked buttons are always there and disabled at the bounds, like the side buttons; readOnly does not step', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<InputNumber aria-label="N" controlsLayout="stacked" min={0} max={2} defaultValue={2} onChange={onChange} />);
    const inc = part(container, 'input-number-increase');
    const dec = part(container, 'input-number-decrease');
    expect(inc).toBeDisabled();
    expect(dec).not.toBeDisabled();
    expect(part(container, 'input-number-controls').className).not.toContain('opacity-0');
    rerender(<InputNumber aria-label="N" controlsLayout="stacked" min={0} max={2} defaultValue={2} readOnly onChange={onChange} />);
    expect(dec).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowDown' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('formatter gives aria-valuetext; an own formatter keeps the plain "." text under id_ID', () => {
    render(
      <ConfigProvider locale={idID}>
        <InputNumber aria-label="N" defaultValue={1.5} formatter={(t) => `${t} unit`} />
      </ConfigProvider>
    );
    const input = screen.getByRole('spinbutton');
    expect(input.value).toBe('1.5 unit');
    expect(input).toHaveAttribute('aria-valuetext', '1.5 unit');
  });

  it('keeps the app aria-describedby next to its message id', () => {
    render(<InputNumber aria-label="N" aria-describedby="hint" max={5} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('aria-describedby', 'hint');
    fireEvent.focus(input);
    type(input, '9');
    expect(input.getAttribute('aria-describedby').split(' ')).toEqual(['hint', screen.getByRole('status').id]);
  });
});

describe('Slider', () => {
  it('range handle names come from the locale', () => {
    const { rerender } = render(
      <ConfigProvider locale={idID}>
        <Slider range defaultValue={[10, 20]} />
      </ConfigProvider>
    );
    expect(screen.getAllByRole('slider').map((h) => h.getAttribute('aria-label'))).toEqual(['Nilai awal', 'Nilai akhir']);
    rerender(
      <ConfigProvider locale={idID}>
        <Slider range defaultValue={[10, 20]} aria-label="Harga" />
      </ConfigProvider>
    );
    expect(screen.getAllByRole('slider').map((h) => h.getAttribute('aria-label'))).toEqual(['Harga (awal)', 'Harga (akhir)']);
    rerender(<Slider range defaultValue={[10, 20]} />);
    expect(screen.getAllByRole('slider').map((h) => h.getAttribute('aria-label'))).toEqual(['Minimum', 'Maximum']);
  });

  it('ariaValueText names the value also when the tooltip is an element', () => {
    render(<Slider aria-label="Diskon" defaultValue={30} tooltip={{ formatter: (v) => <b>{v}%</b> }} ariaValueText={(v) => `${v} persen`} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '30 persen');
  });

  it('Escape hides the bubble until the pointer or focus comes back, without leaving a dialog', () => {
    const { container } = render(<Slider aria-label="S" defaultValue={30} />);
    const handle = screen.getByRole('slider');
    fireEvent.pointerEnter(handle);
    expect(part(container, 'slider-tooltip')).not.toBeNull();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    fireEvent.keyDown(handle, { key: 'Escape' });
    expect(part(container, 'slider-tooltip')).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outer);
    fireEvent.pointerLeave(handle);
    fireEvent.pointerEnter(handle);
    expect(part(container, 'slider-tooltip')).not.toBeNull();
    // hovered without focus: Escape anywhere hides it
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(part(container, 'slider-tooltip')).toBeNull();
  });

  it('stronger rail, track and focus outline; the root lets the page scroll vertically on touch', () => {
    const { container } = render(<Slider aria-label="S" defaultValue={30} marks={{ 0: '0', 100: '100' }} />);
    expect(part(container, 'slider-rail').className).toContain('bg-line-field');
    expect(part(container, 'slider-track').className).toContain('bg-primary');
    expect(part(container, 'slider-track').className).not.toContain('bg-primary/70');
    const handle = part(container, 'slider-handle');
    expect(handle.className).toContain('focus-visible:outline-2');
    expect(handle.className).not.toContain('ring-primary/25');
    const root = part(container, 'slider');
    expect(root.className).toContain('touch-pan-y');
    expect(root.className).not.toContain('touch-none');
    const [first, last] = container.querySelectorAll('[data-slot="slider-mark"]');
    expect(first.className).toContain('translate-x-0');
    expect(last.className).toContain('-translate-x-full');
  });

  it('vertical: aria-orientation, bottom positions and touch-pan-x', () => {
    const { container } = render(<Slider aria-label="V" vertical defaultValue={25} />);
    const handle = screen.getByRole('slider');
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle.style.bottom).toBe('25%');
    expect(part(container, 'slider-track').style.height).toBe('25%');
    expect(part(container, 'slider').className).toContain('touch-pan-x');
  });

  it('touch: a tap picks the value, a finger moving across the rail does not', () => {
    const onChange = vi.fn();
    const onChangeComplete = vi.fn();
    const { container } = render(<Slider aria-label="T" defaultValue={0} onChange={onChange} onChangeComplete={onChangeComplete} />);
    const root = part(container, 'slider');
    const rail = root.firstElementChild;
    rail.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 4, bottom: 4, right: 200 });
    fireEvent.pointerDown(root, { pointerType: 'touch', button: 0, clientX: 100, clientY: 0, pointerId: 1 });
    expect(onChange).not.toHaveBeenCalled();
    // the browser takes the vertical move as a scroll
    fireEvent.pointerCancel(root, { pointerType: 'touch', pointerId: 1 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(root, { pointerType: 'touch', button: 0, clientX: 100, clientY: 0, pointerId: 2 });
    fireEvent.pointerUp(root, { pointerType: 'touch', clientX: 100, clientY: 0, pointerId: 2 });
    expect(onChange).toHaveBeenLastCalledWith(50);
    expect(onChangeComplete).toHaveBeenCalledTimes(1);
  });
});
