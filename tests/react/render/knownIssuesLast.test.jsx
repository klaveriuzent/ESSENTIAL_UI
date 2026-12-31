// The last known issues: keyboard in a virtual Table (focus kept, rows not drawn), disabled Typography read
// out, chart texts following the user's text size, the + buttons of FlowDiagram on touch.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import Column from '@/components/Chart/Column.tsx';
import FlowDiagram from '@/components/FlowDiagram/FlowDiagram.tsx';
import Table from '@/components/Table/Table.tsx';
import Typography from '@/components/Typography/Typography.tsx';
import { textPx, textWidth, truncate, watchTextScale } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';

const tick = (ms = 30) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('Table virtual: clickable rows with the keyboard', () => {
  const data = Array.from({ length: 1000 }, (_, i) => ({ key: i, no: `PO-${i}` }));
  const mount = () => {
    const { container } = render(
      <Table columns={[{ title: 'Number', dataIndex: 'no' }]} dataSource={data} pagination={false} virtual={{ rowHeight: 47 }} scroll={{ y: 400 }} onRow={() => ({ onClick: () => {} })} />
    );
    const box = container.querySelector('[data-slot="table-scroll"]');
    let top = 0;
    Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: (v) => { top = v; } });
    Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => 400 });
    const scrollTo = async (y) => {
      top = y;
      fireEvent.scroll(box);
      await tick();
    };
    return { container, scrollTo, row: (n) => container.querySelector(`tr[data-vkey="row:${n}"]`) };
  };
  const active = () => document.activeElement.dataset.vkey;
  const press = (key) => fireEvent.keyDown(document.activeElement, { key });

  it('End, Home and arrows reach rows that are not drawn', async () => {
    const { row } = mount();
    act(() => row(0).focus());
    expect(row(999)).toBeNull();
    press('End');
    expect(active()).toBe('row:999');
    press('ArrowUp');
    expect(active()).toBe('row:998');
    press('Home');
    expect(active()).toBe('row:0');
    for (let i = 0; i < 40; i++) press('ArrowDown');
    expect(active()).toBe('row:40');
  });

  it('keeps the focused row drawn and focused when it scrolls out, above and below', async () => {
    const { container, row, scrollTo } = mount();
    await scrollTo(47 * 300);
    act(() => row(302).focus());
    const el = row(302);
    await scrollTo(47 * 800);
    expect(document.activeElement).toBe(el);
    expect(row(302)).toBe(el);
    expect(row(800)).not.toBeNull();
    await scrollTo(0);
    expect(document.activeElement).toBe(el);
    // rows and spacers still add up to the whole list
    const total = [...container.querySelectorAll('tbody tr')].reduce((sum, tr) => sum + (tr.dataset.vkey ? 47 : parseFloat(tr.querySelector('td').style.height)), 0);
    expect(total).toBe(1000 * 47);
    // once the focus is elsewhere the row goes
    act(() => el.blur());
    expect(row(302)).toBeNull();
    // and the Tab key finds a clickable row in view
    expect(container.querySelectorAll('tr[data-row-nav][tabindex="0"]')).toHaveLength(1);
  });
});

describe('Table virtual: rows of other heights, a header, a removed row', () => {
  const proto = HTMLElement.prototype;
  const saved = Object.getOwnPropertyDescriptor(proto, 'offsetHeight');
  afterEach(() => Object.defineProperty(proto, 'offsetHeight', saved));

  it('End lands below the header with measured heights; a removed row leaves a row for the Tab key', async () => {
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get() { return this.dataset?.vkey ? 100 : this.tagName === 'THEAD' ? 50 : 0; } });
    const onRow = () => ({ onClick: () => {} });
    const columns = [{ title: 'Number', dataIndex: 'no' }];
    const rows = Array.from({ length: 500 }, (_, i) => ({ key: i, no: `PO-${i}` }));
    const table = (dataSource) => <Table columns={columns} dataSource={dataSource} pagination={false} virtual scroll={{ y: 400 }} onRow={onRow} />;
    const { container, rerender } = render(table(rows));
    const box = container.querySelector('[data-slot="table-scroll"]');
    let top = 0;
    Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: (v) => { top = v; } });
    Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => 400 });
    await tick();
    act(() => container.querySelector('tr[data-vkey="row:0"]').focus());
    fireEvent.keyDown(document.activeElement, { key: 'End' });
    await tick();
    expect(document.activeElement.dataset.vkey).toBe('row:499');
    expect(top).toBe(500 * 100 + 50 - 400);
    rerender(table(rows.slice(0, 400)));
    await tick();
    top = 0;
    fireEvent.scroll(box);
    await tick();
    expect(container.querySelectorAll('tr[data-row-nav][tabindex="0"]')).toHaveLength(1);
  });
});

describe('Typography disabled', () => {
  it('Text, Paragraph and Title say so to screen readers', () => {
    render(
      <>
        <Typography.Title level={4} disabled>Arsip</Typography.Title>
        <Typography.Text disabled>Draf</Typography.Text>
        <Typography.Text>Aktif</Typography.Text>
      </>
    );
    expect(screen.getByRole('heading')).toHaveTextContent('Unavailable: Arsip');
    expect(screen.getByText('Draf').parentElement).toHaveTextContent('Unavailable: Draf');
    expect(screen.getByText('Aktif').closest('span')).not.toHaveTextContent('Unavailable');
  });
});

describe('Chart texts follow the text size of the user', () => {
  const saved = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = saved;
    document.documentElement.style.fontSize = '';
  });

  it('a bigger root font size gives the texts more room', () => {
    let notify;
    globalThis.ResizeObserver = class {
      constructor(fn) { notify = fn; }
      observe() {}
      disconnect() {}
    };
    expect(textPx(10)).toBe(10);
    let calls = 0;
    const stop = watchTextScale(() => calls++);
    document.documentElement.style.fontSize = '32px';
    notify();
    expect(calls).toBe(1);
    expect(textPx(10)).toBe(20);
    expect(textWidth('abcde')).toBeCloseTo(66);
    expect(truncate('abcdefghij', 70)).toBe('abcd…');
    document.documentElement.style.fontSize = '';
    notify();
    expect(textPx(10)).toBe(10);
    stop();
  });

  it('axis texts are sized in rem', () => {
    const rect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = () => ({ width: 600, height: 300, top: 0, left: 0, right: 600, bottom: 300, x: 0, y: 0 });
    const { container } = render(<Column data={[{ m: 'Jan', v: 3 }, { m: 'Feb', v: 5 }]} xField="m" yField="v" />);
    HTMLElement.prototype.getBoundingClientRect = rect;
    expect(container.querySelector('[data-slot$="axis"]').getAttribute('class')).toContain('text-[0.75rem]');
  });
});

describe('FlowDiagram: + after several outputs', () => {
  it('stand 44 apart on touch, so their touch areas do not overlap', () => {
    const { container } = render(
      <FlowDiagram editable nodes={[{ key: 'a', title: 'Cek stok', outputs: ['Ada', 'Kosong', 'Ragu'] }]} edges={[]} templates={[{ key: 't', title: 'Langkah' }]} />
    );
    const y = [...container.querySelectorAll('[style*="--add-touch-y"]')].map((el) => parseFloat(el.style.getPropertyValue('--add-touch-y')));
    expect(y).toHaveLength(3);
    // two columns: the first and the third in one, 44 apart; the second 44 further to the right
    expect(y[2] - y[0]).toBe(44);
    const reach = [...container.querySelectorAll('[style*="--add-touch-y"] > svg')].map((el) => Number(el.getAttribute('width')));
    expect(reach).toEqual([16, 60, 16]);
  });
});
