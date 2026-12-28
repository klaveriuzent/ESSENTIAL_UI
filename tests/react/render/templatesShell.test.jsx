// Shared frame of the page templates: navigation can be cancelled from the page, the title can leave the h1
// to the page, the user's role can be set, and the brand and "Beranda" have real routes.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HOME_HREF, Shell } from '../../../src/docs/demos/templates-shared/_shell.jsx';

const menuButton = (name) => screen.getAllByRole('button', { name }).find((el) => el.matches('[data-slot="app-sidebar-menu-item"]'));

describe('template shell', () => {
  it('gives the brand link and "Beranda" a real route', () => {
    render(<Shell active="pr-list" title="Daftar PR" breadcrumb={[{ title: 'Daftar PR' }]} />);
    expect(screen.getByRole('link', { name: 'Beranda' }).getAttribute('href')).toBe(HOME_HREF);
    expect(document.querySelector('[data-slot="app-sidebar-brand"]').getAttribute('href')).toBe(HOME_HREF);
  });

  it('asks onNavigate with the menu target, and target.go() repeats the click without asking', async () => {
    const user = userEvent.setup();
    const calls = [];
    const onNavigate = vi.fn((target, e) => {
      calls.push(target);
      e.preventDefault();
      expect(e.defaultPrevented).toBe(true);
    });
    const onLeave = vi.fn();
    render(
      <Shell active="pr-new" title="Buat PR" onNavigate={onNavigate}>
        <button type="button" onClick={onLeave}>
          isi
        </button>
      </Shell>
    );
    await user.click(menuButton(/Daftar PR/));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(calls[0]).toMatchObject({ type: 'menu', key: 'pr-list', label: 'Daftar PR', current: false });
    calls[0].go();
    expect(onNavigate).toHaveBeenCalledTimes(1);
    await user.click(menuButton(/Buat PR/));
    expect(calls[1]).toMatchObject({ key: 'pr-new', current: true });
  }, 20000);

  it('cancels a breadcrumb or brand link when onNavigate returns false', async () => {
    const user = userEvent.setup();
    const seen = [];
    const onNavigate = (target) => {
      seen.push(target.type);
      return false;
    };
    render(<Shell active="pr-list" title="Daftar PR" breadcrumb={[{ title: 'Purchase Request', href: '#/pr' }, { title: 'Daftar PR' }]} onNavigate={onNavigate} />);
    const before = location.hash;
    await user.click(screen.getByRole('link', { name: 'Purchase Request' }));
    await user.click(screen.getByRole('link', { name: 'Beranda' }));
    await user.click(document.querySelector('[data-slot="app-sidebar-brand"]'));
    expect(seen).toEqual(['breadcrumb', 'breadcrumb', 'brand']);
    expect(location.hash).toBe(before);
  }, 20000);

  it('shows the title without an h1 when the page holds its own', () => {
    render(
      <Shell active="pr-list" title="PR-2026-0142" titleHeading={false} breadcrumb={[{ title: 'PR-2026-0142' }]}>
        <h1>PR-2026-0142</h1>
      </Shell>
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Beranda' })).toBeTruthy();
    expect(screen.getAllByText('PR-2026-0142').length).toBeGreaterThan(1);
  });

  it('keeps one h1 from the frame by default', () => {
    render(<Shell active="pr-list" title="Daftar PR" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Daftar PR' })).toBeTruthy();
  });

  it('shows the given role under the user name, and the user description without it', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Shell active="pr-list" title="Daftar PR" userRole="Plt. Manajer Purchasing" />);
    await user.click(screen.getByRole('button', { name: /Rina Kartika/ }));
    expect(await screen.findByText('Plt. Manajer Purchasing')).toBeTruthy();
    unmount();
    render(<Shell active="pr-list" title="Daftar PR" />);
    await user.click(screen.getByRole('button', { name: /Rina Kartika/ }));
    expect(await screen.findByText('Staf Purchasing')).toBeTruthy();
  }, 20000);
});
