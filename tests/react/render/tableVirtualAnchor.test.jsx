// Table `virtual` scroll anchoring: rows above the view measured taller / shorter than guessed move the
// scroll position with them, so the first row in view stays where it was.
import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import Table from '@/components/Table/Table.tsx';

const tick = (ms = 30) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('Table virtual scroll anchoring', () => {
  const proto = HTMLTableRowElement.prototype;
  const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  afterEach(() => {
    delete proto.offsetHeight;
  });

  it('keeps the first row in view in place when rows above it are measured taller', async () => {
    // rows 92..99 (the overscan above PO-100) are 80px tall, every other row matches the 47px guess
    Object.defineProperty(proto, 'offsetHeight', {
      configurable: true,
      get() {
        const k = this.dataset?.vkey;
        if (!k) return saved?.get ? saved.get.call(this) : 0;
        const n = Number(k.slice(4));
        return n >= 92 && n < 100 ? 80 : 47;
      },
    });
    const data = Array.from({ length: 1000 }, (_, i) => ({ key: i, no: `PO-${i}` }));
    const { container } = render(
      <Table columns={[{ title: 'Number', dataIndex: 'no' }]} dataSource={data} pagination={false} virtual={{ rowHeight: 47 }} scroll={{ y: 400 }} />
    );
    const box = container.querySelector('[data-slot="table-scroll"]');
    let top = 0;
    Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: (v) => {
      top = v;
    } });
    Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => 400 });
    top = 47 * 100; // PO-100 at the top of the view
    fireEvent.scroll(box);
    for (let i = 0; i < 4; i++) await tick();
    // 8 rows above PO-100 grew by 33px each: the view follows them
    expect(top).toBe(47 * 100 + 8 * 33);
    // and PO-100 really starts at the scroll position
    let y = 0;
    for (const tr of container.querySelectorAll('tbody tr')) {
      if (tr.dataset.vkey === 'row:100') break;
      y += tr.dataset.vkey ? tr.offsetHeight : parseFloat(tr.querySelector('td').style.height);
    }
    expect(y).toBe(top);
  });

  it('does not move the scroll position at the very top', async () => {
    Object.defineProperty(proto, 'offsetHeight', {
      configurable: true,
      get() {
        return this.dataset?.vkey ? 80 : 0;
      },
    });
    const data = Array.from({ length: 200 }, (_, i) => ({ key: i, no: `PO-${i}` }));
    const { container } = render(
      <Table columns={[{ title: 'Number', dataIndex: 'no' }]} dataSource={data} pagination={false} virtual={{ rowHeight: 47 }} scroll={{ y: 400 }} />
    );
    const box = container.querySelector('[data-slot="table-scroll"]');
    for (let i = 0; i < 3; i++) await tick();
    expect(box.scrollTop).toBe(0);
  });
});
