// Rate: contrast and shape of empty / filled stars, the cleared value shown at once, hit areas, texts
// through the locale, the read-only image, and what it takes from Form / Form.Item.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { resetTooltipWarning } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Form from '@/components/Form/Form.tsx';
import Rate from '@/components/Rate/Rate.tsx';

const items = (root) => [...root.querySelectorAll('[data-slot="rate-item"]')];
// width of the filled (clipped) layer of each star: '100%', '50%' or '0%'
const fills = (root) => items(root).map((el) => el.querySelector('span > span[style]').style.width);

describe('Rate', () => {
  it('draws an empty star as an outline in a 3:1 color and a filled star solid in a 3:1 amber', () => {
    const { container } = render(<Rate aria-label="Nilai" defaultValue={2.5} allowHalf />);
    const [empty, filled] = items(container)[0].querySelectorAll('svg');
    expect(empty.getAttribute('fill')).toBe('none');
    expect(empty.getAttribute('stroke')).toBe('currentColor');
    expect(empty.parentElement.className).toContain('text-line-field');
    expect(empty.parentElement.className).not.toMatch(/text-black\/|white\/15/);
    expect(filled.getAttribute('fill')).toBe('currentColor');
    expect(filled.parentElement.className).toContain('text-amber-600');
    expect(filled.parentElement.className).not.toMatch(/(^|\s)text-amber-400/);
    expect(fills(container)).toEqual(['100%', '100%', '50%', '0%', '0%']);
  });

  it('clicking the chosen star again empties the stars at once, while the pointer stays on it', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate aria-label="Nilai" defaultValue={3} onChange={onChange} />);
    const third = items(container)[2];
    fireEvent.pointerMove(third, { clientX: 10, clientY: 10 });
    expect(fills(container)).toEqual(['100%', '100%', '100%', '0%', '0%']);
    fireEvent.click(third, { clientX: 10, clientY: 10, detail: 1 });
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
    expect(fills(container)).toEqual(['0%', '0%', '0%', '0%', '0%']);
    // a move at the same spot does not bring the preview back; a real move does
    fireEvent.pointerMove(third, { clientX: 10, clientY: 10 });
    expect(fills(container)).toEqual(['0%', '0%', '0%', '0%', '0%']);
    fireEvent.pointerMove(third, { clientX: 20, clientY: 10 });
    expect(fills(container)).toEqual(['100%', '100%', '100%', '0%', '0%']);
  });

  it('the second click of a double click does not clear the value it set', () => {
    const onChange = vi.fn();
    render(<Rate aria-label="Nilai" onChange={onChange} />);
    const fourth = items(document.body)[3];
    fireEvent.click(fourth, { detail: 1 });
    fireEvent.click(fourth, { detail: 2 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '4');
  });

  it('gives every star a hit area of 24 x 24, and every half star 24 wide with allowHalf, in all sizes', () => {
    for (const size of ['small', 'middle', 'large']) {
      const { container, unmount } = render(
        <>
          <Rate aria-label="a" size={size} />
          <Rate aria-label="b" size={size} allowHalf />
        </>
      );
      const [whole, half] = container.querySelectorAll('[data-slot="rate"]');
      for (const el of items(whole)) expect(el.className).toMatch(/min-w-6 min-h-6/);
      for (const el of items(half)) expect(el.className).toMatch(/min-w-12 min-h-6/);
      unmount();
    }
  });

  it('reads the value through the locale, with a fallback name and "not rated" for 0', () => {
    const { rerender } = render(<Rate allowHalf value={3.5} />);
    const slider = screen.getByRole('slider', { name: 'Rating' });
    expect(slider).toHaveAttribute('aria-valuetext', '3.5 of 5 stars');
    rerender(
      <ConfigProvider locale={idID}>
        <Rate allowHalf value={3.5} tooltips={['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']} />
      </ConfigProvider>
    );
    expect(screen.getByRole('slider', { name: 'Penilaian' })).toHaveAttribute('aria-valuetext', '3,5 dari 5 bintang, Baik');
    rerender(
      <ConfigProvider locale={idID}>
        <Rate value={0} />
      </ConfigProvider>
    );
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Belum dinilai');
  });

  it('read-only is a named image out of the tab order', () => {
    render(<Rate readOnly allowHalf defaultValue={4.5} aria-label="Rata-rata" />);
    expect(screen.queryByRole('slider')).toBeNull();
    const img = screen.getByRole('img', { name: 'Rata-rata: 4.5 of 5 stars' });
    expect(img).not.toHaveAttribute('tabindex');
  });

  it('read-only inside Form.Item takes the label and still says the value', () => {
    render(
      <Form initialValues={{ q: 4 }}>
        <Form.Item label="Kualitas" name="q">
          <Rate readOnly />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('img', { name: 'Kualitas 4 of 5 stars' })).toBeInTheDocument();
  });

  it('takes size from Form and the error status from Form.Item', () => {
    const { container } = render(
      <Form size="small">
        <Form.Item label="Kualitas" name="q" validateStatus="error" help="Wajib diisi">
          <Rate />
        </Form.Item>
      </Form>
    );
    const slider = screen.getByRole('slider', { name: 'Kualitas' });
    expect(slider).toHaveAttribute('aria-invalid', 'true');
    expect(slider.className).toContain('text-base');
    expect(items(container)[0].querySelector('svg').parentElement.className).toContain('text-danger');
  });

  it('own size wins over Form, and the focus ring is solid', () => {
    render(
      <Form size="small">
        <Rate aria-label="Nilai" size="large" />
      </Form>
    );
    const slider = screen.getByRole('slider');
    expect(slider.className).toContain('text-3xl');
    expect(slider.className).toContain('focus-visible:ring-primary');
    expect(slider.className).not.toContain('ring-primary/40');
  });

  it('shows the meaning of the value while focused by keyboard, and turns off the grow animation for reduced motion', () => {
    const { container } = render(<Rate aria-label="Nilai" defaultValue={2} tooltips={['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']} />);
    const hint = container.querySelector('.group-focus-visible\\/rate\\:visible');
    expect(hint).toHaveTextContent('Kurang');
    expect(hint).toHaveAttribute('aria-hidden', 'true');
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(hint).toHaveTextContent('Cukup');
    expect(items(container)[0].firstElementChild.className).toContain('motion-reduce:transform-none');
  });

  it('does not warn about its own star hints: the slider around them takes the focus', () => {
    resetTooltipWarning();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Rate aria-label="Nilai" tooltips={['Buruk', 'Cukup', 'Baik']} count={3} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
