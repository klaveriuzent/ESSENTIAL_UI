// Calendar accessibility: events reachable by keyboard, cell names with weekday and titles, the "+n more" dialog,
// disabled reasons, week start from the locale, the narrow list view and loading.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Calendar from '@/components/Calendar/Calendar.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const EVENTS = [
  { date: '2026-12-15', title: 'Delivery PO-1' },
  { date: '2026-12-15', title: 'Invoice due' },
  { date: '2026-12-15', title: 'Leave: Budi' },
  { date: '2026-12-15', title: 'PR deadline' },
  { date: '2026-12-15', title: 'Goods receipt' },
];

const cell = (iso) => document.querySelector(`[data-cell="${iso}"]`);

afterEach(() => vi.restoreAllMocks());

describe('Calendar keyboard and screen reader', () => {
  it('Enter on an event calls onEventClick once and keeps the value; the grid stays one tab stop', async () => {
    const onEventClick = vi.fn();
    const onChange = vi.fn();
    render(<Calendar defaultValue="2026-12-10" events={[{ date: '2026-12-15', title: 'Delivery' }]} onEventClick={onEventClick} onChange={onChange} />);
    const chip = screen.getByRole('button', { name: 'Delivery' });
    expect(chip.tabIndex).toBe(-1); // not the focused cell: reached with F2
    cell('2026-12-10').focus();
    for (let i = 0; i < 5; i++) await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(cell('2026-12-15')));
    expect(chip.tabIndex).toBe(0);
    await userEvent.tab();
    expect(document.activeElement).toBe(chip);
    await userEvent.keyboard('{Enter}');
    expect(onEventClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    expect(onEventClick).toHaveBeenCalledTimes(2);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(cell('2026-12-15'));
    await userEvent.keyboard('{F2}');
    expect(document.activeElement).toBe(chip);
  });

  it('names a cell with weekday, date and event titles, also in the small calendar', () => {
    const { unmount } = render(<Calendar defaultValue="2026-12-10" events={EVENTS} locale={idID.Calendar} />);
    expect(cell('2026-12-15').getAttribute('aria-label')).toBe('Selasa, 15 Desember 2026, 5 agenda: Delivery PO-1; Invoice due; Leave: Budi; PR deadline; Goods receipt');
    expect(screen.getAllByRole('columnheader')[0].getAttribute('aria-label')).toBe('Senin'); // id starts on Monday
    unmount();
    render(<Calendar fullscreen={false} defaultValue="2026-12-10" events={EVENTS.slice(0, 1)} />);
    expect(cell('2026-12-15').getAttribute('aria-label')).toBe('Tuesday, 15 December 2026, 1 event: Delivery PO-1');
    expect(screen.getAllByRole('columnheader')[0].getAttribute('aria-label')).toBe('Sunday');
  });

  it('takes the week start from the ConfigProvider locale; the prop still wins', () => {
    const { unmount } = render(
      <ConfigProvider locale={idID}>
        <Calendar defaultValue="2026-12-10" />
      </ConfigProvider>
    );
    expect(screen.getAllByRole('columnheader')[0].textContent).toBe('Sen');
    unmount();
    render(
      <ConfigProvider locale={idID}>
        <Calendar defaultValue="2026-12-10" firstDayOfWeek={0} />
      </ConfigProvider>
    );
    expect(screen.getAllByRole('columnheader')[0].textContent).toBe('Min');
  });

  it('"+n more" opens a named dialog with focus on its first event; Escape returns focus', async () => {
    render(<Calendar defaultValue="2026-12-15" events={EVENTS} onEventClick={() => {}} />);
    const more = screen.getByRole('button', { name: '+3 more' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    expect(more.getAttribute('aria-haspopup')).toBe('dialog');
    more.focus();
    await userEvent.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'Events on 15 December' });
    expect(more.getAttribute('aria-expanded')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Delivery PO-1' })));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(more));
  });

  it('"+n more" without onEventClick focuses the list itself', async () => {
    render(<Calendar defaultValue="2026-12-15" events={EVENTS} />);
    await userEvent.click(screen.getByRole('button', { name: '+3 more' }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });
});

describe('Calendar disabled reason, colors, loading', () => {
  it('shows and reads the reason of a disabled date', async () => {
    const onChange = vi.fn();
    render(<Calendar defaultValue="2026-12-10" onChange={onChange} disabledDate={(d) => (d === '2026-12-25' ? 'Public holiday' : false)} />);
    const c = cell('2026-12-25');
    expect(c.getAttribute('aria-disabled')).toBe('true');
    expect(c.getAttribute('aria-label')).toBe('Friday, 25 December 2026. Public holiday');
    expect(c.textContent).toContain('Public holiday');
    await userEvent.click(c);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('picks dark text on a light CSS color', () => {
    render(<Calendar defaultValue="2026-12-10" events={[{ date: '2026-12-10', title: 'A', color: '#fde68a' }, { date: '2026-12-11', title: 'B', color: '#1e3a8a' }]} />);
    const [a, b] = document.querySelectorAll('[data-slot="calendar-event"]');
    expect(a.style.color).toMatch(/^(#000|rgb\(0, 0, 0\))$/);
    expect(b.style.color).toMatch(/^(#fff|rgb\(255, 255, 255\))$/);
  });

  it('loading marks the grid busy and says so', () => {
    render(<Calendar defaultValue="2026-12-10" loading />);
    expect(screen.getByRole('grid').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('Loading events…');
  });
});

describe('Calendar narrow', () => {
  it('shows a list of days with full titles under 640 px', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      return { width: this.getAttribute('data-slot') === 'calendar' ? 375 : 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} };
    });
    const onChange = vi.fn();
    render(<Calendar defaultValue="2026-12-10" events={EVENTS} onChange={onChange} />);
    await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());
    const list = screen.getByRole('list');
    expect(within(list).getByText('Goods receipt')).toBeTruthy(); // no "+n more" in the list
    await userEvent.click(screen.getByRole('button', { name: /Tuesday, 15 December/ }));
    expect(onChange).toHaveBeenCalledWith('2026-12-15');
  });
});

describe('Calendar month / year switch', () => {
  it('has a name', () => {
    render(<Calendar defaultValue="2026-07-15" />);
    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeInTheDocument();
  });
});
