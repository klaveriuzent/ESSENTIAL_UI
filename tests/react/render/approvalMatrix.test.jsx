// ApprovalMatrix: undo after removing, focus after adding / removing, problems linked to their fields and
// announced, no early "needs a role" on a new step, onChange issues, sorting bands, the preview box.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ApprovalMatrix from '@/components/ApprovalMatrix/ApprovalMatrix.tsx';

const value = () => ({
  rules: [
    {
      key: 'r',
      match: {},
      bands: [
        { key: 'b1', from: 0, to: 1000, steps: [{ key: 's1', title: 'Supervisor' }, { key: 's2', title: 'Manager' }] },
        { key: 'b2', from: 1000, to: null, steps: [{ key: 's3', title: 'Director' }] },
      ],
    },
  ],
});

describe('ApprovalMatrix', () => {
  it('removing a step offers Undo that restores it exactly, and moves focus to the next step', async () => {
    const onChange = vi.fn();
    const { container } = render(<ApprovalMatrix defaultValue={value()} onChange={onChange} />);
    fireEvent.click(within(container.querySelector('[data-am-band="b1"]')).getByRole('button', { name: /^Remove step 1, band / }));
    expect(screen.queryByDisplayValue('Supervisor')).toBeNull();
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Step 1 removed');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByDisplayValue('Manager')));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByDisplayValue('Supervisor')).toBeTruthy();
    const restored = onChange.mock.calls.at(-1)[0];
    expect(restored.rules[0].bands[0].steps.map((s) => s.key)).toEqual(['s1', 's2']);
    expect(screen.getByRole('status').textContent).toBe('');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByDisplayValue('Supervisor')));
  });

  it('removing the last band focuses the band before; Undo hides after its time', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<ApprovalMatrix defaultValue={value()} />);
      const remove = container.querySelectorAll('[data-am-band="b2"] button[aria-label^="Remove band"]')[0];
      fireEvent.click(remove);
      expect(container.querySelector('[data-am-band="b2"]')).toBeNull();
      expect(container.querySelector('[data-am-band="b1"]').contains(document.activeElement)).toBe(true);
      expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy(); // at least 5 seconds
      act(() => vi.advanceTimersByTime(4000));
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps 8px between the remove button and the move buttons; bands have no manual reordering', () => {
    const { container } = render(<ApprovalMatrix defaultValue={value()} />);
    const remove = screen.getAllByRole('button', { name: /^Remove step/ })[0];
    expect(remove.className).toContain('ml-1'); // plus the row gap of 4px
    expect(remove.className).toContain('h-6');
    expect(container.querySelector('button[aria-label^="Move band"]')).toBeNull();
  });

  it('adding a step focuses its role field and does not mark it red until it is left', async () => {
    const onChange = vi.fn();
    const { container } = render(<ApprovalMatrix defaultValue={value()} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^Add a step to band Over/ }));
    const title = await within(container.querySelector('[data-am-band="b2"]')).findByRole('textbox', { name: /^Step 2: role, band / });
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(title.getAttribute('aria-invalid')).toBeNull();
    expect(container.textContent).not.toContain('needs a role');
    // the app still learns about the problem, to hold back saving
    const [, issues] = onChange.mock.calls.at(-1);
    expect(issues.some((x) => x.code === 'step-empty' && x.level === 'error')).toBe(true);
    fireEvent.blur(title, { relatedTarget: document.body });
    await waitFor(() => expect(title.getAttribute('aria-invalid')).toBe('true'));
    const msg = [...container.querySelectorAll('li[id]')].find((li) => li.textContent.includes('Step 2 needs a role'));
    expect(title.getAttribute('aria-describedby')).toContain(msg.id);
  });

  it('links a problem to its field and announces it once, politely', async () => {
    const { container } = render(<ApprovalMatrix defaultValue={value()} />);
    const from = container.querySelector('[data-am-band="b2"] input[data-am-field="from"]');
    expect(from.getAttribute('aria-invalid')).toBeNull();
    fireEvent.change(from, { target: { value: '2000' } });
    fireEvent.blur(from);
    await waitFor(() => expect(from.getAttribute('aria-invalid')).toBe('true'));
    const msg = [...container.querySelectorAll('li[id]')].find((li) => li.textContent.startsWith('Gap'));
    expect(from.getAttribute('aria-describedby').split(' ')).toContain(msg.id);
    const live = container.querySelector('[data-am-live]');
    await waitFor(() => expect(live.textContent).toContain('Gap'));
    expect(document.activeElement).not.toBe(live);
  });

  it('adding a band focuses its upper limit; out-of-order bands can be sorted', async () => {
    const { container } = render(<ApprovalMatrix defaultValue={value()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add amount band' }));
    const bands = container.querySelectorAll('[data-am-band]');
    expect(bands).toHaveLength(3);
    await waitFor(() => expect(document.activeElement).toBe(bands[2].querySelector('input[data-am-field="to"]')));
    expect(screen.queryByText('The bands are not in amount order')).toBeNull();
    const first = bands[0].querySelector('input[data-am-field="from"]');
    fireEvent.change(first, { target: { value: '5000' } });
    fireEvent.blur(first);
    await screen.findByText('The bands are not in amount order');
    fireEvent.click(screen.getByRole('button', { name: 'Sort by amount' }));
    expect([...container.querySelectorAll('[data-am-band]')].map((b) => b.dataset.amBand).slice(0, 2)).toEqual(['b2', 'b1']);
  });

  it('showPreview: an amount shows the band and steps that apply', () => {
    const { container } = render(<ApprovalMatrix defaultValue={value()} readOnly showPreview />);
    const preview = container.querySelector('[data-slot="approval-matrix-preview"]');
    expect(preview.textContent).toContain('Enter an amount');
    fireEvent.change(preview.querySelector('input'), { target: { value: '5000' } });
    expect(preview.textContent).toContain('Director');
    expect(preview.textContent).not.toContain('Supervisor');
    expect(container.querySelector('[data-am-band="b2"]').textContent).toContain('Applies');
  });
});
