// SCurveSchedule: nested numbering, weights per week, holiday column, footer sums, curve overlay, texts from the locale.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import SCurveSchedule from '@/components/Chart/SCurveSchedule.tsx';

let x = 0;
beforeEach(() => {
  x = 0;
  // (the last cell of each row is the room for the 0–100 scale)
  // every cell gets its own column box, so the curve has somewhere to go
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => {
    x += 50;
    return { width: 50, height: 400, top: 0, left: x, right: x + 50, bottom: 400, x, y: 0 };
  });
});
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
const holidays = [{ start: '2027-01-25', end: '2027-01-31', label: 'Break' }];

describe('SCurveSchedule', () => {
  it('numbers the items, spreads the weights and skips the holiday', () => {
    const { container } = render(<SCurveSchedule title="Depot" items={items} holidays={holidays} actual={[10, 20]} today="2027-01-12" precision={1} />);
    const body = [...container.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((c) => c.textContent));
    expect(body.map((r) => r[0])).toEqual(['I', 'A', 'B', 'II']);
    expect(body[0].slice(1, 3)).toEqual(['Preparation', '30.0']);
    // Site clearing: 2 weeks of 10; Building: 70 over the 3 working weeks (week 4 is the break)
    expect(body[1].slice(4, 6)).toEqual(['10.0', '10.0']);
    expect(body[3].slice(4, 9)).toEqual(['', '23.3', '23.3', '', '23.3']);
    const foot = [...container.querySelectorAll('tfoot tr')].map((r) => [...r.cells].map((c) => c.textContent));
    expect(foot[1].slice(1, 6)).toEqual(['10.0', '53.3', '76.7', '76.7', '100.0']);
    expect(foot[4].slice(1, 3)).toEqual(['0.0', '-23.3']);
    expect(container.textContent).toContain('Actual 30.0% · Plan 53.3% (23.3% late)');
    const texts = [...container.querySelectorAll('svg text')].map((t) => t.textContent);
    expect(texts).toEqual(expect.arrayContaining(['Break', 'Today', '0', '100']));
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] path')).toHaveLength(3); // plan, actual, forecast
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] circle')).toHaveLength(2);
  });

  it('value column, monthly step, no curve, own texts', () => {
    const own = [
      { name: 'Machine', value: 300, plan: [null, 75] },
      { name: 'Install', value: 100, start: '2027-01-01', end: '2027-01-31' },
    ];
    const { container } = render(
      <SCurveSchedule items={own} step="month" start="2027-01-01" end="2027-02-28" curve={false} valueFormatter={(v) => `$${v}`} locale={{ weight: 'W%' }} precision={0} />
    );
    expect(container.querySelector('svg[data-slot="s-curve-schedule-curve"]')).toBeNull();
    const head = [...container.querySelectorAll('thead th')].map((c) => c.textContent);
    expect(head).toEqual(expect.arrayContaining(['W%', 'Value']));
    const body = [...container.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((c) => c.textContent));
    expect(body[0].slice(2, 4)).toEqual(['75', '$300']);
    expect(body[1].slice(5, 7)).toEqual(['25', '']);
    // no actual: no actual rows and no status
    expect(container.querySelectorAll('tfoot tr')).toHaveLength(2);
  });
});

describe('SCurveSchedule groups', () => {
  const nested = [
    { name: 'Prep', children: [{ name: 'Clear', weight: 30, start: '2027-01-04', end: '2027-01-17' }, { name: 'Fence', weight: 20, start: '2027-01-11', end: '2027-01-17' }] },
    { name: 'Build', weight: 50, start: '2027-01-18', end: '2027-01-24' },
  ];
  const names = (c) => [...c.querySelectorAll('tbody tr')].map((r) => r.cells[1].textContent);

  it('closes a group: its items hide and it shows their sum per period', () => {
    const onChange = vi.fn();
    const { container, getByRole } = render(<SCurveSchedule items={nested} precision={0} onExpandedRowsChange={onChange} />);
    expect(names(container)).toEqual(['Prep', 'Clear', 'Fence', 'Build']);
    const toggle = getByRole('button', { name: 'Prep' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    // open: the group row leaves the cells to its items
    expect([...container.querySelector('tbody tr').cells].slice(4, 7).map((c) => c.textContent)).toEqual(['', '', '']);
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(names(container)).toEqual(['Prep', 'Build']);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect([...container.querySelector('tbody tr').cells].slice(4, 7).map((c) => c.textContent)).toEqual(['15', '35', '']);
    fireEvent.click(getByRole('button', { name: 'Expand all' }));
    expect(names(container)).toHaveLength(4);
    fireEvent.click(getByRole('button', { name: 'Collapse all' }));
    expect(names(container)).toEqual(['Prep', 'Build']);
  });

  it('controlled and closed at first', () => {
    const { container, getByRole, rerender } = render(<SCurveSchedule items={nested} expandedRowKeys={[]} />);
    expect(names(container)).toEqual(['Prep', 'Build']);
    fireEvent.click(getByRole('button', { name: 'Prep' }));
    expect(names(container)).toEqual(['Prep', 'Build']); // controlled: stays until the parent changes it
    rerender(<SCurveSchedule items={nested} expandedRowKeys={['1']} />);
    expect(names(container)).toEqual(['Prep', 'Clear', 'Fence', 'Build']);
    rerender(<SCurveSchedule key="b" items={nested} defaultExpandedRowKeys={[]} />);
    expect(names(container)).toEqual(['Prep', 'Build']);
  });
});

describe('SCurveSchedule progress, alerts and forecast', () => {
  // 4 weeks from Monday 2027-01-04
  const items = [
    { name: 'A', weight: 40, start: '2027-01-04', end: '2027-01-17', progress: [25, 100] },
    { name: 'B', weight: 60, start: '2027-01-11', end: '2027-01-31', progress: [0, 10] },
  ];
  const rowsOf = (c) => [...c.querySelectorAll('tbody tr')].map((r) => [...r.cells]);

  it('adds a progress column and the done weight under the plan', () => {
    const { container } = render(<SCurveSchedule items={items} precision={0} />);
    expect([...container.querySelectorAll('thead th')].map((t) => t.textContent)).toContain('Progress (%)');
    const [a, b] = rowsOf(container);
    // No, name, weight, duration, progress, then the weeks
    expect(a[4].textContent).toBe('100');
    expect(b[4].textContent).toBe('10');
    expect(b[4].className).toContain('text-danger-strong'); // 10% done of 33% planned: critical
    expect(a[5].textContent).toBe('2010'); // plan 20 over actual 10
    expect(a[5].querySelector('[title="Actual"]').textContent).toBe('10');
    const foot = [...container.querySelectorAll('tfoot tr')].map((r) => [...r.cells]);
    expect(foot[3].map((c) => c.textContent).slice(1, 3)).toEqual(['10', '46']);
    // deviation -14 at a 60% plan: critical, on the cell and in the summary
    expect(foot[4][2].textContent).toBe('-14');
    expect(foot[4][2].className).toContain('bg-danger/15');
    expect(container.textContent).toContain('Critical');
    expect(container.textContent).toMatch(/Expected finish .+ \(\d+(\.\d)? weeks late\)/);
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] path[stroke-dasharray]')).toHaveLength(1);
  });

  it('own limits, no alert, no forecast', () => {
    const { container, rerender } = render(<SCurveSchedule items={items} deviationAlert={{ warning: 20 }} />);
    expect(container.textContent).not.toContain('Critical');
    expect(container.textContent).not.toContain('Watch');
    rerender(<SCurveSchedule items={items} deviationAlert={{ warning: 10 }} forecast={false} />);
    expect(container.textContent).toContain('Watch');
    expect(container.textContent).not.toContain('Expected finish');
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] path[stroke-dasharray]')).toHaveLength(0);
    rerender(<SCurveSchedule items={items} deviationAlert={false} />);
    expect(container.textContent).not.toMatch(/Watch|Critical/);
  });
});

describe('SCurveSchedule fit and print', () => {
  it('fit scales the schedule to the width of its box', () => {
    const box = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    const off = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const offH = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.dataset.slot === 's-curve-schedule-scroll' ? 500 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return this.classList.contains('w-max') ? 1000 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.classList.contains('w-max') ? 300 : 0; } });
    try {
      const { container } = render(<SCurveSchedule items={[{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-17' }]} fit maxHeight={100} />);
      const scroll = container.querySelector('[data-slot="s-curve-schedule-scroll"]');
      expect(scroll.firstElementChild.style.transform).toBe('scale(0.5)');
      expect(scroll.style.height).toBe('150px');
      expect(scroll.style.maxHeight).toBe(''); // fit shows everything
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', box);
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', off);
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offH);
    }
  });

  it('edits an item in the dialog and reports the new items', async () => {
    const onItemsChange = vi.fn();
    const { container, findByRole } = render(<SCurveSchedule items={items} editable onItemsChange={onItemsChange} today="2027-01-12" />);
    expect(container.textContent).toContain('drag the blue cells');
    const button = container.querySelector('button[data-edit="1.1"]');
    expect(button.getAttribute('aria-label')).toBe('Edit Site clearing');
    fireEvent.click(button);
    const dialog = await findByRole('dialog');
    const weight = dialog.querySelector('input');
    fireEvent.change(weight, { target: { value: '25' } });
    fireEvent.blur(weight);
    fireEvent.click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Save'));
    expect(onItemsChange).toHaveBeenCalledTimes(1);
    const next = onItemsChange.mock.calls[0][0];
    expect(next[0].children[0]).toMatchObject({ name: 'Site clearing', weight: 25, start: '2027-01-04', end: '2027-01-17' });
    // the rest is untouched, and the table shows the change right away
    expect(next[1]).toBe(items[1]);
    expect(container.querySelector('tbody tr:nth-child(2)').cells[2].textContent).toBe('25.000');
  });

  it('moves an item, or one of its ends, by dragging the blue cells', async () => {
    const onItemsChange = vi.fn();
    const { container, findByRole } = render(<SCurveSchedule items={items} editable onItemsChange={onItemsChange} />);
    const row = () => container.querySelector('tbody tr:nth-child(2)');
    const cell = (i) => row().querySelector(`td[data-period="${i}"]`);
    const drag = (target, td, dx) => {
      fireEvent.pointerDown(target, { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(td, { clientX: 100 + dx, pointerId: 1 });
      fireEvent.pointerUp(td, { clientX: 100 + dx, pointerId: 1 });
    };
    // the end grip one week to the right: Site clearing now ends a week later
    drag(cell(1).querySelector('[data-edge="end"]'), cell(1), 50);
    expect(onItemsChange.mock.calls[0][0][0].children[0]).toMatchObject({ start: '2027-01-04', end: '2027-01-24' });
    // the whole bar one week to the right
    drag(cell(1).querySelector('div'), cell(1), 55);
    expect(onItemsChange.mock.calls[1][0][0].children[0]).toMatchObject({ start: '2027-01-11', end: '2027-01-31' });
    // the click that ends a drag is not an edit; a press without a move opens the dialog
    fireEvent.click(cell(1));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    drag(cell(1).querySelector('div'), cell(1), 0);
    fireEvent.click(cell(1));
    expect(await findByRole('dialog')).not.toBeNull();
    expect(onItemsChange).toHaveBeenCalledTimes(2);
  });
});

describe('SCurveSchedule Excel export', () => {
  /** Clicks the download button and returns the parts of the .xlsx it saves. */
  const download = async (ui) => {
    const blobs = [];
    const create = URL.createObjectURL;
    const revoke = URL.revokeObjectURL;
    URL.createObjectURL = (b) => (blobs.push(b), 'blob:test');
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      const { getByRole, unmount } = render(ui);
      fireEvent.click(getByRole('button', { name: /Excel/ }));
      await vi.waitFor(() => expect(blobs.length).toBe(1), { timeout: 10000 }); // writing the zip is slow under load
      unmount();
    } finally {
      URL.createObjectURL = create;
      URL.revokeObjectURL = revoke;
    }
    const { unzip, utf8 } = await import('@klaveriuzent/essential-ui-core/xlsx/zip.js');
    const files = await unzip(new Uint8Array(await blobs[0].arrayBuffer()));
    return new Map([...files].map(([n, b]) => [n, utf8(b)]));
  };

  it('adds a native chart with the localized title, unless chart: false', async () => {
    const withChart = await download(<SCurveSchedule items={items} actual={[10, 20]} exportable locale={{ chartTitle: 'Progress curve' }} />);
    const chart = withChart.get('xl/charts/chart1.xml');
    expect(chart).toContain('<a:t>Progress curve</a:t>');
    expect(chart).toContain("<c:f>'S-curve'!$A$");
    expect(new DOMParser().parseFromString(chart, 'application/xml').querySelector('parsererror')).toBeNull();
    expect(withChart.get('xl/worksheets/sheet1.xml')).toContain('<drawing r:id="rId1"/>');
    const without = await download(<SCurveSchedule items={items} exportable={{ chart: false }} />);
    expect([...without.keys()].some((n) => n.includes('chart'))).toBe(false);
  }, 20000); // two downloads with zip writing
});

describe('SCurveSchedule legend and summary', () => {
  const base = { items, holidays, actual: [10, 20], today: '2027-01-12', precision: 1 };
  const q = (c, part) => c.querySelector(`[data-slot="s-curve-schedule-${part}"]`);
  const bar = (c) => q(c, 'bar');
  const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  it('by default: the legend and the summary sit in the bar, as parts with data-slot', () => {
    const { container } = render(<SCurveSchedule {...base} classNames={{ legend: 'my-legend', 'legend-item': 'my-item', summary: 'my-summary' }} />);
    const legend = q(container, 'legend');
    const summary = q(container, 'summary');
    expect(bar(container).contains(legend)).toBe(true);
    expect(bar(container).contains(summary)).toBe(true);
    expect(legend.getAttribute('data-position')).toBe('top-end');
    expect(legend.className).toContain('my-legend');
    expect(legend.getAttribute('aria-label')).toBe('Curves');
    const entries = [...legend.querySelectorAll('[data-slot="s-curve-schedule-legend-item"]')];
    expect(entries.map((e) => e.getAttribute('data-curve'))).toEqual(['plan', 'actual', 'forecast']);
    expect(entries[0].className).toContain('my-item');
    expect(summary.getAttribute('role')).toBe('status');
    expect(summary.className).toContain('my-summary');
    expect(summary.textContent).toContain('Actual 30.0% · Plan 53.3% (23.3% late)');
    expect(summary.textContent).toMatch(/Expected finish/);
  });

  it('places the legend on its own row above or below the table, or over the curve', () => {
    const { container, rerender } = render(<SCurveSchedule {...base} legend={{ position: 'top' }} />);
    const scroll = () => q(container, 'scroll');
    let legend = q(container, 'legend');
    expect(bar(container).contains(legend)).toBe(false);
    expect(after(legend, scroll())).toBe(true);
    rerender(<SCurveSchedule {...base} legend={{ position: 'bottom' }} />);
    legend = q(container, 'legend');
    expect(after(scroll(), legend)).toBe(true);
    expect(legend.getAttribute('data-position')).toBe('bottom');
    rerender(<SCurveSchedule {...base} legend={{ position: 'overlay', corner: 'bottom-end' }} />);
    legend = q(container, 'legend');
    expect(legend.getAttribute('data-position')).toBe('overlay');
    expect(legend.className).toContain('absolute');
    expect(legend.style.bottom).not.toBe('');
    expect(legend.style.right).not.toBe('');
    expect(legend.style.top).toBe('');
    expect(container.firstChild.className).toContain('relative');
  });

  it('hides the legend with false, and without a curve', () => {
    const { container, rerender } = render(<SCurveSchedule {...base} legend={false} />);
    expect(q(container, 'legend')).toBeNull();
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] path')).toHaveLength(3);
    rerender(<SCurveSchedule {...base} curve={false} legend={{ position: 'bottom' }} />);
    expect(q(container, 'legend')).toBeNull();
  });

  it('a legend entry hides and shows its curve; interactive: false keeps plain text', () => {
    const { container, getByRole, rerender } = render(<SCurveSchedule {...base} />);
    const paths = () => container.querySelectorAll('[data-slot="s-curve-schedule-curve"] path');
    const actual = getByRole('button', { name: 'Actual' });
    expect(actual.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(actual);
    expect(actual.getAttribute('aria-pressed')).toBe('false');
    expect(paths()).toHaveLength(2); // plan, forecast
    expect(container.querySelectorAll('[data-slot="s-curve-schedule-curve"] circle')).toHaveLength(0);
    expect(actual.closest('li').className).toContain('print:hidden');
    fireEvent.click(getByRole('button', { name: 'Plan' }));
    expect(paths()).toHaveLength(1);
    fireEvent.click(actual);
    expect(paths()).toHaveLength(2);
    // the table keeps every number
    expect(container.querySelectorAll('tfoot tr')).toHaveLength(5);
    rerender(<SCurveSchedule {...base} legend={{ interactive: false }} />);
    expect(q(container, 'legend').querySelector('button')).toBeNull();
    expect(paths()).toHaveLength(3); // nothing stays hidden
  });

  it('hiddenCurves: controlled, defaultHiddenCurves at first, onHiddenCurvesChange on a click', () => {
    const onChange = vi.fn();
    const paths = (c) => c.querySelectorAll('[data-slot="s-curve-schedule-curve"] path');
    const { container, getByRole, rerender } = render(<SCurveSchedule {...base} hiddenCurves={['actual']} onHiddenCurvesChange={onChange} />);
    expect(paths(container)).toHaveLength(2);
    expect(getByRole('button', { name: 'Actual' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(getByRole('button', { name: 'Plan' }));
    expect(onChange).toHaveBeenLastCalledWith(['actual', 'plan']);
    expect(paths(container)).toHaveLength(2); // controlled: stays until the prop changes
    rerender(<SCurveSchedule {...base} hiddenCurves={['actual', 'plan']} onHiddenCurvesChange={onChange} />);
    expect(paths(container)).toHaveLength(1);
    fireEvent.click(getByRole('button', { name: 'Actual' }));
    expect(onChange).toHaveBeenLastCalledWith(['plan']);
    // uncontrolled, also with a legend that is not interactive (its entry shows struck through)
    const other = render(<SCurveSchedule {...base} defaultHiddenCurves={['forecast']} legend={{ interactive: false }} />);
    expect(paths(other.container)).toHaveLength(2);
    expect(other.container.querySelector('[data-curve="forecast"] span').className).toContain('line-through');
  });

  it('the tooltip leaves out the hidden curves', () => {
    const { container, getByRole } = render(<SCurveSchedule {...base} />);
    const tipText = () => {
      fireEvent.mouseOver(container.querySelector('tbody td[data-period="1"]'));
      return container.querySelector('[data-slot="s-curve-schedule-tooltip"]').textContent;
    };
    expect(tipText()).toMatch(/Plan/);
    expect(tipText()).toMatch(/Actual/);
    fireEvent.click(getByRole('button', { name: 'Actual' }));
    fireEvent.click(getByRole('button', { name: 'Plan' }));
    const text = tipText();
    expect(text).not.toMatch(/Plan|Actual/);
    expect(text).toMatch(/Deviation/); // the deviation is no curve
  });

  it('the overlay legend adds the scrollbars through variables that print drops', () => {
    const { container } = render(<SCurveSchedule {...base} legend={{ position: 'overlay', corner: 'bottom-end' }} />);
    const legend = q(container, 'legend');
    expect(legend.style.bottom).toMatch(/var\(--schedule-bar-x/);
    expect(legend.style.right).toMatch(/var\(--schedule-bar-y/);
    expect(legend.className).toContain('print:[--schedule-bar-x:0px]');
    expect(container.firstChild.style.getPropertyValue('--schedule-bar-x')).toMatch(/px$/);
    // no (reduce-motion) transitions on the measured cells and the curve
    expect(q(container, 'table').className).toContain('[&_td]:transition-none');
    expect(q(container, 'curve').getAttribute('class')).toContain('transition-none');
  });

  it('in a box too narrow for the periods, the left columns stop sticking', () => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return this.getAttribute('data-slot') === 's-curve-schedule-scroll' ? 320 : 0;
      },
    });
    try {
      const { container } = render(<SCurveSchedule {...base} />);
      expect(container.querySelector('tbody th[scope=row]').style.position).toBe('relative');
      expect(container.querySelector('tfoot th').style.position).toBe('relative');
    } finally {
      if (desc) Object.defineProperty(HTMLElement.prototype, 'clientWidth', desc);
    }
    const { container } = render(<SCurveSchedule {...base} />);
    expect(container.querySelector('tbody th[scope=row]').style.position).toBe('');
  });

  it('moves the summary under the table, picks its pieces, or hides it', () => {
    const { container, rerender } = render(<SCurveSchedule {...base} budget={1000} summary={{ position: 'bottom' }} />);
    let summary = q(container, 'summary');
    expect(bar(container).contains(summary)).toBe(false);
    expect(after(q(container, 'scroll'), summary)).toBe(true);
    expect(summary.getAttribute('data-position')).toBe('bottom');
    expect(summary.textContent).toContain('Earned value');
    rerender(<SCurveSchedule {...base} budget={1000} summary={{ items: ['level', 'finish'] }} />);
    summary = q(container, 'summary');
    expect(summary.textContent).not.toContain('Actual 30.0%');
    expect(summary.textContent).not.toContain('Earned value');
    expect(summary.textContent).toMatch(/^Critical · Expected finish/);
    rerender(<SCurveSchedule {...base} summary={{ items: ['earnedValue'] }} />);
    expect(q(container, 'summary')).toBeNull(); // nothing to show: no region at all
    rerender(<SCurveSchedule {...base} summary={false} />);
    expect(q(container, 'summary')).toBeNull();
    expect(container.textContent).not.toContain('Expected finish');
  });

  it('a render function draws the summary from its numbers', () => {
    const render1 = vi.fn((info, node) => (
      <span>
        Done {info.actual}% of {info.plan.toFixed(1)}% ({info.level}) {info.delayText} {node ? 'with default' : ''}
      </span>
    ));
    const { container } = render(<SCurveSchedule {...base} summary={{ render: render1 }} />);
    const info = render1.mock.calls[0][0];
    expect(info).toMatchObject({ actual: 30, gap: expect.any(Number), level: 'critical', reported: 1, earnedValue: null });
    expect(info.finishDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(info.delay).toBeGreaterThan(0);
    expect(q(container, 'summary').textContent).toMatch(/^Done 30% of 53\.3% \(critical\) .+ weeks? late with default$/);
    const { container: c2 } = render(<SCurveSchedule {...base} summary={{ render: () => null }} />);
    expect(q(c2, 'summary')).toBeNull();
  });
});
