// Tree and TreeSelect with cascading checks: rows that cannot be pressed (disabled, disableCheckbox) but are checked.
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tree from '@/components/Tree/Tree.tsx';
import TreeSelect from '@/components/TreeSelect/TreeSelect.tsx';

const DATA = [
  { key: 'p', title: 'Parent', children: [{ key: 'a', title: 'A' }, { key: 'x', title: 'X', disabled: true }, { key: 'y', title: 'Y', disableCheckbox: true }] },
  { key: 'q', title: 'Locked parent', disabled: true, children: [{ key: 'b', title: 'B' }, { key: 'c', title: 'C' }] },
];
const row = (key) => document.querySelector(`[role="treeitem"][data-key="${key}"]`);
const states = () => Object.fromEntries([...document.querySelectorAll('[role="treeitem"]')].map((r) => [r.dataset.key, r.getAttribute('aria-checked')]));
const press = (key) => fireEvent.click(row(key).querySelector('[data-slot="tree-checkbox"]'));
const last = (fn) => fn.mock.calls.at(-1);

describe('Tree: locked rows that are checked', () => {
  it('uncontrolled: they show it, a press on them does nothing, and onCheck keeps them', () => {
    const onCheck = vi.fn();
    render(<Tree aria-label="t" treeData={DATA} checkable defaultExpandAll defaultCheckedKeys={['x', 'y']} onCheck={onCheck} />);
    expect(states()).toEqual({ p: 'mixed', a: 'false', x: 'true', y: 'true', q: 'false', b: 'false', c: 'false' });
    expect(row('x').querySelector('[data-slot="tree-checkbox"] svg')).toBeTruthy();
    press('x');
    press('y');
    expect(onCheck).not.toHaveBeenCalled();
    press('p');
    expect(last(onCheck)[0]).toEqual(['p', 'a', 'x', 'y']);
    press('p');
    expect(last(onCheck)[0]).toEqual(['x', 'y']);
    expect(last(onCheck)[1]).toMatchObject({ checked: false, halfCheckedKeys: ['p'] });
    expect(states()).toMatchObject({ p: 'mixed', a: 'false', x: 'true', y: 'true' });
    press('b');
    expect(last(onCheck)[0]).toEqual(['x', 'y', 'b']);
    expect(last(onCheck)[1].halfCheckedKeys).toEqual(['p', 'q']);
  });

  it('controlled: a locked parent follows its children when the keys come back from onCheck', () => {
    const onCheck = vi.fn();
    function Demo() {
      const [keys, setKeys] = useState(['q']);
      return (
        <Tree aria-label="t" treeData={DATA} checkable defaultExpandAll checkedKeys={keys} onCheck={(k, info) => { setKeys(k); onCheck(k, info); }} />
      );
    }
    render(<Demo />);
    expect(states()).toMatchObject({ q: 'true', b: 'true', c: 'true' });
    press('q');
    expect(onCheck).not.toHaveBeenCalled();
    press('b');
    expect(states()).toMatchObject({ q: 'mixed', b: 'false', c: 'true' });
    expect(last(onCheck)[0]).toEqual(['c']);
    expect(last(onCheck)[1].halfCheckedKeys).toEqual(['q']);
    press('b');
    expect(states()).toMatchObject({ q: 'true', b: 'true', c: 'true' });
    expect(last(onCheck)[0]).toEqual(['q', 'b', 'c']);
  });

  it('checkStrictly: every row stands alone and the locked ones stay', () => {
    const onCheck = vi.fn();
    render(<Tree aria-label="t" treeData={DATA} checkable checkStrictly defaultExpandAll defaultCheckedKeys={['x', 'q']} onCheck={onCheck} />);
    expect(states()).toEqual({ p: 'false', a: 'false', x: 'true', y: 'false', q: 'true', b: 'false', c: 'false' });
    press('p');
    press('b');
    press('b');
    expect(last(onCheck)[0]).toEqual(['p', 'x', 'q']);
    expect(last(onCheck)[1].halfCheckedKeys).toEqual([]);
  });
});

describe('TreeSelect: locked values', () => {
  const show = (props) => {
    const onChange = vi.fn();
    render(<TreeSelect aria-label="Unit" treeData={DATA} treeCheckable treeDefaultExpandAll allowClear onChange={onChange} {...props} />);
    return onChange;
  };
  const open = () => fireEvent.click(screen.getByRole('combobox', { name: 'Unit' }));

  it('shows them checked and keeps them in the value, with every strategy', () => {
    for (const [strategy, want] of [['child', ['a', 'x']], ['parent', ['p', 'x']], ['all', ['p', 'a', 'x']]]) {
      const onChange = vi.fn();
      const { unmount } = render(<TreeSelect aria-label="Unit" treeData={DATA} treeCheckable treeDefaultExpandAll showCheckedStrategy={strategy} defaultValue={['x']} onChange={onChange} />);
      open();
      expect(states()).toMatchObject({ p: 'mixed', x: 'true' });
      press('p');
      expect(last(onChange)[0]).toEqual(want);
      expect(states()).toMatchObject({ p: 'true', a: 'true', x: 'true', y: 'false' });
      press('p');
      expect(last(onChange)[0]).toEqual(['x']);
      unmount();
    }
  });

  it('a locked tag has no remove button; Backspace and Clear leave it', async () => {
    const user = userEvent.setup();
    const onChange = show({ defaultValue: ['a', 'b', 'x'] });
    expect(screen.queryByRole('button', { name: 'Remove X' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove A' })).toBeTruthy();
    screen.getByRole('combobox', { name: 'Unit' }).focus();
    await user.keyboard('{Backspace}');
    expect(last(onChange)[0]).toEqual(['a', 'x']);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(last(onChange)[0]).toEqual(['x']);
    // nothing left to clear or remove
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    const calls = onChange.mock.calls.length;
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenCalledTimes(calls);
  });

  it('removing a tag moves the focus to the next one that can be removed', async () => {
    const user = userEvent.setup();
    show({ defaultValue: ['x', 'a', 'b', 'c'] });
    await user.click(screen.getByRole('button', { name: 'Remove A' }));
    expect(screen.getByRole('button', { name: 'Remove B' })).toHaveFocus();
  });

  it('several values without checkboxes: a disabled one can still be removed, as before', async () => {
    const onChange = show({ treeCheckable: false, multiple: true, defaultValue: ['x', 'a'] });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Remove X' }));
    expect(last(onChange)[0]).toEqual(['a']);
  });
});
