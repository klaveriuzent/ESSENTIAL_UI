// Leave request list page template: approve with Undo, bulk approve asks first, selection hidden by filters,
// the detail drawer, the live menu badge, cancelling your own request, and the empty / failed states.
import { afterEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-hr-leave-list/01-leave-list.jsx';
import { HR_MENU, hrMenu } from '../../../src/docs/demos/templates-hr-shared/_menu.jsx';
import { LEAVES, MY_LEAVES, availableBalance, overlapsPeriod, pendingCount, reservedDays, teamOverlap } from '../../../src/docs/demos/templates-hr-shared/_data.js';

afterEach(() => {
  act(() => message.destroy());
});

const leaveOf = (name, status = 'Menunggu') => LEAVES.find((l) => l.employee === name && l.status === status);
const nameButton = (key) => document.querySelector(`[data-leave="${key}"]`);

describe('HR shared data', () => {
  it('counts the balance held by other waiting or approved requests', () => {
    const nadia = LEAVES.find((l) => l.employee === 'Nadia Putri' && l.type === 'Tahunan' && l.status === 'Menunggu');
    expect(reservedDays(LEAVES, nadia)).toBe(3);
    expect(availableBalance('Nadia Putri')).toBe(nadia.balance - 6);
  });

  it('finds team members on leave at the same time and matches a period by overlap', () => {
    const nadiaSick = LEAVES.find((l) => l.employee === 'Nadia Putri' && l.type === 'Sakit');
    expect(teamOverlap(LEAVES, nadiaSick).map((l) => l.employee)).toContain('Putri Maharani');
    expect(overlapsPeriod({ start: '2026-12-07', end: '2026-12-11' }, '2026-12-10', '2026-12-20')).toBe(true);
    expect(overlapsPeriod({ start: '2026-12-07', end: '2026-12-11' }, '2026-12-12', '2026-12-20')).toBe(false);
  });

  it('builds the menu badge from the count it gets, keeps the old export, and names the approval page', () => {
    const leaf = (menu) => menu[0].children[1].children[0];
    expect(leaf(HR_MENU).label).toBe('Persetujuan cuti');
    expect(leaf(hrMenu(0)).extra).toBeNull();
    expect(pendingCount(MY_LEAVES)).toBe(1);
  });
});

describe('leave request list template', () => {
  it('approves one request with Undo that puts it back to waiting, and the menu badge follows', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const before = pendingCount();
    const badge = () => document.querySelector('[data-menu-key="leave-list"]')?.textContent;
    // the badge shows the number, and screen readers hear "<n> baru"
    expect(badge()).toBe(`Persetujuan cuti${before}${before} baru`);
    const row = leaveOf('Dewi Anggraini');
    await user.click(screen.getByRole('button', { name: 'Setujui cuti Dewi Anggraini' }));
    expect(await screen.findByText('Cuti Dewi Anggraini disetujui')).toBeTruthy();
    await waitFor(() => expect(nameButton(row.key)).toBeNull());
    await waitFor(() => expect(badge()).toBe(`Persetujuan cuti${before - 1}${before - 1} baru`));
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    expect(await screen.findByText('Cuti Dewi Anggraini kembali menunggu keputusan')).toBeTruthy();
    await waitFor(() => expect(nameButton(row.key)).toBeTruthy());
  }, 20000);

  it('asks before a bulk approve and leaves selected rows hidden by the search out', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('checkbox', { name: /Bayu Saputra/ }));
    await user.click(screen.getByRole('checkbox', { name: /Hendra Wijaya/ }));
    await user.type(screen.getByPlaceholderText('Cari nama, nomor, alasan'), 'Bayu');
    await waitFor(() => expect(screen.getAllByText(/tersembunyi/i).length).toBeGreaterThan(0));
    await user.click(screen.getByRole('button', { name: /^Setujui \(1\)/ }));
    const dialog = await screen.findByText('Setujui 1 pengajuan cuti?');
    expect(dialog).toBeTruthy();
    // nothing changed yet
    expect(nameButton(leaveOf('Bayu Saputra').key)).toBeTruthy();
    const confirmBox = dialog.closest('[role="dialog"], [role="alertdialog"], [role="tooltip"]') ?? document.body;
    await user.click(within(confirmBox).getByRole('button', { name: 'Setujui' }));
    expect(await screen.findByText('Cuti Bayu Saputra disetujui')).toBeTruthy();
    await user.clear(screen.getByPlaceholderText('Cari nama, nomor, alasan'));
    // the hidden row was not approved
    await waitFor(() => expect(nameButton(leaveOf('Hendra Wijaya').key)).toBeTruthy());
  }, 20000);

  it('opens the detail from the employee name and puts focus back on it after closing', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const row = leaveOf('Yoga Pratama');
    await user.click(nameButton(row.key));
    await screen.findByText('Alur persetujuan');
    const drawer = await screen.findByRole('dialog', { name: 'Cuti Yoga Pratama' });
    expect(within(drawer).getByText(row.delegate)).toBeTruthy();
    expect(within(drawer).getByText('Alur persetujuan')).toBeTruthy();
    expect(within(drawer).getByText('Dewi Anggraini')).toBeTruthy();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(nameButton(row.key)), { timeout: 3000 });
  }, 20000);

  it('cancels your own request with Undo in "Pengajuan saya"', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Pengajuan saya' }));
    const table = await screen.findByRole('table', { name: 'Pengajuan cuti saya' });
    const buttons = within(table).getAllByRole('button', { name: 'Batalkan pengajuan' });
    expect(buttons.length).toBe(2);
    await user.click(buttons[0]);
    expect(await screen.findByText(`Pengajuan ${MY_LEAVES[0].number} dibatalkan`)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(within(table).getAllByRole('button', { name: 'Batalkan pengajuan' }).length).toBe(2));
  }, 20000);

  it('shows the failed state with "Coba lagi" and the empty state', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByRole('radio', { name: 'Gagal' }));
    await user.click(await screen.findByRole('button', { name: /Coba lagi/ }));
    await waitFor(() => expect(nameButton(leaveOf('Bayu Saputra').key)).toBeTruthy());
    await user.click(screen.getByRole('radio', { name: 'Kosong' }));
    expect(await screen.findByText('Belum ada pengajuan cuti dari tim Anda.')).toBeTruthy();
  }, 20000);
});
