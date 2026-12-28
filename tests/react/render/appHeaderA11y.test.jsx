// AppHeader for screen readers: button names from the locale, badge in the name, toggle states, small-screen links.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AdminLayout from '@/components/AdminLayout/AdminLayout.tsx';
import AppHeader from '@/components/AppHeader/AppHeader.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const inLayout = (header, props) => render(<AdminLayout {...props} header={header} />);

describe('AppHeader names and states', () => {
  it('names the theme button from the locale', () => {
    inLayout(
      <ConfigProvider locale={idID}>
        <AppHeader theme="light" onThemeChange={() => {}} themeTransition={false} />
      </ConfigProvider>
    );
    expect(screen.getByRole('button', { name: 'Ganti ke mode gelap' })).toBeTruthy();
  });

  it('lets locale.AppHeader replace the theme name, light side too', () => {
    inLayout(<AppHeader theme="dark" onThemeChange={() => {}} locale={{ switchToLight: 'Terang' }} />);
    expect(screen.getByRole('button', { name: 'Terang' }).getAttribute('title')).toBe('Terang');
  });

  it('reads the badge with the button name', () => {
    inLayout(
      <ConfigProvider locale={idID}>
        <AppHeader
          actions={[
            { key: 'n', title: 'Notifikasi', badge: { count: 3 } },
            { key: 'c', title: 'Chat', badge: { dot: true } },
            { key: 'm', title: 'Pesan', badge: { count: 120 } },
            { key: 'z', title: 'Kosong', badge: { count: 0 } },
            { key: 'l', title: 'Tautan', href: '/x', badge: { count: 2 } },
          ]}
        />
      </ConfigProvider>
    );
    expect(screen.getByRole('button', { name: 'Notifikasi, 3' }).getAttribute('title')).toBe('Notifikasi');
    expect(screen.getByRole('button', { name: 'Chat, ada yang baru' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pesan, 99+' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kosong' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tautan, 2' })).toBeTruthy();
  });

  it('names the user button with the user name and keeps the avatar out of it', () => {
    const { container } = inLayout(
      <ConfigProvider locale={idID}>
        <AppHeader user={{ name: 'Budi Santoso', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }} userMenu={{ items: [{ key: 'out', label: 'Keluar' }] }} />
      </ConfigProvider>
    );
    const btn = screen.getByRole('button', { name: 'Menu akun Budi Santoso' });
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(btn.getAttribute('aria-haspopup')).toBe('menu');
    const img = container.querySelector('[data-slot="app-header-user"] img');
    if (img) expect(img.getAttribute('alt')).toBe('');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });

  it('tells whether the sidebar is open', () => {
    inLayout(<AppHeader />, { defaultCollapsed: true });
    const btn = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });

  it('names the top links and offers them in a menu on small screens', () => {
    const clicked = [];
    inLayout(
      <ConfigProvider locale={idID}>
        <AppHeader menuItems={[{ key: 'a', label: 'Laporan', onClick: (e) => (clicked.push('a'), e.preventDefault()) }]} selectedKeys={['a']} />
      </ConfigProvider>
    );
    expect(screen.getByRole('navigation', { name: 'Link atas' })).toBeTruthy();
    const more = screen.getByRole('button', { name: 'Link lainnya' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Laporan' }));
    expect(clicked).toEqual(['a']);
    expect(more.getAttribute('aria-expanded')).toBe('false');
  });

  it('has no small-screen menu without links', () => {
    const { container } = inLayout(<AppHeader />);
    expect(container.querySelector('[data-slot="app-header-more"]')).toBeNull();
  });
});
