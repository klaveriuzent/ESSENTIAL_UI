// Gantt: keyboard read-out, the fallback table, late tasks, and the loading / empty / error states.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, within } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Gantt from '@/components/Chart/Gantt.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const tasks = [
  { id: 'rfq', name: 'RFQ ke 4 vendor', start: '2026-12-01', end: '2026-12-08', progress: 0.8, group: 'Tender' },
  { id: 'eval', name: 'Evaluasi penawaran', start: '2026-12-09', end: '2026-12-15', progress: 0.2, group: 'Tender', dependencies: ['rfq'] },
  { id: 'po', name: 'PO terbit', start: '2026-12-22', milestone: true, group: 'Kirim', dependencies: ['eval'] },
];

const renderId = (props) =>
  render(
    <ConfigProvider locale={{ ...idID, global: { ...idID.global, lang: 'id-ID' } }}>
      <Gantt tasks={tasks} today="2026-12-04" aria-label="Jadwal" {...props} />
    </ConfigProvider>
  );
const live = (c) => c.querySelector('[aria-live="polite"]');

describe('Gantt', () => {
  it('reads the row reached by the arrow keys', () => {
    const { container, getByRole } = renderId();
    const root = getByRole('group', { name: 'Jadwal' });
    root.focus();
    fireEvent.keyDown(root, { key: 'ArrowDown' }); // group row
    expect(live(container).textContent).toContain('Tender, grup, 2 pekerjaan');
    expect(live(container).textContent).toContain('dibentangkan');
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    fireEvent.keyDown(root, { key: 'ArrowDown' });
    expect(live(container).textContent).toBe('Evaluasi penawaran, mulai 9 Des 2026, selesai 15 Des 2026, 7 hari, progres 20%, setelah RFQ ke 4 vendor');
    expect(container.querySelector('[data-active="keyboard"]')).toBeTruthy();
  });

  it('Home, End and Page Up / Down; hovering another row leaves the picked row; a button keeps its own Enter', () => {
    const onTaskClick = vi.fn();
    const { container, getByRole } = renderId({ onTaskClick });
    const root = getByRole('group', { name: 'Jadwal' });
    root.focus();
    const picked = () => container.querySelector('[data-active="keyboard"]')?.getAttribute('title');
    fireEvent.keyDown(root, { key: 'End' });
    expect(picked()).toBe('PO terbit');
    fireEvent.keyDown(root, { key: 'Home' });
    expect(picked()).toBe('Tender');
    fireEvent.keyDown(root, { key: 'PageDown' });
    expect(picked()).toBe('PO terbit');
    fireEvent.pointerEnter(container.querySelectorAll('[data-gantt-row]')[1]);
    expect(picked()).toBe('PO terbit');
    fireEvent.keyDown(getByRole('button', { name: 'Bulan' }), { key: 'Enter' });
    expect(onTaskClick).not.toHaveBeenCalled();
    fireEvent.keyDown(root, { key: 'Enter' });
    expect(onTaskClick.mock.calls[0][0].id).toBe('po');
    fireEvent.keyDown(root, { key: 'PageUp' });
    expect(picked()).toBe('Tender');
  });

  it('week headers carry the week number and dates', () => {
    const { container } = renderId();
    const titles = [...container.querySelectorAll('svg title')].map((t) => t.textContent);
    expect(titles).toContain('Minggu ke-49: 30 Nov 2026 – 6 Des 2026');
  });

  it('names a dependency hidden in a collapsed group', () => {
    const { container, getByRole } = renderId();
    fireEvent.click(getByRole('button', { name: 'Ciutkan: Tender' }));
    const root = getByRole('group', { name: 'Jadwal' });
    fireEvent.keyDown(root, { key: 'ArrowDown' }); // Tender (collapsed)
    fireEvent.keyDown(root, { key: 'ArrowDown' }); // Kirim
    fireEvent.keyDown(root, { key: 'ArrowDown' }); // PO terbit
    expect(live(container).textContent).toContain('setelah Evaluasi penawaran (tersembunyi di grup Tender)');
  });

  it('fills the fallback table with group, length, dependencies and milestones', () => {
    const { container } = renderId();
    const table = container.querySelector('table');
    const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent);
    expect(heads).toEqual(['Pekerjaan', 'Grup', 'Mulai', 'Selesai', 'Durasi', 'Progres', 'Setelah']);
    const rows = [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent));
    expect(rows[1]).toEqual(['Evaluasi penawaran', 'Tender', '9 Des 2026', '15 Des 2026', '7 hari', '20%', 'RFQ ke 4 vendor']);
    expect(rows[2][3]).toBe('Tonggak');
  });

  it('marks late tasks in text and sums them up above the chart', () => {
    const { container } = renderId({ today: '2026-12-10' });
    const late = container.querySelectorAll('[data-gantt-late]');
    expect(late).toHaveLength(1);
    expect(late[0].textContent).toContain('Terlambat');
    expect(container.querySelector('[data-gantt-today]').textContent).toBe('Hari ini, 10 Des 2026 · 1 terlambat');
    expect(container.querySelector('tbody tr').children[5].textContent).toBe('80%, Terlambat');
  });

  it('names the zoom group and the scroll-to-today button', () => {
    const { getByRole } = renderId();
    expect(getByRole('group', { name: 'Skala' })).toBeTruthy();
    expect(getByRole('button', { name: 'Geser ke hari ini' })).toBeTruthy();
  });

  it('shows empty, loading and error states and says them politely', () => {
    const { container, rerender } = render(<Gantt tasks={[]} aria-label="G" />);
    expect(container.textContent).toContain('No tasks to show yet.');
    expect(live(container).textContent).toBe('No tasks to show yet.');
    expect(container.querySelector('svg')).toBeNull();
    rerender(<Gantt tasks={[]} loading aria-label="G" />);
    expect(container.querySelector('[data-chart-skeleton]')).toBeTruthy();
    expect(live(container).textContent).toBe('Loading tasks…');
    const onRetry = vi.fn();
    rerender(<Gantt tasks={[]} error onRetry={onRetry} aria-label="G" />);
    expect(live(container).textContent).toBe('The chart could not be loaded.');
    expect(container.querySelector('[role="alert"]')).toBeNull();
    fireEvent.click(within(container).getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<Gantt tasks={[]} emptyText="Belum ada jadwal" aria-label="G" />);
    expect(container.textContent).toContain('Belum ada jadwal');
  });
});
