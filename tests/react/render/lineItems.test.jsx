import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import LineItems from '@/components/LineItems/LineItems.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const lines = [
  { key: 'a', item: 'Helm', qty: 2, unit: 'Pcs', price: 1000 },
  { key: 'b', item: 'Sarung tangan', qty: 3, unit: 'Pair', price: 500 },
  { key: 'c', item: '', qty: 1, unit: 'Pcs', price: 200 },
];

describe('LineItems accessible names', () => {
  it('names each field and remove button with the row and the item', () => {
    render(<LineItems defaultValue={lines} units={['Pcs', 'Pair']} />);
    expect(screen.getByRole('spinbutton', { name: 'Qty, row 2: Sarung tangan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove row 2: Sarung tangan' })).toBeInTheDocument();
    // no item name: the row number alone
    expect(screen.getByRole('button', { name: 'Remove row 3' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Item, row 1' })).toHaveValue('Helm');
  });

  it('Indonesian texts: Kuantitas and Hapus baris', () => {
    render(
      <ConfigProvider locale={idID}>
        <LineItems defaultValue={lines} />
      </ConfigProvider>
    );
    expect(screen.getByRole('spinbutton', { name: 'Kuantitas, baris 2: Sarung tangan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hapus baris 2: Sarung tangan' })).toBeInTheDocument();
  });

  it('extra column: ariaLabel names the field when the title is not text', () => {
    render(<LineItems defaultValue={lines.slice(0, 1)} columns={[{ dataIndex: 'note', title: <b>Catatan</b>, ariaLabel: 'Catatan' }]} />);
    expect(screen.getByRole('textbox', { name: 'Catatan, row 1: Helm' })).toBeInTheDocument();
  });

  it('stacked: the visible labels belong to their fields', () => {
    render(<LineItems layout="stacked" defaultValue={lines.slice(0, 1)} />);
    const qty = screen.getByRole('spinbutton');
    const label = screen.getByText('Qty', { selector: 'label' });
    expect(label).toHaveAttribute('for', qty.id);
  });
});

describe('LineItems focus, announcements and undo', () => {
  it('after add, focus is in the new item field and the new row is announced', async () => {
    const user = userEvent.setup();
    render(<LineItems defaultValue={lines} />);
    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getByRole('textbox', { name: 'Item, row 4' })).toHaveFocus();
    expect(screen.getByText('Row 4 added')).toBeInTheDocument();
  });

  it('after remove, focus goes to the remove button now in that place; empty: to add', async () => {
    const user = userEvent.setup();
    render(<LineItems defaultValue={lines} undoable={false} />);
    await user.click(screen.getByRole('button', { name: 'Remove row 2: Sarung tangan' }));
    expect(screen.getByRole('button', { name: 'Remove row 2' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Remove row 2' }));
    expect(screen.getByRole('button', { name: 'Remove row 1: Helm' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Remove row 1: Helm' }));
    expect(screen.getByRole('button', { name: 'Add item' })).toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('undo puts the line back in its place with its values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems defaultValue={lines} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Remove row 2: Sarung tangan' }));
    const notice = document.querySelector('[data-slot="line-items-notice"]');
    expect(notice).toHaveAttribute('role', 'status');
    expect(notice).toHaveTextContent('Row 2 removed');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onChange.mock.calls.at(-1)[0].map((l) => l.key)).toEqual(['a', 'b', 'c']);
    expect(onChange.mock.calls.at(-1)[0][1]).toMatchObject({ item: 'Sarung tangan', qty: 3, price: 500 });
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Item, row 2' })).toHaveFocus();
  });

  it('the notice stays until closed; closing keeps focus in the component', async () => {
    const user = userEvent.setup();
    render(<LineItems defaultValue={lines} />);
    await user.click(screen.getByRole('button', { name: 'Remove row 1: Helm' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Row 1 removed')).toBeNull();
    expect(screen.getByRole('button', { name: 'Add item' })).toHaveFocus();
  });

  it('onRemove returning false keeps the line', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems defaultValue={lines} onChange={onChange} onRemove={() => false} />);
    await user.click(screen.getByRole('button', { name: 'Remove row 1: Helm' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('controlled: a remove the parent refuses does not move focus later', async () => {
    const user = userEvent.setup();
    function Refuse() {
      const [v, setV] = useState(lines);
      return <LineItems value={v} onChange={(n) => n.length >= 3 && setV(n)} />;
    }
    render(<Refuse />);
    await user.click(screen.getByRole('button', { name: 'Remove row 1: Helm' }));
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull(); // line still there: nothing to undo
    const qty = screen.getByRole('spinbutton', { name: 'Qty, row 3' });
    await user.click(qty);
    await user.type(qty, '5');
    expect(qty).toHaveFocus();
  });

  it('reads the new total out once typing pauses', async () => {
    vi.useFakeTimers();
    try {
      render(<LineItems defaultValue={lines.slice(0, 1)} currency="" />);
      const qty = screen.getByRole('spinbutton', { name: 'Qty, row 1: Helm' });
      const { fireEvent } = await import('@testing-library/react');
      fireEvent.change(qty, { target: { value: '5' } });
      expect(screen.queryByText('Total 5.000')).toBeNull();
      act(() => vi.advanceTimersByTime(1100));
      expect(screen.getByText('Total 5.000')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('LineItems errors and checks', () => {
  it('shows an error in its cell with aria-invalid and aria-describedby (table and stacked)', () => {
    for (const layout of ['table', 'stacked']) {
      const { unmount } = render(<LineItems layout={layout} defaultValue={lines} errors={{ b: { qty: 'Isi qty lebih dari 0' } }} />);
      const qty = screen.getByRole('spinbutton', { name: 'Qty, row 2: Sarung tangan' });
      expect(qty).toHaveAttribute('aria-invalid', 'true');
      const msg = document.getElementById(qty.getAttribute('aria-describedby'));
      expect(msg).toHaveTextContent('Isi qty lebih dari 0');
      // one error: no list above
      expect(screen.queryByText(/problems in the lines/)).toBeNull();
      unmount();
    }
  });

  it('more than one error: a list above links each one to its field', async () => {
    const user = userEvent.setup();
    render(<LineItems defaultValue={lines} errors={{ a: { item: 'Pilih barang' }, c: { price: 'Isi harga' } }} />);
    expect(screen.getByText('2 problems in the lines:')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Row 3, Unit price' });
    await user.click(link);
    expect(screen.getByRole('textbox', { name: 'Unit price, row 3' })).toHaveFocus();
  });

  it('built-in checks: qty 0 and a negative price are flagged; validate={false} turns them off', () => {
    const bad = [{ key: 'x', item: 'A', qty: 0, price: -5 }];
    const { unmount } = render(<LineItems defaultValue={bad} />);
    expect(screen.getByText('Enter a quantity above 0')).toBeInTheDocument();
    expect(screen.getByText('The price cannot be below 0')).toBeInTheDocument();
    unmount();
    render(<LineItems defaultValue={bad} validate={false} />);
    expect(screen.queryByText('Enter a quantity above 0')).toBeNull();
  });

  it('a new empty line shows no error', () => {
    render(<LineItems />);
    expect(screen.queryByRole('spinbutton', { name: /row 1/ })).not.toHaveAttribute('aria-invalid');
  });
});

describe('LineItems read-only and texts', () => {
  it('readOnly shows the option labels, not the values', () => {
    render(
      <LineItems
        readOnly
        value={[{ key: 1, item: 'SKU-1', unit: 'pcs', qty: 1, price: 10 }]}
        itemOptions={[{ value: 'SKU-1', label: 'Kertas A4' }]}
        units={[{ value: 'pcs', label: 'Lembar' }]}
      />
    );
    expect(screen.getByText('Kertas A4')).toBeInTheDocument();
    expect(screen.getByText('Lembar')).toBeInTheDocument();
    expect(screen.queryByText('SKU-1')).toBeNull();
  });

  it('the discount uses a real minus sign', () => {
    const { container } = render(<LineItems value={[{ key: 1, item: 'A', qty: 1, price: 1000 }]} discount={100} currency="Rp" />);
    expect(container.textContent).toContain('\u2212Rp 100');
    expect(container.textContent).not.toContain('- Rp');
  });

  it('empty list explains how to start (not in readOnly)', () => {
    const { unmount } = render(<LineItems defaultValue={[]} />);
    expect(screen.getByText('No items yet. Add the first item with the button below.')).toBeInTheDocument();
    unmount();
    render(<LineItems defaultValue={[]} readOnly />);
    expect(screen.queryByText(/Add the first item/)).toBeNull();
  });
});

describe('LineItems table name', () => {
  it('names the table by itself, in the language of the page', () => {
    const { unmount } = render(<LineItems defaultValue={lines} layout="table" />);
    expect(screen.getByRole('table', { name: 'Line items' })).toBeInTheDocument();
    unmount();
    render(
      <ConfigProvider locale={idID}>
        <LineItems defaultValue={lines} layout="table" />
      </ConfigProvider>
    );
    expect(screen.getByRole('table', { name: 'Daftar barang' })).toBeInTheDocument();
  });

  it('aria-label and aria-labelledby name the table, not the box around it', () => {
    const { container, rerender } = render(<LineItems defaultValue={lines} layout="table" aria-label="Barang yang diminta" />);
    expect(screen.getByRole('table', { name: 'Barang yang diminta' })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="line-items"]')).not.toHaveAttribute('aria-label');
    rerender(
      <>
        <h2 id="lines-title">Barang</h2>
        <LineItems defaultValue={lines} layout="table" aria-labelledby="lines-title" />
      </>
    );
    expect(screen.getByRole('table', { name: 'Barang' })).toBeInTheDocument();
  });
});
