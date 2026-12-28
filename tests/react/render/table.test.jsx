import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Table from '@/components/Table/Table.tsx';
import LineItems from '@/components/LineItems/LineItems.tsx';

const ORDERS = [
  { key: 'po1', no: 'PO-001', vendor: 'PT Alfa Komputer', amount: 3000 },
  { key: 'po2', no: 'PO-002', vendor: 'CV Juliet Sentosa', amount: 1000 },
  { key: 'po3', no: 'PO-003', vendor: 'UD Delta Jaya', amount: 2000 },
];
const COLUMNS = [
  { title: 'Nomor', dataIndex: 'no' },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Nilai', dataIndex: 'amount', sorter: (a, b) => a.amount - b.amount },
];

/** Text of the first data cell of every body row (rows with a data cell only). */
const firstColumn = (col = 0) =>
  within(screen.getAllByRole('rowgroup')[1])
    .getAllByRole('row')
    .map((r) => within(r).getAllByRole('cell')[col]?.textContent);

describe('Table', () => {
  it('renders the header and one row per record', () => {
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} />);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nomor', 'Vendor', 'Nilai']);
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
  });

  it('shows the empty text without data', () => {
    render(<Table columns={COLUMNS} dataSource={[]} locale={{ emptyText: 'Belum ada PO' }} />);
    expect(screen.getByText('Belum ada PO')).toBeInTheDocument();
  });

  it('loading without data shows placeholder rows (no "No data", no spinner) and a status for screen readers', () => {
    const { container } = render(<Table columns={COLUMNS} dataSource={[]} loading />);
    expect(screen.queryByText('No data')).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="table-skeleton"]')).toHaveLength(5);
    expect(screen.getByRole('status')).toHaveTextContent('Loading data');
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('[data-slot="table-loading"]')).toBeNull();
  });

  it('loading with data keeps the rows under the spinner', () => {
    const { container } = render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} loading />);
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
    expect(container.querySelector('[data-slot="table-loading"]')).not.toBeNull();
  });

  it('error shows the reason and a Reload button calling onRetry; without onRetry there is no button', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<Table columns={COLUMNS} dataSource={ORDERS} error="Server tidak menjawab" onRetry={onRetry} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('The data could not be loaded');
    expect(alert).toHaveTextContent('Server tidak menjawab');
    expect(screen.queryByText('PO-001')).not.toBeInTheDocument();
    await user.click(within(alert).getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<Table columns={COLUMNS} dataSource={ORDERS} error />);
    expect(within(screen.getByRole('alert')).queryByRole('button')).toBeNull();
  });

  it('filters that hide every row show "no match" with Clear filters, not the empty text', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} filterRow onChange={onChange} locale={{ noResults: 'Tidak ada yang cocok' }} />);
    await user.type(screen.getByRole('textbox', { name: 'Vendor' }), 'zzz');
    expect(screen.getByText('Tidak ada yang cocok')).toBeInTheDocument();
    expect(screen.queryByText('No data')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
    expect(screen.getByRole('textbox', { name: 'Vendor' })).toHaveValue('');
    expect(onChange.mock.calls.at(-1)[1]).toEqual({});
  });

  it('an empty data source with a filter set still says "No data"', () => {
    const columns = [{ ...COLUMNS[0], filters: [{ text: 'X', value: 'x' }], defaultFilteredValue: ['x'] }];
    render(<Table columns={columns} dataSource={[]} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('sorter header cycles ascend -> descend -> off, with aria-sort and onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} onChange={onChange} />);
    const button = screen.getByRole('button', { name: 'Nilai' });
    const header = button.closest('th');

    await user.click(button);
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(firstColumn()).toEqual(['PO-002', 'PO-003', 'PO-001']);
    expect(onChange.mock.calls.at(-1)[2]).toMatchObject({ order: 'ascend', field: 'amount' });

    await user.click(button);
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(firstColumn()).toEqual(['PO-001', 'PO-003', 'PO-002']);

    await user.click(button);
    expect(header).not.toHaveAttribute('aria-sort');
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
  });

  it('row checkboxes select rows; the header box selects all on the page', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} rowSelection={{ onChange }} />);
    const rowBoxes = screen.getAllByRole('checkbox', { name: /^Select PO-/ });
    const all = screen.getByRole('checkbox', { name: 'Select all rows on this page' });

    await user.click(rowBoxes[1]);
    expect(onChange).toHaveBeenLastCalledWith(['po2'], [ORDERS[1]]);
    expect(rowBoxes[1].closest('tr')).toHaveAttribute('aria-selected', 'true');
    expect(all.indeterminate).toBe(true);

    await user.click(all);
    expect(onChange).toHaveBeenLastCalledWith(['po2', 'po1', 'po3'], ORDERS);
    expect(all).toBeChecked();

    await user.click(all);
    expect(onChange).toHaveBeenLastCalledWith([], []);
  });

  it('getCheckboxProps disables a row; select-all skips it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Table
        columns={COLUMNS}
        dataSource={ORDERS}
        pagination={false}
        rowSelection={{ onChange, getCheckboxProps: (r) => ({ disabled: r.key === 'po1' }) }}
      />
    );
    expect(screen.getByRole('checkbox', { name: 'Select PO-001' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
    expect(onChange).toHaveBeenLastCalledWith(['po2', 'po3'], [ORDERS[1], ORDERS[2]]);
  });

  it('radio selection keeps one row', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} rowSelection={{ type: 'radio', onChange }} />);
    const radios = screen.getAllByRole('radio');
    await user.click(radios[0]);
    await user.click(radios[2]);
    expect(onChange).toHaveBeenLastCalledWith(['po3'], [ORDERS[2]]);
  });

  it('paginates: page buttons, next / previous, aria-current', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `r${i}`, no: `PO-${String(i + 1).padStart(3, '0')}`, vendor: 'PT Alfa Komputer', amount: i }));
    render(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5 }} />);
    expect(firstColumn()).toHaveLength(5);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '3' }));
    expect(firstColumn()).toEqual(['PO-011', 'PO-012']);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(firstColumn()[0]).toBe('PO-006');
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('a selected row stays selected on another page', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 6 }, (_, i) => ({ key: `r${i}`, no: `PO-${i}`, vendor: 'x', amount: i }));
    render(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 3 }} rowSelection={{}} />);
    await user.click(screen.getAllByRole('checkbox', { name: /^Select PO-/ })[0]);
    await user.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getAllByRole('checkbox', { name: /^Select PO-/ }).some((c) => c.checked)).toBe(false);
    await user.click(screen.getByRole('button', { name: '1' }));
    expect(screen.getAllByRole('checkbox', { name: /^Select PO-/ })[0]).toBeChecked();
  });

  it('filter row: typing in a text cell filters (contains, case-insensitive) and goes back to page 1', async () => {
    const user = userEvent.setup();
    const many = [...ORDERS, ...Array.from({ length: 10 }, (_, i) => ({ key: `x${i}`, no: `PO-1${i}`, vendor: 'PT November Niaga', amount: i }))];
    render(<Table columns={COLUMNS} dataSource={many} filterRow pagination={{ pageSize: 5 }} />);
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.type(screen.getByRole('textbox', { name: 'Vendor' }), 'juliet');
    expect(firstColumn()).toEqual(['PO-002']);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
  });

  it('onRow click handler receives the record', async () => {
    const user = userEvent.setup();
    const clicked = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} onRow={(r) => ({ onClick: () => clicked(r.no) })} />);
    await user.click(screen.getByText('CV Juliet Sentosa'));
    expect(clicked).toHaveBeenCalledWith('PO-002');
  });

  it('expandable rows toggle their detail row', async () => {
    const user = userEvent.setup();
    render(
      <Table columns={COLUMNS} dataSource={ORDERS} pagination={false} expandable={{ expandedRowRender: (r) => <p>Detail {r.no}</p> }} />
    );
    expect(screen.queryByText('Detail PO-001')).toBeNull();
    await user.click(screen.getAllByRole('button', { name: 'Expand row' })[0]);
    expect(screen.getByText('Detail PO-001')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Collapse row' }));
    expect(screen.queryByText('Detail PO-001')).toBeNull();
  });
});

const VENDOR_FILTER = [{ text: 'PT Alfa Komputer', value: 'PT Alfa Komputer' }, { text: 'CV Juliet Sentosa', value: 'CV Juliet Sentosa' }];

describe('Table (review fixes)', () => {
  it('shows "1–N of total" next to the pager by default; showTotal false hides it, a function replaces it', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `r${i}`, no: `PO-${i}`, vendor: 'x', amount: i }));
    const { rerender } = render(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5 }} />);
    expect(screen.getByText('1–5 of 12')).toBeInTheDocument();
    rerender(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5, showTotal: false }} />);
    expect(screen.queryByText('1–5 of 12')).toBeNull();
    rerender(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5, showTotal: (t) => `Total ${t}` }} />);
    expect(screen.getByText('Total 12')).toBeInTheDocument();
    rerender(<Table columns={COLUMNS} dataSource={many} pagination={{ pageSize: 5 }} locale={{ rangeTotal: (a, b, t) => `${a}-${b} dari ${t}` }} />);
    expect(screen.getByText('1-5 dari 12')).toBeInTheDocument();
  });

  it('active filters show as removable tags with a count and "Clear all filters"; the filter button names its column', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const columns = [COLUMNS[0], { ...COLUMNS[1], filters: VENDOR_FILTER, defaultFilteredValue: ['PT Alfa Komputer'] }, COLUMNS[2]];
    render(<Table columns={columns} dataSource={ORDERS} pagination={false} onChange={onChange} />);
    expect(firstColumn()).toEqual(['PO-001']);
    expect(screen.getByText('1 filter active')).toBeInTheDocument();
    const filterButton = screen.getByRole('button', { name: 'Filter Vendor (1 active)' });
    await user.click(screen.getByRole('button', { name: 'Remove filter Vendor: PT Alfa Komputer' }));
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
    expect(onChange.mock.calls.at(-1)[1]).toEqual({ vendor: [] });
    expect(screen.queryByText('1 filter active')).toBeNull();
    // the focus goes to the column's filter button, not lost
    expect(screen.getByRole('button', { name: 'Filter Vendor' })).toHaveFocus();
    expect(filterButton.isConnected).toBe(true);
  });

  it('"Clear all filters" clears menu and filter-row filters; the result count is announced', async () => {
    const user = userEvent.setup();
    const columns = [COLUMNS[0], { ...COLUMNS[1], filters: VENDOR_FILTER }, COLUMNS[2]];
    render(<Table columns={columns} dataSource={ORDERS} pagination={false} filterRow />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('');
    await user.type(screen.getByRole('textbox', { name: 'Nomor' }), '00');
    expect(status).toHaveTextContent('3 results');
    await user.type(screen.getByRole('textbox', { name: 'Nomor' }), '2');
    expect(status).toHaveTextContent('1 result');
    expect(screen.getByText('Nomor: Contains 002')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(firstColumn()).toEqual(['PO-001', 'PO-002', 'PO-003']);
    expect(screen.getByRole('textbox', { name: 'Nomor' })).toHaveValue('');
    expect(status).toHaveTextContent('3 results');
    expect(screen.getByRole('button', { name: 'Filter Vendor' })).toHaveFocus();
  });

  it('filterTags={false} leaves the tags out; the filter menu button says "Apply"', async () => {
    const user = userEvent.setup();
    const columns = [COLUMNS[0], { ...COLUMNS[1], filters: VENDOR_FILTER }];
    render(<Table columns={columns} dataSource={ORDERS} pagination={false} filterTags={false} />);
    await user.click(screen.getByRole('button', { name: 'Filter Vendor' }));
    await user.click(screen.getByRole('checkbox', { name: 'CV Juliet Sentosa' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(firstColumn()).toEqual(['PO-002']);
    expect(screen.queryByText('1 filter active')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter Vendor (1 active)' })).toBeInTheDocument();
  });

  it('row checkboxes are named after the row (getRowLabel); a disabled one gives its reason', () => {
    render(
      <Table
        columns={COLUMNS}
        dataSource={ORDERS}
        pagination={false}
        rowSelection={{ getRowLabel: (r) => r.vendor, getCheckboxProps: (r) => ({ disabled: r.key === 'po1', disabledReason: 'Sudah dibayar' }) }}
      />
    );
    const box = screen.getByRole('checkbox', { name: 'Select PT Alfa Komputer' });
    expect(box).toBeDisabled();
    expect(box).toHaveAttribute('title', 'Sudah dibayar');
    expect(box.closest('td')).toHaveAttribute('title', 'Sudah dibayar');
    expect(screen.getByRole('checkbox', { name: 'Select CV Juliet Sentosa' })).not.toHaveAttribute('title');
  });

  it('the sort button says what the next click does', async () => {
    const user = userEvent.setup();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} />);
    const button = screen.getByRole('button', { name: 'Nilai' });
    expect(button).toHaveAttribute('title', 'Click to sort ascending');
    await user.click(button);
    expect(button).toHaveAttribute('title', 'Click to sort descending');
    await user.click(button);
    expect(button).toHaveAttribute('title', 'Click to cancel sorting');
  });

  it('hiddenColumns / defaultHiddenColumns and columnWidths can be given back (saved per user)', async () => {
    const user = userEvent.setup();
    const onWidths = vi.fn();
    const { rerender, container } = render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} defaultHiddenColumns={['vendor']} />);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nomor', 'Nilai']);
    rerender(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} hiddenColumns={['no']} resizable columnWidths={{ amount: 220 }} onColumnWidthsChange={onWidths} />);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Vendor', 'Nilai']);
    expect(container.querySelectorAll('col')[1].style.width).toBe('220px');
    const handle = screen.getByRole('separator', { name: 'Resize column Nilai' });
    handle.focus();
    await user.keyboard('{ArrowRight}');
    expect(onWidths).toHaveBeenLastCalledWith({ amount: 48 });
    // controlled: stays at the given width until the app passes the new one
    expect(container.querySelectorAll('col')[1].style.width).toBe('220px');
  });

  it('column.responsive leaves a column out of narrow screens, but it still filters', () => {
    // a 600 px wide window (the screen store reads the queries once, on first use)
    const real = window.matchMedia;
    window.matchMedia = (query) => ({ matches: Number(/min-width: (\d+)px/.exec(query)?.[1] ?? 0) <= 600, media: query, addEventListener() {}, removeEventListener() {} });
    const columns = [COLUMNS[0], { ...COLUMNS[1], responsive: ['md'], filters: VENDOR_FILTER, defaultFilteredValue: ['CV Juliet Sentosa'] }, COLUMNS[2]];
    render(<Table columns={columns} dataSource={ORDERS} pagination={false} />);
    window.matchMedia = real;
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nomor', 'Nilai']);
    expect(firstColumn()).toEqual(['PO-002']);
  });

  it('clickable rows: one is in the Tab order, arrows move, Enter clicks', async () => {
    const user = userEvent.setup();
    const clicked = vi.fn();
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} onRow={(r) => ({ onClick: () => clicked(r.no) })} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    rows[0].focus();
    await user.keyboard('{ArrowDown}');
    expect(rows[1]).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(clicked).toHaveBeenLastCalledWith('PO-002');
    await user.keyboard('{End}');
    expect(rows[2]).toHaveFocus();
    expect(rows.map((r) => r.tabIndex)).toEqual([-1, -1, 0]);
    await user.keyboard(' ');
    expect(clicked).toHaveBeenLastCalledWith('PO-003');
  });

  it('rows without onClick are not focusable', () => {
    render(<Table columns={COLUMNS} dataSource={ORDERS} pagination={false} />);
    expect(screen.getAllByRole('row').slice(1).every((r) => !r.hasAttribute('tabindex'))).toBe(true);
  });
});

const money = (text) => Number(text.replace(/[^\d]/g, ''));
const totalRow = (label) => screen.getByText(label, { selector: 'td' }).closest('tr');

describe('LineItems', () => {
  const lines = [
    { key: 'a', item: 'Kertas A4', qty: 10, price: 50000 },
    { key: 'b', item: 'Tinta printer', qty: 2, price: 125000 },
  ];

  it('shows amounts per line and subtotal / tax / total', () => {
    render(<LineItems defaultValue={lines} taxRate={0.11} />);
    expect(money(within(totalRow('Subtotal')).getAllByRole('cell')[1].textContent)).toBe(750000);
    expect(money(within(totalRow('Tax 11%')).getAllByRole('cell')[1].textContent)).toBe(82500);
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(832500);
  });

  it('add item appends a line with qty 1; remove deletes one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems defaultValue={lines} onChange={onChange} />);
    expect(screen.getAllByRole('textbox', { name: /^Item, row/ })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(screen.getAllByRole('textbox', { name: /^Item, row/ })).toHaveLength(3);
    expect(onChange.mock.calls.at(-1)[0]).toHaveLength(3);
    expect(onChange.mock.calls.at(-1)[0][2]).toMatchObject({ qty: 1 });

    await user.click(screen.getAllByRole('button', { name: /^Remove row/ })[0]);
    const rows = onChange.mock.calls.at(-1)[0];
    expect(rows.map((r) => r.item)).toEqual(['Tinta printer', undefined]);
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(250000);
  });

  it('editing quantity updates the totals and onTotalsChange', async () => {
    const user = userEvent.setup();
    const onTotalsChange = vi.fn();
    render(<LineItems defaultValue={lines} onTotalsChange={onTotalsChange} />);
    const qty = screen.getAllByRole('spinbutton', { name: /^Qty, row/ })[1];
    await user.clear(qty);
    await user.type(qty, '4');
    expect(money(within(totalRow('Total')).getAllByRole('cell')[1].textContent)).toBe(1000000);
    expect(onTotalsChange).toHaveBeenLastCalledWith({ subtotal: 1000000, discount: 0, tax: 0, total: 1000000 });
  });

  it('typing the item name reports it in onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LineItems onChange={onChange} />);
    await user.type(screen.getByRole('textbox', { name: /^Item, row/ }), 'Map');
    expect(onChange.mock.calls.at(-1)[0][0]).toMatchObject({ item: 'Map' });
  });

  it('readOnly shows text only, without inputs or the add button', () => {
    render(<LineItems value={lines} readOnly />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add item' })).toBeNull();
    expect(screen.getByText('Kertas A4')).toBeInTheDocument();
  });
});
