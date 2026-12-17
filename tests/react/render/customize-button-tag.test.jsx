// Customization contract for Button and Tag: className / style / classNames / styles, data-slot on every
// part, ConfigProvider `components` presets, and the CSS color / shape props.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Button from '@/components/Button/Button.tsx';
import Tag from '@/components/Tag/Tag.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Button', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Button
        id="b1"
        aria-describedby="hint"
        data-test="x"
        icon={<svg />}
        className="rounded-none"
        style={{ width: 200 }}
        classNames={{ icon: 'text-danger', label: 'font-bold' }}
        styles={{ label: { color: 'red' } }}
      >
        Save
      </Button>
    );
    const root = part(container, 'button');
    expect(root.tagName).toBe('BUTTON');
    expect(root.id).toBe('b1');
    expect(root.getAttribute('aria-describedby')).toBe('hint');
    expect(root.dataset.test).toBe('x');
    expect(root.style.width).toBe('200px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    expect(part(container, 'button-icon').className).toContain('text-danger');
    const label = part(container, 'button-label');
    expect(label.textContent).toBe('Save');
    expect(label.className).toContain('font-bold');
    expect(label.style.color).toBe('red');
  });

  it('className padding replaces the built-in padding', () => {
    const { container } = render(<Button className="px-8">Go</Button>);
    const cls = part(container, 'button').className;
    expect(cls).toContain('px-8');
    expect(cls).not.toMatch(/\bpx-4\b/);
  });

  it('shows the spinner part while loading', () => {
    const { container } = render(
      <Button loading icon={<svg />} classNames={{ spinner: 'text-warning' }}>
        Saving
      </Button>
    );
    expect(part(container, 'button-icon')).toBeNull();
    const spinner = part(container, 'button-spinner');
    expect(spinner.className).toContain('animate-spin');
    expect(spinner.className).toContain('text-warning');
  });

  it('icon-only buttons have no label part', () => {
    const { container } = render(<Button icon={<svg />} aria-label="Add" />);
    expect(part(container, 'button-label')).toBeNull();
    expect(part(container, 'button-icon')).not.toBeNull();
  });

  it('takes any CSS color through a CSS variable', () => {
    const { container } = render(
      <>
        <Button variant="solid" color="#7c3aed">
          A
        </Button>
        <Button variant="outlined" color="#fde047">
          B
        </Button>
        <Button variant="solid" color="primary">
          C
        </Button>
      </>
    );
    const [a, b, c] = container.querySelectorAll('[data-slot="button"]');
    expect(a.style.getPropertyValue('--btn-color')).toBe('#7c3aed');
    expect(a.style.getPropertyValue('--btn-text')).toBe('#fff');
    expect(a.className).toContain('bg-(--btn-color)');
    expect(b.style.getPropertyValue('--btn-text')).toBe('#212529'); // dark text on a light color
    expect(b.className).toContain('border-(--btn-color)');
    expect(c.style.getPropertyValue('--btn-color')).toBe('');
    expect(c.className).toContain('bg-primary');
  });

  it('works as a link with the same parts', () => {
    const { container } = render(
      <Button href="/po" className="rounded-full">
        Open
      </Button>
    );
    const root = part(container, 'button');
    expect(root.tagName).toBe('A');
    expect(root.className).toContain('rounded-full');
    expect(root.className).not.toContain('rounded-md');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Button: { size: 'small', shape: 'round', className: 'shadow-none', classNames: { label: 'italic' } } }}>
        <Button>A</Button>
        <Button size="large" shape="default" classNames={{ label: 'not-italic' }}>
          B
        </Button>
      </ConfigProvider>
    );
    const [a, b] = container.querySelectorAll('[data-slot="button"]');
    expect(a.className).toContain('h-6');
    expect(a.className).toContain('rounded-full');
    expect(a.className).toContain('shadow-none');
    expect(part(a, 'button-label').className).toContain('italic');
    expect(b.className).toContain('h-10');
    expect(b.className).toContain('rounded-md');
    expect(part(b, 'button-label').className).toContain('not-italic');
  });

  it('hold: only a complete hold clicks; a short press, a plain click and Enter do nothing', () => {
    vi.useFakeTimers();
    try {
      const onClick = vi.fn();
      const { container } = render(
        <Button hold={1000} classNames={{ hold: 'bg-danger' }} onClick={onClick}>
          Tahan
        </Button>
      );
      const btn = container.querySelector('button');
      const fill = part(container, 'button-hold');
      expect(fill.className).toContain('bg-danger');
      expect(fill.style.clipPath).toBe('inset(0 100% 0 0)');
      expect(btn.className).toContain('overflow-hidden');
      fireEvent.click(btn);
      expect(onClick).not.toHaveBeenCalled();
      // let go early: the fill runs back, nothing runs
      fireEvent.pointerDown(btn, { button: 0 });
      act(() => vi.advanceTimersByTime(600));
      expect(fill.style.clipPath).not.toBe('inset(0 100% 0 0)');
      fireEvent.pointerUp(btn);
      act(() => vi.advanceTimersByTime(1000));
      expect(fill.style.clipPath).toBe('inset(0 100% 0 0)');
      expect(onClick).not.toHaveBeenCalled();
      // hold to the end
      fireEvent.pointerDown(btn, { button: 0 });
      act(() => vi.advanceTimersByTime(1100));
      expect(onClick).toHaveBeenCalledTimes(1);
      fireEvent.pointerUp(btn);
      fireEvent.click(btn); // the click after letting go is not a second action
      expect(onClick).toHaveBeenCalledTimes(1);
      // keyboard: hold Enter
      fireEvent.keyDown(btn, { key: 'Enter' });
      act(() => vi.advanceTimersByTime(1100));
      fireEvent.keyUp(btn, { key: 'Enter' });
      expect(onClick).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('hold settings: direction, color, holdingText and the callbacks', () => {
    vi.useFakeTimers();
    try {
      const onStart = vi.fn();
      const onCancel = vi.fn();
      const onProgress = vi.fn();
      const { container } = render(
        <Button hold={{ duration: 1000, direction: 'up', color: 'red', release: 'pause', holdingText: 'Tahan {percent}%', vibrate: false, onStart, onCancel, onProgress }}>
          Hapus
        </Button>
      );
      const btn = container.querySelector('button');
      const fill = part(container, 'button-hold');
      expect(fill.style.background).toBe('red');
      fireEvent.pointerDown(btn, { button: 0 });
      expect(onStart).toHaveBeenCalledTimes(1);
      act(() => vi.advanceTimersByTime(500));
      expect(part(container, 'button-label').textContent).toMatch(/^Tahan \d+%$/);
      expect(fill.style.clipPath).toMatch(/^inset\(\d/);
      expect(onProgress).toHaveBeenCalled();
      fireEvent.pointerLeave(btn);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(part(container, 'button-label').textContent).toBe('Hapus');
      // pause: the fill stays where it was
      const clip = fill.style.clipPath;
      act(() => vi.advanceTimersByTime(500));
      expect(fill.style.clipPath).toBe(clip);
    } finally {
      vi.useRealTimers();
    }
  });

  it('without hold there is no fill and a click runs at once', () => {
    const onClick = vi.fn();
    const { container } = render(<Button onClick={onClick}>Klik</Button>);
    expect(part(container, 'button-hold')).toBeNull();
    fireEvent.click(container.querySelector('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Tag', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Tag
        id="t1"
        aria-label="Status"
        icon={<svg />}
        closable
        className="rounded-none"
        style={{ width: 120 }}
        classNames={{ icon: 'text-danger', label: 'font-bold', close: 'opacity-100' }}
        styles={{ label: { color: 'red' } }}
      >
        Open
      </Tag>
    );
    const root = part(container, 'tag');
    expect(root.id).toBe('t1');
    expect(root.getAttribute('aria-label')).toBe('Status');
    expect(root.style.width).toBe('120px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-sm');
    expect(part(container, 'tag-icon').className).toContain('text-danger');
    expect(part(container, 'tag-label').className).toContain('font-bold');
    expect(part(container, 'tag-label').style.color).toBe('red');
    const close = part(container, 'tag-close');
    expect(close.tagName).toBe('BUTTON');
    expect(close.className).toContain('opacity-100');
    expect(close.className).not.toContain('opacity-60');
  });

  it('dot part and shape round', () => {
    const { container } = render(
      <Tag variant="dot" color="#7c3aed" shape="round" classNames={{ dot: 'size-2' }}>
        Draft
      </Tag>
    );
    expect(part(container, 'tag').className).toContain('rounded-full');
    const dot = part(container, 'tag-dot');
    expect(dot.className).toContain('size-2');
    expect(dot.className).not.toContain('size-1.5');
    expect(dot.style.background).toBeTruthy();
  });

  it('a custom CSS color stays under the user style', () => {
    const { container } = render(
      <Tag color="#7c3aed" style={{ color: 'black' }}>
        X
      </Tag>
    );
    const root = part(container, 'tag');
    expect(root.style.borderColor).toBeTruthy();
    expect(root.style.color).toBe('black');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Tag: { shape: 'round', color: 'success', classNames: { label: 'italic' } } }}>
        <Tag>A</Tag>
        <Tag shape="default" color="error">
          B
        </Tag>
      </ConfigProvider>
    );
    const [a, b] = container.querySelectorAll('[data-slot="tag"]');
    expect(a.className).toContain('rounded-full');
    expect(a.className).toContain('bg-success/10');
    expect(part(a, 'tag-label').className).toContain('italic');
    expect(b.className).toContain('rounded-sm');
    expect(b.className).toContain('bg-danger/10');
  });

  it('CheckableTag has parts, shape and its own preset key', () => {
    const { container } = render(
      <ConfigProvider components={{ 'Tag.CheckableTag': { shape: 'round', className: 'px-3' } }}>
        <Tag.CheckableTag id="ct" checked icon={<svg />} classNames={{ icon: 'text-warning' }}>
          Chairs
        </Tag.CheckableTag>
      </ConfigProvider>
    );
    const root = part(container, 'tag-checkable');
    expect(root.id).toBe('ct');
    expect(root.getAttribute('role')).toBe('checkbox');
    expect(root.className).toContain('rounded-full');
    expect(root.className).toContain('px-3');
    expect(root.className).not.toContain('px-[7px]');
    expect(part(container, 'tag-checkable-icon').className).toContain('text-warning');
  });
});
