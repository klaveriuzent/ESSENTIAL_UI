// Descriptions: list / table structure, title as heading and name, empty values, loading, empty list, narrow box.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Descriptions from '@/components/Descriptions/Descriptions.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const items = [
  { label: 'PO', children: 'PO-0012' },
  { label: 'Vendor', children: 'PT Alfa Jaya' },
  { label: 'Catatan', children: null },
];

describe('Descriptions structure', () => {
  it('plain: a dl named by the title heading, dt / dd per item', () => {
    const { container } = render(<Descriptions title="Purchase Order" items={items} column={3} />);
    const heading = screen.getByRole('heading', { level: 3, name: 'Purchase Order' });
    const dl = container.querySelector('dl');
    expect(dl.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(dl.querySelectorAll('dt')).toHaveLength(3);
    expect(dl.querySelectorAll('dd')[0].textContent).toBe('PO-0012');
  });

  it('titleLevel sets the heading level; aria-label names the list without a title', () => {
    render(<Descriptions title="Order" titleLevel={2} items={items} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Order' })).toBeTruthy();
    const { container } = render(<Descriptions aria-label="Rincian" items={items} />);
    const dl = container.querySelector('dl');
    expect(dl.getAttribute('aria-label')).toBe('Rincian');
    expect(container.firstElementChild.getAttribute('aria-label')).toBeNull();
  });

  it('bordered horizontal: every value cell points only at its own label', () => {
    const { container } = render(<Descriptions bordered title="Order" items={items} column={3} />);
    const table = screen.getByRole('table', { name: 'Order' });
    const ths = table.querySelectorAll('th');
    const tds = table.querySelectorAll('td');
    expect(ths).toHaveLength(3);
    tds.forEach((td, i) => expect(td.getAttribute('headers')).toBe(ths[i].id));
    expect(ths[0].getAttribute('scope')).toBeNull(); // several pairs per row: headers, not scope
    const single = render(<Descriptions bordered items={items} column={1} />).container;
    expect(single.querySelector('th').getAttribute('scope')).toBe('row');
    expect(container.querySelector('[data-slot="descriptions-view"]').className).toContain('overflow-x-auto');
  });

  it('bordered vertical: column headers', () => {
    const { container } = render(<Descriptions bordered layout="vertical" items={items} column={3} />);
    const th = container.querySelector('th');
    expect(th.getAttribute('scope')).toBe('col');
    expect(container.querySelector('td').getAttribute('headers')).toBe(th.id);
  });
});

describe('Descriptions empty values and states', () => {
  it('an empty value shows "–" hidden from screen readers plus the locale text', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Descriptions items={[...items, { label: 'Kosong', children: '' }, { label: 'Nol', children: 0 }]} />
      </ConfigProvider>
    );
    const dds = container.querySelectorAll('dd');
    expect(dds[2].querySelector('[aria-hidden="true"]').textContent).toBe('–');
    expect(dds[2].querySelector('.sr-only').textContent).toBe('Tidak ada data');
    expect(dds[3].textContent).toContain('–');
    expect(dds[4].textContent).toBe('0');
    const bordered = render(<Descriptions bordered items={items} column={1} />).container;
    expect(bordered.querySelectorAll('td')[2].textContent).toBe('–No data');
  });

  it('loading: placeholders hidden from screen readers and a status text', () => {
    const { container } = render(<Descriptions bordered loading items={items} column={1} />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    const view = container.querySelector('[data-slot="descriptions-view"]');
    expect(view.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('tr')).toHaveLength(3);
    expect(container.textContent).not.toContain('PO-0012');
    const none = render(<Descriptions loading items={[]} column={2} />).container;
    expect(none.querySelectorAll('dt').length).toBeGreaterThanOrEqual(2);
  });

  it('no items: a sentence instead of an empty box', () => {
    const { container } = render(<Descriptions title="Order" items={[]} locale={{ emptyList: 'Belum ada' }} />);
    expect(container.querySelector('[data-slot="descriptions-empty"]').textContent).toBe('Belum ada');
    expect(container.querySelector('dl, table')).toBeNull();
  });
});

describe('Descriptions narrow box', () => {
  let observers = [];
  const original = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = original;
    observers = [];
  });

  it('cuts columns to the box and stacks bordered labels below 480 px', () => {
    globalThis.ResizeObserver = class {
      constructor(cb) {
        this.cb = cb;
        observers.push(this);
      }
      observe() {}
      disconnect() {}
    };
    const { container } = render(<Descriptions bordered items={items} column={3} />);
    act(() => observers.forEach((o) => o.cb([{ contentRect: { width: 375 } }])));
    // stacked: a label row, then a value row; 375 / 160 = 2 columns
    const rows = container.querySelectorAll('tr');
    expect(rows[0].querySelectorAll('th')).toHaveLength(2);
    expect(rows[1].querySelectorAll('td')).toHaveLength(2);
    expect(container.querySelector('th').getAttribute('scope')).toBe('col');
  });
});
