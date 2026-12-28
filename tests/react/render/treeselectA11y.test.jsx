// TreeSelect: keyboard on the field's buttons, focus after removing a tag / leaving the tree, "+n",
// loading / error, live announcements and aria-controls.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TreeSelect from '@/components/TreeSelect/TreeSelect.tsx';

const ORG = [
  {
    key: 'hq',
    title: 'Kantor Pusat',
    children: [
      { key: 'fin', title: 'Keuangan' },
      { key: 'it', title: 'Teknologi' },
      { key: 'hr', title: 'SDM' },
    ],
  },
];

const status = () => document.querySelector('[role="status"][aria-live="polite"]');

describe('TreeSelect keyboard on the field buttons', () => {
  it('Enter on the clear button clears without opening the dropdown (single, no search)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TreeSelect aria-label="Unit" treeData={ORG} defaultValue="fin" allowClear onChange={onChange} />);
    const clear = screen.getByRole('button', { name: 'Clear' });
    act(() => clear.focus());
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(undefined, undefined);
    expect(screen.queryByRole('tree')).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Unit' })).toHaveFocus();
  });

  it('Space on a tag button removes it without opening the dropdown, and focus moves to the next tag', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TreeSelect aria-label="Unit" multiple treeData={ORG} defaultValue={['fin', 'it', 'hr']} onChange={onChange} />);
    act(() => screen.getByRole('button', { name: 'Remove Keuangan' }).focus());
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(['it', 'hr'], ['Teknologi', 'SDM']);
    expect(screen.queryByRole('tree')).toBeNull();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Teknologi' })).toHaveFocus());
    expect(status()).toHaveTextContent('Keuangan removed');
  });

  it('removing the last tag moves focus to the search field, which stays closed', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" multiple treeData={ORG} defaultValue={['fin']} />);
    act(() => screen.getByRole('button', { name: 'Remove Keuangan' }).focus());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Unit' })).toHaveFocus());
    expect(screen.queryByRole('tree')).toBeNull();
  });

  it('removing the right-most tag focuses the tag before it', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" multiple treeData={ORG} defaultValue={['fin', 'it']} />);
    act(() => screen.getByRole('button', { name: 'Remove Teknologi' }).focus());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Keuangan' })).toHaveFocus());
  });
});

describe('TreeSelect Tab from the tree', () => {
  it('Tab closes the dropdown and moves on after the field; Shift+Tab returns to the field', async () => {
    const user = userEvent.setup();
    render(
      <>
        <TreeSelect aria-label="Unit" treeData={ORG} treeDefaultExpandAll />
        <button type="button">Next</button>
      </>
    );
    const field = screen.getByRole('combobox', { name: 'Unit' });
    act(() => field.focus());
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('tree')).toHaveFocus());
    await user.tab();
    expect(screen.queryByRole('tree')).toBeNull();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();

    act(() => field.focus());
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('tree')).toHaveFocus());
    await user.tab({ shift: true });
    expect(screen.queryByRole('tree')).toBeNull();
    expect(field).toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('with search, Tab from the tree lands after the field and the dropdown stays closed', async () => {
    const user = userEvent.setup();
    render(
      <>
        <TreeSelect aria-label="Unit" multiple treeData={ORG} treeDefaultExpandAll />
        <button type="button">Next</button>
      </>
    );
    await user.click(screen.getByRole('combobox', { name: 'Unit' }));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tree')).toHaveFocus();
    await user.tab();
    expect(screen.queryByRole('tree')).toBeNull();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('typing a letter in the tree goes on in the search field', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" showSearch treeData={ORG} treeDefaultExpandAll />);
    const input = screen.getByRole('combobox', { name: 'Unit' });
    await user.click(input);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tree')).toHaveFocus();
    await user.keyboard('k');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('k');
  });
});

describe('TreeSelect "+n", search and states', () => {
  it('"+n" names the hidden tags and shows them all when pressed', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" multiple maxTagCount={1} treeData={ORG} defaultValue={['fin', 'it', 'hr']} />);
    const more = screen.getByRole('button', { name: '2 more: Teknologi, SDM. Show all' });
    expect(more).toHaveTextContent('+2');
    await user.click(more);
    expect(screen.getByRole('button', { name: 'Remove SDM' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Teknologi' })).toHaveFocus());
    expect(screen.queryByRole('tree')).toBeNull();
  });

  it('keeps the search text after picking in multiple mode and announces the result count', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" multiple treeData={ORG} />);
    const input = screen.getByRole('combobox', { name: 'Unit' });
    await user.click(input);
    await user.type(input, 'an');
    await waitFor(() => expect(status()).toHaveTextContent('2 results'), { timeout: 3000 });
    await user.click(screen.getByText('Keu', { exact: false }));
    expect(input).toHaveValue('an');
  });

  it('aria-controls is set only while the dropdown is open', async () => {
    const user = userEvent.setup();
    render(<TreeSelect aria-label="Unit" showSearch treeData={ORG} />);
    const input = screen.getByRole('combobox', { name: 'Unit' });
    expect(input).not.toHaveAttribute('aria-controls');
    await user.click(input);
    const popup = document.querySelector('[data-popup]');
    expect(input).toHaveAttribute('aria-controls', popup.id);
    expect(popup).toContainElement(screen.getByRole('tree'));
  });

  it('names the tree from the Form label id (aria-labelledby)', async () => {
    const user = userEvent.setup();
    render(
      <>
        <span id="lbl">Unit kerja</span>
        <TreeSelect aria-labelledby="lbl" treeData={ORG} />
      </>
    );
    await user.click(screen.getByRole('combobox', { name: 'Unit kerja' }));
    expect(screen.getByRole('tree', { name: 'Unit kerja' })).toBeInTheDocument();
  });

  it('shows loading and error messages; Retry calls onRetry', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<TreeSelect aria-label="Unit" treeData={[]} loading />);
    const field = screen.getByRole('combobox', { name: 'Unit' });
    expect(field).toHaveAttribute('aria-busy', 'true');
    await user.click(field);
    expect(screen.getAllByText('Loading…').length).toBeGreaterThan(0);
    rerender(<TreeSelect aria-label="Unit" treeData={[]} error onRetry={onRetry} />);
    expect(screen.getAllByText('The data could not be loaded.').length).toBeGreaterThan(0);
    expect(field).toHaveAttribute('aria-controls', document.querySelector('[data-popup]').id);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('the clear button and tag buttons are at least 24 px (size-6)', () => {
    render(<TreeSelect aria-label="Unit" multiple allowClear treeData={ORG} defaultValue={['fin']} />);
    expect(screen.getByRole('button', { name: 'Clear' }).className).toContain('size-6');
    expect(screen.getByRole('button', { name: 'Remove Keuangan' }).className).toContain('size-6');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(status()).toHaveTextContent('Selection cleared');
  });
});
