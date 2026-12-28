// Splitter, Space and Grid: aria values and names, step buttons, Shift+Enter,
// Escape while dragging, double-click undo, narrow containers; Space wraps; Col push / pull are logical.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import Splitter from '@/components/Splitter/Splitter.tsx';
import Space from '@/components/Space/Space.tsx';
import { Col, Row } from '@/components/Grid/Grid.tsx';

const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const width = (w) => vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
const flexPx = (el) => parseFloat(el.style.flex.split(' ')[2]);

afterEach(() => vi.restoreAllMocks());

describe('Splitter', () => {
  it('dividers carry the real range, the panel they control, and distinct names with three panels', () => {
    width(1002);
    const { container } = render(
      <Splitter>
        <Splitter.Panel defaultSize={300} min={100} max={600}>
          A
        </Splitter.Panel>
        <Splitter.Panel min={200}>B</Splitter.Panel>
        <Splitter.Panel>C</Splitter.Panel>
      </Splitter>
    );
    const [d0, d1] = parts(container, 'splitter-divider');
    const panels = parts(container, 'splitter-panel');
    expect(d0.getAttribute('aria-controls')).toBe(panels[0].id);
    expect(d1.getAttribute('aria-controls')).toBe(panels[1].id);
    expect(d0.getAttribute('aria-label')).not.toBe(d1.getAttribute('aria-label'));
    expect(d0.getAttribute('aria-valuenow')).toBe('30');
    expect(d0.getAttribute('aria-valuemin')).toBe('10');
    // A + B = 650 px, B keeps 200: A can reach 450 px = 45 %
    expect(d0.getAttribute('aria-valuemax')).toBe('45');
  });

  it('has aria values before the first measurement', () => {
    width(0);
    const { container } = render(
      <Splitter>
        <Splitter.Panel defaultSize="40%">A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const d = parts(container, 'splitter-divider')[0];
    expect(d.getAttribute('aria-valuenow')).toBe('40');
    expect(d.getAttribute('aria-valuemin')).toBe('0');
    expect(d.getAttribute('aria-valuemax')).toBe('100');
  });

  it('step buttons move the divider without dragging', () => {
    width(1001);
    const onResizeEnd = vi.fn();
    const { container } = render(
      <Splitter onResizeEnd={onResizeEnd}>
        <Splitter.Panel>A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const [back, fwd] = parts(container, 'splitter-step');
    expect(back.getAttribute('aria-label')).toBe('Move divider left');
    fireEvent.click(fwd);
    expect(onResizeEnd.mock.calls.at(-1)[0][0]).toBeCloseTo(600);
    fireEvent.click(back);
    fireEvent.click(back);
    expect(onResizeEnd.mock.calls.at(-1)[0][0]).toBeCloseTo(400);
    const { container: c2 } = render(
      <Splitter stepButtons={false}>
        <Splitter.Panel>A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    expect(parts(c2, 'splitter-step')).toHaveLength(0);
  });

  it('a step toward a collapsed panel leaves it folded', () => {
    width(1001);
    const { container } = render(
      <Splitter>
        <Splitter.Panel collapsible min={200}>
          A
        </Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const d = parts(container, 'splitter-divider')[0];
    fireEvent.keyDown(d, { key: 'Enter' });
    expect(parts(container, 'splitter-panel')[0]).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(parts(container, 'splitter-step')[0]);
    fireEvent.keyDown(d, { key: 'ArrowLeft' });
    expect(parts(container, 'splitter-panel')[0]).toHaveAttribute('aria-hidden', 'true');
    expect(flexPx(parts(container, 'splitter-panel')[0])).toBe(0);
    // moving away opens it
    fireEvent.keyDown(d, { key: 'ArrowRight' });
    expect(parts(container, 'splitter-panel')[0]).not.toHaveAttribute('aria-hidden');
  });

  it('Shift+Enter folds the panel after the divider when both can fold', () => {
    width(1001);
    const onCollapse = vi.fn();
    const { container } = render(
      <Splitter onCollapse={onCollapse}>
        <Splitter.Panel collapsible>A</Splitter.Panel>
        <Splitter.Panel collapsible>B</Splitter.Panel>
      </Splitter>
    );
    const d = parts(container, 'splitter-divider')[0];
    fireEvent.keyDown(d, { key: 'Enter', shiftKey: true });
    expect(onCollapse).toHaveBeenLastCalledWith([false, true], expect.any(Array));
    fireEvent.keyDown(d, { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(d, { key: 'Enter' });
    expect(onCollapse).toHaveBeenLastCalledWith([true, false], expect.any(Array));
  });

  it('Escape while dragging puts the sizes back', () => {
    width(1001);
    const onResizeEnd = vi.fn();
    const { container } = render(
      <Splitter onResizeEnd={onResizeEnd}>
        <Splitter.Panel>A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const d = parts(container, 'splitter-divider')[0];
    const at = (type, clientX) => d.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX, clientY: 5, button: 0, buttons: 1 }));
    act(() => at('pointerdown', 500));
    act(() => at('pointermove', 700));
    expect(flexPx(parts(container, 'splitter-panel')[0])).toBeCloseTo(700);
    fireEvent.keyDown(d, { key: 'Escape' });
    expect(flexPx(parts(container, 'splitter-panel')[0])).toBeCloseTo(500);
    expect(onResizeEnd.mock.calls.at(-1)[0][0]).toBeCloseTo(500);
    act(() => at('pointermove', 800));
    expect(flexPx(parts(container, 'splitter-panel')[0])).toBeCloseTo(500);
  });

  it('a second double-click undoes the reset', () => {
    width(1001);
    const { container } = render(
      <Splitter>
        <Splitter.Panel defaultSize={300}>A</Splitter.Panel>
        <Splitter.Panel>B</Splitter.Panel>
      </Splitter>
    );
    const d = parts(container, 'splitter-divider')[0];
    const a = () => flexPx(parts(container, 'splitter-panel')[0]);
    fireEvent.keyDown(d, { key: 'End' });
    expect(a()).toBeCloseTo(1000);
    fireEvent.doubleClick(d);
    expect(a()).toBeCloseTo(300);
    fireEvent.doubleClick(d);
    expect(a()).toBeCloseTo(1000);
    // after another change, a double-click resets again
    fireEvent.keyDown(d, { key: 'ArrowLeft' });
    fireEvent.doubleClick(d);
    expect(a()).toBeCloseTo(300);
  });

  it('panels fill a container narrower than their minimums', () => {
    width(344);
    const { container } = render(
      <Splitter>
        <Splitter.Panel defaultSize="38%" min={200} max="60%">
          A
        </Splitter.Panel>
        <Splitter.Panel min={260}>B</Splitter.Panel>
      </Splitter>
    );
    const [a, b] = parts(container, 'splitter-panel').map(flexPx);
    expect(a + b).toBeCloseTo(343, 0);
  });
});

describe('Space', () => {
  it('wraps by default (horizontal) and never grows past its parent', () => {
    const { container } = render(
      <>
        <Space>
          <button type="button">a</button>
        </Space>
        <Space wrap={false}>
          <button type="button">b</button>
        </Space>
        <Space vertical>
          <button type="button">c</button>
        </Space>
      </>
    );
    const [wrapped, single, vertical] = parts(container, 'space');
    expect(wrapped.className).toContain('flex-wrap');
    expect(wrapped.className).toContain('max-w-full');
    expect(single.className).not.toContain('flex-wrap');
    expect(vertical.className).not.toContain('flex-wrap');
  });
});

describe('Col', () => {
  it('push / pull use the logical sides', () => {
    const { container } = render(
      <Row>
        <Col span={12} push={12}>
          a
        </Col>
        <Col span={12} pull={12}>
          b
        </Col>
      </Row>
    );
    const [a, b] = parts(container, 'col');
    expect(a.getAttribute('style')).toContain('inset-inline-start: 50%');
    expect(b.getAttribute('style')).toContain('inset-inline-end: 50%');
    expect(a.style.left).toBe('');
  });
});
