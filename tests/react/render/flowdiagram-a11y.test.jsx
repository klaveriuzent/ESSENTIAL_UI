// FlowDiagram without a pointer: link steps and manage links from the step menu, Shift+arrow moves a step,
// status names from the locale, readable links, loading / empty / error states and the shortcuts help.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import FlowDiagram from '@/components/FlowDiagram/FlowDiagram.tsx';
import idID from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

vi.setConfig({ testTimeout: 30000 }); // menus and portals are slow under parallel load
afterEach(() => cleanup());

const nodes = [
  { key: 'a', title: 'Submit', status: 'done', x: 0, y: 0 },
  { key: 'b', title: 'Approve', status: 'running', x: 200, y: 0 },
  { key: 'c', title: 'Pay', status: 'waiting', x: 400, y: 0 },
];
const card = (container, key) => container.querySelector(`[data-flow-node="${key}"]`);
// a contextmenu with no press before it: the keyboard (Shift+F10) path
const openMenu = (container, key) => fireEvent.contextMenu(card(container, key));
const openSub = (name) => {
  const item = screen.getByRole('menuitem', { name: new RegExp(name) });
  item.focus();
  fireEvent.keyDown(item, { key: 'ArrowRight' });
};
const pick = (name) => fireEvent.click(screen.getByRole('menuitem', { name: new RegExp(`^${name}`) }));

describe('FlowDiagram from the keyboard', () => {
  it('links two steps with Connect to, through canConnect', () => {
    const onChange = vi.fn();
    const { container } = render(<FlowDiagram editable nodes={nodes} edges={[]} onChange={onChange} canConnect={(e) => e.to !== 'a'} />);
    openMenu(container, 'b');
    openSub('Connect to');
    expect(screen.getByRole('menuitem', { name: /^Submit/ }).getAttribute('aria-disabled')).toBe('true'); // refused by canConnect
    pick('Pay');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ edges: [{ from: 'b', to: 'c' }] }), { type: 'connect', edge: { from: 'b', to: 'c' } });
  });

  it('picks the output first when a step has several', () => {
    const onChange = vi.fn();
    const branch = [{ key: 'q', title: 'Amount', outputs: ['yes', 'no'], x: 0, y: 0 }, ...nodes.slice(1)];
    const { container } = render(<FlowDiagram editable nodes={branch} edges={[]} onChange={onChange} />);
    openMenu(container, 'q');
    openSub('Connect to');
    openSub('no');
    pick('Pay');
    expect(onChange.mock.calls.at(-1)[1]).toEqual({ type: 'connect', edge: { from: 'q', to: 'c', fromPort: 'no' } });
  });

  it('selects, relabels and deletes a link from Outgoing links; the link is read out', async () => {
    const onChange = vi.fn();
    const { container } = render(<FlowDiagram editable nodes={nodes} edges={[{ from: 'a', to: 'b', label: 'ok' }]} onChange={onChange} />);
    expect(card(container, 'a').getAttribute('aria-label')).toContain('leads to: Approve (ok)');
    openMenu(container, 'a');
    openSub('Outgoing links');
    openSub('Approve');
    pick('Select');
    await waitFor(() => expect(screen.getAllByRole('status').some((s) => s.textContent === 'Submit → Approve, ok')).toBe(true));
    // Delete removes the selected link
    fireEvent.keyDown(container.querySelector('[data-slot="flow-diagram"]'), { key: 'Delete' });
    expect(onChange.mock.calls.at(-1)[1]).toEqual({ type: 'delete', edge: { from: 'a', to: 'b', label: 'ok' } });
  });

  it('edits a link label from the step menu', async () => {
    const onChange = vi.fn();
    const { container } = render(<FlowDiagram editable nodes={nodes} edges={[{ from: 'a', to: 'b' }]} onChange={onChange} />);
    openMenu(container, 'a');
    openSub('Outgoing links');
    openSub('Approve');
    pick('Edit label');
    const input = await screen.findByRole('textbox', { name: 'Edit label: Submit → Approve' });
    fireEvent.change(input, { target: { value: 'fine' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange.mock.calls.at(-1)[1]).toEqual({ type: 'label', index: 0, edge: { from: 'a', to: 'b' }, label: 'fine' });
  });

  it('Shift+arrow moves the selected step', () => {
    const onChange = vi.fn();
    const { container } = render(<FlowDiagram editable nodes={nodes} edges={[]} onChange={onChange} />);
    fireEvent.focus(card(container, 'b'));
    fireEvent.keyDown(container.querySelector('[data-slot="flow-diagram"]'), { key: 'ArrowRight', shiftKey: true });
    expect(onChange.mock.calls.at(-1)[1]).toEqual({ type: 'move', key: 'b', x: 210, y: 0 });
  });

  it('shows a more-actions button beside the selected step', () => {
    const { container } = render(<FlowDiagram editable nodes={nodes} edges={[]} />);
    fireEvent.focus(card(container, 'a'));
    fireEvent.click(screen.getByRole('button', { name: 'More actions: Submit' }));
    expect(screen.getByRole('menuitem', { name: /Connect to/ })).toBeTruthy();
  });
});

describe('FlowDiagram texts and look', () => {
  it('reads status names from the locale', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <FlowDiagram nodes={nodes} edges={[{ from: 'a', to: 'b' }]} />
      </ConfigProvider>
    );
    expect(card(container, 'a').getAttribute('aria-label')).toBe('Submit, Selesai menuju: Approve');
    const list = container.querySelector('ol.sr-only').textContent;
    expect(list).toContain('Approve, Berjalan');
    expect(list).toContain('Pay, Menunggu');
    expect(list).not.toMatch(/done|running|waiting|failed/);
  });

  it('draws idle links and their arrows at a contrast of 3:1 or more', () => {
    const { container } = render(<FlowDiagram nodes={nodes} edges={[{ from: 'b', to: 'c', label: 'next' }]} />);
    expect(container.querySelector('[data-slot="flow-diagram-edge"] path').getAttribute('class')).toContain('stroke-ink/55');
    expect(container.querySelector('marker[id$="-idle"] path').getAttribute('class')).toContain('fill-ink/55');
    expect(container.querySelector('[data-slot="flow-diagram-label"]').getAttribute('class')).toContain('fill-ink/75');
  });

  it('lets a finger on the background scroll the page; steps still take every touch', () => {
    const { container } = render(<FlowDiagram nodes={nodes} edges={[]} />);
    expect(container.querySelector('[data-slot="flow-diagram"]').className).toContain('touch-pan-y');
    expect(card(container, 'a').className).toContain('touch-none');
  });

  it('has a shortcuts help and describes the keys to screen readers', () => {
    const { container } = render(<FlowDiagram nodes={nodes} edges={[]} />);
    const root = container.querySelector('[data-slot="flow-diagram"]');
    expect(document.getElementById(root.getAttribute('aria-describedby')).textContent).toContain('Shift+F10');
    const help = screen.getByRole('button', { name: 'Shortcuts' });
    fireEvent.click(help);
    expect(help.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'Shortcuts' }).textContent).toContain('Arrow keys');
    fireEvent.keyDown(root, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Shortcuts' })).toBeNull();
  });
});

describe('FlowDiagram states', () => {
  it('shows loading, error and empty', () => {
    const { container, rerender } = render(<FlowDiagram nodes={[]} loading />);
    expect(container.querySelector('[data-slot="flow-diagram"]').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading the diagram...')).toBeTruthy();
    rerender(<FlowDiagram nodes={[]} error="Could not load" />);
    expect(screen.getByRole('alert').textContent).toContain('Could not load');
    rerender(<FlowDiagram nodes={[]} />);
    expect(screen.getByText('No steps yet')).toBeTruthy();
    rerender(<FlowDiagram nodes={[]} empty={false} />);
    expect(screen.queryByText('No steps yet')).toBeNull();
  });

  it('offers Add step on an empty editor', () => {
    const onChange = vi.fn();
    render(<FlowDiagram nodes={[]} editable empty="Nothing here" onChange={onChange} />);
    expect(screen.getByText('Nothing here')).toBeTruthy();
    // the toolbar has one too; the empty state's is the second
    const add = screen.getAllByRole('button', { name: /Add step/ });
    expect(add.length).toBe(2);
    act(() => add[1].click());
    act(() => screen.getByRole('menuitem', { name: /New step/ }).click());
    expect(onChange.mock.calls.at(-1)[1].type).toBe('add');
  });
});
