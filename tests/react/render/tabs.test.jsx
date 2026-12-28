// Tabs: focus after closing, Delete, cancelable close, scroll arrows, status / disabled reason,
// scrolling the active tab into view for every type.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tabs from '@/components/Tabs/Tabs.tsx';

const START = [
  { key: 'a', label: 'Alfa', children: 'Isi A' },
  { key: 'b', label: 'Beta', children: 'Isi B' },
  { key: 'c', label: 'Gama', children: 'Isi C', closable: false },
];

function Editable({ initial = START, onEditSpy, keep, hideAdd }) {
  const [items, setItems] = useState(initial);
  const [active, setActive] = useState(initial[0]?.key);
  return (
    <Tabs
      type="editable-card"
      items={items}
      activeKey={active}
      onChange={setActive}
      hideAdd={hideAdd}
      onEdit={(key, action) => {
        onEditSpy?.(key, action);
        if (action !== 'remove') return undefined;
        if (keep) return false;
        setItems((list) => list.filter((i) => i.key !== key));
        return undefined;
      }}
    />
  );
}

const restore = [];
afterEach(() => {
  cleanup();
  while (restore.length) restore.pop()();
});
/** Fakes the size of every tab list: `client` px visible of `scroll` px. */
function fakeOverflow(client, scroll) {
  for (const [name, value] of [
    ['clientWidth', client],
    ['scrollWidth', scroll],
  ]) {
    const old = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get() {
        return this.getAttribute('role') === 'tablist' ? value : 0;
      },
    });
    restore.push(() => (old ? Object.defineProperty(HTMLElement.prototype, name, old) : delete HTMLElement.prototype[name]));
  }
}

describe('Tabs: closing', () => {
  it('× moves focus to the now active tab, not the page', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.click(screen.getByRole('button', { name: 'Close Alfa' }));
    expect(screen.queryByRole('tab', { name: 'Alfa' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus();
  });

  it('Delete closes the focused closable tab and focuses the next active one', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Editable onEditSpy={spy} />);
    screen.getByRole('tab', { name: 'Alfa' }).focus();
    await user.keyboard('{Delete}');
    expect(spy).toHaveBeenCalledWith('a', 'remove');
    expect(screen.getByRole('tab', { name: 'Beta' })).toHaveFocus();
    // closable: false does nothing
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Gama' })).toHaveFocus();
    spy.mockClear();
    await user.keyboard('{Delete}');
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Gama' })).toBeInTheDocument();
  });

  it('closing the last tab focuses the + button', async () => {
    const user = userEvent.setup();
    render(<Editable initial={[{ key: 'x', label: 'Satu' }]} />);
    await user.click(screen.getByRole('button', { name: 'Close Satu' }));
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Add tab' })).toHaveFocus();
  });

  it('onEdit returning false keeps the tab and the active tab', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs type="editable-card" items={START} onChange={onChange} onEdit={() => false} />);
    await user.click(screen.getByRole('button', { name: 'Close Alfa' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { name: 'Alfa' })).toHaveAttribute('aria-selected', 'true');
  });

  it('× is not a Tab stop; the tab says Delete closes it; labelText names a non-string label', () => {
    render(<Tabs type="editable-card" items={[{ key: 'r', label: <b>Rapat</b>, labelText: 'Rapat' }, { key: 's', label: <i>S</i> }]} />);
    expect(screen.getByRole('button', { name: 'Close Rapat' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'Close tab' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-keyshortcuts', 'Delete');
  });
});

describe('Tabs: overflow', () => {
  it('no arrows when the tabs fit', () => {
    render(<Tabs items={START} />);
    expect(document.querySelector('[data-slot="tabs-scroll"]')).toBeNull();
  });

  it('arrows and faded edge when the tabs do not fit; the arrow scrolls the strip', () => {
    fakeOverflow(300, 900);
    render(<Tabs items={START} />);
    const back = screen.getByRole('button', { name: 'Show earlier tabs' });
    const forward = screen.getByRole('button', { name: 'Show more tabs' });
    expect(back).toBeDisabled();
    expect(forward).toBeEnabled();
    expect(forward).toHaveAttribute('tabindex', '-1');
    const list = screen.getByRole('tablist');
    expect(list.className).toContain('mask-image');
    fireEvent.click(forward);
    expect(list.scrollLeft).toBe(240);
    fireEvent.scroll(list);
    expect(back).toBeEnabled();
  });

  it.each(['card', 'editable-card', 'line'])('%s: a tab chosen from outside is scrolled into the strip', (type) => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      if (this.getAttribute('role') === 'tablist') return { left: 0, right: 300, top: 0, bottom: 40, width: 300, height: 40 };
      if (this.id?.endsWith('-tab-c')) return { left: 400, right: 480, top: 0, bottom: 40, width: 80, height: 40 };
      return { left: 0, right: 80, top: 0, bottom: 40, width: 80, height: 40 };
    });
    restore.push(() => spy.mockRestore());
    const { rerender } = render(<Tabs type={type} items={START} activeKey="a" indicator={false} />);
    const list = screen.getByRole('tablist');
    rerender(<Tabs type={type} items={START} activeKey="c" indicator={false} />);
    expect(list.scrollLeft).toBe(180);
  });
});

describe('Tabs: status and disabled reason', () => {
  it('status puts a dot on the tab and a description for screen readers', () => {
    render(
      <Tabs
        items={[
          { key: 'a', label: 'Data', status: 'error' },
          { key: 'b', label: 'Lampiran', status: 'dirty' },
          { key: 'c', label: 'Audit', disabled: true, disabledReason: 'Hanya untuk auditor' },
        ]}
      />
    );
    expect(screen.getByRole('tab', { name: 'Data' })).toHaveAccessibleDescription('Has errors');
    expect(screen.getByRole('tab', { name: 'Lampiran' })).toHaveAccessibleDescription('Unsaved changes');
    expect(document.querySelectorAll('[data-slot="tabs-status"]')).toHaveLength(2);
    const audit = screen.getByRole('tab', { name: 'Audit' });
    expect(audit).toHaveAttribute('aria-disabled', 'true');
    expect(audit).toHaveAttribute('title', 'Hanya untuk auditor');
    expect(audit).toHaveAccessibleDescription('Hanya untuk auditor');
  });
});
