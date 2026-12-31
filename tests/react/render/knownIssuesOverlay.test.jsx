// DocumentHeader: the confirm dialog shows a failure and follows the action. Transfer: stacks by its own width.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import DocumentHeader from '@/components/DocumentHeader/DocumentHeader.tsx';
import Dropdown from '@/components/Dropdown/Dropdown.tsx';
import Transfer from '@/components/Transfer/Transfer.tsx';

afterEach(() => cleanup());

const click = async (name) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

describe('DocumentHeader confirm', () => {
  it('stays open with the reason when the action fails, and a retry clears it', async () => {
    let calls = 0;
    const onClick = vi.fn(() => (++calls === 1 ? Promise.reject(new Error('Server tidak menjawab')) : Promise.resolve()));
    render(<DocumentHeader number="PO-001" actions={[{ key: 'cancel', label: 'Batalkan PO', confirm: { okText: 'Ya, batalkan' }, onClick }]} />);
    await click('Batalkan PO');
    await click('Ya, batalkan');
    expect(screen.getByRole('alert')).toHaveTextContent('Server tidak menjawab. That did not go through, please try again.');
    await click('Ya, batalkan');
    expect(onClick).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // opened again: the old failure is gone
    await click('Batalkan PO');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the action as it is now, and keeps its last look when it is gone', async () => {
    const header = (content, onClick) => <DocumentHeader number="PO-001" actions={content ? [{ key: 'cancel', label: 'Batalkan PO', confirm: { content, okText: 'Ya' }, onClick }] : []} />;
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(header('Vendor akan diberi tahu', first));
    await click('Batalkan PO');
    rerender(header('Sudah ada barang diterima', second));
    expect(screen.getByRole('dialog')).toHaveTextContent('Sudah ada barang diterima');
    rerender(header(null));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    rerender(header('Sudah ada barang diterima', second));
    await click('Ya');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('Dropdown', () => {
  it('opens on the first item that can be picked, or on the first one when none can', () => {
    const open = (items) => {
      render(<Dropdown trigger={['click']} menu={{ items }}><button type="button">Aksi</button></Dropdown>);
      fireEvent.click(screen.getByRole('button', { name: 'Aksi' }), { detail: 0 });
    };
    open([{ key: 'a', label: 'Arsipkan', disabled: true }, { key: 'b', label: 'Buka' }]);
    expect(document.activeElement).toHaveTextContent('Buka');
    cleanup();
    open([{ key: 'a', label: 'Arsipkan', disabled: true }]);
    expect(document.activeElement).toHaveTextContent('Arsipkan');
  });
});

describe('Transfer', () => {
  it('stacks its lists when the box it sits in is narrow, whatever the window', () => {
    const original = globalThis.ResizeObserver;
    const seen = [];
    globalThis.ResizeObserver = class {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        seen.push([el, this.cb]);
      }
      unobserve() {}
      disconnect() {}
    };
    try {
      const { container } = render(<Transfer dataSource={[{ key: '1', title: 'Budi' }]} render={(i) => i.title} />);
      const root = container.querySelector('[data-slot="transfer"], [data-slot="transfer-root"]') ?? container.firstElementChild;
      const resize = (width) => act(() => seen.filter(([el]) => el === root).forEach(([, cb]) => cb([{ target: root, contentRect: { width } }])));
      expect(root.className).not.toContain('grid-cols-1');
      resize(400);
      expect(root.className).toContain('grid-cols-1');
      resize(700);
      expect(root.className).not.toContain('grid-cols-1');
    } finally {
      globalThis.ResizeObserver = original;
    }
  });
});
