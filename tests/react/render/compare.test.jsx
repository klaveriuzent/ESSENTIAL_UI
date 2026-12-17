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
    expect(slider.getAttribute('aria-valuetext')).toBe('50%');
    expect(slider.getAttribute('aria-orientation')).toBe('horizontal');
    expect(slider.getAttribute('aria-label')).toBe('Comparison position');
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
});
