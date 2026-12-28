// Transfer: names of the move buttons, focus after a move, the note with Undo, empty vs no match, paging,
// arrow keys, disabled reasons and the plain-text names of rows.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Transfer from '@/components/Transfer/Transfer.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const DATA = [
  { key: 'a', title: 'Andi', description: 'Purchasing' },
  { key: 'b', title: 'Budi', description: 'Keuangan' },
  { key: 'c', title: 'Citra', description: 'Gudang' },
  { key: 'd', title: 'Dewi', description: 'Purchasing' },
];

const box = (name) => screen.getByRole('checkbox', { name: new RegExp(name) });
const rowBox = (title) => screen.getByText(title).closest('label').querySelector('input');

describe('Transfer', () => {
  it('names the move buttons with the count and the target list, never left / right', () => {
    render(<Transfer dataSource={DATA} titles={['Semua user', 'Approver PO']} defaultSelectedKeys={['a', 'b', 'c']} />);
    expect(screen.getByRole('button', { name: 'Move 3 items to Approver PO' })).toBeInTheDocument();
    const back = screen.getByRole('button', { name: 'Move to Semua user' });
    // blocked: still focusable, with the reason as its description
    expect(back).toHaveAttribute('aria-disabled', 'true');
    expect(back).toHaveAccessibleDescription('Tick items first');
  });

  it('falls back to "Selected" / "Available" without titles, and reads text out of element titles', () => {
    const { unmount } = render(<Transfer dataSource={DATA} defaultSelectedKeys={['a']} />);
    expect(screen.getByRole('button', { name: 'Move 1 item to Selected' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select all in Available' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Selected' })).toBeInTheDocument();
    unmount();
    render(<Transfer dataSource={DATA} titles={[<b key="l">Katalog</b>, <span key="r">Kontrak <i>2027</i></span>]} defaultSelectedKeys={['a']} />);
    expect(screen.getByRole('button', { name: 'Move 1 item to Kontrak 2027' })).toBeInTheDocument();
  });

  it('Indonesian texts have no kanan / kiri', () => {
    render(
      <ConfigProvider locale={idID}>
        <Transfer dataSource={DATA} defaultSelectedKeys={['a', 'b']} />
      </ConfigProvider>
    );
    expect(screen.getByRole('button', { name: 'Pindahkan 2 item ke Terpilih' })).toBeInTheDocument();
    expect(screen.getByText('2 dipilih dari 4')).toBeInTheDocument();
    const texts = Object.values(idID.Transfer).map((v) => (typeof v === 'function' ? v(2, 'X', 3) : v)).join(' ');
    expect(texts).not.toMatch(/kanan|kiri/);
  });

  it('an own moveRight text on the locale prop still names the button', () => {
    render(<Transfer dataSource={DATA} defaultSelectedKeys={['a']} locale={{ moveRight: 'Masukkan ke grup' }} />);
    expect(screen.getByRole('button', { name: 'Masukkan ke grup' })).toBeInTheDocument();
  });

  it('after a move: focus on the neighbour row, the move is announced, and Undo brings it back', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Transfer dataSource={DATA} titles={['Semua', 'Approver PO']} onChange={onChange} />);
    await user.click(rowBox('Budi'));
    await user.click(screen.getByRole('button', { name: 'Move 1 item to Approver PO' }));
    expect(onChange).toHaveBeenLastCalledWith(['b'], 'right', ['b']);
    await waitFor(() => expect(document.activeElement).toBe(rowBox('Citra')));
    await waitFor(() => expect(document.querySelector('[data-eui-announcer]')?.textContent).toBe('1 item moved to Approver PO'));
    const note = document.querySelector('[data-slot="transfer-notice"]');
    expect(note).toHaveTextContent('1 item moved to Approver PO');
    await user.click(within(note).getByRole('button', { name: 'Undo' }));
    expect(onChange).toHaveBeenLastCalledWith([], 'left', ['b']);
    expect(screen.getByText('1 item moved to Semua', { selector: 'span' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('[data-slot="transfer-notice"]')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('when the source list empties, focus goes to its search box', async () => {
    const user = userEvent.setup();
    render(<Transfer dataSource={DATA.slice(0, 1)} showSearch />);
    await user.click(rowBox('Andi'));
    await user.click(screen.getByRole('button', { name: 'Move 1 item to Selected' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Search Available' })));
  });

  it('oneWay remove button: plain item name, focus moves to the next remove button', async () => {
    const user = userEvent.setup();
    const data = [{ key: 'x', title: <b>Printer</b> }, { key: 'y', title: 'Toner' }, { key: 'z', title: 'Kertas' }];
    render(<Transfer dataSource={data} defaultTargetKeys={['x', 'y']} oneWay itemLabel={(i) => (i.key === 'y' ? 'Toner hitam' : undefined) ?? 'Printer'} />);
    expect(screen.getByRole('button', { name: 'Remove Printer' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Printer' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Toner hitam' })));
  });

  it('the remove button reads element titles as text without itemLabel', () => {
    render(<Transfer dataSource={[{ key: 'x', title: <b>Printer</b> }]} defaultTargetKeys={['x']} oneWay />);
    expect(screen.getByRole('button', { name: 'Remove Printer' })).toBeInTheDocument();
  });

  it('tells an empty list from a search with no match, and clears the search', async () => {
    const user = userEvent.setup();
    render(<Transfer dataSource={DATA} showSearch />);
    expect(screen.getByText('No items yet')).toBeInTheDocument();
    const search = screen.getByRole('textbox', { name: 'Search Available' });
    await user.type(search, 'xyz');
    expect(screen.getByText('Nothing matches "xyz"')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    await waitFor(() => expect(document.activeElement).toBe(search));
  });

  it('select all names its scope during a search and the header counts hidden ticks', async () => {
    const user = userEvent.setup();
    render(<Transfer dataSource={DATA} showSearch defaultSelectedKeys={['b']} />);
    await user.type(screen.getByRole('textbox', { name: 'Search Available' }), 'purch');
    await user.click(box('Select all 2 results in Available'));
    expect(screen.getByText('3 of 4 selected, 1 hidden by search')).toBeInTheDocument();
  });

  it('pages a long list', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 7 }, (_, i) => ({ key: `k${i}`, title: `Item ${i + 1}` }));
    render(<Transfer dataSource={many} pageSize={3} />);
    expect(screen.getByText('1–3 of 7')).toBeInTheDocument();
    expect(screen.queryByText('Item 4')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('4–6 of 7')).toBeInTheDocument();
    expect(screen.getByText('Item 4')).toBeInTheDocument();
  });

  it('arrow keys, Home and End move between rows', () => {
    render(<Transfer dataSource={DATA} />);
    rowBox('Andi').focus();
    fireEvent.keyDown(rowBox('Andi'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(rowBox('Budi'));
    fireEvent.keyDown(rowBox('Budi'), { key: 'End' });
    expect(document.activeElement).toBe(rowBox('Dewi'));
    fireEvent.keyDown(rowBox('Dewi'), { key: 'Home' });
    expect(document.activeElement).toBe(rowBox('Andi'));
  });

  it('shows the reason of a disabled item and reads it with its checkbox', () => {
    render(<Transfer dataSource={[{ key: 'a', title: 'Fajar', disabled: true, disabledReason: 'Sedang cuti' }]} />);
    expect(screen.getByText('Sedang cuti')).toBeInTheDocument();
    expect(rowBox('Fajar')).toHaveAccessibleDescription('Sedang cuti');
  });

  it('stacks below 640 px (classes) and takes the Form.Item label as the group name', () => {
    const { container } = render(<Transfer dataSource={DATA} aria-label="Anggota grup" />);
    const root = container.querySelector('[data-slot="transfer"]');
    expect(root.className).toContain('max-sm:grid-cols-1');
    expect(screen.getByRole('group', { name: 'Anggota grup' })).toBe(root);
  });

  it('undo={false} hides the note but still announces', async () => {
    const user = userEvent.setup();
    render(<Transfer dataSource={DATA} undo={false} />);
    await user.click(rowBox('Andi'));
    await user.click(screen.getByRole('button', { name: 'Move 1 item to Selected' }));
    expect(document.querySelector('[data-slot="transfer-notice"]')).toBeNull();
    await waitFor(() => expect(document.querySelector('[data-eui-announcer]')?.textContent).toBe('1 item moved to Selected'));
  });
});
