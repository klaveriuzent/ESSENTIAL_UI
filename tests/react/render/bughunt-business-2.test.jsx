// Edge cases of business components: images that load out of order, rows removed while edited,
// slides removed under the track, printing a schedule with a height limit.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import Signature from '@/components/Signature/Signature.tsx';
import EditableGrid from '@/components/EditableGrid/EditableGrid.tsx';
import Carousel from '@/components/Carousel/Carousel.tsx';
import SCurveSchedule from '@/components/Chart/SCurveSchedule.tsx';

describe('Signature', () => {
  /** Images whose loading the test finishes by hand, in any order. */
  let images;
  let drawn;
  const restore = [];

  beforeEach(() => {
    images = [];
    drawn = [];
    const RealRO = globalThis.ResizeObserver;
    const RealImage = globalThis.Image;
    globalThis.ResizeObserver = class {
      constructor(cb) {
        this.cb = cb;
      }
      observe() {
        this.cb([{ contentRect: { width: 300 } }]);
      }
      disconnect() {}
    };
    globalThis.Image = class {
      constructor() {
        this.width = 300;
        this.height = 100;
        images.push(this);
      }
    };
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
      setTransform() {},
      clearRect() {},
      drawImage: (img) => drawn.push(img.src),
    }));
    restore.push(() => {
      globalThis.ResizeObserver = RealRO;
      globalThis.Image = RealImage;
      getContext.mockRestore();
    });
  });
  afterEach(() => {
    while (restore.length) restore.pop()();
  });

  it('a value that changed again before its image loaded is not drawn over the newer one', () => {
    const { rerender } = render(<Signature value="data:image/png;base64,YQ==" />);
    rerender(<Signature value="data:image/png;base64,Yg==" />);
    const older = images.find((i) => i.src === 'data:image/png;base64,YQ==');
    const newer = images.findLast((i) => i.src === 'data:image/png;base64,Yg==');
    expect(older && newer).toBeTruthy();
    // the newer image finishes first, the older one last
    act(() => newer.onload?.());
    act(() => older.onload?.());
    expect(drawn).toEqual(['data:image/png;base64,Yg==']);
  });

  it('an image still loading is not drawn after the value was cleared', () => {
    const { rerender } = render(<Signature value="data:image/png;base64,YQ==" />);
    rerender(<Signature value={null} />);
    images.forEach((img) => act(() => img.onload?.()));
    expect(drawn).toEqual([]);
  });
});

describe('EditableGrid', () => {
  const columns = [{ key: 'name', title: 'Name' }];
  const two = [
    { key: 1, name: 'one' },
    { key: 2, name: 'two' },
  ];

  it('drops the edit silently when the parent removes the row being edited', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<EditableGrid columns={columns} value={two} onChange={onChange} />);
    const grid = container.querySelector('[role="grid"]');
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    fireEvent.keyDown(grid, { key: 'Enter' });
    fireEvent.change(container.querySelector('input'), { target: { value: 'changed' } });
    rerender(<EditableGrid columns={columns} value={[two[0]]} onChange={onChange} />);
    expect(container.querySelector('input')).toBeNull();
    // finishing the edit: a click on another cell, Enter / blur on a still mounted editor
    expect(() => fireEvent.pointerDown(container.querySelector('[role="gridcell"]'), { button: 0 })).not.toThrow();
    container.querySelector('input') && fireEvent.keyDown(container.querySelector('input'), { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    // the grid takes keys again
    fireEvent.keyDown(grid, { key: 'Enter' });
    expect(container.querySelector('input')?.value).toBe('one');
  });

  it('keeps editing the same row when a row above it is removed', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<EditableGrid columns={columns} value={two} onChange={onChange} />);
    const grid = container.querySelector('[role="grid"]');
    fireEvent.keyDown(grid, { key: 'ArrowDown' });
    fireEvent.keyDown(grid, { key: 'Enter' });
    fireEvent.change(container.querySelector('input'), { target: { value: 'changed' } });
    rerender(<EditableGrid columns={columns} value={[two[1]]} onChange={onChange} />);
    const input = container.querySelector('input');
    expect(input?.value).toBe('changed');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toEqual([{ key: 2, name: 'changed' }]);
  });
});

describe('Carousel', () => {
  const track = (c) => c.querySelector('[data-slot="carousel-track"]');
  const slidesOf = (n) => Array.from({ length: n }, (_, i) => <div key={i}>Slide {i + 1}</div>);

  it('removing slides moves the track onto the last remaining slide', () => {
    const { container, rerender } = render(<Carousel infinite={false} initialSlide={4}>{slidesOf(5)}</Carousel>);
    expect(track(container).style.transform).toContain('-400%');
    rerender(<Carousel infinite={false} initialSlide={4}>{slidesOf(2)}</Carousel>);
    expect(track(container).style.transform).toContain('-100%');
    const visible = container.querySelectorAll('[data-slot="carousel-slide"]:not([aria-hidden])');
    expect(visible).toHaveLength(1);
    expect(visible[0].textContent).toBe('Slide 2');
  });

  it('with infinite: the track rests on the last real slide, not past the loop copies', () => {
    const { container, rerender } = render(<Carousel infinite initialSlide={4}>{slidesOf(5)}</Carousel>);
    expect(track(container).style.transform).toContain('-500%'); // a loop copy sits before the first slide
    rerender(<Carousel infinite initialSlide={4}>{slidesOf(2)}</Carousel>);
    expect(track(container).style.transform).toContain('-200%');
    rerender(<Carousel infinite initialSlide={4}>{slidesOf(1)}</Carousel>);
    expect(track(container).style.transform).toMatch(/translateX\(calc\(-?0% \+ 0px\)\)/);
  });
});

describe('SCurveSchedule', () => {
  it('maxHeight goes through a CSS variable, so a printout can lift it and show the whole table', () => {
    const { container } = render(<SCurveSchedule items={[{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-17' }]} maxHeight={120} />);
    const scroll = container.querySelector('[data-slot="s-curve-schedule-scroll"]');
    // an inline max-height would beat print:max-h-none
    expect(scroll.style.maxHeight).toBe('');
    expect(scroll.style.getPropertyValue('--schedule-max-h')).toBe('120px');
    expect(scroll.className).toContain('max-h-(--schedule-max-h)');
    expect(scroll.className).toContain('print:max-h-none');
  });

  it('a maxHeight given as a CSS length is passed as is', () => {
    const { container } = render(<SCurveSchedule items={[{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-17' }]} maxHeight="50vh" />);
    const scroll = container.querySelector('[data-slot="s-curve-schedule-scroll"]');
    expect(scroll.style.getPropertyValue('--schedule-max-h')).toBe('50vh');
  });
});
