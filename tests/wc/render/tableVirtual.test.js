// <eui-table virtual>: only the rows in view are drawn (core virtualUtils, as in React), with selection,
// expanded rows, slotted cells, focus, aria row counts, summary and resizable columns. Also: a slotted
// node whose slot attribute changes moves to its new slot (base.ts).
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/table.js';

const settle = async (el) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 20)); // mutation observers, animation frames
  }
  await el.updateComplete;
};

const COLUMNS = [
  { title: 'Number', dataIndex: 'no' },
  { title: 'Amount', dataIndex: 'amount', align: 'right' },
];
const rowsOf = (n) => Array.from({ length: n }, (_, i) => ({ key: i, no: `PO-${i}`, amount: i * 10 }));

async function mount(props = {}, children = '') {
  const el = document.createElement('eui-table');
  el.innerHTML = children;
  Object.assign(el, { columns: COLUMNS, dataSource: rowsOf(10000), pagination: false, virtual: true, scrollConfig: { y: 400 }, ...props });
  document.body.append(el);
  await settle(el);
  return el;
}

const dataRows = (el) => [...el.querySelectorAll('tbody tr[data-vkey]')];
const firstCells = (el, at = 0) => dataRows(el).map((tr) => tr.querySelectorAll('td')[at]?.textContent);

/** Scrolls the table's scroll box (happy-dom does no layout: the position is set by hand). */
async function scrollTo(el, top) {
  const box = el.querySelector('[data-slot="table-scroll"]');
  Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: () => {} });
  box.dispatchEvent(new Event('scroll'));
  await settle(el);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-table virtual>', () => {
  it('draws only the rows in view plus overscan for 10k rows, with spacers and aria row counts', async () => {
    const el = await mount();
    const rows = dataRows(el);
    // 400px / 47px per row (large) + overscan 8 below
    expect(rows.length).toBeGreaterThan(5);
    expect(rows.length).toBeLessThan(40);
    expect(firstCells(el)[0]).toBe('PO-0');
    expect(el.querySelector('table').getAttribute('aria-rowcount')).toBe('10001');
    expect(el.querySelector('thead tr').getAttribute('aria-rowindex')).toBe('1');
    expect(rows[0].getAttribute('aria-rowindex')).toBe('2');
    const spacer = el.querySelector('tbody tr[aria-hidden="true"] td');
    expect(spacer.style.height).toBe(`${(10000 - rows.length) * 47}px`);
    expect(el.querySelector('[data-slot="table-scroll"]').style.maxHeight).toBe('400px');
    expect(el.querySelector('thead').className).toContain('sticky top-0');
  });

  it('moves the window on scroll', async () => {
    const el = await mount();
    await scrollTo(el, 47 * 5000);
    const cells = firstCells(el);
    expect(cells).toContain('PO-5000');
    expect(cells).not.toContain('PO-0');
    expect(dataRows(el).length).toBeLessThan(40);
    const top = el.querySelector('tbody tr[aria-hidden="true"] td');
    expect(parseFloat(top.style.height)).toBeGreaterThan(47 * 4900);
  });

  it('defaults scroll.y to 480 and takes rowHeight / overscan', async () => {
    const el = await mount({ scrollConfig: undefined, virtual: { rowHeight: 40, overscan: 2 } });
    expect(el.querySelector('[data-slot="table-scroll"]').style.maxHeight).toBe('480px');
    // 480 / 40 = 12 rows + 1 + overscan 2
    expect(dataRows(el).length).toBe(15);
  });

  it('select all selects every row, not only the drawn ones', async () => {
    const el = await mount({ rowSelection: {} });
    let detail;
    el.addEventListener('selection-change', (e) => (detail = e.detail));
    el.querySelector('thead input[type="checkbox"]').click();
    expect(detail.selectedRowKeys).toHaveLength(10000);
    await settle(el);
    expect(el.querySelector('thead input').checked).toBe(true);
    await scrollTo(el, 47 * 9000);
    expect(dataRows(el).every((tr) => tr.getAttribute('aria-selected') === 'true')).toBe(true);
  });

  it('expanded rows count as rows of their own', async () => {
    const el = await mount({ expandable: { expandedRowRender: (r) => `Detail ${r.no}`, defaultExpandedRowKeys: [1] } });
    expect(el.querySelector('table').getAttribute('aria-rowcount')).toBe('10002');
    const expanded = el.querySelector('[data-slot="table-expanded-row"]');
    expect(expanded.textContent).toBe('Detail PO-1');
    expect(expanded.getAttribute('data-vkey')).toBe('x:1');
    expect(expanded.getAttribute('aria-rowindex')).toBe('4');
  });

  it('places slotted cells only while their row is drawn', async () => {
    const el = await mount({}, '<b slot="cell-3-no">Three</b><b slot="cell-9000-no">Nine thousand</b>');
    const three = el.querySelector('b') ?? document.querySelector('b');
    expect(el.textContent).toContain('Three');
    expect(el.textContent).not.toContain('Nine thousand');
    expect(three.isConnected).toBe(true);
    await scrollTo(el, 47 * 8990);
    expect(el.textContent).toContain('Nine thousand');
    expect(el.textContent).not.toContain('Three');
    expect(three.isConnected).toBe(false);
  });

  it('keeps the focused row drawn (and focused) when it scrolls out', async () => {
    const el = await mount({ rowSelection: {} });
    const box = dataRows(el)[2].querySelector('input');
    box.focus();
    expect(document.activeElement).toBe(box);
    await scrollTo(el, 47 * 5000);
    const active = document.activeElement;
    expect(el.contains(active)).toBe(true);
    expect(active._euiKey).toBe('select:2');
    const rows = dataRows(el);
    expect(rows[0].getAttribute('aria-rowindex')).toBe('4');
    expect(firstCells(el, 1)).toContain('PO-5000');
    // spacers around the kept row keep the total height
    const spacers = [...el.querySelectorAll('tbody tr[aria-hidden="true"] td')].map((td) => parseFloat(td.style.height));
    expect(spacers.reduce((a, b) => a + b, 0) + rows.length * 47).toBe(10000 * 47);
  });

  it('End and arrow keys reach clickable rows that are not drawn', async () => {
    const el = await mount({ onRow: () => ({ onClick: () => {} }) });
    const active = () => document.activeElement?.dataset?.vkey;
    const press = async (key) => {
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await settle(el);
    };
    dataRows(el)[0].focus();
    await press('End');
    expect(active()).toBe('r:9999');
    await press('ArrowUp');
    expect(active()).toBe('r:9998');
    await press('Home');
    expect(active()).toBe('r:0');
  });

  it('keeps the summary row and resizable columns', async () => {
    const el = await mount({ summary: ['Total', '999'], resizable: true });
    expect(el.querySelector('tfoot').textContent).toBe('Total999');
    expect(el.querySelectorAll('thead [role="separator"]')).toHaveLength(2);
  });

  it('a table without virtual draws every row and no aria row counts', async () => {
    const el = await mount({ virtual: false, dataSource: rowsOf(50) });
    expect(el.querySelectorAll('tbody tr')).toHaveLength(50);
    expect(el.querySelector('table').hasAttribute('aria-rowcount')).toBe(false);
    expect(el.querySelector('tbody tr[data-vkey]')).toBeNull();
  });
});

describe('slot attribute changes (base)', () => {
  it('moves slotted content when its slot attribute changes', async () => {
    const el = await mount({ virtual: false, dataSource: rowsOf(3) }, '<b slot="cell-0-no">Mine</b>');
    const b = el.querySelector('b');
    expect(el.querySelectorAll('tbody tr')[0].textContent).toContain('Mine');
    b.setAttribute('slot', 'cell-2-no');
    await settle(el);
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('PO-0');
    expect(rows[0].textContent).not.toContain('Mine');
    expect(rows[2].textContent).toContain('Mine');
    // to a slot no row shows: the content waits out of the page
    b.setAttribute('slot', 'cell-77-no');
    await settle(el);
    expect(b.isConnected).toBe(false);
    expect(el.querySelectorAll('tbody tr')[2].textContent).toContain('PO-2');
  });
});
