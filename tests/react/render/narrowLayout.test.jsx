// Narrow screens (found by scripts/qa-visual.mjs at 375px): parts that measure or size themselves must
// not hold their container wider than the space it gets.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import Gauge from '@/components/Chart/Gauge.tsx';
import Line from '@/components/Chart/Line.tsx';
import Tiny from '@/components/Chart/Tiny.tsx';
import InputOTP from '@/components/InputOTP/InputOTP.tsx';
import FlowDiagram from '@/components/FlowDiagram/FlowDiagram.tsx';
import Input from '@/components/Input/Input.tsx';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 200, top: 0, left: 0, right: 600, bottom: 200, x: 0, y: 0 });
});
afterEach(() => vi.restoreAllMocks());

describe('charts drawn at a measured width', () => {
  // the svg is drawn at the measured width; without size containment that width becomes the box's
  // own minimum, so the chart cannot narrow again when the window does (e.g. desktop -> phone)
  it('the measured plot box of a chart keeps its contents out of its minimum width', () => {
    const { container } = render(<Line data={[{ m: 'Jan', v: 1 }, { m: 'Feb', v: 3 }]} xField="m" yField="v" aria-label="Trend" />);
    const plot = container.querySelector('[data-slot="chart-plot"]');
    expect(plot.className).toContain('contain-inline-size');
    expect(plot.className).toContain('relative');
    expect(plot.querySelector('svg').getAttribute('width')).toBe('600');
  });

  it('Gauge uses the same plot box', () => {
    const { container } = render(<Gauge value={40} aria-label="Score" />);
    expect(container.querySelector('[data-slot="chart-plot"]').className).toContain('contain-inline-size');
  });

  it('Tiny charts measure their root, which is contained too', () => {
    const { container } = render(<Tiny.Area data={[1, 3, 2]} className="w-40" />);
    const root = container.querySelector('[data-slot="chart"]');
    expect(root.className).toContain('contain-inline-size');
    expect(root.className).toContain('w-40');
    expect(root.querySelector('svg').getAttribute('width')).toBe('600');
  });
});

describe('InputOTP on a narrow screen', () => {
  it('the row stays inside its container and the boxes may narrow', () => {
    const { container } = render(<InputOTP length={8} aria-label="Kode" />);
    const root = container.querySelector('[data-slot="input-otp"]');
    expect(root.className).toContain('max-w-full');
    const cells = container.querySelectorAll('[data-slot="input-otp-cell"]');
    expect(cells).toHaveLength(8);
    for (const c of cells) expect(c.className).toMatch(/(^|\s)min-w-0(\s|$)/);
    // height stays the field size
    expect(cells[0].className).toContain('size-10');
  });
});

describe('FlowDiagram editor on a narrow screen', () => {
  const nodes = [
    { key: 'a', title: 'Submit', description: 'Requester' },
    { key: 'b', title: 'Approve', description: 'Manager' },
  ];
  let width = 0;
  beforeEach(() => {
    // the diagram follows its box with ResizeObserver; the toolbar and the issues badge are 200px each here
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          this.cb = cb;
        }
        observe() {
          this.cb([{ contentRect: { width, height: 360 } }]);
        }
        disconnect() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('moves the issues badge below the toolbar when they do not fit side by side', () => {
    width = 300;
    const { container } = render(<FlowDiagram nodes={nodes} edges={[]} editable validate />);
    const issues = container.querySelector('[data-slot="flow-diagram-issues"]');
    expect(issues.className).toContain('top-14');
    expect(issues.className).not.toContain('top-3');
  });

  it('keeps it top right beside the toolbar when there is room', () => {
    width = 900;
    const { container } = render(<FlowDiagram nodes={nodes} edges={[]} editable validate />);
    const issues = container.querySelector('[data-slot="flow-diagram-issues"]');
    expect(issues.className).toContain('top-3');
    expect(issues.className).toContain('right-3');
  });
});

describe('Input with addons on a narrow screen', () => {
  it('the box between the addons may narrow, the addons keep their width', () => {
    const { container } = render(<Input addonBefore="https://" addonAfter=".co.id" defaultValue="company" aria-label="Website" />);
    expect(container.querySelector('[data-slot="input-box"]').className).toMatch(/(^|\s)min-w-0(\s|$)/);
    expect(container.querySelector('[data-slot="input-addon-after"]').className).toContain('shrink-0');
  });
});
