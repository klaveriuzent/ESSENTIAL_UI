// SCurveSchedule zoom: the buttons, their limits, controlled zoom, Ctrl + keys / wheel, fit to width, and dragging at a zoom.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import SCurveSchedule from '@/components/Chart/SCurveSchedule.tsx';

afterEach(() => vi.restoreAllMocks());

const items = [
  {
    name: 'Preparation',
    children: [
      { name: 'Site clearing', weight: 20, start: '2027-01-04', end: '2027-01-17' },
      { name: 'Fencing', weight: 10, start: '2027-01-11', end: '2027-01-17' },
    ],
  },
  { name: 'Building', weight: 70, start: '2027-01-11', end: '2027-02-07' },
];

const widthOf = (container) => container.querySelector('thead tr:nth-child(3) th').style.width;
const button = (getByRole, name) => getByRole('button', { name });

describe('SCurveSchedule zoom', () => {
  it('the buttons widen and narrow the period columns, within the levels', () => {
    const { container, getByRole } = render(<SCurveSchedule items={items} precision={1} />);
    expect(getByRole('group', { name: 'Zoom' })).not.toBeNull();
    expect(widthOf(container)).toBe('56px');
    fireEvent.click(button(getByRole, 'Zoom in'));
    expect(widthOf(container)).toBe('70px');
    expect(button(getByRole, 'Zoom 125%, reset to 100%').textContent).toBe('125%');
    fireEvent.click(button(getByRole, /reset to 100%/));
    expect(widthOf(container)).toBe('56px');
    // down to 50%: the dates shorten, the numbers stay for screen readers
    fireEvent.click(button(getByRole, 'Zoom out'));
    fireEvent.click(button(getByRole, 'Zoom out'));
    expect(widthOf(container)).toBe('28px');
    expect(button(getByRole, 'Zoom out').disabled).toBe(true);
    expect(button(getByRole, 'Zoom in').disabled).toBe(false);
    const dates = container.querySelector('thead tr:nth-child(2) th[data-period="0"]');
    expect(dates.querySelector('[aria-hidden="true"]').textContent).toBe('04');
    expect(dates.querySelector('[title]').getAttribute('title')).toMatch(/04.*–.*10/);
    const bar = container.querySelector('tbody tr:nth-child(2) td[data-period="0"] div');
    expect(bar.textContent).toBe('10.0');
    expect(bar.querySelector('.sr-only')).not.toBeNull();
    expect(bar.getAttribute('title')).toBe('10.0');
    // up to the top
    for (let i = 0; i < 6; i++) fireEvent.click(button(getByRole, 'Zoom in'));
    expect(widthOf(container)).toBe('112px');
    expect(button(getByRole, 'Zoom in').disabled).toBe(true);
  }, 20000); // the first render warms up; slow when every test file runs at once

  it('controlled zoom, own levels', () => {
    const onZoomChange = vi.fn();
    const { container, getByRole, rerender } = render(<SCurveSchedule items={items} zoom={1.5} onZoomChange={onZoomChange} />);
    expect(widthOf(container)).toBe('84px');
    fireEvent.click(button(getByRole, 'Zoom in'));
    expect(onZoomChange).toHaveBeenLastCalledWith(2);
    expect(widthOf(container)).toBe('84px'); // until the zoom comes back
    rerender(<SCurveSchedule items={items} zoom={2} onZoomChange={onZoomChange} />);
    expect(widthOf(container)).toBe('112px');
    const own = render(<SCurveSchedule items={items} defaultZoom={3} zoomLevels={[1, 3]} />);
    expect(widthOf(own.container)).toBe('168px');
    expect(own.getByRole('button', { name: /^Zoom 300%/ })).not.toBeNull();
  });

  it('Ctrl + / - / 0 inside the schedule, and Ctrl + wheel over the table', () => {
    const { container, getByRole } = render(<SCurveSchedule items={items} />);
    const inside = button(getByRole, 'Collapse all');
    fireEvent.keyDown(inside, { key: '+', ctrlKey: true });
    expect(widthOf(container)).toBe('70px');
    fireEvent.keyDown(inside, { key: '-', metaKey: true });
    fireEvent.keyDown(inside, { key: '-', ctrlKey: true });
    expect(widthOf(container)).toBe('42px');
    fireEvent.keyDown(inside, { key: '0', ctrlKey: true });
    expect(widthOf(container)).toBe('56px');
    fireEvent.keyDown(inside, { key: '+' }); // without Ctrl nothing happens
    expect(widthOf(container)).toBe('56px');
    const scroll = container.querySelector('[data-slot="s-curve-schedule-scroll"]');
    // (the test DOM's WheelEvent leaves out the modifier keys)
    const wheel = (deltaY, ctrlKey) => {
      const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'ctrlKey', { value: ctrlKey });
      act(() => void scroll.dispatchEvent(e));
      return e;
    };
    expect(wheel(-100, true).defaultPrevented).toBe(true); // not the page zoom
    expect(widthOf(container)).toBe('70px');
    expect(wheel(100, false).defaultPrevented).toBe(false); // a plain wheel scrolls
    expect(widthOf(container)).toBe('70px');
  });

  it('fit to width picks the zoom that fills the box', () => {
    const box = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    // fixed columns 428px, the % scale 36px and 2px of border: 84px left for 2 weeks = 75%
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.dataset.slot === 's-curve-schedule-scroll' ? 550 : 0; } });
    try {
      const onZoomChange = vi.fn();
      const { container, getByRole } = render(<SCurveSchedule items={[{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-17' }]} onZoomChange={onZoomChange} />);
      const fitButton = button(getByRole, 'Fit the timeline to the width');
      expect(fitButton.getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(fitButton);
      expect(fitButton.getAttribute('aria-pressed')).toBe('true');
      expect(onZoomChange).toHaveBeenLastCalledWith(0.75);
      expect(widthOf(container)).toBe('42px');
      // a step ends fitting
      fireEvent.click(button(getByRole, 'Zoom in'));
      expect(fitButton.getAttribute('aria-pressed')).toBe('false');
      expect(widthOf(container)).toBe('56px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', box);
    }
  });

  it('no zoom with fit or zoomable={false}', () => {
    const a = render(<SCurveSchedule items={items} fit defaultZoom={2} />);
    expect(a.queryByRole('group', { name: 'Zoom' })).toBeNull();
    expect(widthOf(a.container)).toBe('56px');
    const b = render(<SCurveSchedule items={items} zoomable={false} defaultZoom={2} />);
    expect(b.queryByRole('group', { name: 'Zoom' })).toBeNull();
    expect(widthOf(b.container)).toBe('56px');
  });

  it('dragging maps the pointer to periods of the zoomed width', () => {
    // no layout boxes: the drag falls back to the zoomed column width
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 }));
    const drag = (container, dx) => {
      const td = container.querySelector('tbody tr:nth-child(2) td[data-period="1"]');
      fireEvent.pointerDown(td.querySelector('[data-edge="end"]'), { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(td, { clientX: 100 + dx, pointerId: 1 });
      fireEvent.pointerUp(td, { clientX: 100 + dx, pointerId: 1 });
    };
    const at1 = vi.fn();
    drag(render(<SCurveSchedule items={items} editable onItemsChange={at1} />).container, 100);
    expect(at1.mock.calls[0][0][0].children[0]).toMatchObject({ end: '2027-01-31' }); // 100px of 56px columns: 2 weeks
    const at2 = vi.fn();
    drag(render(<SCurveSchedule items={items} editable onItemsChange={at2} defaultZoom={2} />).container, 100);
    expect(at2.mock.calls[0][0][0].children[0]).toMatchObject({ end: '2027-01-24' }); // of 112px columns: 1 week
  });
});
