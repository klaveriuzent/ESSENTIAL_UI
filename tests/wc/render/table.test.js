// <eui-table>: columns / data from JSON attributes and properties, sorting, filters (popup in <body>),
// selection, pagination, events, parts, slots and presets.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/table.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0)); // mutation observers
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const ORDERS = [
  { key: 'po1', no: 'PO-001', vendor: 'PT Alfa Jaya', item: 'Office chairs', amount: 3000 },
  { key: 'po2', no: 'PO-002', vendor: 'CV Beta Mandiri', item: 'Printer toner', amount: 1000 },
  { key: 'po3', no: 'PO-003', vendor: 'PT Alfa Jaya', item: 'Paper', amount: 2000 },
];
const COLUMNS = [
  { title: 'Number', dataIndex: 'no' },
  { title: 'Vendor', dataIndex: 'vendor', filters: [{ text: 'PT Alfa Jaya', value: 'PT Alfa Jaya' }, { text: 'CV Beta Mandiri', value: 'CV Beta Mandiri' }] },
  { title: 'Amount', dataIndex: 'amount', align: 'right', sorter: true },
];
const json = (v) => JSON.stringify(v).replace(/'/g, '&#39;');
const tableHtml = (attrs = '') => `<eui-table columns='${json(COLUMNS)}' data-source='${json(ORDERS)}' ${attrs}></eui-table>`;
const column = (el, i = 0) => [...el.querySelectorAll('tbody tr')].map((tr) => tr.querySelectorAll('td')[i]?.textContent);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-table>', () => {
  it('renders header and rows from JSON attributes, with the parts and look of React', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    expect(el.querySelector('[data-slot="table"]').className).toContain('isolate');
    expect([...el.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Number', 'Vendor', 'Amount']);
    expect(column(el)).toEqual(['PO-001', 'PO-002', 'PO-003']);
    for (const s of ['container', 'scroll', 'table', 'thead', 'header-row', 'header-cell', 'tbody', 'row', 'cell', 'sorter', 'filter']) {
      expect(el.querySelector(`[data-slot="table-${s}"]`), s).not.toBeNull();
    }
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('px-4 py-3');
    expect(el.querySelectorAll('tbody td')[2].className).toContain('text-right');
    expect(el.querySelector('thead').className).toContain('sticky top-0');
    expect(el.querySelector('nav')).toBeNull();
  });

  it('mirrors the host class onto the root part; size, bordered, striped, variant', async () => {
    const el = await mount(tableHtml('class="mt-4" size="small" bordered striped variant="clean"'));
    expect(el.querySelector('[data-slot="table"]').className).toContain('mt-4');
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('px-2 py-1');
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('border-r');
    expect(el.querySelector('[data-slot="table-container"]').className).toContain('border border-line');
    expect(el.querySelector('thead').className).toContain('bg-surface');
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[1].className).toContain('[--row-ov:rgb(0_0_0/0.025)]');
    expect(rows[0].className).toContain('[--row-ov:transparent]');
  });

  it('properties win over attributes; column.render and rowKey as functions', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    el.columns = [
      { title: 'Item', dataIndex: 'item' },
      {
        title: 'Amount',
        dataIndex: 'amount',
        render: (v) => {
          const b = document.createElement('b');
          b.textContent = `Rp ${v}`;
          return b;
        },
      },
    ];
    el.dataSource = [ORDERS[0]];
    el.rowKey = (r) => r.no;
    await settle(el);
    expect(column(el)).toEqual(['Office chairs']);
    expect(el.querySelector('tbody td b').textContent).toBe('Rp 3000');
  });

  it('sorts on header click with aria-sort, cycles ascend / descend / none and fires change', async () => {
    const el = await mount(tableHtml('pagination="false"'));
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const sorter = () => el.querySelector('[data-slot="table-sorter"]');
    sorter().focus();
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['1000', '2000', '3000']);
    expect(el.querySelectorAll('th')[2].getAttribute('aria-sort')).toBe('ascending');
    expect(onChange.mock.calls[0][0].detail.sorter).toMatchObject({ columnKey: 'amount', field: 'amount', order: 'ascend' });
    expect(onChange.mock.calls[0][0].detail.pagination).toEqual({ current: 1, pageSize: 10 });
    expect(document.activeElement).toBe(sorter()); // focus stays on the rebuilt button
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['3000', '2000', '1000']);
    expect(el.querySelectorAll('th')[2].getAttribute('aria-sort')).toBe('descending');
    sorter().click();
    await settle(el);
    expect(column(el, 2)).toEqual(['3000', '1000', '2000']);
    expect(el.querySelectorAll('th')[2].hasAttribute('aria-sort')).toBe(false);
    expect(onChange.mock.calls[2][0].detail.sorter).toEqual({});
  });

  it('defaultSortOrder and a compare function as sorter', async () => {
    const el = document.createElement('eui-table');
    el.columns = [{ title: 'Item', dataIndex: 'item', sorter: (a, b) => a.item.length - b.item.length, defaultSortOrder: 'descend' }];
    el.dataSource = ORDERS;
    document.body.append(el);
    await settle(el);
    expect(column(el)).toEqual(['Office chairs', 'Printer toner', 'Paper']);
  });

  it('filter popup: in <body> with data-popup, keyboard, Apply filters and fires change, Esc and outside click close it', async () => {
    const el = await mount(tableHtml());
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    const button = () => el.querySelector('[data-slot="table-filter"]');
    expect(button().getAttribute('aria-label')).toBe('Filter Vendor');
    button().click();
    await settle(el);
    const panel = document.body.querySelector(':scope > [data-popup]');
    expect(panel).not.toBeNull();
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(panel.style.position).toBe('fixed');
    const boxes = panel.querySelectorAll('input[type=checkbox]');
    expect(boxes).toHaveLength(2);
    boxes[1].click(); // CV Beta Mandiri
    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Apply').click();
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).toBeNull();
    expect(column(el)).toEqual(['PO-002']);
    expect(onChange.mock.calls[0][0].detail.filters).toEqual({ vendor: ['CV Beta Mandiri'] });
    expect(button().className).toContain('text-primary');
    expect(button().getAttribute('aria-label')).toBe('Filter Vendor (1 active)');

    // Esc closes and gives the focus back
    button().click();
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(el);
    expect(document.body.querySelector('[data-popup]')).toBeNull();
    expect(document.activeElement).toBe(button());

    // outside click closes
    button().click();
    await settle(el);
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(document.body.querySelector('[data-popup]')).toBeNull();

    // removed with the element
    button().click();
    await settle(el);
    el.remove();
    expect(document.body.querySelector('[data-popup]')).toBeNull();
  });

  it('onFilter as a function and Reset in the popup', async () => {
    const el = document.createElement('eui-table');
    el.columns = [{ title: 'Amount', dataIndex: 'amount', filters: [{ text: 'Large', value: 'large' }], onFilter: (v, r) => (v === 'large' ? r.amount >= 2000 : true) }];
    el.dataSource = ORDERS;
    el.pagination = false;
    document.body.append(el);
    await settle(el);
    el.querySelector('[data-slot="table-filter"]').click();
    let panel = document.querySelector('[data-popup]');
    panel.querySelector('input').click();
    [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Apply').click();
    await settle(el);
    expect(column(el)).toEqual(['3000', '2000']);
    el.querySelector('[data-slot="table-filter"]').click();
    panel = document.querySelector('[data-popup]');
    const [reset, ok] = panel.querySelectorAll('div > button');
    expect(reset.disabled).toBe(false);
    reset.click();
    expect(reset.disabled).toBe(true);
    ok.click();
    await settle(el);
    expect(column(el)).toHaveLength(3);
  });

  it('row selection: checkboxes, select all with indeterminate, aria-selected, selection-change detail', async () => {
    const el = await mount(tableHtml(`row-selection='{}' pagination="false"`));
    const onSel = vi.fn();
    el.addEventListener('selection-change', onSel);
    const head = el.querySelector('thead input[type=checkbox]');
    expect(head.getAttribute('aria-label')).toBe('Select all rows on this page');
    expect(el.querySelector('thead th').getAttribute('data-slot')).toBe('table-selection');
    el.querySelectorAll('tbody input[type=checkbox]')[1].click();
    await settle(el);
    expect(onSel.mock.calls[0][0].detail).toEqual({ selectedRowKeys: ['po2'], selectedRows: [ORDERS[1]] });
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[1].getAttribute('aria-selected')).toBe('true');
    expect(rows[0].getAttribute('aria-selected')).toBe('false');
    expect(rows[1].className).toContain('color-mix');
    expect(el.querySelector('thead input').indeterminate).toBe(true);
    el.querySelector('thead input').click();
    await settle(el);
    expect(onSel.mock.calls[1][0].detail.selectedRowKeys).toEqual(['po2', 'po1', 'po3']);
    expect(el.querySelector('thead input').checked).toBe(true);
    expect(el.selectedRowKeys).toEqual(['po2', 'po1', 'po3']);
  });

  it('radio selection, getCheckboxProps and a controlled selectedRowKeys', async () => {
    const el = document.createElement('eui-table');
    el.columns = COLUMNS;
    el.dataSource = ORDERS;
    el.rowSelection = { type: 'radio', selectedRowKeys: ['po1'], getCheckboxProps: (r) => ({ disabled: r.key === 'po3' }) };
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('thead input')).toBeNull();
    const radios = el.querySelectorAll('tbody input[type=radio]');
    expect(radios[0].checked).toBe(true);
    expect(radios[2].disabled).toBe(true);
    const onSel = vi.fn();
    el.addEventListener('selection-change', onSel);
    radios[1].click();
    await settle(el);
    expect(onSel.mock.calls[0][0].detail.selectedRowKeys).toEqual(['po2']);
    // controlled: the app has not changed selectedRowKeys yet
    expect(el.querySelectorAll('tbody input[type=radio]')[0].checked).toBe(true);
  });

  it('row-click event with record and index; the selection box does not fire it', async () => {
    const el = await mount(tableHtml(`row-selection='{}'`));
    const onRow = vi.fn();
    el.addEventListener('row-click', onRow);
    el.querySelectorAll('tbody tr')[2].querySelectorAll('td')[1].click();
    expect(onRow).toHaveBeenCalledTimes(1);
    expect(onRow.mock.calls[0][0].detail).toMatchObject({ record: ORDERS[2], index: 2 });
    el.querySelector('tbody input').click();
    expect(onRow).toHaveBeenCalledTimes(1);
  });

  it('pagination: pages, aria-current, prev / next disabled, change event, JSON config', async () => {
    const many = Array.from({ length: 23 }, (_, i) => ({ key: `k${i}`, no: `PO-${i + 1}` }));
    const el = await mount(`<eui-table columns='[{"title":"No","dataIndex":"no"}]' data-source='${json(many)}' pagination='{"pageSize":10,"variant":"pills"}'></eui-table>`);
    const nav = el.querySelector('nav[data-slot="pagination"]');
    expect(nav.getAttribute('aria-label')).toBe('Pagination');
    expect(nav.className).toContain('py-3');
    expect(column(el)).toHaveLength(10);
    const current = nav.querySelector('[aria-current="page"]');
    expect(current.textContent).toBe('1');
    expect(current.className).toContain('bg-primary');
    expect(nav.querySelector('[data-slot="pagination-prev"]').disabled).toBe(true);
    expect(nav.querySelector('[data-slot="pagination-prev"]').getAttribute('aria-label')).toBe('Previous page');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    [...nav.querySelectorAll('[data-slot="pagination-item"]')].find((b) => b.textContent === '3').click();
    await settle(el);
    expect(column(el)).toEqual(['PO-21', 'PO-22', 'PO-23']);
    expect(onChange.mock.calls[0][0].detail.pagination).toEqual({ current: 3, pageSize: 10 });
    expect(el.querySelector('[data-slot="pagination-next"]').disabled).toBe(true);
    el.querySelector('[data-slot="pagination-prev"]').click();
    await settle(el);
    expect(column(el)[0]).toBe('PO-11');
  });

  it('pagination showTotal (function) and hideOnSinglePage', async () => {
    const el = document.createElement('eui-table');
    el.columns = COLUMNS;
    el.dataSource = ORDERS;
    el.pagination = { showTotal: (total, [from, to]) => `${from}-${to} of ${total}` };
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('[data-slot="pagination-total"]').textContent).toBe('1-3 of 3');
    el.pagination = { hideOnSinglePage: true };
    await settle(el);
    expect(el.querySelector('nav')).toBeNull();
  });

  it('empty state with the Table texts, locale prop and configure() locale', async () => {
    const el = await mount(`<eui-table columns='${json(COLUMNS)}'></eui-table>`);
    expect(el.querySelector('[data-slot="table-empty"]').textContent).toBe('No data');
    expect(el.querySelector('[data-slot="table-empty"]').getAttribute('colspan')).toBe('3');
    el.locale = { emptyText: 'Nothing yet' };
    await settle(el);
    expect(el.querySelector('[data-slot="table-empty"]').textContent).toBe('Nothing yet');
    configure({ locale: { Table: { emptyText: 'Belum ada data' } } });
    const other = await mount(`<eui-table columns='${json(COLUMNS)}'></eui-table>`);
    expect(other.querySelector('[data-slot="table-empty"]').textContent).toBe('Belum ada data');
    configure({ locale: { Table: { emptyText: 'No data' } } });
  });

  it('loading overlay with a status role', async () => {
    const el = await mount(tableHtml('loading'));
    const overlay = el.querySelector('[data-slot="table-loading"]');
    expect(overlay.className).toContain('absolute inset-0');
    expect(overlay.querySelector('[role="status"]').getAttribute('aria-label')).toBe('Loading');
    el.loading = false;
    await settle(el);
    expect(el.querySelector('[data-slot="table-loading"]')).toBeNull();
  });

  it('loading without rows: placeholder rows, a status for screen readers, no overlay and no "No data"', async () => {
    const el = await mount(`<eui-table columns='${json(COLUMNS)}' loading></eui-table>`);
    expect(el.querySelectorAll('[data-slot="table-skeleton"]')).toHaveLength(5);
    expect(el.querySelector('[data-slot="table-loading"]')).toBeNull();
    expect(el.querySelector('[data-slot="table-empty"]')).toBeNull();
    expect(el.querySelector('[role="status"]').textContent).toBe('Loading data');
    expect(el.querySelector('table').getAttribute('aria-busy')).toBe('true');
    el.dataSource = ORDERS;
    el.loading = false;
    await settle(el);
    expect(el.querySelector('[data-slot="table-skeleton"]')).toBeNull();
    expect(el.querySelector('table').hasAttribute('aria-busy')).toBe(false);
  });

  it('error: the reason, a Reload button firing retry; a bare attribute shows only the title', async () => {
    const el = await mount(tableHtml(`error="Server tidak menjawab"`));
    const alert = el.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('The data could not be loaded');
    expect(alert.textContent).toContain('Server tidak menjawab');
    expect(column(el)).not.toContain('PO-001');
    const onRetry = vi.fn();
    el.addEventListener('retry', onRetry);
    alert.querySelector('button').click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    const bare = await mount(tableHtml('error'));
    expect(bare.querySelector('[role="alert"]').textContent).toBe('The data could not be loadedReload');
    bare.error = false;
    await settle(bare);
    expect(column(bare)).toContain('PO-001');
  });

  it('filters that hide every row: "No rows match the filters" with Clear filters, which resets them and fires change', async () => {
    const cols = [COLUMNS[0], { ...COLUMNS[1], defaultFilteredValue: ['PT Nihil'] }, COLUMNS[2]];
    const el = await mount(`<eui-table columns='${json(cols)}' data-source='${json(ORDERS)}'></eui-table>`);
    const empty = el.querySelector('[data-slot="table-empty"]');
    expect(empty.textContent).toContain('No rows match the filters');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    empty.querySelector('button').click();
    await settle(el);
    expect(column(el)).toEqual(['PO-001', 'PO-002', 'PO-003']);
    expect(onChange.mock.calls.at(-1)[0].detail.filters).toEqual({});
  });

  it('title / footer slots and attributes; framework-style insertBefore with a slotted anchor', async () => {
    const el = await mount(tableHtml('title="Orders" footer="3 orders"'));
    expect(el.hasAttribute('title')).toBe(false);
    expect(el.querySelector('[data-slot="table-title"]').textContent).toBe('Orders');
    expect(el.querySelector('[data-slot="table-footer"]').textContent).toBe('3 orders');
    const el2 = await mount(`<eui-table columns='${json(COLUMNS)}'><span slot="title">Open orders<!--a--></span></eui-table>`);
    const title = el2.querySelector('[data-slot="table-title"]');
    expect(title.textContent).toBe('Open orders');
    const anchor = title.firstElementChild;
    const extra = document.createElement('em');
    extra.setAttribute('slot', 'title');
    extra.textContent = '!';
    el2.insertBefore(extra, anchor);
    await settle(el2);
    expect(title.firstElementChild).toBe(extra);
    el2.footer = (rows) => `${rows.length} rows`;
    await settle(el2);
    expect(el2.querySelector('[data-slot="table-footer"]').textContent).toBe('0 rows');
  });

  it('classNames / styles per part, column.className, rowClassName and onCell', async () => {
    const el = document.createElement('eui-table');
    el.setAttribute('class-names', '{"row":"rr","cell":"cc","header-cell":"hh"}');
    el.styles = { cell: { color: 'red' } };
    el.columns = [{ title: 'No', dataIndex: 'no', className: 'font-mono' }, { title: 'Item', dataIndex: 'item', onCell: (r) => (r.key === 'po1' ? { className: 'text-danger' } : undefined) }];
    el.dataSource = ORDERS;
    el.rowClassName = (r) => (r.amount > 2000 ? 'bg-warning/15' : '');
    document.body.append(el);
    await settle(el);
    const tr = el.querySelector('tbody tr');
    expect(tr.className).toContain('rr');
    expect(tr.className).toContain('bg-warning/15');
    const td = tr.querySelector('td');
    expect(td.className).toContain('cc');
    expect(td.className).toContain('font-mono');
    expect(td.style.color).toBe('red');
    expect(tr.querySelectorAll('td')[1].className).toContain('text-danger');
    expect(el.querySelector('th').className).toContain('hh');
  });

  it('fixed columns are sticky; scroll.y caps the height; aria-label goes to the table', async () => {
    const el = document.createElement('eui-table');
    el.setAttribute('aria-label', 'Purchase orders');
    el.columns = [{ title: 'No', dataIndex: 'no', fixed: 'left' }, { title: 'Item', dataIndex: 'item' }, { title: 'Amount', dataIndex: 'amount', fixed: 'right' }];
    el.dataSource = ORDERS;
    el.scrollConfig = { x: 900, y: 300 };
    document.body.append(el);
    await settle(el);
    const cells = el.querySelector('tbody tr').querySelectorAll('td');
    expect(cells[0].className).toContain('sticky');
    expect(cells[0].style.left).toBe('0px');
    expect(cells[2].style.right).toBe('0px');
    expect(cells[1].className).toContain('bg-[color:var(--row-ov)]');
    expect(el.querySelector('[data-slot="table-scroll"]').style.maxHeight).toBe('300px');
    expect(el.querySelector('table').style.minWidth).toBe('900px');
    expect(el.querySelector('table').getAttribute('aria-label')).toBe('Purchase orders');
  });

  it('presets from configure() and <eui-config-provider>', async () => {
    configure({ components: { Table: { size: 'middle' } } });
    const a = await mount(tableHtml());
    expect(a.querySelector('[data-slot="table-cell"]').className).toContain('px-3 py-2');
    configure({ components: { Table: { size: 'large' } } });
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider components='{"Table":{"bordered":true}}'>${tableHtml()}</eui-config-provider>`;
    document.body.append(wrap);
    const inner = wrap.querySelector('eui-table');
    await settle(inner);
    expect(inner.querySelector('[data-slot="table-container"]').className).toContain('border border-line');
  });
});

describe('<eui-table>: cell slots, expandable rows, summary, resizable columns, export', () => {
  const rowCells = (el, i) => el.querySelectorAll('tbody > tr')[i].querySelectorAll('td');

  it('slot="cell-{rowKey}-{columnKey}" fills that cell; cells of rows not on the page wait out of the page', async () => {
    const el = await mount(
      `<eui-table columns='${json(COLUMNS)}' data-source='${json(ORDERS)}' pagination='{"pageSize":2}'><b slot="cell-po1-vendor">Alfa (custom)</b><i slot="cell-po3-vendor">Third</i></eui-table>`
    );
    const b = el.querySelector('b');
    const i = el.querySelector('i') ?? null;
    expect(rowCells(el, 0)[1].textContent).toBe('Alfa (custom)');
    expect(rowCells(el, 0)[1].contains(b)).toBe(true);
    expect(rowCells(el, 1)[1].textContent).toBe('CV Beta Mandiri');
    expect(i).toBeNull(); // po3 is on page 2: not in the page
    el.querySelector('[aria-label="Next page"]').click();
    await settle(el);
    expect(rowCells(el, 0)[1].textContent).toBe('Third');
    expect(el.contains(b)).toBe(false);
    // content added later (as frameworks do) shows up; removing it brings the value back
    const late = document.createElement('span');
    late.slot = 'cell-po3-amount';
    late.textContent = 'Rp 2.000';
    el.appendChild(late);
    await settle(el);
    expect(rowCells(el, 0)[2].textContent).toBe('Rp 2.000');
    el.removeChild(late);
    await settle(el);
    expect(rowCells(el, 0)[2].textContent).toBe('2000');
  });

  it('expandable: expandedRowRender property, button with aria-expanded, expand event, expandRowByClick', async () => {
    const el = document.createElement('eui-table');
    el.columns = COLUMNS;
    el.dataSource = ORDERS;
    const onExpand = vi.fn();
    el.expandable = { expandedRowRender: (r) => `Item: ${r.item}`, rowExpandable: (r) => r.key !== 'po2', onExpand };
    const seen = vi.fn();
    el.addEventListener('expand', seen);
    document.body.append(el);
    await settle(el);
    expect(el.querySelector('th[data-slot="table-expand"]')).not.toBeNull();
    const buttons = () => el.querySelectorAll('[data-slot="table-expand"] button');
    expect(buttons()).toHaveLength(2); // po2 cannot expand
    expect(buttons()[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons()[0].getAttribute('aria-label')).toBe('Expand row');
    buttons()[0].focus();
    buttons()[0].click();
    await settle(el);
    expect(buttons()[0].getAttribute('aria-expanded')).toBe('true');
    expect(buttons()[0].getAttribute('aria-label')).toBe('Collapse row');
    expect(document.activeElement).toBe(buttons()[0]);
    const exp = el.querySelector('[data-slot="table-expanded-row"] [data-slot="table-expanded-cell"]');
    expect(exp.textContent).toBe('Item: Office chairs');
    expect(exp.getAttribute('colspan')).toBe('4');
    expect(onExpand).toHaveBeenCalledWith(true, ORDERS[0]);
    expect(seen.mock.calls[0][0].detail).toEqual({ expanded: true, record: ORDERS[0], expandedRowKeys: ['po1'] });
    el.expandable = { ...el.expandable, expandRowByClick: true };
    await settle(el);
    el.querySelectorAll('tbody > tr')[0].click();
    await settle(el);
    expect(el.querySelector('[data-slot="table-expanded-row"]')).toBeNull();
  });

  it('expandable from markup: slot="expanded-{rowKey}", defaultExpandedRowKeys', async () => {
    const el = await mount(
      `<eui-table columns='${json(COLUMNS)}' data-source='${json(ORDERS)}' expandable='{"defaultExpandedRowKeys":["po2"]}'><div slot="expanded-po2">PO-002 details</div></eui-table>`
    );
    expect(el.querySelectorAll('[data-slot="table-expand"] button')).toHaveLength(1);
    expect(el.querySelector('[data-slot="table-expanded-cell"]').textContent).toBe('PO-002 details');
    el.querySelector('[data-slot="table-expand"] button').click();
    await settle(el);
    expect(el.querySelector('[data-slot="table-expanded-row"]')).toBeNull();
    el.querySelector('[data-slot="table-expand"] button').click(); // the content waited, out of the page
    await settle(el);
    expect(el.querySelector('[data-slot="table-expanded-cell"]').textContent).toBe('PO-002 details');
  });

  it('summary: cells from JSON, from a function of the page, and slot="summary"', async () => {
    const el = await mount(
      `<eui-table columns='${json(COLUMNS)}' data-source='${json(ORDERS)}' summary='[{"content":"Total","colSpan":2},{"content":6000,"align":"right"}]' bordered></eui-table>`
    );
    const tfoot = el.querySelector('tfoot[data-slot="table-summary"]');
    expect([...tfoot.querySelectorAll('td')].map((td) => td.textContent)).toEqual(['Total', '6000']);
    expect(tfoot.querySelector('td').getAttribute('colspan')).toBe('2');
    expect(tfoot.querySelectorAll('td')[1].className).toContain('text-right');
    expect(el.querySelector('tbody').className).not.toContain('last-child');
    el.summary = (rows) => [['Rows', '', String(rows.reduce((s, r) => s + r.amount, 0))]];
    await settle(el);
    expect([...el.querySelectorAll('tfoot td')].map((td) => td.textContent)).toEqual(['Rows', '', '6000']);
    el.summary = undefined;
    el.removeAttribute('summary');
    await settle(el);
    expect(el.querySelector('tfoot')).toBeNull();
    const note = document.createElement('div');
    note.slot = 'summary';
    note.textContent = 'Prices include VAT';
    el.appendChild(note);
    await settle(el);
    expect(el.querySelector('tfoot td').getAttribute('colspan')).toBe('3');
    expect(el.querySelector('tfoot td').textContent).toBe('Prices include VAT');
  });

  it('resizable: a separator handle per column, keyboard and pointer resize, column-resize event, cleanup', async () => {
    const el = await mount(tableHtml('resizable'));
    const handles = () => el.querySelectorAll('th [role="separator"]');
    expect(handles()).toHaveLength(3);
    const h0 = handles()[0];
    expect(h0.getAttribute('aria-orientation')).toBe('vertical');
    expect(h0.getAttribute('aria-label')).toBe('Resize column Number');
    expect(h0.getAttribute('tabindex')).toBe('0');
    expect(el.querySelector('[data-slot="table-cell"]').className).toContain('border-r'); // column lines
    const resized = vi.fn();
    el.addEventListener('column-resize', resized);
    h0.focus();
    h0.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle(el);
    const width = resized.mock.calls[0][0].detail.width;
    expect(width).toBeGreaterThanOrEqual(48);
    expect(resized.mock.calls[0][0].detail.column.title).toBe('Number');
    expect(handles()[0].getAttribute('aria-valuenow')).toBe(String(width));
    expect(el.querySelector('col').style.width).toBe(`${width}px`);
    expect(document.activeElement).toBe(handles()[0]);
    // pointer drag: moves change the <col>, the end (here: capture lost) fires column-resize once
    const h1 = handles()[1];
    const startW = h1.parentElement.getBoundingClientRect().width;
    h1.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 100, bubbles: true }));
    h1.dispatchEvent(new PointerEvent('pointermove', { clientX: 300 }));
    expect(el.querySelectorAll('col')[1].style.width).toBe(`${Math.round(startW + 200)}px`);
    expect(document.documentElement.style.cursor).toBe('col-resize');
    h1.dispatchEvent(new PointerEvent('lostpointercapture'));
    await settle(el);
    expect(document.documentElement.style.cursor).toBe('');
    expect(resized).toHaveBeenCalledTimes(2);
    expect(resized.mock.calls[1][0].detail.column.title).toBe('Vendor');
    // a drag in progress ends when the element leaves the page
    const h2 = handles()[2];
    h2.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 0, bubbles: true }));
    el.remove();
    expect(document.documentElement.style.cursor).toBe('');
  });

  it('exportFile: CSV and Excel of the filtered, sorted rows (every page)', async () => {
    const el = await mount(tableHtml('pagination=\'{"pageSize":1}\''));
    const blobs = [];
    const create = vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => (blobs.push(b), 'blob:x'));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      el.querySelectorAll('[data-slot="table-sorter"]')[0].click(); // Amount ascending
      await settle(el);
      await el.exportFile('csv', 'orders');
      const csv = await blobs[0].text();
      expect(csv.replace(/^﻿/, '').split('\r\n')).toEqual(['Number,Vendor,Amount', 'PO-002,CV Beta Mandiri,1000', 'PO-003,PT Alfa Jaya,2000', 'PO-001,PT Alfa Jaya,3000']);
      expect(blobs[0].type).toContain('text/csv');
      await el.exportFile('xlsx', 'orders', { sheetName: 'PO' });
      const bytes = new Uint8Array(await blobs[1].arrayBuffer());
      expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');
      expect(click).toHaveBeenCalledTimes(2);
    } finally {
      create.mockRestore();
      click.mockRestore();
    }
  });

  describe('review fixes', () => {
    it('pager shows "1–N of total" by default; showTotal false hides it', async () => {
      const many = Array.from({ length: 12 }, (_, i) => ({ key: `k${i}`, no: `PO-${i + 1}` }));
      const el = await mount(`<eui-table columns='[{"title":"No","dataIndex":"no"}]' data-source='${json(many)}' pagination='{"pageSize":5}'></eui-table>`);
      expect(el.querySelector('[data-slot="pagination-total"]').textContent).toBe('1–5 of 12');
      el.pagination = { pageSize: 5, showTotal: false };
      await settle(el);
      expect(el.querySelector('[data-slot="pagination-total"]')).toBeNull();
    });

    it('active filters: removable tags with a count and "Clear all filters"; the count is announced and the focus kept', async () => {
      const cols = [COLUMNS[0], { ...COLUMNS[1], defaultFilteredValue: ['PT Alfa Jaya'] }, COLUMNS[2]];
      const el = await mount(`<eui-table columns='${json(cols)}' data-source='${json(ORDERS)}'></eui-table>`);
      const tags = () => el.querySelector('[data-slot="table-filter-tags"]');
      expect(tags().textContent).toContain('1 filter active');
      expect(tags().textContent).toContain('Vendor: PT Alfa Jaya');
      expect(column(el)).toEqual(['PO-001', 'PO-003']);
      const onChange = vi.fn();
      el.addEventListener('change', onChange);
      tags().querySelector('button[aria-label="Remove filter Vendor: PT Alfa Jaya"]').click();
      await settle(el);
      expect(tags()).toBeNull();
      expect(column(el)).toEqual(['PO-001', 'PO-002', 'PO-003']);
      expect(onChange.mock.calls.at(-1)[0].detail.filters).toEqual({ vendor: [] });
      expect(el.querySelector('[role="status"]').textContent).toBe('3 results');
      expect(document.activeElement).toBe(el.querySelector('[data-slot="table-filter"]'));
    });

    it('"Clear all filters" clears every filter; filter-tags="false" leaves the tags out', async () => {
      const cols = [COLUMNS[0], { ...COLUMNS[1], defaultFilteredValue: ['CV Beta Mandiri'] }, COLUMNS[2]];
      const hidden = await mount(`<eui-table filter-tags="false" columns='${json(cols)}' data-source='${json(ORDERS)}'></eui-table>`);
      expect(hidden.querySelector('[data-slot="table-filter-tags"]')).toBeNull();
      expect(column(hidden)).toEqual(['PO-002']);
      const el = await mount(`<eui-table columns='${json(cols)}' data-source='${json(ORDERS)}'></eui-table>`);
      [...el.querySelectorAll('[data-slot="table-filter-tags"] button')].find((b) => b.textContent === 'Clear all filters').click();
      await settle(el);
      expect(column(el)).toEqual(['PO-001', 'PO-002', 'PO-003']);
      expect(el.querySelector('[data-slot="table-filter-tags"]')).toBeNull();
    });

    it('row checkboxes are named after the row; a disabled one gives its reason; the sorter says what the next click does', async () => {
      const el = document.createElement('eui-table');
      el.columns = COLUMNS;
      el.dataSource = ORDERS;
      el.pagination = false;
      el.rowSelection = { getCheckboxProps: (r) => ({ disabled: r.key === 'po1', disabledReason: 'Sudah dibayar' }) };
      document.body.append(el);
      await settle(el);
      const boxes = el.querySelectorAll('tbody input[type=checkbox]');
      expect(boxes[0].getAttribute('aria-label')).toBe('Select PO-001');
      expect(boxes[0].getAttribute('title')).toBe('Sudah dibayar');
      expect(boxes[1].hasAttribute('title')).toBe(false);
      el.rowSelection = { getRowLabel: (r) => r.item };
      await settle(el);
      expect(el.querySelector('tbody input').getAttribute('aria-label')).toBe('Select Office chairs');
      const sorter = () => el.querySelector('[data-slot="table-sorter"]');
      expect(sorter().getAttribute('title')).toBe('Click to sort ascending');
      sorter().click();
      await settle(el);
      expect(sorter().getAttribute('title')).toBe('Click to sort descending');
    });

    it('hiddenColumns and columnWidths restore saved settings; column-widths-change after a resize', async () => {
      const el = await mount(tableHtml(`hidden-columns='["vendor"]' column-widths='{"amount":220}' resizable`));
      expect([...el.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Number', 'Amount']);
      expect(el.querySelectorAll('col')[1].style.width).toBe('220px');
      const onWidths = vi.fn();
      el.addEventListener('column-widths-change', onWidths);
      const handle = el.querySelectorAll('[role="separator"]')[1];
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await settle(el);
      expect(onWidths.mock.calls.at(-1)[0].detail.columnWidths).toEqual({ amount: 48 });
      // set by the app: stays until the app passes the new widths
      expect(el.querySelectorAll('col')[1].style.width).toBe('220px');
      el.columnWidths = { amount: 300 };
      await settle(el);
      expect(el.querySelectorAll('col')[1].style.width).toBe('300px');
    });

    it('clickable-rows: one row in the Tab order, arrows move, Enter fires row-click', async () => {
      const el = await mount(tableHtml('clickable-rows pagination="false"'));
      const onRow = vi.fn();
      el.addEventListener('row-click', onRow);
      const rows = () => [...el.querySelectorAll('tbody tr')];
      expect(rows().map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
      rows()[0].focus();
      rows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      expect(document.activeElement).toBe(rows()[1]);
      expect(rows().map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
      rows()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(onRow.mock.calls.at(-1)[0].detail).toMatchObject({ record: ORDERS[1], index: 1 });
      // without clickable-rows / onRow onClick rows take no focus
      const plain = await mount(tableHtml());
      expect(plain.querySelector('tbody tr').hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('the check of a row box', () => {
    const drawn = (el) => [...el.querySelectorAll('input[type="checkbox"]')].map((i) => i.hasAttribute('data-drawn'));

    it('is drawn for the box that was ticked, also after the app passes the keys back at once; not for the rows select all ticks', async () => {
      const el = await mount(tableHtml());
      el.rowSelection = { selectedRowKeys: ['po1'], onChange: (selectedRowKeys) => (el.rowSelection = { ...el.rowSelection, selectedRowKeys }) };
      await el.updateComplete;
      expect(drawn(el)).toEqual([false, false, false, false]);
      el.querySelectorAll('tbody input')[1].click();
      await el.updateComplete;
      await el.updateComplete;
      expect(el.querySelectorAll('tbody input')[1].checked).toBe(true);
      expect(drawn(el)).toEqual([false, false, true, false]);
      // the end of the animation takes the mark off
      el.querySelectorAll('tbody input')[1].nextElementSibling.dispatchEvent(new Event('animationend', { bubbles: true }));
      expect(drawn(el)).toEqual([false, false, false, false]);
      el.querySelector('thead input').click();
      await el.updateComplete;
      expect([...el.querySelectorAll('tbody input')].every((i) => i.checked)).toBe(true);
      expect(drawn(el)).toEqual([true, false, false, false]);
    });

    it('is drawn however long the app takes before the rows are built again; not in a render after the next frame', async () => {
      const el = await mount(tableHtml());
      const slow = (selectedRowKeys) => {
        const end = performance.now() + 80;
        while (performance.now() < end);
        el.rowSelection = { ...el.rowSelection, selectedRowKeys };
      };
      el.rowSelection = { selectedRowKeys: [], onChange: slow };
      await el.updateComplete;
      el.querySelectorAll('tbody input')[1].click();
      await el.updateComplete;
      await el.updateComplete;
      expect(drawn(el)).toEqual([false, false, true, false]);
      await new Promise((r) => requestAnimationFrame(r));
      el.requestUpdate();
      await el.updateComplete;
      expect(el.querySelectorAll('tbody input')[1].checked).toBe(true);
      expect(drawn(el)).toEqual([false, false, false, false]);
    });
  });
});
