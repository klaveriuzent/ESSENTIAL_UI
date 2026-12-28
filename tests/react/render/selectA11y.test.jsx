// Select: keyboard on the inner buttons, focus after remove / clear, the value read in search mode,
// loading / load error, onSearch / onOpenChange, live region, undo, groups, type-ahead, maxTagCount, aria links.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Select from '@/components/Select/Select.tsx';
import Form from '@/components/Form/Form.tsx';

const VENDORS = [
  { value: 'alfa', label: 'PT Alfa Komputer' },
  { value: 'beta', label: 'CV Juliet Sentosa' },
  { value: 'gama', label: 'PT November Niaga', disabled: true },
  { value: 'delta', label: 'UD Delta Jaya' },
];
const live = () => screen.getByRole('status');

describe('Select: buttons inside the field', () => {
  it('Enter on a tag × removes that tag only, does not open the list, focus goes to the input', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} defaultValue={['alfa', 'beta']} onChange={onChange} aria-label="Vendor" />);
    const x = screen.getByRole('button', { name: 'Remove PT Alfa Komputer' });
    x.focus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(['beta'], [VENDORS[1]]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('Backspace on a tag × does not remove the last tag', () => {
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} defaultValue={['alfa', 'beta']} onChange={onChange} aria-label="Vendor" />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Remove PT Alfa Komputer' }), { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('the clear button is not inside the combobox; Enter clears without opening, focus back on the combobox', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} defaultValue="alfa" allowClear onChange={onChange} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox', { name: 'Vendor' });
    const clear = screen.getByRole('button', { name: 'Clear selection' });
    expect(combo.contains(clear)).toBe(false);
    clear.focus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(undefined, undefined);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(combo).toHaveFocus();
    expect(live()).toHaveTextContent('Selection cleared');
  });

  it('Ctrl+Z puts back what clear removed', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select options={VENDORS} defaultValue="beta" allowClear onChange={onChange} aria-label="Vendor" />);
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    await user.keyboard('{Control>}z{/Control}');
    expect(onChange).toHaveBeenLastCalledWith('beta', VENDORS[1]);
    expect(screen.getByRole('combobox')).toHaveTextContent('CV Juliet Sentosa');
    expect(live()).toHaveTextContent('Selection restored');
  });

  it('Backspace removal is announced and Ctrl+Z restores it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select mode="multiple" options={VENDORS} defaultValue={['alfa', 'beta']} onChange={onChange} aria-label="Vendor" />);
    screen.getByRole('combobox').focus();
    await user.keyboard('{Escape}{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['alfa'], [VENDORS[0]]);
    expect(live()).toHaveTextContent('CV Juliet Sentosa removed');
    await user.keyboard('{Control>}z{/Control}');
    expect(onChange).toHaveBeenLastCalledWith(['alfa', 'beta'], [VENDORS[0], VENDORS[1]]);
  });
});

describe('Select: search mode', () => {
  it('a chosen value is read with the input (aria-describedby on the label)', () => {
    render(<Select showSearch options={VENDORS} defaultValue="beta" aria-label="Vendor" aria-describedby="hint" />);
    const input = screen.getByRole('combobox', { name: 'Vendor' });
    expect(input).toHaveAccessibleDescription(/CV Juliet Sentosa/);
    expect(input.getAttribute('aria-describedby').split(' ')).toContain('hint');
  });

  it('onSearch gets the text, onOpenChange the state; results are announced', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onOpenChange = vi.fn();
    render(<Select showSearch options={VENDORS} onSearch={onSearch} onOpenChange={onOpenChange} aria-label="Vendor" />);
    await user.type(screen.getByRole('combobox'), 'pt');
    expect(onSearch).toHaveBeenLastCalledWith('pt');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(live()).toHaveTextContent('2 results');
    await user.type(screen.getByRole('combobox'), 'zz');
    expect(live()).toHaveTextContent('Nothing matches "ptzz"');
    expect(screen.getByRole('listbox')).toHaveTextContent('Nothing matches "ptzz"');
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('after choosing from filtered results the highlight stays on that option', async () => {
    const user = userEvent.setup();
    render(<Select mode="multiple" options={VENDORS} aria-label="Vendor" />);
    const input = screen.getByRole('combobox');
    await user.type(input, 'delta');
    await user.keyboard('{Enter}');
    const active = input.getAttribute('aria-activedescendant');
    expect(document.getElementById(active)).toHaveTextContent('UD Delta Jaya');
    expect(live()).toHaveTextContent('UD Delta Jaya added');
  });
});

describe('Select: loading and load error', () => {
  it('loading shows a read-out row and aria-busy', async () => {
    const user = userEvent.setup();
    render(<Select showSearch loading options={[]} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelector('[data-slot="select-loading"]')).toHaveTextContent('Loading…');
    expect(document.querySelector('[data-slot="select-empty"]')).toBeNull();
    expect(live()).toHaveTextContent('Loading…');
  });

  it('loadError shows the message and Try again; the search text stays; Enter retries', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<Select showSearch loadError onRetry={onRetry} options={[]} aria-label="Vendor" />);
    const input = screen.getByRole('combobox');
    await user.type(input, 'alf');
    expect(document.querySelector('[data-slot="select-error"]')).toHaveTextContent('Could not load the options.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('alf');
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(2);
    expect(live()).toHaveTextContent('Could not load the options.');
  });
});

describe('Select: list structure and keys', () => {
  it('aria-controls only while open', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    expect(combo).not.toHaveAttribute('aria-controls');
    await user.click(combo);
    expect(combo).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
  });

  it('groups are role="group" named by their title', async () => {
    const user = userEvent.setup();
    const groups = [
      { label: 'Lokal', options: VENDORS.slice(0, 2) },
      { label: 'Impor', options: [VENDORS[3]] },
    ];
    render(<Select options={groups} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    const g = screen.getAllByRole('group');
    expect(g.map((x) => x.getAttribute('aria-labelledby') && document.getElementById(x.getAttribute('aria-labelledby')).textContent)).toEqual(['Lokal', 'Impor']);
    expect(within(g[0]).getAllByRole('option')).toHaveLength(2);
    expect(screen.getByRole('group', { name: 'Impor' })).toBeInTheDocument();
  });

  it('Home / End and type-ahead without search', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await user.keyboard('{End}');
    const at = () => document.getElementById(combo.getAttribute('aria-activedescendant'))?.textContent;
    expect(at()).toBe('UD Delta Jaya');
    await user.keyboard('{Home}');
    expect(at()).toBe('PT Alfa Komputer');
    await user.keyboard('c');
    expect(at()).toBe('CV Juliet Sentosa');
  });

  it('typing a letter on a closed select opens it at the match', async () => {
    const user = userEvent.setup();
    render(<Select options={VENDORS} aria-label="Vendor" />);
    const combo = screen.getByRole('combobox');
    combo.focus();
    await user.keyboard('u');
    expect(combo).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(combo.getAttribute('aria-activedescendant'))).toHaveTextContent('UD Delta Jaya');
  });

  it('maxTagCount shows "+n" that names the rest', () => {
    const { container } = render(<Select mode="multiple" maxTagCount={1} options={VENDORS} defaultValue={['alfa', 'beta', 'delta']} aria-label="Vendor" />);
    expect(container.querySelectorAll('[data-slot="select-tag"]')).toHaveLength(1);
    const more = container.querySelector('[data-slot="select-more"]');
    expect(more).toHaveTextContent('+2');
    expect(more).toHaveTextContent('2 more: CV Juliet Sentosa, UD Delta Jaya');
  });

  it('a disabled select closes its open list', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Select options={VENDORS} aria-label="Vendor" />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    rerender(<Select options={VENDORS} aria-label="Vendor" disabled />);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  });
});

describe('Select inside Form.Item: aria links', () => {
  it('the search input gets the item error id and aria-required', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Form.Item name="vendor" label="Vendor" rules={[{ required: true, message: 'Pilih vendor' }]}>
          <Select showSearch options={VENDORS} />
        </Form.Item>
        <button type="submit">Kirim</button>
      </Form>
    );
    const input = screen.getByRole('combobox', { name: 'Vendor' });
    expect(input).toHaveAttribute('aria-required', 'true');
    await user.click(screen.getByRole('button', { name: 'Kirim' }));
    await waitFor(() => expect(input).toHaveAccessibleDescription(/Pilih vendor/));
  });

  it('own aria-describedby reaches the combobox without search too', () => {
    render(
      <>
        <span id="err">Wajib</span>
        <Select options={VENDORS} aria-label="Satuan" aria-describedby="err" aria-required />
      </>
    );
    const combo = screen.getByRole('combobox', { name: 'Satuan' });
    expect(combo).toHaveAttribute('aria-describedby', 'err');
    expect(combo).toHaveAttribute('aria-required', 'true');
  });
});
