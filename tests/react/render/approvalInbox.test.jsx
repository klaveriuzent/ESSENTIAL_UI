// ApprovalInbox and DocumentHeader: confirm before risky actions, results and failures of approve / reject,
// bulk scope, focus after rows leave, loading / error / empty states.
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApprovalInbox from '@/components/ApprovalInbox/ApprovalInbox.tsx';
import DocumentHeader from '@/components/DocumentHeader/DocumentHeader.tsx';

const ITEMS = [
  { key: '1', number: 'PR-0012', type: 'PR', title: 'Office chairs', amount: 1500000 },
  { key: '2', number: 'PR-0013', type: 'PR', title: 'Printer toner', amount: 250000 },
  { key: '3', number: 'PO-0099', type: 'PO', title: 'Paper', amount: 100000 },
];

// keeps the items in state and removes the handled ones, as an app would
function Inbox({ approve = async () => {}, ...props }) {
  const [items, setItems] = useState(ITEMS);
  return (
    <ApprovalInbox
      items={items}
      onApprove={async (keys) => {
        const res = await approve(keys);
        const failed = (res?.failed ?? []).map((f) => f.key);
        setItems((list) => list.filter((i) => !keys.includes(i.key) || failed.includes(i.key)));
        return res;
      }}
      {...props}
    />
  );
}

const row = (number) => screen.getAllByRole('listitem').find((li) => li.getAttribute('aria-label')?.includes(number));

describe('ApprovalInbox', () => {
  it('a document becomes urgent while the page stays open', () => {
    vi.useFakeTimers();
    try {
      // 24 hours and 2 minutes left: not urgent yet
      const deadline = new Date(Date.now() + 24 * 36e5 + 2 * 6e4).toISOString();
      render(<ApprovalInbox items={[{ ...ITEMS[0], deadline }]} />);
      expect(screen.getByRole('tab', { name: /Urgent/ }).textContent).toContain('0');
      act(() => vi.advanceTimersByTime(4 * 6e4));
      expect(screen.getByRole('tab', { name: /Urgent/ }).textContent).toContain('1');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a narrow inbox gives the search box its own line, whatever the screen width; a wide one keeps it beside the tabs', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(320);
    const first = render(<Inbox />);
    expect(first.container.querySelector('[data-slot="tabs-nav"]').className).toContain('flex-wrap');
    expect(first.container.querySelector('[data-slot="tabs-extra"]').className).toContain('order-first');
    first.unmount();
    width.mockReturnValue(900);
    const second = render(<Inbox />);
    expect(second.container.querySelector('[data-slot="tabs-nav"]').className).not.toContain('flex-wrap');
    width.mockRestore();
  });

  it('the checkbox of a row says what it does, and the row buttons are 44 px on touch screens', () => {
    render(<Inbox />);
    expect(screen.getByRole('checkbox', { name: 'Select PR-0012' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approve PR-0012' }).className).toContain('pointer-coarse:size-11');
  });

  it('approves one document at once, says so, and offers Undo; focus moves to the next row', async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<Inbox onUndo={onUndo} />);
    await user.click(screen.getByRole('button', { name: 'Approve PR-0012' }));
    expect(await screen.findByText('PR-0012 approved')).toBeTruthy();
    expect(screen.getByRole('status', { name: '' }).textContent).toContain('PR-0012 approved');
    await waitFor(() => expect(document.activeElement).toBe(row('PR-0013')));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledWith(['1']);
    expect(await screen.findByText('PR-0012 is waiting for approval again')).toBeTruthy();
  });

  it('asks before approving several, with count, total and numbers; Cancel has the focus', async () => {
    const user = userEvent.setup();
    const approve = vi.fn(async () => {});
    render(<Inbox approve={approve} />);
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Approve 3 documents?')).toBeTruthy();
    expect(dialog.textContent).toContain('PR-0012, PR-0013, PO-0099');
    expect(dialog.textContent).toMatch(/1[.,]850[.,]000/);
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancel' })));
    expect(approve).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(approve).toHaveBeenCalled());
    expect(approve.mock.calls[0][0].sort()).toEqual(['1', '2', '3']);
    expect(await screen.findByText('3 documents approved')).toBeTruthy();
    // the list is empty: the focus lands on the empty state, not on the page body
    await waitFor(() => expect(document.activeElement?.getAttribute('data-slot')).toBe('approval-inbox-empty'));
  }, 15000);

  it('bulk actions count and process only the visible documents', async () => {
    const user = userEvent.setup();
    const approve = vi.fn(async () => {});
    render(<Inbox approve={approve} />);
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await user.type(screen.getByRole('textbox', { name: /Search/ }), 'PO-');
    expect(screen.getByText('1 selected')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(approve).toHaveBeenCalledWith(['3']));
  }, 15000);

  it('a failed approve shows Try again and keeps the selection', async () => {
    const user = userEvent.setup();
    const approve = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    render(<Inbox approve={approve} />);
    await user.click(within(row('PR-0013')).getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('The document could not be approved.')).toBeTruthy();
    expect(screen.getByText('1 selected')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('PR-0013 approved')).toBeTruthy();
    expect(approve).toHaveBeenCalledTimes(2);
  }, 15000);

  it('a partial result removes the done ones and keeps the failed ones selected with the reason', async () => {
    const user = userEvent.setup();
    const approve = vi.fn(async () => ({ failed: [{ key: '2', message: 'Budget is closed' }] }));
    render(<Inbox approve={approve} />);
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('2 done, 1 failed. The failed ones stay selected.')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    const left = row('PR-0013');
    expect(within(left).getByRole('checkbox').checked).toBe(true);
    expect(left.textContent).toContain('Budget is closed');
    expect(document.getElementById(left.getAttribute('aria-describedby')).textContent).toBe('Budget is closed');
  }, 15000);

  it('a failed reject keeps the dialog open with the reason typed', async () => {
    const user = userEvent.setup();
    const onReject = vi.fn().mockRejectedValue(new Error('offline'));
    render(<ApprovalInbox items={ITEMS} onReject={onReject} />);
    await user.click(screen.getByRole('button', { name: 'Reject PR-0012' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox'), 'Too expensive');
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
    expect(await within(dialog).findByRole('alert')).toBeTruthy();
    expect(within(dialog).getByRole('alert').textContent).toContain('could not be rejected');
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(within(dialog).getByRole('textbox').value).toBe('Too expensive');
  }, 15000);

  it('rows are plain list items; the row buttons are reachable with Tab and A / R work on a row', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<ApprovalInbox items={ITEMS} onApprove={onApprove} />);
    const first = row('PR-0012');
    expect(first.hasAttribute('aria-selected')).toBe(false);
    expect(first.querySelector('[role="button"]')).toBeNull();
    expect(within(first).getByRole('button', { name: 'Approve PR-0012' }).tabIndex).toBe(0);
    expect(within(row('PR-0013')).getByRole('button', { name: 'Approve PR-0013' }).tabIndex).toBe(-1);
    expect(screen.getByText(/A approve, R reject/)).toBeTruthy();
    first.focus();
    await user.keyboard('a');
    expect(onApprove).toHaveBeenCalledWith(['1']);
  });

  it('loading, load error with Try again, and an empty search with Clear search', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<ApprovalInbox items={[]} loading />);
    expect(screen.getByRole('status', { name: 'Loading documents' }).getAttribute('aria-busy')).toBe('true');
    rerender(<ApprovalInbox items={[]} error onRetry={onRetry} />);
    expect(screen.getByText('The documents could not be loaded.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<ApprovalInbox items={ITEMS} />);
    await user.type(screen.getByRole('textbox', { name: /Search/ }), 'zzz');
    expect(screen.getByText('No documents match "zzz"')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    rerender(<ApprovalInbox items={[]} />);
    expect(screen.getByText('All done: nothing is waiting for your approval')).toBeTruthy();
  }, 15000);
});

describe('DocumentHeader', () => {
  it('a danger action with confirm asks first; the safe button has the focus; focus goes back to the menu button', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <DocumentHeader
        number="PO-1"
        actions={[
          { key: 'cancel', label: 'Cancel PO', danger: true, overflow: true, confirm: { content: 'The vendor is told.' }, onClick: onCancel },
          { key: 'log', label: 'History', overflow: true },
        ]}
      />
    );
    const more = screen.getByRole('button', { name: 'More actions' });
    await user.click(more);
    const items = screen.getAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['History', 'Cancel PO']);
    expect(document.querySelector('[data-slot="dropdown-divider"]')).toBeTruthy();
    await user.click(screen.getByRole('menuitem', { name: 'Cancel PO' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Cancel PO PO-1?')).toBeTruthy();
    expect(dialog.textContent).toContain('The vendor is told.');
    const back = within(dialog).getByRole('button', { name: 'Go back' });
    await waitFor(() => expect(document.activeElement).toBe(back));
    await user.keyboard('{Enter}');
    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(more));
    await user.click(more);
    await user.click(screen.getByRole('menuitem', { name: 'Cancel PO' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel PO' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  }, 15000);

  it('the primary button sits last whatever the order; a disabled reason is read out', () => {
    render(
      <DocumentHeader
        number="PO-1"
        actions={[
          { key: 'send', label: 'Send', type: 'primary' },
          { key: 'edit', label: 'Edit', disabled: true, disabledReason: 'Locked by finance' },
          { key: 'print', label: 'Print' },
        ]}
      />
    );
    const group = screen.getByRole('group', { name: 'Actions' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit', 'Print', 'Send']);
    const edit = within(group).getByRole('button', { name: 'Edit' });
    return waitFor(() => expect(document.getElementById(edit.getAttribute('aria-describedby'))?.textContent).toBe('Locked by finance'));
  });
});
