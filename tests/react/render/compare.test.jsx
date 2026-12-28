// Compare: two layers, the divider and its slider handle, keyboard, dragging, hover, controlled value.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import Compare from '@/components/Compare/Compare.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const box = (el) => {
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0 });
};

describe('Compare', () => {
  it('after under before; before clipped at 50; the handle is a slider', () => {
    const { container } = render(<Compare id="map" before={<p>Lama</p>} after={<p>Baru</p>} beforeLabel="2024" afterLabel="2026" height={300} />);
    const root = part(container, 'compare');
    expect(root.id).toBe('map');
    expect(root.style.height).toBe('300px');
    expect(part(root, 'compare-after').textContent).toBe('Baru');
    expect(part(root, 'compare-before').textContent).toBe('Lama');
    expect(part(root, 'compare-before').style.clipPath).toBe('inset(0 50% 0 0)');
    expect(part(root, 'compare-divider').style.left).toBe('50%');
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    expect(slider.getAttribute('aria-valuetext')).toBe('2024 50%, 2026 50%');
    expect(slider.getAttribute('aria-orientation')).toBe('horizontal');
    expect(slider.getAttribute('aria-label')).toBe('Comparison position: 2024 / 2026');
    expect(slider.className).toContain('focus-visible:ring-offset-white');
    expect([...root.querySelectorAll('[data-slot="compare-label"]')].map((l) => l.textContent)).toEqual(['2024', '2026']);
  });

  it('by default only the line: a clear strip with no icons; handle adds the round handle with arrows', () => {
    const { rerender } = render(<Compare />);
    const slider = screen.getByRole('slider');
    expect(slider.querySelectorAll('svg').length).toBe(0);
    expect(slider.className).toContain('inset-y-0');
    expect(slider.className).not.toContain('rounded-full');
    rerender(<Compare handle />);
    expect(slider.querySelectorAll('svg').length).toBe(2);
    expect(slider.className).toContain('rounded-full');
  });

  it('keyboard moves it; onChange; labels fade near the edge', () => {
    const onChange = vi.fn();
    const { container } = render(<Compare defaultValue={12} step={2} beforeLabel="A" onChange={onChange} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(14);
    expect(slider.getAttribute('aria-valuenow')).toBe('14');
    expect(part(container, 'compare-label').className).toContain('opacity-0');
    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(34);
    expect(part(container, 'compare-label').className).not.toContain('opacity-0');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(onChange).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(slider, { key: 'a' });
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('dragging the handle follows the pointer; moving without a press does nothing', () => {
    const onChange = vi.fn();
    const { container } = render(<Compare handle onChange={onChange} />);
    box(part(container, 'compare'));
    const slider = screen.getByRole('slider');
    fireEvent.pointerMove(slider, { clientX: 40, clientY: 0 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(slider, { button: 0, pointerId: 1, clientX: 100 });
    expect(slider.className).toContain('scale-110');
    fireEvent.pointerMove(slider, { clientX: 40, clientY: 0 });
    expect(onChange).toHaveBeenLastCalledWith(20);
    fireEvent.pointerUp(slider);
    expect(slider.className).not.toContain('scale-110');
    fireEvent.pointerMove(slider, { clientX: 150, clientY: 0 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('hover trigger follows the pointer over the area; vertical layout', () => {
    const { container } = render(<Compare trigger="hover" layout="vertical" />);
    const root = part(container, 'compare');
    box(root);
    fireEvent.pointerMove(root, { clientX: 0, clientY: 25 });
    expect(part(root, 'compare-before').style.clipPath).toBe('inset(0 0 75% 0)');
    expect(part(root, 'compare-divider').style.top).toBe('25%');
    expect(screen.getByRole('slider').getAttribute('aria-orientation')).toBe('vertical');
  });

  it('controlled value; locale; part classes', () => {
    function Demo() {
      const [v, setV] = useState(30);
      return <Compare value={v} onChange={(n) => setV(Math.min(n, 40))} locale={{ label: 'Posisi' }} classNames={{ handle: 'ring-4' }} />;
    }
    render(<Demo />);
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-label')).toBe('Posisi');
    expect(slider.className).toContain('ring-4');
    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('40');
    const { container } = render(<Compare value={70} />);
    fireEvent.keyDown(container.querySelector('[role="slider"]'), { key: 'Home' });
    expect(container.querySelector('[role="slider"]').getAttribute('aria-valuenow')).toBe('70');
  });

  it('a tap on the area moves the divider there once; taps on links or buttons inside and drags do not', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Compare
        onChange={onChange}
        before={<p>Lama</p>}
        after={
          <div>
            <p>Baru</p>
            <button type="button">Detail</button>
          </div>
        }
      />
    );
    const root = part(container, 'compare');
    box(root);
    const target = part(root, 'compare-after').querySelector('p');
    fireEvent.pointerDown(target, { button: 0, pointerId: 3, clientX: 40, clientY: 10 });
    fireEvent.pointerUp(target, { button: 0, pointerId: 3, clientX: 42, clientY: 10 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(21);
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('21');
    // a drag across the content (e.g. panning a map) is not a tap
    fireEvent.pointerDown(target, { button: 0, pointerId: 4, clientX: 40 });
    fireEvent.pointerUp(target, { button: 0, pointerId: 4, clientX: 120 });
    // a button inside keeps its own click
    const button = screen.getByRole('button', { name: 'Detail' });
    fireEvent.pointerDown(button, { button: 0, pointerId: 5, clientX: 150 });
    fireEvent.pointerUp(button, { button: 0, pointerId: 5, clientX: 150 });
    // the right mouse button does nothing
    fireEvent.pointerDown(target, { button: 2, pointerId: 6, clientX: 150 });
    fireEvent.pointerUp(target, { button: 2, pointerId: 6, clientX: 150 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('Up and PageUp go the same way: right when horizontal, up when vertical; the name and value use the locale', () => {
    const { unmount } = render(<Compare defaultValue={50} />);
    let slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('51');
    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('61');
    expect(slider.getAttribute('aria-valuetext')).toBe('Before 61%, After 39%');
    unmount();
    render(<Compare layout="vertical" defaultValue={50} locale={{ before: 'Sebelum', after: 'Sesudah' }} />);
    slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('49');
    fireEvent.keyDown(slider, { key: 'PageUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('39');
    fireEvent.keyDown(slider, { key: 'PageDown' });
    expect(slider.getAttribute('aria-valuenow')).toBe('49');
    expect(slider.getAttribute('aria-valuetext')).toBe('Sebelum 49%, Sesudah 51%');
    expect(slider.getAttribute('aria-label')).toBe('Comparison position');
  });
});
