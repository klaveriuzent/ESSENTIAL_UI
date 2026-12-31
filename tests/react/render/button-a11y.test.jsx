// Button and FloatButton for keyboard and screen reader users: focus ring, loading announced, disabled with
// a reason, press and hold without holding (a second click confirms), FloatButton names, icon colors,
// touch on a hover group, and focus after back to top.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Button from '@/components/Button/Button.tsx';
import FloatButton from '@/components/FloatButton/FloatButton.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const announcer = () => document.querySelector('[data-eui-announcer]');
const description = (el) =>
  (el.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(' | ');

afterEach(() => {
  vi.useRealTimers();
});

describe('Button', () => {
  it('has a strong focus ring with a gap, and wraps only as a block', () => {
    const { container, rerender } = render(<Button loading>Simpan</Button>);
    const btn = container.querySelector('button');
    expect(btn.className).toContain('focus-visible:ring-primary ');
    expect(btn.className).toContain('focus-visible:ring-offset-2');
    expect(btn.className).not.toContain('ring-primary/30');
    expect(btn.className).toContain('whitespace-nowrap');
    expect(btn.className).toContain('h-8');
    rerender(<Button block>Simpan perubahan dokumen yang sangat panjang</Button>);
    expect(btn.className).toContain('whitespace-normal');
    expect(btn.className).toContain('min-h-8');
    expect(btn.className).not.toContain('whitespace-nowrap');
    expect(btn.className).not.toMatch(/(^| )h-8( |$)/);
  });

  it('disabled without a reason stays a native disabled button', () => {
    const { container } = render(<Button disabled>Hapus</Button>);
    const btn = container.querySelector('button');
    expect(btn.disabled).toBe(true);
    expect(btn.hasAttribute('aria-disabled')).toBe(false);
  });

  it('disabledReason: focusable, aria-disabled, the reason read and on hover, clicks and submit blocked', () => {
    const onClick = vi.fn();
    const submit = vi.fn((e) => e.preventDefault());
    const { container } = render(
      <form onSubmit={submit}>
        <Button htmlType="submit" disabled disabledReason="Lengkapi data vendor dulu" aria-describedby="other" onClick={onClick}>
          Kirim
        </Button>
      </form>
    );
    const btn = container.querySelector('button');
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('aria-disabled')).toBe('true');
    // in a bubble on hover, not a native title (which keyboard users never see)
    expect(btn.hasAttribute('title')).toBe(false);
    const bubble = () => document.querySelector('[data-slot="button-reason"]');
    expect(bubble()).toBeNull();
    fireEvent.pointerEnter(btn);
    expect(bubble().textContent).toBe('Lengkapi data vendor dulu');
    expect(bubble().getAttribute('aria-hidden')).toBe('true');
    fireEvent.scroll(document); // the button is still in view
    expect(bubble()).not.toBeNull();
    fireEvent.keyDown(btn, { key: 'Escape' });
    expect(bubble()).toBeNull();
    expect(btn.getAttribute('aria-describedby').split(' ')[0]).toBe('other');
    expect(description(btn)).toContain('Lengkapi data vendor dulu');
    expect(btn.className).toContain('cursor-not-allowed');
    expect(btn.className).not.toContain('aria-disabled:pointer-events-none');
    btn.focus();
    expect(document.activeElement).toBe(btn);
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
  });

  it('announces loading that starts while the button has focus, in the locale language', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(
      <ConfigProvider locale={idID}>
        <Button>Simpan</Button>
      </ConfigProvider>
    );
    const btn = container.querySelector('button');
    act(() => btn.focus());
    rerender(
      <ConfigProvider locale={idID}>
        <Button loading>Simpan</Button>
      </ConfigProvider>
    );
    act(() => vi.advanceTimersByTime(200));
    expect(announcer().textContent).toBe('Memuat');
    expect(announcer().getAttribute('aria-live')).toBe('polite');
  });

  it('hold: a hint for screen readers, and two clicks without a press confirm', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    const { container } = render(
      <Button hold={1000} onClick={onClick}>
        Tahan untuk hapus
      </Button>
    );
    const btn = container.querySelector('button');
    expect(description(btn)).toContain('Press and hold');
    // the label text stays as it was
    expect(btn.textContent).toBe('Tahan untuk hapus');
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(announcer().textContent).toBe('Activate again to confirm');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(200));
    expect(announcer().textContent).toBe('Confirmed');
    // a lone click later asks again; a click after a short pointer press never confirms
    act(() => vi.advanceTimersByTime(6000));
    fireEvent.click(btn);
    act(() => vi.advanceTimersByTime(6000));
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(btn, { button: 0 });
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    fireEvent.pointerDown(btn, { button: 0 });
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(200));
    expect(announcer().textContent).toBe('Let go too early, nothing was done');
  });

  it('hold on a disabled button gives no hint and never confirms', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Button hold disabled disabledReason="Belum disetujui" onClick={onClick}>
        Hapus
      </Button>
    );
    const btn = container.querySelector('button');
    expect(description(btn)).toBe('Belum disetujui');
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('FloatButton', () => {
  it('warns once in development when a button has no name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      render(<FloatButton aria-label="Bantuan" />);
      render(<FloatButton tooltip="Chat" />);
      expect(warn).not.toHaveBeenCalled();
      render(<FloatButton />);
      render(<FloatButton />);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('FloatButton');
    } finally {
      warn.mockRestore();
    }
  });

  it('dark icon on warning / info, white on primary, and readable text on a light custom color', () => {
    const { container } = render(
      <>
        <FloatButton aria-label="a" color="warning" />
        <FloatButton aria-label="b" color="info" />
        <FloatButton aria-label="c" color="primary" />
        <FloatButton aria-label="d" color="#ffe066" />
      </>
    );
    const [a, b, c, d] = container.querySelectorAll('button');
    expect(a.style.color).toBe('var(--color-ink)');
    expect(b.style.color).toBe('var(--color-ink)');
    expect(c.style.color).toMatch(/#fff|rgb\(255, 255, 255\)/);
    expect(d.style.color).toMatch(/#212529|rgb\(33, 37, 41\)/);
    expect(a.className).not.toContain('text-white');
  });

  it('description is at least 12px and never cut off; a new tab link says so; script links are dropped', () => {
    const { container } = render(
      <>
        <FloatButton shape="square" description="Chat" />
        <FloatButton href="https://contoh.test/panduan" target="_blank" tooltip="Panduan" locale={{ newTab: '(buka di tab baru)' }} />
        <FloatButton href="javascript:alert(1)" aria-label="x" />
      </>
    );
    const desc = container.querySelector('[data-slot="float-button-description"]');
    expect(desc.className).toContain('text-xs');
    expect(desc.className).not.toContain('truncate');
    const [link, bad] = container.querySelectorAll('a');
    expect(link.getAttribute('aria-label')).toBe('Panduan (buka di tab baru)');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(bad.getAttribute('href') ?? '').not.toContain('javascript');
  });

  it('hover group: a touch "leave" does not close it, and the main button opens and closes it', () => {
    vi.useFakeTimers();
    const { container } = render(
      <FloatButton.Group trigger="hover" tooltip="Aksi">
        <FloatButton tooltip="PR baru" />
      </FloatButton.Group>
    );
    const main = container.querySelector('[data-slot="float-button-group-trigger"]');
    const root = main.closest('[data-slot="float-button-group"]');
    // opening keeps the same main button (no remount), so focus stays on it
    main.focus();
    fireEvent.click(main);
    expect(container.querySelector('[data-slot="float-button-group-trigger"]')).toBe(main);
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute('aria-expanded')).toBe('true');
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(main);
    expect(main.getAttribute('aria-expanded')).toBe('false');
    main.blur();
    fireEvent.pointerOver(root, { pointerType: 'touch' });
    expect(main.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(main);
    expect(main.getAttribute('aria-expanded')).toBe('true');
    fireEvent.pointerOut(root, { pointerType: 'touch' });
    act(() => vi.advanceTimersByTime(300));
    expect(main.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(main);
    expect(main.getAttribute('aria-expanded')).toBe('false');
    // mouse: hover opens, and the click that follows at once keeps it open
    fireEvent.pointerOver(root, { pointerType: 'mouse' });
    expect(main.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(main);
    expect(main.getAttribute('aria-expanded')).toBe('true');
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(main);
    expect(main.getAttribute('aria-expanded')).toBe('false');
  });

  it('back to top moves focus to the start of the content, not to <body>', () => {
    const { container } = render(
      <div>
        <main>Konten</main>
        <FloatButton.BackTop visibilityHeight={0} duration={0} />
      </div>
    );
    const btn = container.querySelector('button');
    btn.focus();
    fireEvent.click(btn);
    const main = container.querySelector('main');
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });
});
