// SmartFilter: source of the reading, removed chips known by content, focus after removing, Undo, time limit,
// Try again, offline text, one short live message, visible label, focus after an example.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import SmartFilter from '@/components/SmartFilter/SmartFilter.tsx';

const fields = [
  { key: 'status', label: 'Status', type: 'select', options: [{ value: 'Pending', label: 'Pending' }, { value: 'Approved', label: 'Approved' }] },
  { key: 'amount', label: 'Amount', type: 'number' },
];
const TEXT = 'status pending above 5';
const chipNames = (container) => [...container.querySelectorAll('[data-slot="smart-filter-chip"]')].map((c) => c.textContent);

describe('SmartFilter', () => {
  it('names the source of the reading and announces when the custom reading replaces the chips', async () => {
    let resolve;
    const parse = vi.fn(() => new Promise((r) => (resolve = r)));
    const onApply = vi.fn();
    const { container, getByRole, findByText } = render(<SmartFilter fields={fields} parse={parse} parseDelay={0} defaultValue={TEXT} onApply={onApply} />);
    const source = container.querySelector('[data-slot="smart-filter-source"]');
    expect(source.textContent).toContain('Read automatically');
    await waitFor(() => expect(parse).toHaveBeenCalled());
    await waitFor(() => expect(source.textContent).toContain('Reading…'));
    // Enter while reading applies the chips that are shown (the built-in reading, as the label says)
    fireEvent.keyDown(getByRole('textbox'), { key: 'Enter' });
    expect(onApply.mock.calls[0][0].filters).toHaveLength(2);
    expect(parse.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    resolve({ filters: [{ field: 'status', op: 'in', value: ['Approved'] }] });
    await findByText('Read by AI');
    expect(chipNames(container)).toEqual(['Status is Approved']);
    await waitFor(() => expect(getByRole('status').textContent).toBe('Read by AI: 1 filter recognized'), { timeout: 3000 });
  });

  it('keeps a removed chip removed when the custom reading of the same text arrives', async () => {
    let resolve;
    const parse = () => new Promise((r) => (resolve = r));
    const { container, getByLabelText, findByText } = render(<SmartFilter fields={fields} parse={parse} parseDelay={0} defaultValue={TEXT} />);
    fireEvent.click(getByLabelText('Remove: Status is Pending'));
    await waitFor(() => expect(resolve).toBeTypeOf('function'));
    // the custom reading puts the filters in another order
    resolve({ filters: [{ field: 'amount', op: 'gt', value: 5 }, { field: 'status', op: 'in', value: ['Pending'] }] });
    await findByText('Read by AI');
    expect(chipNames(container)).toEqual(['Amount > 5']);
  });

  it('moves focus to the next chip, then the previous one, then the input; Undo brings a chip back', async () => {
    const { container, getByLabelText, getByRole, getByText } = render(<SmartFilter fields={fields} defaultValue={TEXT} />);
    const first = getByLabelText('Remove: Status is Pending');
    first.focus();
    fireEvent.click(first);
    await waitFor(() => expect(document.activeElement).toBe(getByLabelText('Remove: Amount > 5')));
    fireEvent.click(getByText('Undo'));
    await waitFor(() => expect(document.activeElement).toBe(getByLabelText('Remove: Status is Pending')));
    expect(chipNames(container)).toEqual(['Status is Pending', 'Amount > 5']);
    fireEvent.click(getByLabelText('Remove: Amount > 5'));
    await waitFor(() => expect(document.activeElement).toBe(getByLabelText('Remove: Status is Pending')));
    fireEvent.click(getByLabelText('Remove: Status is Pending'));
    await waitFor(() => expect(document.activeElement).toBe(getByRole('textbox')));
  });

  it('keeps removed chips removed while typing on', () => {
    const { container, getByLabelText, getByRole } = render(<SmartFilter fields={fields} defaultValue={TEXT} />);
    fireEvent.click(getByLabelText('Remove: Status is Pending'));
    fireEvent.change(getByRole('textbox'), { target: { value: `${TEXT} ok` } });
    expect(chipNames(container)).toEqual(['Amount > 5']);
    fireEvent.change(getByRole('textbox'), { target: { value: '' } });
    fireEvent.change(getByRole('textbox'), { target: { value: TEXT } });
    expect(chipNames(container)).toEqual(['Status is Pending', 'Amount > 5']);
  });

  it('stops waiting after parseTimeout, aborts the call and offers Try again', async () => {
    const signals = [];
    const parse = vi.fn((text, { signal }) => {
      signals.push(signal);
      return new Promise(() => {});
    });
    const { findByText, getByText } = render(<SmartFilter fields={fields} parse={parse} parseDelay={0} parseTimeout={30} defaultValue={TEXT} />);
    await findByText('The custom reading took too long; showing the built-in one.');
    expect(signals[0].aborted).toBe(true);
    fireEvent.click(getByText('Try again'));
    await waitFor(() => expect(parse).toHaveBeenCalledTimes(2));
  });

  it('says so when the reading failed while offline', async () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    try {
      const parse = () => Promise.reject(new Error('network'));
      const { findByText } = render(<SmartFilter fields={fields} parse={parse} parseDelay={0} defaultValue={TEXT} />);
      await findByText('You are offline; showing the built-in reading.');
    } finally {
      online.mockRestore();
    }
  });

  it('has one short live region instead of a live preview', async () => {
    const { container, getByRole } = render(<SmartFilter fields={fields} defaultValue={TEXT} />);
    expect(container.querySelector('[data-slot="smart-filter-preview"]').getAttribute('aria-live')).toBeNull();
    await waitFor(() => expect(getByRole('status').textContent).toBe('2 filters recognized'), { timeout: 3000 });
  });

  it('shows a visible label tied to the input and keeps focus after an example is picked', () => {
    const { getByLabelText, getByText, getByRole } = render(<SmartFilter fields={fields} label="Cari pesanan" examples={['status pending']} />);
    expect(getByLabelText('Cari pesanan')).toBe(getByRole('textbox'));
    fireEvent.click(getByText('status pending'));
    expect(document.activeElement).toBe(getByRole('textbox'));
    expect(getByRole('textbox').value).toBe('status pending');
  });
});
