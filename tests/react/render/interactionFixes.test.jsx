// Edge cases of pointer-driven components: timers and listeners after unmount, a fast fling, double
// onChange, stale measurements, a changed target, blanks in a descending sort.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Affix from '@/components/Affix/Affix.tsx';
import Compare from '@/components/Compare/Compare.tsx';
import Segmented from '@/components/Segmented/Segmented.tsx';
import Splitter from '@/components/Splitter/Splitter.tsx';
import SwipeAction from '@/components/SwipeAction/SwipeAction.tsx';
import Table from '@/components/Table/Table.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

describe('SwipeAction', () => {
  const right = [
    { key: 'hold', text: 'Tahan' },
    { key: 'no', text: 'Tolak' },
  ];

  it('a fly-out does not run its action after the row unmounted', () => {
    vi.useFakeTimers();
    try {
      const onAction = vi.fn();
      const { container, unmount } = render(<SwipeAction rightActions={right} onAction={onAction} />);
      fireEvent.click(parts(container, 'swipe-action-action')[1]); // outer action: flies out first
      unmount();
      act(() => vi.advanceTimersByTime(300));
      expect(onAction).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('pointer up settles on the last move, even before a render caught up', () => {
    // a row 300px wide, two 80px actions
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function width() {
      return this.dataset.slot === 'swipe-action' ? 300 : this.dataset.slot === 'swipe-action-action' ? 80 : 0;
    });
    const onOpenChange = vi.fn();
    const { container } = render(<SwipeAction rightActions={right} onOpenChange={onOpenChange} fullSwipe={false} />);
    const row = part(container, 'swipe-action-content');
    const at = (type, clientX) => row.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY: 10, button: 0, pointerType: 'touch' }));
    // the moves and the release arrive in one batch: no render in between
    act(() => {
      at('pointerdown', 200);
      at('pointermove', 190);
      at('pointermove', 60);
      at('pointercancel', 60);
    });
    // dragged 140px left: well past half of the actions, so the right side opens
    expect(onOpenChange).toHaveBeenLastCalledWith('right');
  });
});

describe('Table', () => {
  const rows = [
    { key: 1, no: 'A', amount: 2 },
    { key: 2, no: 'B', amount: null },
    { key: 3, no: 'C', amount: 1 },
    { key: 4, no: 'D', amount: '' },
    { key: 5, no: 'E', amount: 3 },
  ];
  const columns = [
    { title: 'No', dataIndex: 'no' },
    { title: 'Nilai', dataIndex: 'amount', sorter: true },
  ];
  const firstColumn = () =>
    within(screen.getAllByRole('rowgroup')[1])
      .getAllByRole('row')
      .map((r) => within(r).getAllByRole('cell')[0]?.textContent);

  it('empty values stay last when sorting descending too', async () => {
    const user = userEvent.setup();
    render(<Table columns={columns} dataSource={rows} pagination={false} />);
    const button = screen.getByRole('button', { name: 'Nilai' });
    await user.click(button);
    expect(firstColumn()).toEqual(['C', 'A', 'E', 'B', 'D']);
    await user.click(button);
    expect(firstColumn()).toEqual(['E', 'A', 'C', 'B', 'D']);
  });

  it('a column resize ends cleanly on lost capture and on unmount', () => {
    const cols = [
      { title: 'No', dataIndex: 'no', width: 120 },
      { title: 'Nilai', dataIndex: 'amount', width: 120 },
    ];
    const { unmount } = render(<Table columns={cols} dataSource={rows} pagination={false} resizable />);
    const handle = screen.getByRole('separator', { name: 'Resize column No' });
    const root = document.documentElement;
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 100 });
    expect(root.style.cursor).toBe('col-resize');
    fireEvent(handle, new PointerEvent('lostpointercapture', { pointerId: 1 }));
    expect(root.style.cursor).toBe('');
    const removed = vi.spyOn(handle, 'removeEventListener');
    fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100 });
    expect(root.style.cursor).toBe('col-resize');
    unmount();
    expect(root.style.cursor).toBe('');
    expect(removed.mock.calls.map((c) => c[0])).toContain('pointermove');
  });
});

describe('Compare', () => {
  it('dragging the handle with trigger="hover" reports each move once', () => {
    const onChange = vi.fn();
    const { container } = render(<Compare trigger="hover" onChange={onChange} />);
    part(container, 'compare').getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0 });
    const slider = screen.getByRole('slider');
    fireEvent.pointerDown(slider, { button: 0, pointerId: 1, clientX: 100, clientY: 50 });
    onChange.mockClear();
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(25);
  });
});

describe('Segmented', () => {
  it('measures the thumb again when the labels change but their count does not', () => {
    const widths = new Map();
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function width() {
      return this.tagName === 'LABEL' ? this.textContent.length * 10 : 0;
    });
    const { container, rerender } = render(<Segmented options={['Hari', 'Minggu']} value="Hari" />);
    widths.set('first', part(container, 'segmented-thumb').style.width);
    expect(widths.get('first')).toBe('40px');
    rerender(<Segmented options={[{ value: 'Hari', label: 'Harian' }, 'Minggu']} value="Hari" />);
    expect(part(container, 'segmented-thumb').style.width).toBe('60px');
  });
});

describe('Splitter', () => {
  it('the first move counts even when it arrives with the press, before a render', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(602);
    const onResize = vi.fn();
    const onResizeEnd = vi.fn();
    const { container } = render(
      <Splitter onResize={onResize} onResizeEnd={onResizeEnd}>
        <Splitter.Panel>A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const divider = part(container, 'splitter-divider');
    const at = (type, clientX) => divider.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX, clientY: 5, button: 0, buttons: 1, pointerType: 'mouse' }));
    // press, move and release in one batch (no render in between)
    act(() => {
      at('pointerdown', 300);
      at('pointermove', 340);
      at('pointerup', 340);
    });
    expect(onResize).toHaveBeenCalledTimes(1);
    expect(onResize.mock.calls[0][0][0]).toBeCloseTo(340.5);
    expect(onResizeEnd).toHaveBeenCalledWith(onResize.mock.calls[0][0]);
    // after the release, moves do nothing
    act(() => at('pointermove', 400));
    expect(onResize).toHaveBeenCalledTimes(1);
  });

  it('a collapsed panel stays itself when a panel before it is removed', async () => {
    const user = userEvent.setup();
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(602);
    const three = (
      <Splitter>
        <Splitter.Panel key="a">A</Splitter.Panel>
        <Splitter.Panel key="b" collapsible>
          B
        </Splitter.Panel>
        <Splitter.Panel key="c">C</Splitter.Panel>
      </Splitter>
    );
    const { container, rerender } = render(three);
    // the collapse button of B on the divider after it
    await user.click(within(parts(container, 'splitter-divider')[1]).getByRole('button', { name: 'Collapse panel' }));
    expect(parts(container, 'splitter-panel')[1]).toHaveAttribute('aria-hidden', 'true');
    rerender(
      <Splitter>
        <Splitter.Panel key="b" collapsible>
          B
        </Splitter.Panel>
        <Splitter.Panel key="c">C</Splitter.Panel>
      </Splitter>
    );
    const [b, c] = parts(container, 'splitter-panel');
    expect(c).not.toHaveAttribute('aria-hidden');
    expect(b).toHaveAttribute('aria-hidden', 'true');
    expect(b.style.flex).toBe('0 0 0px');
  });
});

describe('Affix', () => {
  it('follows a new target', () => {
    const one = document.createElement('div');
    const two = document.createElement('div');
    const onChange = vi.fn();
    const { container, rerender } = render(
      <Affix target={() => one} offsetTop={0} onChange={onChange}>
        <div>Bar</div>
      </Affix>
    );
    rerender(
      <Affix target={() => two} offsetTop={0} onChange={onChange}>
        <div>Bar</div>
      </Affix>
    );
    const root = part(container, 'affix');
    root.getBoundingClientRect = () => ({ top: -20, bottom: 20, left: 0, right: 300, width: 300, height: 40 });
    two.getBoundingClientRect = () => ({ top: 0, bottom: 500, left: 0, right: 300, width: 300, height: 500 });
    act(() => {
      two.dispatchEvent(new Event('scroll'));
    });
    expect(onChange).toHaveBeenLastCalledWith(true);
  });
});
