// Leave request list page template: approve with Undo, bulk approve asks first, selection hidden by filters,
// the detail drawer, the live menu badge, cancelling your own request, and the empty / failed states.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from '@/components';
import Demo from '../../../src/docs/demos/templates-hr-leave-list/01-leave-list.jsx';
import { HR_MENU, hrMenu } from '../../../src/docs/demos/templates-hr-shared/_menu.jsx';
import { LEAVES, MY_LEAVES, NOW, annualBalance, balanceEffect, isShort, overlapsPeriod, pendingCount, teamOverlap } from '../../../src/docs/demos/templates-hr-shared/_data.js';

afterEach(() => {
  act(() => message.destroy());
  window.history.replaceState(null, '', window.location.pathname);
});

const leaveOf = (name, status = 'Menunggu') => LEAVES.find((l) => l.employee === name && l.status === status);
const nameButton = (key) => document.querySelector(`[data-leave="${key}"]`);

describe('HR shared data', () => {
  it('counts the balance held by other waiting or approved requests, per year', () => {
    // used 6; an approved leave of 3 days in 2026 and a waiting one of 3 days in January
    expect(annualBalance('Nadia Putri', 2026)).toMatchObject({ used: 6, booked: 3, left: 3 });
    expect(annualBalance('Nadia Putri', 2027)).toMatchObject({ used: 0, booked: 3, left: 9 });
    // a leave across New Year takes days from both years
    const yoga = leaveOf('Yoga Pratama');
    expect(balanceEffect(LEAVES, yoga)).toEqual([
      { year: '2026', booked: 0, left: 1, after: -3 },
      { year: '2027', booked: 0, left: 12, after: 8 },
    ]);
    expect(isShort(LEAVES, yoga)).toBe(true);
  });

  it('gives approvers 2 working days: a weekend or holiday in between does not count', () => {
    // submitted Thursday 3 Dec 22.00 WIB: due Monday 7 Dec 22.00 WIB
    const thursday = LEAVES.find((l) => l.submitted === NOW - 11 * 36e5);
    expect(new Date(thursday.deadline).toISOString()).toBe('2026-12-07T15:00:00.000Z');
    // submitted Wednesday 2 Dec: due Friday 4 Dec
    const wednesday = LEAVES.find((l) => l.submitted === NOW - 44 * 36e5);
    expect(new Date(wednesday.deadline).toISOString().slice(0, 10)).toBe('2026-12-04');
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

  it('cannot approve a request with too little balance, and the button says why', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const approve = screen.getByRole('button', { name: 'Setujui cuti Yoga Pratama' });
    expect(approve.getAttribute('aria-disabled')).toBe('true');
    // the reason shows in a bubble while the pointer is on the button
    await user.hover(approve);
    expect(document.querySelector('[data-slot="button-reason"]').textContent).toBe('Saldo cuti 2026 Yoga Pratama kurang 3 hari (tersisa 1 hari)');
    await user.click(approve);
    expect(screen.queryByText('Cuti Yoga Pratama disetujui')).toBeNull();
    expect(nameButton(leaveOf('Yoga Pratama').key)).toBeTruthy();
  }, 20000);

  it('keeps the tab, search, filters and view in the address and opens them again', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Demo />);
    await user.click(screen.getByRole('tab', { name: /^Disetujui/ }));
    await user.type(screen.getByPlaceholderText('Cari nama, nomor, alasan'), 'Nadia');
    await waitFor(() => expect(window.location.search).toBe('?status=Disetujui&cari=Nadia'));
    unmount();
    render(<Demo />);
    expect(screen.getByRole('tab', { name: /^Disetujui/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByPlaceholderText('Cari nama, nomor, alasan').value).toBe('Nadia');
  }, 20000);

  it('names the requests in the Excel file and shows the data time', async () => {
    const user = userEvent.setup();
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
    let name;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      name = this.download;
    });
    try {
      render(<Demo />);
      expect(screen.getByText(/04 Des 2026 09\.00 WIB/)).toBeTruthy();
      const waiting = pendingCount();
      const button = screen.getByRole('button', { name: `Unduh Excel (${waiting})` });
      expect(button.title).toBe(`Berisi ${waiting} pengajuan: status Menunggu`);
      await user.click(button);
      // the file is built asynchronously, which can take over a second (the default wait) on a busy computer
      expect(await screen.findByText(`${waiting} pengajuan diunduh (status Menunggu)`, undefined, { timeout: 10000 })).toBeTruthy();
      expect(name).toBe('pengajuan-cuti-menunggu-2026-12-04.xlsx');
    } finally {
      [create, revoke, click].forEach((s) => s.mockRestore());
    }
  }, 20000);
});
