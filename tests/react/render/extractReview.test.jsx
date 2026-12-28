// ExtractReview: low-confidence fields block submitting, corrected values are checked, dates are edited as
// dd/mm/yyyy, boxes move focus to their field row, focus stays put after each action, accept all can be undone,
// and the loading / error / empty states.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ExtractReview from '@/components/ExtractReview/ExtractReview.tsx';

const FIELDS = [
  { key: 'vendor', label: 'Vendor', value: 'PT Alfa Jaya', confidence: 0.95, bbox: { x: 5, y: 5, w: 30, h: 4 } },
  { key: 'date', label: 'Date', value: '2026-12-03', confidence: 0.9, type: 'date', bbox: { x: 5, y: 10, w: 30, h: 4 } },
  { key: 'total', label: 'Total', value: 1200000, confidence: 0.7, type: 'money', bbox: { x: 5, y: 15, w: 30, h: 4 } },
  { key: 'npwp', label: 'NPWP', value: '01.234.567.8-071.000', confidence: 0.4, type: 'npwp' },
];

const edit = (label, text) => {
  fireEvent.click(screen.getByLabelText(`Edit: ${label}`));
  const input = screen.getByRole('textbox', { name: label });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  return input;
};

describe('ExtractReview', () => {
  it('lists low-confidence pending fields instead of submitting', async () => {
    const onSubmit = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} defaultValue={{ vendor: { status: 'accepted' } }} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Use 1 field' }));
    expect(onSubmit).not.toHaveBeenCalled();
    const summary = screen.getByRole('alert');
    expect(summary.textContent).toContain('1 field needs a decision first');
    await waitFor(() => expect(document.activeElement).toBe(summary));
    fireEvent.click(screen.getByRole('button', { name: 'NPWP' }));
    expect(document.activeElement.getAttribute('aria-label')).toMatch(/^NPWP: /);
    fireEvent.click(screen.getByLabelText('Reject: NPWP'));
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Use 1 field' }));
    expect(onSubmit).toHaveBeenCalledWith({ vendor: 'PT Alfa Jaya' }, expect.any(Object));
  });

  it('submits pending fields when requireReview is none', () => {
    const onSubmit = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} defaultValue={{ vendor: { status: 'accepted' } }} requireReview="none" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Use 1 field' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('refuses a wrong NPWP with a message tied to the field', () => {
    const onChange = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} onChange={onChange} />);
    const input = edit('NPWP', '12.34');
    expect(onChange).not.toHaveBeenCalled();
    const msg = screen.getByRole('alert');
    expect(msg.textContent).toBe('An NPWP has 15 or 16 digits');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(msg.id);
  });

  it('edits dates as dd/mm/yyyy and suggests a real day', () => {
    const onChange = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Edit: Date'));
    const input = screen.getByRole('textbox', { name: 'Date' });
    expect(input.value).toBe('03/12/2026');
    expect(screen.getByText('Format: dd/mm/yyyy')).toBeTruthy();
    fireEvent.change(input, { target: { value: '31/02/2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert').textContent).toContain('28/02/2026');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '4-12-2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenLastCalledWith({ date: { status: 'edited', value: '2026-12-04' } });
  });

  it('reads money with Rupiah separators and refuses text', () => {
    const onChange = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} onChange={onChange} />);
    edit('Total', 'satu juta');
    expect(screen.getByRole('alert').textContent).toBe('Enter a number, e.g. 1,250,000.50');
    const input = screen.getByRole('textbox', { name: 'Total' });
    fireEvent.change(input, { target: { value: 'Rp 1.250.000,50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenLastCalledWith({ total: { status: 'edited', value: 1250000.5 } });
  });

  it('runs a field validate after the type check', () => {
    const fields = [{ key: 'vendor', label: 'Vendor', value: 'PT A', confidence: 0.9, validate: (v) => (String(v).length < 3 ? 'Too short' : null) }];
    render(<ExtractReview fields={fields} preview={<div />} />);
    edit('Vendor', 'X');
    expect(screen.getByRole('alert').textContent).toBe('Too short');
  });

  it('moves focus from a box to its row; boxes are one Tab stop', () => {
    const { container } = render(<ExtractReview fields={FIELDS} preview={<div />} />);
    const boxes = [...container.querySelectorAll('[data-slot="extract-review-box"]')];
    expect(boxes.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    boxes[0].focus();
    fireEvent.keyDown(boxes[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(boxes[1]);
    fireEvent.click(boxes[1]);
    const row = document.activeElement;
    expect(row.dataset.slot).toBe('extract-review-field');
    expect(row.getAttribute('aria-label')).toBe('Date: 2026-12-03, 90% high confidence, To review');
  });

  it('keeps focus on the row after accept, undo and cancel', async () => {
    render(<ExtractReview fields={FIELDS} preview={<div />} />);
    fireEvent.click(screen.getByLabelText('Accept: Vendor'));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Undo: Vendor')));
    fireEvent.click(screen.getByLabelText('Undo: Vendor'));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Accept: Vendor')));
    fireEvent.click(screen.getByLabelText('Edit: Vendor'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Edit: Vendor')));
  });

  it('says how many were accepted at once and undoes them together', async () => {
    const onChange = vi.fn();
    render(<ExtractReview fields={FIELDS} preview={<div />} defaultValue={{ total: { status: 'rejected' } }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Accept 2 at 85% or more' }));
    expect(screen.getByRole('status').textContent).toContain('2 fields accepted');
    const undoAll = screen.getByRole('button', { name: 'Undo all' });
    await waitFor(() => expect(document.activeElement).toBe(undoAll));
    fireEvent.click(undoAll);
    expect(onChange).toHaveBeenLastCalledWith({ total: { status: 'rejected' } });
    expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
  });

  it('announces progress politely', () => {
    render(<ExtractReview fields={FIELDS} preview={<div />} />);
    expect(screen.getByText('0 of 4 reviewed').getAttribute('aria-live')).toBe('polite');
  });

  it('shows loading, error with retry, and an empty list', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ExtractReview fields={[]} preview={<div />} loading onSubmit={() => {}} />);
    expect(screen.getByText('Reading the document…')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use 0 fields' }).disabled).toBe(true);
    rerender(<ExtractReview fields={[]} preview={<div />} error onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('The document could not be read.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<ExtractReview fields={[]} preview={<div />} />);
    expect(screen.getByText('No fields were read. Fill them in yourself.')).toBeTruthy();
  });

  it('zooms and hides the document', () => {
    const { container } = render(<ExtractReview fields={FIELDS} preview={<div />} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in on the document' }));
    expect(screen.getByText('125%')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Hide document' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('[data-slot="extract-review-preview"]').hidden).toBe(true);
  });

  it('a field without a confidence says so instead of 0%, and still needs a decision', () => {
    const onSubmit = vi.fn();
    const fields = [
      { key: 'a', label: 'Vendor', value: 'PT Alfa', bbox: { x: 5, y: 5, w: 30, h: 4 } },
      { key: 'b', label: 'Total', value: 10, confidence: 0 },
    ];
    const { container } = render(<ExtractReview fields={fields} preview={<div />} onSubmit={onSubmit} defaultValue={{ b: { status: 'accepted' } }} />);
    const [vendor, total] = container.querySelectorAll('[data-slot="extract-review-field"]');
    expect(vendor.textContent).toContain('confidence unknown');
    expect(vendor.textContent).not.toContain('%');
    expect(vendor.getAttribute('aria-label')).toContain('PT Alfa, confidence unknown, ');
    expect(container.querySelector('[data-slot="extract-review-box"]').className).not.toContain('border-danger');
    expect(total.textContent).toContain('0%');
    fireEvent.click(screen.getByRole('button', { name: 'Use 1 field' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
