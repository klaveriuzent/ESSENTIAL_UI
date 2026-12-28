// Scheduler: loading and failure states, clock times in the language's habit, clashes and status in words,
// full cell names, disabled reasons, the empty period and the list per resource on narrow screens.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Scheduler from '@/components/Scheduler/Scheduler.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const resources = [
  { key: 'r1', title: 'Room A' },
  { key: 'r2', title: 'Room B' },
];
const events = [
  { key: 'e1', resource: 'r1', start: '2026-12-07T09:00', end: '2026-12-07T10:00', title: 'Weekly meeting', status: 'tentative' },
  { key: 'e2', resource: 'r1', start: '2026-12-07T09:30', end: '2026-12-07T11:00', title: 'Training', status: 'pending' },
];
const base = { resources, events, date: '2026-12-07', now: false };

afterEach(() => vi.restoreAllMocks());

describe('Scheduler loading and failure', () => {
  it('loading: the grid is busy, placeholders show, it says so and booking waits; the toolbar still works', () => {
    const onSlotClick = vi.fn();
    const onDateChange = vi.fn();
    const { container } = render(<Scheduler {...base} loading onSlotClick={onSlotClick} onDateChange={onDateChange} />);
    expect(screen.getByRole('grid').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Loading schedule…');
    expect(container.querySelectorAll('[data-state="loading"]').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-event]')).toBeNull();
    fireEvent.click(container.querySelector('[data-slot="scheduler-slot"]'));
    expect(onSlotClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    expect(onDateChange).toHaveBeenCalledWith('2026-12-08');
  });

  it('error: a message with "Try again" that calls onRetry, and the focus moves there from the grid', () => {
    const onRetry = vi.fn();
    function Demo() {
      const [error, setError] = useState(false);
      return (
        <>
          <button onClick={() => setError(true)}>fail</button>
          <Scheduler {...base} error={error} onRetry={onRetry} />
        </>
      );
    }
    const { container } = render(<Demo />);
    const cell = container.querySelector('[data-cell="0-0"]');
    cell.focus();
    fireEvent.focus(cell);
    fireEvent.click(screen.getByText('fail')); // the click does not move the focus in jsdom
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('The schedule could not be loaded.');
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(document.activeElement).toBe(retry);
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('error with own text and no onRetry has no button', () => {
    render(<Scheduler {...base} error="Server is busy" />);
    expect(screen.getByRole('alert').textContent).toBe('Server is busy');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe('Scheduler texts', () => {
  it('Indonesian: clock times with a dot everywhere; onSlotClick still gets ISO times', () => {
    const onSlotClick = vi.fn();
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Scheduler {...base} locale={{ lang: 'id-ID' }} onSlotClick={onSlotClick} />
      </ConfigProvider>
    );
    expect(screen.getAllByRole('columnheader')[1].getAttribute('aria-label')).toBe('08.00');
    const cell = container.querySelector('[data-cell="0-2"]');
    expect(cell.getAttribute('aria-label')).toMatch(/^Senin, 7 Des\S*, 09\.00–09\.30, Room A, terisi: Weekly meeting$/);
    const ev = container.querySelector('[data-event]');
    expect(ev.textContent).toContain('09.00–10.00');
    expect(ev.textContent).not.toContain('09:00');
    fireEvent.click(cell);
    expect(onSlotClick).toHaveBeenCalledWith(expect.objectContaining({ start: '2026-12-07T09:00', end: '2026-12-07T09:30' }));
  });

  it('writes the status and the clash in the booking and its name', () => {
    const { container } = render(<Scheduler {...base} />);
    const [a, b] = container.querySelectorAll('[data-event]');
    expect(a.textContent).toContain('Tentative');
    expect(b.textContent).toContain('Pending');
    expect(a.textContent).toContain('Conflict');
    expect(within(a).getByText(/Conflicts with Training/, { selector: '.sr-only' })).toBeTruthy();
    expect(a.className).toContain('border-dashed');
    expect(b.className).toContain('border-dotted');
  });

  it('a cancelled booking clashes with nothing', () => {
    const { container } = render(<Scheduler {...base} events={[events[0], { ...events[1], status: 'cancelled' }]} />);
    expect(container.textContent).not.toContain('Conflict');
  });

  it('week cells name the slot a click books, or that none is free', () => {
    const full = [{ resource: 'r2', start: '2026-12-07T08:00', end: '2026-12-07T17:00', title: 'Audit' }];
    const { container } = render(<Scheduler {...base} events={full} defaultView="week" />);
    expect(container.querySelector('[data-cell="0-0"]').getAttribute('aria-label')).toContain('first free slot 08:00–08:30');
    expect(container.querySelector('[data-cell="1-0"]').getAttribute('aria-label')).toContain('no free slot');
  });

  it('a disabled slot gives its reason in the name, the tooltip and when clicked', () => {
    const onSlotClick = vi.fn();
    const { container } = render(
      <Scheduler {...base} onSlotClick={onSlotClick} slotDisabled={(s) => s.start.endsWith('08:00')} slotDisabledReason={() => 'Room cleaning'} />
    );
    const cell = container.querySelector('[data-cell="1-0"]');
    expect(cell.getAttribute('aria-label')).toContain('Room cleaning');
    expect(cell.getAttribute('title')).toBe('Room cleaning');
    fireEvent.click(cell);
    expect(onSlotClick).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('Room cleaning');
    fireEvent.click(container.querySelector('[data-cell="1-1"]'));
    expect(onSlotClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('says when the period has no bookings and how to make one', () => {
    render(<Scheduler {...base} events={[]} onSlotClick={() => {}} />);
    expect(screen.getByText('No bookings in this period. Pick a free slot to make a booking.')).toBeTruthy();
  });
});

describe('Scheduler narrow', () => {
  it('shows a list per resource with full times, titles, status and clashes under 640 px', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      return { width: this.getAttribute('data-slot') === 'scheduler' ? 375 : 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} };
    });
    const onSlotClick = vi.fn();
    const onEventClick = vi.fn();
    render(<Scheduler {...base} onSlotClick={onSlotClick} onEventClick={onEventClick} />);
    await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());
    const roomA = screen.getByRole('region', { name: 'Room A' });
    const meeting = within(roomA).getByRole('button', { name: /^09:00–10:00/ });
    expect(meeting.textContent).toContain('09:00–10:00');
    expect(meeting.textContent).toContain('Tentative');
    expect(meeting.textContent).toContain('Conflicts with Training');
    fireEvent.click(meeting);
    expect(onEventClick).toHaveBeenCalledWith(expect.objectContaining({ title: 'Weekly meeting' }));
    const roomB = screen.getByRole('region', { name: 'Room B' });
    expect(within(roomB).getByText('No bookings')).toBeTruthy();
    fireEvent.click(within(roomB).getByRole('button', { name: 'Book 08:00–08:30' }));
    expect(onSlotClick).toHaveBeenCalledWith(expect.objectContaining({ resource: 'r2', start: '2026-12-07T08:00' }));
  });
});
