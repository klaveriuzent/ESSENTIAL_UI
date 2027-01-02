// The drawn check: only the box the user ticked, never the ones that change along with it.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';
import Radio from '@/components/Radio/Radio.tsx';
import Table from '@/components/Table/Table.tsx';
import Transfer from '@/components/Transfer/Transfer.tsx';
import Tree from '@/components/Tree/Tree.tsx';
import { CHOICE_PARTS } from '@klaveriuzent/essential-ui-core/recipes/choice.js';

const drawn = (root) => [...root.querySelectorAll('input[type="checkbox"]')].map((i) => i.hasAttribute('data-drawn'));
const endOf = (input) => fireEvent.animationEnd(input.nextElementSibling);

describe('the drawn check', () => {
  it('Checkbox: after a tick, until the animation ends; not when ticked from the start, by the app, or on untick', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Checkbox defaultChecked onChange={onChange}>A</Checkbox>);
    const box = screen.getByRole('checkbox');
    expect(drawn(container)).toEqual([false]);
    fireEvent.click(box);
    expect(drawn(container)).toEqual([false]);
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(drawn(container)).toEqual([true]);
    endOf(box);
    expect(drawn(container)).toEqual([false]);
    rerender(<Checkbox key="b" checked={false} onChange={onChange}>A</Checkbox>);
    rerender(<Checkbox key="b" checked onChange={onChange}>A</Checkbox>);
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(drawn(container)).toEqual([false]);
  });

  it('Radio has no check to draw', () => {
    render(<Radio>R</Radio>);
    fireEvent.click(screen.getByRole('radio'));
    expect(screen.getByRole('radio')).not.toHaveAttribute('data-drawn');
  });

  it('Table and Transfer: select all draws its own check only', () => {
    const { container, unmount } = render(
      <Table columns={[{ title: 'Name', dataIndex: 'n' }]} dataSource={[{ key: 1, n: 'a' }, { key: 2, n: 'b' }]} rowSelection={{}} pagination={false} />
    );
    fireEvent.click(container.querySelector('thead input'));
    expect([...container.querySelectorAll('tbody input')].every((i) => i.checked)).toBe(true);
    expect(drawn(container)).toEqual([true, false, false]);
    unmount();
    const t = render(<Transfer dataSource={[{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }]} render={(i) => i.title} />);
    const [all, a, b] = t.container.querySelectorAll('input[type="checkbox"]');
    fireEvent.click(all);
    expect([a.checked, b.checked]).toEqual([true, true]);
    expect(drawn(t.container).slice(0, 3)).toEqual([true, false, false]);
  });

  it('Tree: the ticked row only, not its children; a check that comes back later stands still', () => {
    const treeData = [{ key: 'p', title: 'P', children: [{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }] }, { key: 'c', title: 'C' }, { key: 'd', title: 'D', disabled: true }];
    const { container } = render(<Tree treeData={treeData} checkable defaultExpandAll defaultCheckedKeys={['c']} />);
    const row = (key) => container.querySelector(`[data-key="${key}"]`);
    const mark = (key) => row(key).querySelector('[data-slot="tree-checkbox"] svg');
    const draws = (key) => !!mark(key)?.getAttribute('class').includes(CHOICE_PARTS.draw);
    const press = (key) => fireEvent.click(row(key).querySelector('[data-slot="tree-checkbox"]'));
    expect(row('c')).toHaveAttribute('aria-checked', 'true');
    expect(draws('c')).toBe(false);
    press('p');
    expect(['p', 'a', 'b'].map((k) => row(k).getAttribute('aria-checked'))).toEqual(['true', 'true', 'true']);
    expect(['p', 'a', 'b', 'c'].map(draws)).toEqual([true, false, false, false]);
    fireEvent.animationEnd(mark('p'));
    expect(draws('p')).toBe(false);
    press('a');
    // partly checked: a dash, never drawn
    expect(row('p')).toHaveAttribute('aria-checked', 'mixed');
    expect(draws('p')).toBe(false);
    press('a');
    expect(['p', 'a'].map(draws)).toEqual([false, true]);
    // closed and opened again: the row is new, its check is not
    const arrow = row('p').querySelector('[data-slot="tree-switcher"]');
    fireEvent.click(arrow);
    fireEvent.click(arrow);
    expect(row('a')).toHaveAttribute('aria-checked', 'true');
    expect(draws('a')).toBe(false);
    press('d');
    expect(row('d')).toHaveAttribute('aria-checked', 'false');
  });
});
