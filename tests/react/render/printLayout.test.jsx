// PrintLayout: paper size per sheet, printing with the browser's own Print command, cleanup, table semantics, status, preview.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import PrintLayout, { printSheet } from '@/components/PrintLayout/PrintLayout.tsx';

const pageRules = () => document.querySelector('style[data-eui-print-page-rules]');
const inPrintMode = () => document.documentElement.classList.contains('eui-print-mode');

// happy-dom has no window.print
const realPrint = window.print;
const mockPrint = (impl = () => {}) => (window.print = vi.fn(impl));

afterEach(() => {
  window.dispatchEvent(new Event('afterprint'));
  window.print = realPrint;
  vi.restoreAllMocks();
});

describe('PrintLayout paper size', () => {
  it('renders no global @page; printing a sheet adds only its own paper and removes it afterwards', () => {
    const print = mockPrint();
    const { container } = render(
      <>
        <PrintLayout number="A4-1">a</PrintLayout>
        <PrintLayout size="A5" orientation="landscape" margin="10mm" number="A5-1" toolbar={false}>b</PrintLayout>
      </>,
    );
    for (const s of container.querySelectorAll('style')) expect(s.textContent).not.toMatch(/@page/);
    const [a4, a5] = container.querySelectorAll('article');
    let rules = '';
    print.mockImplementation(() => {
      rules = pageRules().textContent;
      expect(inPrintMode()).toBe(true);
      expect(document.querySelectorAll('.eui-print-portal article')).toHaveLength(1);
    });
    printSheet(a5);
    expect(rules).toMatch(/@page \{ size: A5 landscape; margin: 10mm;/);
    expect(rules).not.toMatch(/A4/);
    window.dispatchEvent(new Event('afterprint'));
    expect(pageRules()).toBeNull();
    expect(inPrintMode()).toBe(false);
    printSheet(a4);
    expect(rules).toMatch(/@page \{ size: A4 portrait; margin: 14mm;/);
    // the document number is the default bottom-left note
    expect(rules).toMatch(/@bottom-left \{ content: "A4-1";/);
  });

  it('cleans up when the print media query ends or on the first key after print() returned, and only once', () => {
    mockPrint();
    const after = vi.fn();
    const sheet = document.createElement('div');
    document.body.appendChild(sheet);
    printSheet(sheet, { onAfterPrint: after });
    expect(inPrintMode()).toBe(true);
    // a second call while printing does nothing
    printSheet(sheet);
    expect(document.querySelectorAll('.eui-print-portal')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(inPrintMode()).toBe(false);
    expect(document.querySelector('.eui-print-portal')).toBeNull();
    window.dispatchEvent(new Event('afterprint'));
    expect(after).toHaveBeenCalledTimes(1);
    sheet.remove();
  });

  it('cleans up when print() throws', () => {
    mockPrint(() => {
      throw new Error('blocked');
    });
    const sheet = document.createElement('div');
    document.body.appendChild(sheet);
    printSheet(sheet);
    expect(inPrintMode()).toBe(false);
    sheet.remove();
  });
});

describe('PrintLayout with the browser Print command (Ctrl+P)', () => {
  it('prints only the one sheet shown, with its paper, and calls its callbacks', () => {
    const before = vi.fn();
    const after = vi.fn();
    render(
      <div>
        <nav>Menu</nav>
        <PrintLayout size="A5" orientation="landscape" margin="10mm" onBeforePrint={before} onAfterPrint={after}>
          isi
        </PrintLayout>
      </div>,
    );
    window.dispatchEvent(new Event('beforeprint'));
    expect(inPrintMode()).toBe(true);
    const copies = document.querySelectorAll('.eui-print-portal article');
    expect(copies).toHaveLength(1);
    expect(copies[0].textContent).toContain('isi');
    expect(pageRules().textContent).toMatch(/@page \{ size: A5 landscape; margin: 10mm;/);
    expect(before).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('afterprint'));
    expect(inPrintMode()).toBe(false);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it('prints several sheets one after another, each on its own named page', () => {
    render(
      <>
        <PrintLayout>satu</PrintLayout>
        <PrintLayout size="A5" orientation="landscape">dua</PrintLayout>
      </>,
    );
    window.dispatchEvent(new Event('beforeprint'));
    const copies = [...document.querySelectorAll('.eui-print-portal article')];
    expect(copies.map((c) => c.textContent.includes('satu'))).toEqual([true, false]);
    expect(copies.map((c) => c.style.getPropertyValue('page'))).toEqual(['eui-sheet-1', 'eui-sheet-2']);
    const rules = pageRules().textContent;
    expect(rules).toMatch(/@page eui-sheet-1 \{ size: A4 portrait;/);
    expect(rules).toMatch(/@page eui-sheet-2 \{ size: A5 landscape;/);
  });

  it('does nothing after the sheet unmounts', () => {
    const { unmount } = render(<PrintLayout>x</PrintLayout>);
    unmount();
    window.dispatchEvent(new Event('beforeprint'));
    expect(inPrintMode()).toBe(false);
  });
});

describe('PrintLayout content', () => {
  it('prints the status as text next to the title', () => {
    const { container } = render(<PrintLayout title="FAKTUR" status="LUNAS">x</PrintLayout>);
    const status = container.querySelector('[data-slot="print-layout-status"]');
    expect(status.textContent).toBe('LUNAS');
    expect(status.closest('.eui-print-hide')).toBeNull();
  });

  it('wraps the preview in a named region', () => {
    render(<PrintLayout locale={{ preview: 'Pratinjau PO' }}>x</PrintLayout>);
    expect(screen.getByRole('region', { name: 'Pratinjau PO' })).toBeTruthy();
  });

  it('table: caption, column headers, summary labels as row headers', () => {
    const { container } = render(
      <PrintLayout.Table
        caption="Daftar barang"
        columns={[{ key: 'item', title: 'Barang' }, { key: 'qty', title: 'Qty', align: 'right' }]}
        data={[{ key: 1, item: 'Kursi', qty: 4 }]}
        summary={[{ label: 'Total', value: 4, strong: true }, { label: 'PPN', value: 0 }]}
      />,
    );
    const table = container.querySelector('table');
    expect(table.querySelector('caption').textContent).toBe('Daftar barang');
    expect([...table.querySelectorAll('thead th')].map((th) => th.getAttribute('scope'))).toEqual(['col', 'col']);
    const rowHeads = table.querySelectorAll('tfoot th[scope="row"]');
    expect([...rowHeads].map((th) => th.textContent)).toEqual(['Total', 'PPN']);
    expect(rowHeads[1].className).toContain('font-normal');
  });

  it('a one-column table keeps the summary label', () => {
    const { container } = render(<PrintLayout.Table columns={[{ key: 'a', title: 'A' }]} data={[]} summary={[{ label: 'Total', value: 1 }]} />);
    expect(container.querySelector('tfoot th').getAttribute('colspan')).toBe('1');
  });
});

describe('PrintLayout fit on narrow screens', () => {
  it('scales the sheet down to the box width and keeps it out of the printed copy', async () => {
    let cb;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(f) {
          cb = f;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(397);
    const { container } = render(<PrintLayout>x</PrintLayout>);
    await act(async () => cb?.([]));
    const page = container.querySelector('article');
    expect(Number(page.style.zoom)).toBeCloseTo(0.5, 2);
    // fits: the preview box is not a tab stop
    expect(container.querySelector('[role="region"]').hasAttribute('tabindex')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('fit={false} scrolls instead, and the scrolling box can be focused', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(375);
    const { container } = render(<PrintLayout fit={false}>x</PrintLayout>);
    expect(container.querySelector('article').style.zoom).toBe('');
    expect(container.querySelector('[role="region"]').getAttribute('tabindex')).toBe('0');
  });
});
