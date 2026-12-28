// Tree: focus ring, selected mark, checkbox edge, search announcement, empty / no-match message,
// wrapping titles, loadData (loading / failed rows with retry), roles in a checkable tree, root id.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import Tree from '@/components/Tree/Tree.tsx';
import TreeSelect from '@/components/TreeSelect/TreeSelect.tsx';

const ORG = [
  {
    key: 'hq',
    title: 'Kantor Pusat',
    children: [
      { key: 'fin', title: 'Keuangan' },
      { key: 'it', title: 'Teknologi' },
    ],
  },
];
const rowOf = (name) => screen.getAllByRole('treeitem').find((r) => r.textContent.startsWith(name));
const classes = (el) => el.className.split(/\s+/);

describe('Tree look (contrast and non-color marks)', () => {
  it('the keyboard row gets a full-strength ring in light and dark mode', () => {
    render(<Tree aria-label="Org" treeData={ORG} defaultExpandAll />);
    const tree = screen.getByRole('tree');
    tree.matches = () => true; // jsdom has no :focus-visible
    fireEvent.focus(tree);
    fireEvent.keyDown(tree, { key: 'ArrowDown' });
    const cls = classes(rowOf('Keuangan'));
    expect(cls).toContain('ring-2');
    expect(cls).toContain('ring-primary');
    expect(cls).toContain('dark:ring-primary-light');
    expect(cls.some((c) => /^ring-primary\/\d+$/.test(c))).toBe(false);
  });

  it('a selected row has a bar and bold text, not only a color', () => {
    render(<Tree aria-label="Org" treeData={ORG} defaultExpandAll defaultSelectedKeys={['fin']} />);
    const cls = classes(rowOf('Keuangan'));
    expect(cls).toContain('font-medium');
    expect(cls).toContain('before:bg-primary');
    expect(cls).toContain('before:w-[3px]');
    expect(classes(rowOf('Teknologi'))).not.toContain('before:bg-primary');
  });

  it('an empty checkbox has a 3:1 edge; half and full stay different', () => {
    const { container } = render(<Tree aria-label="Org" treeData={ORG} defaultExpandAll checkable defaultCheckedKeys={['fin']} />);
    const boxes = [...container.querySelectorAll('[data-slot="tree-checkbox"]')];
    const [half, full, empty] = boxes;
    expect(classes(empty)).toContain('border-ink/55');
    expect(classes(empty)).toContain('dark:border-ink-dark/55');
    expect(half.querySelector('svg')).toBeTruthy();
    expect(full.querySelector('svg')).toBeTruthy();
    expect(half.innerHTML).not.toBe(full.innerHTML);
  });

  it('long titles wrap instead of being cut off', () => {
    const { container } = render(<Tree aria-label="Org" treeData={ORG} />);
    const title = container.querySelector('[data-slot="tree-title"]');
    expect(classes(title)).not.toContain('truncate');
    expect(classes(title)).toContain('break-words');
  });

  it('indentation is smaller on narrow screens and the arrow grows on touch screens', () => {
    const { container } = render(<Tree aria-label="Org" treeData={ORG} defaultExpandAll />);
    const indent = rowOf('Keuangan').querySelector('span[aria-hidden="true"]');
    expect(classes(indent)).toEqual(expect.arrayContaining(['w-4', 'sm:w-6']));
    const sw = container.querySelector('[data-slot="tree-switcher"]');
    expect(sw.className).toContain('pointer-coarse:after:-left-5');
    expect(classes(rowOf('Kantor Pusat'))).toContain('pointer-coarse:min-h-11');
  });
});

describe('Tree roles', () => {
  it('a checkable tree sets aria-checked only, not aria-selected', () => {
    render(<Tree aria-label="Org" treeData={ORG} checkable />);
    const row = rowOf('Kantor Pusat');
    expect(row).toHaveAttribute('aria-checked', 'false');
    expect(row).not.toHaveAttribute('aria-selected');
  });

  it('a selectable tree still sets aria-selected', () => {
    render(<Tree aria-label="Org" treeData={ORG} />);
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-selected', 'false');
  });

  it('id names the root; row ids start with it', () => {
    render(<Tree id="org" aria-label="Org" treeData={ORG} />);
    expect(screen.getByRole('tree')).toHaveAttribute('id', 'org');
    expect(rowOf('Kantor Pusat')).toHaveAttribute('id', 'org-hq');
  });
});

describe('Tree search feedback', () => {
  it('announces the number of results after typing stops', async () => {
    const { rerender } = render(<Tree aria-label="Org" treeData={ORG} searchValue="" />);
    const live = document.querySelector('[role="status"][aria-live="polite"]');
    expect(live.textContent).toBe('');
    rerender(<Tree aria-label="Org" treeData={ORG} searchValue="an" />);
    await waitFor(() => expect(live.textContent).toBe('2 results'), { timeout: 3000 });
    rerender(<Tree aria-label="Org" treeData={ORG} searchValue="" />);
    await waitFor(() => expect(live.textContent).toBe(''));
  });

  it('announceResults={false} leaves the live region out', () => {
    render(<Tree aria-label="Org" treeData={ORG} searchValue="an" announceResults={false} />);
    expect(document.querySelector('[aria-live="polite"]')).toBeNull();
  });

  it('no match says so (not "no data"), outside a tree role', () => {
    render(<Tree aria-label="Org" treeData={ORG} searchValue="zzz" />);
    expect(screen.queryByRole('tree')).toBeNull();
    const group = screen.getByRole('group', { name: 'Org' });
    expect(group).toHaveTextContent('Nothing matches "zzz"');
    expect(group.querySelector('[data-slot="tree-empty"]')).toHaveAttribute('role', 'status');
  });

  it('no data keeps the empty text', () => {
    render(<Tree aria-label="Org" treeData={[]} />);
    expect(screen.getByRole('group', { name: 'Org' })).toHaveTextContent('No data');
  });
});

describe('Tree loadData', () => {
  const LAZY = [{ key: 'hq', title: 'Kantor Pusat', isLeaf: false }];

  function Lazy({ loader }) {
    const [data, setData] = useState(LAZY);
    return (
      <Tree
        aria-label="Org"
        treeData={data}
        loadData={async (node) => {
          await loader(node);
          setData([{ ...node, children: [{ key: 'fin', title: 'Keuangan' }] }]);
        }}
      />
    );
  }

  it('shows a loading row, then the children', async () => {
    let resolve;
    const loader = vi.fn(() => new Promise((r) => (resolve = r)));
    render(<Lazy loader={loader} />);
    fireEvent.click(rowOf('Kantor Pusat'));
    // selecting does not open; the arrow does
    fireEvent.click(rowOf('Kantor Pusat').querySelector('[data-slot="tree-switcher"]'));
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(1));
    expect(rowOf('Kantor Pusat')).toHaveAttribute('aria-busy', 'true');
    expect(rowOf('Loading')).toHaveAttribute('aria-disabled', 'true');
    await act(async () => resolve());
    await screen.findByText('Keuangan');
    expect(screen.queryByText('Loading…')).toBeNull();
    expect(rowOf('Kantor Pusat')).not.toHaveAttribute('aria-busy');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('a failed load shows a row whose Enter retries', async () => {
    let attempt = 0;
    const loader = vi.fn(() => (++attempt === 1 ? Promise.reject(new Error('x')) : Promise.resolve()));
    render(<Lazy loader={loader} />);
    const tree = screen.getByRole('tree');
    fireEvent.keyDown(tree, { key: 'ArrowRight' });
    await screen.findByText('Could not load.');
    expect(rowOf('Could not load.')).toHaveTextContent('Retry');
    fireEvent.keyDown(tree, { key: 'ArrowDown' });
    expect(tree.getAttribute('aria-activedescendant')).toBe(rowOf('Could not load.').id);
    fireEvent.keyDown(tree, { key: 'Enter' });
    await screen.findByText('Keuangan');
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('does not set state after unmount', async () => {
    let reject;
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<Tree aria-label="Org" treeData={LAZY} defaultExpandedKeys={['hq']} loadData={() => new Promise((_, r) => (reject = r))} />);
    await waitFor(() => expect(reject).toBeTypeOf('function'));
    unmount();
    await act(async () => reject(new Error('late')));
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });
});

describe('TreeSelect forwards loadData', () => {
  it('loads children when a branch opens in the dropdown', async () => {
    const loadData = vi.fn(() => Promise.resolve());
    render(<TreeSelect aria-label="Unit" treeData={[{ key: 'hq', title: 'Kantor Pusat', isLeaf: false }]} treeDefaultExpandedKeys={['hq']} loadData={loadData} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Unit' }));
    await waitFor(() => expect(loadData).toHaveBeenCalledWith(expect.objectContaining({ key: 'hq' })));
  });
});
