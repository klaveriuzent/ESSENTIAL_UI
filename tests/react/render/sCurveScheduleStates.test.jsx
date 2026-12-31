import { useState } from 'react';
// SCurveSchedule: undo after an edit, loading / empty / error states, editor checks, keyboard tooltip, deviation in words.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import SCurveSchedule from '@/components/Chart/SCurveSchedule.tsx';

let x = 0;
beforeEach(() => {
  x = 0;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => {
    x += 50;
    return { width: 50, height: 400, top: 0, left: x, right: x + 50, bottom: 400, x, y: 0 };
  });
});
afterEach(() => vi.restoreAllMocks());

const items = [
  { name: 'Site clearing', weight: 30, start: '2027-01-04', end: '2027-01-17', progress: [40, 80] },
  { name: 'Building', weight: 70, start: '2027-01-11', end: '2027-02-07' },
];
const live = (c) => c.querySelector('.sr-only[role="status"]').textContent;
const T = 20000; // dialogs and tables are slow when every test file runs at once

describe('SCurveSchedule undo', () => {
  it('a drag shows "Undo"; the button and Ctrl+Z bring the old items back', async () => {
    const onItemsChange = vi.fn();
    const { container, getByRole } = render(<SCurveSchedule items={items} editable onItemsChange={onItemsChange} />);
    const cell = (i) => container.querySelector(`tbody tr:nth-child(1) td[data-period="${i}"]`);
    const drag = () => {
      fireEvent.pointerDown(cell(0).querySelector('div'), { button: 0, clientX: 100, pointerId: 1 });
      fireEvent.pointerMove(cell(0), { clientX: 155, pointerId: 1 });
      fireEvent.pointerUp(cell(0), { clientX: 155, pointerId: 1 });
    };
    drag();
    expect(onItemsChange.mock.calls[0][0][0]).toMatchObject({ start: '2027-01-11', end: '2027-01-24' });
    expect(live(container)).toBe('Change saved');
    fireEvent.click(getByRole('button', { name: 'Undo' }));
    expect(onItemsChange.mock.calls[1][0]).toEqual(items);
    expect(live(container)).toBe('Change undone');
    // the last step undone: the button goes, the focus moves to the notice
    expect(container.querySelector('button[aria-keyshortcuts]')).toBeNull();
    await waitFor(() => expect(document.activeElement.textContent).toBe('Change undone'));
    // Ctrl+Z with the focus in the schedule
    drag();
    fireEvent.keyDown(container.querySelector('button[data-edit="1"]'), { key: 'z', ctrlKey: true });
    expect(onItemsChange).toHaveBeenCalledTimes(4);
    expect(onItemsChange.mock.calls[3][0]).toEqual(items);
    // nothing left to undo: Ctrl+Z does nothing
    fireEvent.keyDown(container.querySelector('button[data-edit="1"]'), { key: 'z', ctrlKey: true });
    expect(onItemsChange).toHaveBeenCalledTimes(4);
  }, T);

  it('starts over when other items come in, not when its own edit comes back as a copy', () => {
    let setOuter;
    function Page() {
      const [list, setList] = useState(items);
      setOuter = setList;
      return <SCurveSchedule items={list} editable onItemsChange={(next) => setList(JSON.parse(JSON.stringify(next)))} />;
    }
    const { container, getByRole, queryByRole } = render(<Page />);
    const cell = container.querySelector('tbody tr:nth-child(1) td[data-period="0"]');
    fireEvent.pointerDown(cell.querySelector('div'), { button: 0, clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(cell, { clientX: 155, pointerId: 1 });
    fireEvent.pointerUp(cell, { clientX: 155, pointerId: 1 });
    expect(getByRole('button', { name: 'Undo' })).toBeTruthy();
    act(() => setOuter([{ ...items[0], name: 'Fencing' }]));
    expect(queryByRole('button', { name: 'Undo' })).toBeNull();
    fireEvent.keyDown(container.firstChild, { key: 'z', ctrlKey: true });
    expect(container.textContent).toContain('Fencing');
  });

  it('Save in the dialog can be undone too', async () => {
    const onItemsChange = vi.fn();
    const { container, findByRole, getByRole } = render(<SCurveSchedule items={items} editable onItemsChange={onItemsChange} />);
    fireEvent.click(container.querySelector('button[data-edit="2"]'));
    const dialog = await findByRole('dialog');
    const weight = dialog.querySelector('input');
    fireEvent.change(weight, { target: { value: '60' } });
    fireEvent.blur(weight);
    // the total after this edit, before Save
    expect(dialog.textContent).toContain('Total weight 90% (should be 100%)');
    fireEvent.click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Save'));
    expect(onItemsChange.mock.calls[0][0][1].weight).toBe(60);
    fireEvent.click(getByRole('button', { name: 'Undo' }));
    expect(onItemsChange.mock.calls[1][0][1].weight).toBe(70);
  }, T);
});

describe('SCurveSchedule editor checks', () => {
  it('the progress cannot drop below the period before: Save is blocked with a message', async () => {
    const onItemsChange = vi.fn();
    const { container, findByRole } = render(<SCurveSchedule items={items} editable onItemsChange={onItemsChange} />);
    fireEvent.click(container.querySelector('button[data-edit="1"]'));
    const dialog = await findByRole('dialog');
    // the progress field has its own name
    const percent = dialog.querySelector('input[aria-label="Progress (%)"]');
    expect(percent).not.toBeNull();
    // the dialog opens at the next period to report (index 2); the one before has 80: 30 is too low
    fireEvent.change(percent, { target: { value: '30' } });
    fireEvent.blur(percent);
    fireEvent.click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Save'));
    expect(onItemsChange).not.toHaveBeenCalled();
    expect(dialog.textContent).toContain('At least 80% (the progress of the period before)');
    expect(percent.getAttribute('aria-describedby')).toBeTruthy();
  }, T);
});

describe('SCurveSchedule states', () => {
  it('loading without items: a table-shaped placeholder, read out politely', () => {
    const { container } = render(<SCurveSchedule items={[]} loading maxHeight={400} />);
    const state = container.querySelector('[data-state="loading"]');
    expect(state.style.height).toBe('400px');
    expect(container.querySelector('table')).toBeNull();
    expect(container.firstChild.getAttribute('aria-busy')).toBe('true');
    expect(live(container)).toBe('Loading the schedule…');
  });

  it('loading with items keeps the table, dimmed', () => {
    const { container } = render(<SCurveSchedule items={items} loading />);
    expect(container.querySelector('table')).not.toBeNull();
    expect(container.querySelector('[data-state="loading"]')).not.toBeNull();
  });

  it('empty: a line that says what goes here and how to add it, no table', () => {
    const { container, rerender } = render(<SCurveSchedule items={[]} title="Plan" />);
    expect(container.querySelector('table')).toBeNull();
    expect(container.textContent).toContain('No work items yet');
    expect(container.textContent).toContain('Add work items');
    rerender(<SCurveSchedule items={[]} empty="Nothing here" />);
    expect(container.textContent).toContain('Nothing here');
  });

  it('error: the message and Reload in place of the schedule, the focus stays', () => {
    const onRetry = vi.fn();
    const { container, getByRole } = render(<SCurveSchedule items={items} error onRetry={onRetry} />);
    expect(container.querySelector('table')).toBeNull();
    expect(container.querySelector('[data-state="error"]').textContent).toContain('The schedule could not be loaded.');
    expect(live(container)).toBe('The schedule could not be loaded.');
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('SCurveSchedule readouts', () => {
  const base = { items, actual: [5, 10], today: '2027-01-12', precision: 1 };

  it('the period numbers take the focus (one tab stop, arrows) and show the tooltip', () => {
    const { container } = render(<SCurveSchedule {...base} />);
    const heads = [...container.querySelectorAll('thead tr:nth-child(3) th')];
    expect(heads.filter((h) => h.tabIndex === 0)).toHaveLength(1);
    fireEvent.focus(heads[0]);
    const tip = container.querySelector('[data-slot="s-curve-schedule-tooltip"]');
    expect(tip).not.toBeNull();
    expect(heads[0].getAttribute('aria-describedby')).toBe(tip.id);
    fireEvent.keyDown(heads[0], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(heads[1]);
  });

  it('says late / early in words, in the summary and the tooltip', () => {
    const { container } = render(<SCurveSchedule {...base} />);
    expect(container.querySelector('[data-slot="s-curve-schedule-summary"]').textContent).toMatch(/\(\d+\.\d% late\)/);
    fireEvent.mouseOver(container.querySelector('tbody td[data-period="1"]'));
    expect(container.querySelector('[data-slot="s-curve-schedule-tooltip"]').textContent).toMatch(/\d+\.\d% late/);
    expect(container.querySelector('tfoot tr:last-child td[data-period="1"]').title).toMatch(/% late$/);
  });

  it('draws the original plan dashed, also in the legend; a wrong weight total marks the weight column', () => {
    const { container } = render(<SCurveSchedule items={[{ ...items[0] }, { ...items[1], weight: 60 }]} baseline={[20, 30, 30, 20]} />);
    const dashed = [...container.querySelectorAll('svg path')].filter((p) => p.getAttribute('stroke-dasharray') === '2 3');
    expect(dashed.length).toBeGreaterThan(0);
    expect(container.querySelector('[data-curve="baseline"] line').getAttribute('stroke-dasharray')).toBe('2 3');
    const weightHead = [...container.querySelectorAll('thead th')].find((t) => t.textContent.includes('Weight'));
    expect(weightHead.textContent).toContain('⚠');
    expect(document.getElementById(weightHead.getAttribute('aria-describedby')).textContent).toContain('Total weight 90.000%');
  });
});
