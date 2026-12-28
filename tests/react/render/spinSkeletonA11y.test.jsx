// Spin and Skeleton for keyboard and screen reader users: covered content is inert, the fullscreen layer
// makes the page inert and gives focus back, the status text is announced once, Skeleton keeps its
// wrapper and says "Loading…" once.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Spin from '@/components/Spin/Spin.tsx';
import Skeleton from '@/components/Skeleton/Skeleton.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

afterEach(cleanup);

describe('Spin', () => {
  it('covered content is inert while the spinner shows, and only then', () => {
    const { container, rerender } = render(
      <Spin tip="Memuat pesanan">
        <button>Simpan</button>
      </Spin>
    );
    const root = part(container, 'spin');
    const box = part(container, 'spin-container');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(box.hasAttribute('inert')).toBe(true);
    expect(part(container, 'spin-mask').firstElementChild.getAttribute('aria-hidden')).toBe('true');
    rerender(
      <Spin spinning={false} tip="Memuat pesanan">
        <button>Simpan</button>
      </Spin>
    );
    expect(root.getAttribute('aria-busy')).toBe('false');
    expect(box.hasAttribute('inert')).toBe(false);
  });

  it('the status region is there empty and gets its text a moment after the spinner shows', async () => {
    const { container, rerender } = render(
      <Spin spinning={false}>
        <p>Isi</p>
      </Spin>
    );
    const status = container.querySelector('[role="status"]');
    expect(status.textContent).toBe('');
    expect(status.className).toContain('sr-only');
    rerender(
      <Spin>
        <p>Isi</p>
      </Spin>
    );
    expect(container.querySelector('[role="status"]')).toBe(status);
    expect(status.getAttribute('aria-label')).toBe('Loading');
    await waitFor(() => expect(status.textContent).toBe('Loading'));
    rerender(
      <Spin spinning={false}>
        <p>Isi</p>
      </Spin>
    );
    expect(status.textContent).toBe('');
  });

  it('the status text comes from the locale', async () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Spin />
      </ConfigProvider>
    );
    await waitFor(() => expect(container.querySelector('[role="status"]').textContent).toBe('Memuat'));
  });

  it('fullscreen: the page is inert while it shows, focus goes back to the button afterwards', async () => {
    function Page({ saving }) {
      return (
        <div>
          <button>Simpan</button>
          <Spin fullscreen spinning={saving} tip="Menyimpan" />
        </div>
      );
    }
    const { container, rerender } = render(<Page saving={false} />);
    const save = container.querySelector('button');
    save.focus();
    expect(document.activeElement).toBe(save);
    rerender(<Page saving />);
    const layer = document.body.querySelector('[data-slot="spin"]');
    expect(layer.className).toContain('bg-black/60');
    expect(layer.closest('[inert]')).toBeNull();
    expect(save.closest('[inert]')).not.toBeNull();
    expect(document.activeElement).not.toBe(save);
    rerender(<Page saving={false} />);
    expect(save.closest('[inert]')).toBeNull();
    expect(document.activeElement).toBe(save);
  });

  it('fullscreen: unmounting while it shows gives the page back', () => {
    const { container, unmount } = render(
      <div>
        <button>Simpan</button>
        <Spin fullscreen />
      </div>
    );
    const page = container;
    expect(page.hasAttribute('inert')).toBe(true);
    act(() => unmount());
    expect(page.hasAttribute('inert')).toBe(false);
  });
});

describe('Skeleton', () => {
  it('one sr-only "Memuat…", shapes aria-hidden; the same wrapper stays with aria-busy=false when loaded', () => {
    const { container, rerender } = render(
      <ConfigProvider locale={idID}>
        <Skeleton avatar>
          <p>Isi asli</p>
        </Skeleton>
      </ConfigProvider>
    );
    const root = part(container, 'skeleton');
    expect(root.getAttribute('aria-busy')).toBe('true');
    const sr = root.querySelectorAll('.sr-only');
    expect(sr).toHaveLength(1);
    expect(sr[0].textContent).toBe('Memuat…');
    expect(part(container, 'skeleton-avatar').getAttribute('aria-hidden')).toBe('true');
    expect(part(container, 'skeleton-content').getAttribute('aria-hidden')).toBe('true');
    rerender(
      <ConfigProvider locale={idID}>
        <Skeleton avatar loading={false}>
          <p>Isi asli</p>
        </Skeleton>
      </ConfigProvider>
    );
    expect(part(container, 'skeleton')).toBe(root);
    expect(root.getAttribute('aria-busy')).toBe('false');
    expect(root.className).toBe('contents');
    expect(root.textContent).toBe('Isi asli');
  });

  it('English default text; a locale prop wins', () => {
    const { container } = render(
      <>
        <Skeleton />
        <Skeleton locale={{ loading: 'Memuat profil…' }} />
      </>
    );
    const texts = [...container.querySelectorAll('.sr-only')].map((n) => n.textContent);
    expect(texts).toEqual(['Loading…', 'Memuat profil…']);
  });

  it('shapes on their own are aria-hidden unless told otherwise', () => {
    const { container } = render(
      <>
        <Skeleton.Avatar />
        <Skeleton.Button />
        <Skeleton.Input />
        <Skeleton.Image />
        <Skeleton.Node>n</Skeleton.Node>
        <Skeleton.Button aria-hidden={false} />
      </>
    );
    for (const name of ['skeleton-avatar', 'skeleton-input', 'skeleton-image', 'skeleton-node']) {
      expect(part(container, name).getAttribute('aria-hidden')).toBe('true');
    }
    const [a, b] = container.querySelectorAll('[data-slot="skeleton-button"]');
    expect(a.getAttribute('aria-hidden')).toBe('true');
    expect(b.getAttribute('aria-hidden')).toBe('false');
  });
});
