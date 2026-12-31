// Small fixes: what is seen without color, bigger text, right-to-left keys, undo after clearing.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Button from '@/components/Button/Button.tsx';
import Carousel from '@/components/Carousel/Carousel.tsx';
import LineItems from '@/components/LineItems/LineItems.tsx';
import Progress from '@/components/Progress/Progress.tsx';
import Rate from '@/components/Rate/Rate.tsx';
import SmartFilter from '@/components/SmartFilter/SmartFilter.tsx';
import VendorScorecard from '@/components/VendorScorecard/VendorScorecard.tsx';

afterEach(() => cleanup());

const part = (c, name) => c.querySelector(`[data-slot="${name}"]`);

describe('Progress', () => {
  it('outlines the part still to go, unless the app gives its own trail color', () => {
    const { container, rerender } = render(<Progress percent={30} />);
    expect(part(container, 'progress-rail').className).toContain('inset-ring-line-field');
    rerender(<Progress percent={30} trailColor="#eee" />);
    expect(part(container, 'progress-rail').className).not.toContain('inset-ring');
    rerender(<Progress percent={40} steps={5} />);
    const steps = [...container.querySelectorAll('[data-slot="progress-step"]')];
    expect(steps.map((s) => s.className.includes('inset-ring-line-field'))).toEqual([false, false, true, true, true]);
    rerender(<Progress percent={40} type="circle" />);
    expect(container.querySelectorAll('circle.stroke-line-field')).toHaveLength(2);
    rerender(<Progress percent={40} type="circle" trailColor="#eee" />);
    expect(container.querySelectorAll('circle.stroke-line-field')).toHaveLength(0);
  });
});

describe('Rate', () => {
  it('draws your own empty symbol smaller and tells a function which drawing is asked for', () => {
    const { container, rerender } = render(<Rate count={1} value={1} character="♥" />);
    expect(container.querySelectorAll('.scale-75')).toHaveLength(1);
    const character = vi.fn(({ filled }) => (filled ? 'isi' : 'kosong'));
    rerender(<Rate count={1} value={1} character={character} />);
    expect(container.textContent).toContain('kosongisi');
  });
});

describe('Button', () => {
  it('has no hover look while disabled with a reason', () => {
    const { container, rerender } = render(<Button type="primary">Simpan</Button>);
    expect(container.querySelector('button').className).toContain('hover:');
    for (const color of ['primary', 'danger', '#7c3aed']) {
      rerender(<Button color={color} variant="outlined" disabled disabledReason="Lengkapi dulu">Simpan</Button>);
      expect(container.querySelector('button').className).not.toContain('hover:');
    }
  });
});

describe('LineItems', () => {
  it('names each total with a row header', () => {
    render(<LineItems layout="table" value={[{ key: '1', item: 'Kertas', qty: 2, price: 100 }]} />);
    expect(screen.getByRole('rowheader', { name: 'Total' })).toHaveAttribute('scope', 'row');
  });
});

describe('VendorScorecard.Compare', () => {
  it('shades the sticky cells with their row', () => {
    const { container } = render(<VendorScorecard.Compare vendors={[{ key: 'a', name: 'PT Alfa', scores: { q: 3 } }]} criteria={[{ key: 'q', label: 'Mutu' }]} onSelect={() => {}} />);
    expect(container.querySelector('tbody tr').className).toContain('group/row');
    expect(container.querySelector('tbody th').className).toContain('group-hover/row:bg-');
  });
});

describe('Carousel', () => {
  const slides = ['Satu', 'Dua', 'Tiga'].map((t) => <div key={t}>{t}</div>);
  const shown = (c) => [...c.querySelectorAll('[role="group"]')].findIndex((s) => !s.hasAttribute('inert'));
  it.each([
    ['ltr', 'ArrowRight', 'ArrowLeft', '-100%'],
    ['rtl', 'ArrowLeft', 'ArrowRight', '100%'],
  ])('%s: the key that points forward goes to the next slide', (dir, next, prev, offset) => {
    const { container } = render(
      <div dir={dir} style={{ direction: dir }}>
        <Carousel infinite={false} speed={0}>{slides}</Carousel>
      </div>
    );
    const root = screen.getByRole('region');
    fireEvent.keyDown(root, { key: next });
    expect(shown(container)).toBe(1);
    expect(part(container, 'carousel-track').style.transform).toContain(`(${offset}`);
    fireEvent.keyDown(root, { key: prev });
    expect(shown(container)).toBe(0);
  });
});

describe('SmartFilter', () => {
  const fields = [{ key: 'status', label: 'Status', type: 'select', options: ['Pending'] }];
  it('Esc empties the box; Ctrl+Z and the button bring the sentence back; typing drops the undo', async () => {
    const onChange = vi.fn();
    render(<SmartFilter fields={fields} defaultValue="status pending" onChange={onChange} />);
    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Press Ctrl+Z'), { timeout: 2000 });
    fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
    expect(input).toHaveValue('status pending');
    expect(onChange).toHaveBeenLastCalledWith('status pending');
    fireEvent.click(screen.getByRole('button', { name: 'Clear text' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bring the text back' }));
    expect(input).toHaveValue('status pending');
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.change(input, { target: { value: 'x' } });
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.queryByRole('button', { name: 'Bring the text back' })).toBeNull();
  });
});
