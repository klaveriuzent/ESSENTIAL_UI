// Edge cases of business components: local dates, cancelled pointers, failed refreshes, printing.
import { afterEach, describe, expect, it, vi } from 'vitest';
import process from 'node:process';
import { act, fireEvent, render } from '@testing-library/react';
import EditableGrid from '@/components/EditableGrid/EditableGrid.tsx';
import KanbanBoard from '@/components/KanbanBoard/KanbanBoard.tsx';
import Signature from '@/components/Signature/Signature.tsx';
import LineItems from '@/components/LineItems/LineItems.tsx';
import PullToRefresh from '@/components/PullToRefresh/PullToRefresh.tsx';
import { printSheet } from '@/components/PrintLayout/PrintLayout.tsx';

const pad = (n) => String(n).padStart(2, '0');
const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

describe('KanbanBoard', () => {
  const columns = [
    { key: 'todo', title: 'To do' },
    { key: 'done', title: 'Done' },
  ];

  afterEach(() => vi.useRealTimers());

  it('marks a card overdue by the local date, not the UTC date', () => {
    // a moment where the local day and the UTC day differ (early morning east of UTC, late evening west)
    const probe = new Date(2026, 11, 18, 12);
    const offset = probe.getTimezoneOffset();
    if (offset === 0) return; // UTC machine: both days are the same
    const now = offset < 0 ? new Date(2026, 11, 18, 1, 30) : new Date(2026, 11, 18, 22, 30);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    const yesterday = localISO(new Date(2026, 11, 17));
    const today = localISO(now);
    const { container } = render(
      <KanbanBoard
        columns={columns}
        items={[
          { key: 'a', title: 'Due yesterday', column: 'todo', due: yesterday },
          { key: 'b', title: 'Due today', column: 'todo', due: today },
        ]}
      />
    );
    const dueOf = (key) => container.querySelector(`[data-kanban-card="${key}"] .bg-danger\\/10`);
    expect(dueOf('a')).not.toBeNull();
    expect(dueOf('b')).toBeNull();
  });

  it('a press cancelled by the browser (touch scroll) does not open the card on the next tap elsewhere', () => {
    const onItemClick = vi.fn();
    const { container } = render(<KanbanBoard columns={columns} items={[{ key: 'a', title: 'Card', column: 'todo' }]} onItemClick={onItemClick} />);
    const card = container.querySelector('[data-kanban-card="a"]');
    fireEvent.pointerDown(card, { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
    });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }));
    });
    expect(onItemClick).not.toHaveBeenCalled();
  });

  it('a press does not open the card after the board unmounted', () => {
    const onItemClick = vi.fn();
    const { container, unmount } = render(<KanbanBoard columns={columns} items={[{ key: 'a', title: 'Card', column: 'todo' }]} onItemClick={onItemClick} />);
    fireEvent.pointerDown(container.querySelector('[data-kanban-card="a"]'), { button: 0, clientX: 10, clientY: 10, pointerId: 1 });
    unmount();
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
    });
    expect(onItemClick).not.toHaveBeenCalled();
  });
});

describe('PullToRefresh', () => {
  const pullDown = (el) => {
    const at = (type, clientY) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX: 5, clientY, button: 0, pointerType: 'mouse' }));
    act(() => {
      at('pointerdown', 0);
      at('pointermove', 200);
      at('pointermove', 400);
    });
    act(() => {
      at('pointerup', 400);
    });
  };

  it('a failed onRefresh does not show the done state nor leave an unhandled rejection', async () => {
    const onRefresh = vi.fn(() => Promise.reject(new Error('offline')));
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const { container } = render(
        <PullToRefresh mouse onRefresh={onRefresh} height={200}>
          <p>list</p>
        </PullToRefresh>
      );
      const root = container.firstChild;
      pullDown(root);
      expect(onRefresh).toHaveBeenCalledTimes(1);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(unhandled).not.toHaveBeenCalled();
      expect(root.textContent).not.toMatch(/Updated/i);
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });
});

describe('PrintLayout printSheet', () => {
  it('prints what is drawn on a canvas inside the sheet (e.g. a Signature) and the typed field values', () => {
    const drawn = [];
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () {
      return { drawImage: (src) => drawn.push([this, src]) };
    });
    const before = window.print;
    const print = vi.fn();
    window.print = print;
    try {
      const sheet = document.createElement('div');
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 20;
      const note = document.createElement('textarea');
      sheet.append(canvas, note);
      document.body.appendChild(sheet);
      note.value = 'typed later';
      let copy = null;
      print.mockImplementation(() => {
        copy = document.querySelector('.eui-print-portal');
        expect(copy.querySelector('textarea').value).toBe('typed later');
      });
      printSheet(sheet);
      const clone = copy.querySelector('canvas');
      expect(drawn).toEqual([[clone, canvas]]);
      sheet.remove();
    } finally {
      getContext.mockRestore();
      window.print = before;
    }
  });
});

describe('EditableGrid', () => {
  it('the Enter that confirms an input method word does not end the edit', () => {
    const onChange = vi.fn();
    const { container } = render(<EditableGrid columns={[{ key: 'name', title: 'Name' }]} defaultValue={[{ key: 1, name: '' }]} onChange={onChange} />);
    const grid = container.querySelector('[role="grid"]');
    fireEvent.keyDown(grid, { key: 'Enter' });
    const input = container.querySelector('input');
    fireEvent.change(input, { target: { value: 'kanji' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true, keyCode: 229 });
    expect(container.querySelector('input')).not.toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(container.querySelector('input'), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('Signature', () => {
  const saved = 'data:image/png;base64,c2F2ZWQ=';

  it('undo does not erase a signature that came from outside', () => {
    const onChange = vi.fn();
    const { container } = render(<Signature defaultValue={saved} onChange={onChange} />);
    const undo = container.querySelector('[data-slot="signature-undo"]');
    if (undo) fireEvent.click(undo);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('undoing the only stroke drawn over a saved signature brings the saved one back', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);
    const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => 'data:image/png;base64,bmV3');
    try {
      const onChange = vi.fn();
      const { container } = render(<Signature defaultValue={saved} onChange={onChange} />);
      const canvas = container.querySelector('canvas');
      fireEvent.pointerDown(canvas, { button: 0, clientX: 5, clientY: 5, pointerId: 1 });
      fireEvent.pointerUp(canvas, { pointerId: 1 });
      expect(onChange).toHaveBeenLastCalledWith('data:image/png;base64,bmV3');
      fireEvent.click(container.querySelector('[data-slot="signature-undo"]'));
      expect(onChange).toHaveBeenLastCalledWith(saved);
    } finally {
      getContext.mockRestore();
      toDataURL.mockRestore();
    }
  });
});

describe('LineItems', () => {
  it('writes percentages in the summary with the locale decimal separator, like TaxSummary', () => {
    const { container } = render(<LineItems value={[{ key: 1, item: 'Kertas', qty: 1, price: 1000 }]} discount={0.125} discountType="percent" taxRate={0.115} />);
    expect(container.textContent).toContain('12,5%');
    expect(container.textContent).toContain('11,5%');
    expect(container.textContent).not.toContain('12.5%');
  });
});
