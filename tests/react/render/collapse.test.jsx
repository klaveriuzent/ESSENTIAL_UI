// Collapse: real buttons inside headings, extra outside the button, named arrow in icon mode, locked panels
// with a reason, status marks, hidden="until-found" for closed panels and the reveal event.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Collapse, { COLLAPSE_REVEAL_EVENT } from '@/components/Collapse/Collapse.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const items = [
  { key: 'a', label: 'Shipping', children: 'Body A', extra: <button type="button">Settings</button> },
  { key: 'b', label: 'Payment', children: 'Body B' },
];

describe('Collapse', () => {
  it('puts a real button with aria-expanded inside an h3; headingLevel changes the level', () => {
    const { container, rerender } = render(<Collapse items={items} defaultActiveKey={['a']} />);
    const h = container.querySelectorAll('h3');
    expect(h).toHaveLength(2);
    const btn = screen.getByRole('button', { name: 'Shipping' });
    expect(btn.tagName).toBe('BUTTON');
    expect(btn.closest('h3')).toBe(h[0]);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Payment' }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('region', { name: 'Shipping' })).toBeTruthy();
    rerender(<Collapse items={items} headingLevel={4} />);
    expect(container.querySelectorAll('h4')).toHaveLength(2);
    expect(container.querySelector('h3')).toBeNull();
  });

  it('keeps extra outside the title button; clicking extra does not toggle', () => {
    const onChange = vi.fn();
    render(<Collapse items={items} onChange={onChange} />);
    const title = screen.getByRole('button', { name: 'Shipping' });
    const extra = screen.getByRole('button', { name: 'Settings' });
    expect(title.contains(extra)).toBe(false);
    expect(extra.closest('[data-collapse-toggle]')).toBeNull();
    fireEvent.click(extra);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(title);
    expect(onChange).toHaveBeenLastCalledWith(['a']);
    expect(title.getAttribute('aria-expanded')).toBe('true');
  });

  it('a click anywhere on the title row toggles once', () => {
    const onChange = vi.fn();
    const { container } = render(<Collapse items={items} onChange={onChange} />);
    fireEvent.click(container.querySelector('[data-slot="collapse-header"]'));
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Shipping' }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('names the arrow button in icon mode (expand / collapse + label), in the locale', () => {
    render(
      <ConfigProvider locale={idID}>
        <Collapse collapsible="icon" items={items} />
      </ConfigProvider>
    );
    const arrow = screen.getByRole('button', { name: 'Bentangkan Shipping' });
    expect(arrow.className).toContain('size-6');
    fireEvent.click(arrow);
    expect(screen.getByRole('button', { name: 'Ciutkan Shipping' }).getAttribute('aria-expanded')).toBe('true');
    // the title text itself is not a button in icon mode
    expect(screen.queryByRole('button', { name: 'Shipping' })).toBeNull();
  });

  it('a locked panel stays focusable, says it is unavailable and shows its reason', () => {
    const onChange = vi.fn();
    render(<Collapse onChange={onChange} items={[{ key: 'x', label: 'Audit log', collapsible: 'disabled', disabledReason: 'Only for auditors', children: 'Secret' }]} />);
    const btn = screen.getByRole('button', { name: 'Audit log' });
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    expect(btn.hasAttribute('disabled')).toBe(false);
    expect(btn.hasAttribute('aria-expanded')).toBe(false);
    expect(screen.getByText('Only for auditors').id).toBe(btn.getAttribute('aria-describedby'));
    fireEvent.click(btn);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('marks a panel with errors or unsaved changes in its title', () => {
    render(
      <Collapse
        items={[
          { key: 'a', label: 'Items', status: 'error', children: 'A' },
          { key: 'b', label: 'Notes', status: 'dirty', children: 'B' },
        ]}
      />
    );
    expect(screen.getByRole('button', { name: /Items.*Has errors/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Notes.*Unsaved changes/ })).toBeTruthy();
  });

  it('a closed, mounted panel is hidden="until-found"; beforematch opens it', async () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const { container } = render(<Collapse items={items} defaultActiveKey={['a']} onChange={onChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Shipping' }));
      // closing: still visible for the animation, content inert
      const panel = container.querySelector('[data-collapse-panel="a"]');
      expect(panel.hasAttribute('hidden')).toBe(false);
      expect(panel.firstElementChild.hasAttribute('inert')).toBe(true);
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
      expect(panel.getAttribute('hidden')).toBe('until-found');
      expect(panel.firstElementChild.hasAttribute('inert')).toBe(false);
      act(() => {
        container.querySelector('[data-collapse-panel="a"] [data-slot="collapse-content"]').dispatchEvent(new Event('beforematch', { bubbles: true }));
      });
      expect(onChange).toHaveBeenLastCalledWith(['a']);
      expect(panel.hasAttribute('hidden')).toBe(false);
      expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('the reveal event opens the panel around a field, also in nested Collapses', () => {
    const inner = [{ key: 'in', label: 'Inner', forceRender: true, children: <input aria-label="Qty" /> }];
    render(<Collapse items={[{ key: 'out', label: 'Outer', forceRender: true, children: <Collapse headingLevel={4} items={inner} /> }]} />);
    const field = screen.getByLabelText('Qty');
    act(() => {
      field.dispatchEvent(new Event(COLLAPSE_REVEAL_EVENT, { bubbles: true }));
    });
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Inner' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('accordion: the reveal event opens only that panel', () => {
    const onChange = vi.fn();
    render(<Collapse accordion defaultActiveKey="b" onChange={onChange} items={[{ ...items[0], forceRender: true }, items[1]]} />);
    act(() => {
      screen.getByText('Body A').dispatchEvent(new Event(COLLAPSE_REVEAL_EVENT, { bubbles: true }));
    });
    expect(onChange).toHaveBeenLastCalledWith('a');
  });

  it('activeKey closing a panel that holds the focus moves it to the title; focus elsewhere stays', () => {
    const fields = [
      { key: 'a', label: 'Shipping', children: <input aria-label="City" /> },
      { key: 'b', label: 'Payment', children: <input aria-label="Bank" /> },
    ];
    const { rerender } = render(<Collapse items={fields} activeKey={['a', 'b']} />);
    act(() => screen.getByLabelText('City').focus());
    rerender(<Collapse items={fields} activeKey={['a']} />);
    expect(document.activeElement).toBe(screen.getByLabelText('City'));
    rerender(<Collapse items={fields} activeKey={['b']} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Shipping' }));
  });
});
