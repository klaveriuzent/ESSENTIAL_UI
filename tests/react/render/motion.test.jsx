// Movement between states: the sliding background of pills / segmented Tabs and of the segmented Switch and button Radio.Group, the CodeBlock tab line, Progress blocks that fill
// one after another, and Timeline colors that change in turn (each waits for the one before it).
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tabs from '@/components/Tabs/Tabs.tsx';
import Progress from '@/components/Progress/Progress.tsx';
import Timeline from '@/components/Timeline/Timeline.tsx';
import Switch from '@/components/Switch/Switch.tsx';
import Radio from '@/components/Radio/Radio.tsx';
import CodeBlock from '@/components/CodeBlock/CodeBlock.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const ITEMS = [
  { key: 'a', label: 'Umum', children: 'A' },
  { key: 'b', label: 'Barang', children: 'B' },
];

describe('Tabs sliding background', () => {
  it.each(['pills', 'segmented'])('%s: a thumb behind the active tab carries the background', async (type) => {
    const { container, getByRole } = render(<Tabs type={type} items={ITEMS} />);
    const thumb = part(container, 'tabs-indicator');
    expect(thumb).not.toBeNull();
    expect(thumb.className).toContain('transition-[left,top,width,height]');
    expect(thumb.className).toContain(type === 'pills' ? 'bg-primary/10' : 'bg-surface');
    // the active tab leaves its own background to the thumb
    expect(getByRole('tab', { name: 'Umum' }).className).not.toMatch(/(^| )bg-(primary\/10|surface)( |$)/);
    await userEvent.click(getByRole('tab', { name: 'Barang' }));
    expect(part(container, 'tabs-indicator')).toBe(thumb);
  });

  it('indicator={false}: no thumb, the active tab gets its own background', () => {
    const { container, getByRole } = render(<Tabs type="pills" indicator={false} items={ITEMS} />);
    expect(part(container, 'tabs-indicator')).toBeNull();
    expect(getByRole('tab', { name: 'Umum' }).className).toContain('bg-primary/10');
  });

  it('card tabs have no thumb', () => {
    const { container } = render(<Tabs type="card" items={ITEMS} />);
    expect(part(container, 'tabs-indicator')).toBeNull();
  });
});

describe('Progress steps', () => {
  const delays = (container) => parts(container, 'progress-step').map((s) => s.style.transitionDelay);

  it('blocks fill one after another going up, and empty from the last going down', () => {
    const { container, rerender } = render(<Progress steps={5} percent={20} />);
    expect(delays(container)).toEqual(['0ms', '0ms', '0ms', '0ms', '0ms']);
    rerender(<Progress steps={5} percent={80} />); // 1 -> 4 filled: blocks 1, 2, 3 in turn
    expect(delays(container)).toEqual(['0ms', '0ms', '150ms', '300ms', '0ms']);
    rerender(<Progress steps={5} percent={40} />); // 4 -> 2 filled: block 3 first, then block 2
    expect(delays(container)).toEqual(['0ms', '0ms', '150ms', '0ms', '0ms']);
  });

  it('a long run shares at most 600 ms', () => {
    const { container, rerender } = render(<Progress steps={10} percent={0} />);
    rerender(<Progress steps={10} percent={100} />);
    const steps = parts(container, 'progress-step');
    expect(steps[0].style.transitionDuration).toBe('60ms');
    expect(steps[9].style.transitionDelay).toBe('540ms');
  });
});

describe('Timeline color changes', () => {
  const steps = (colors) => colors.map((color, i) => ({ key: i, color, content: `Langkah ${i + 1}` }));
  const delay = (el) => el.style.getPropertyValue('--eui-tl-delay');

  it('finishing steps plays down the list; undoing them plays back up', () => {
    const { container, rerender } = render(<Timeline variant="steps" items={steps(['green', 'blue', 'blue', 'gray'])} />);
    const tails = () => parts(container, 'timeline-tail');
    const dots = () => parts(container, 'timeline-dot');
    expect(tails()[1].className).toContain('after:scale-y-0');
    rerender(<Timeline variant="steps" items={steps(['green', 'green', 'green', 'gray'])} />);
    expect(tails()[1].className).toContain('after:scale-y-100');
    expect([1, 2].map((i) => delay(dots()[i]))).toEqual(['0ms', '300ms']);
    expect(delay(tails()[2])).toBe('300ms');
    rerender(<Timeline variant="steps" items={steps(['green', 'blue', 'blue', 'gray'])} />);
    // the last finished step empties first
    expect([1, 2].map((i) => delay(dots()[i]))).toEqual(['300ms', '0ms']);
  });

  it('dots fade their colors in every look', () => {
    const { container } = render(<Timeline items={steps(['blue', 'green'])} />);
    expect(part(container, 'timeline-dot').className).toContain('transition-[background-color,border-color,color]');
  });
});

describe('Switch segmented', () => {
  it('a primary fill slides to the current side once the sides are laid out', async () => {
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const index = (el) => (el.getAttribute('data-slot') === 'switch-option' ? [...el.parentNode.querySelectorAll('[data-slot="switch-option"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return index(this) >= 0 ? 30 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return index(this) >= 0 ? 2 + index(this) * 30 : 0; } });
    try {
      const { container, getByRole } = render(<Switch variant="segmented" unCheckedChildren="ID" checkedChildren="EN" />);
      const thumb = part(container, 'switch-thumb');
      expect(thumb.style.left).toBe('2px');
      // the side takes the fill over once the thumb has arrived (its background waits 200 ms)
      expect(parts(container, 'switch-option')[0].className).toContain('bg-primary');
      expect(parts(container, 'switch-option')[0].className).toContain('background-color_0s_200ms');
      await userEvent.click(getByRole('switch'));
      expect(part(container, 'switch-thumb')).toBe(thumb);
      expect(thumb.style.left).toBe('32px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });

  it('without layout the current side keeps its own fill', () => {
    const { container } = render(<Switch variant="segmented" />);
    expect(part(container, 'switch-thumb')).toBeNull();
    expect(parts(container, 'switch-option')[0].className).toContain('bg-primary');
  });
});

describe('Radio.Group button look', () => {
  it.each([['outline', 'bg-surface'], ['solid', 'bg-primary']])('%s: the chosen background slides between segments', async (buttonStyle, bg) => {
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const index = (el) => (el.getAttribute('data-slot') === 'radio' ? [...el.parentNode.querySelectorAll('[data-slot="radio"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return index(this) >= 0 ? 50 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return index(this) >= 0 ? 2 + index(this) * 52 : 0; } });
    try {
      const { container, getByLabelText } = render(<Radio.Group optionType="button" buttonStyle={buttonStyle} options={['small', 'middle', 'large']} defaultValue="small" />);
      const thumb = part(container, 'radio-group-thumb');
      expect(thumb.className).toContain(bg);
      expect(thumb.style.left).toBe('2px');
      // the segment takes the background over once the thumb has arrived (it waits 200 ms)
      expect(parts(container, 'radio')[0].className).toContain(bg);
      expect(parts(container, 'radio')[0].className).toContain('background-color_0s_200ms');
      await userEvent.click(getByLabelText('large'));
      expect(part(container, 'radio-group-thumb')).toBe(thumb);
      expect(thumb.style.left).toBe('106px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });

  it('without layout the chosen segment keeps its own background', () => {
    const { container } = render(<Radio.Group optionType="button" options={['a', 'b']} defaultValue="a" />);
    expect(part(container, 'radio-group-thumb')).toBeNull();
    expect(parts(container, 'radio')[0].className).toContain('bg-surface');
  });
});

describe('CodeBlock tabs', () => {
  const ITEMS = [
    { key: 'react', label: 'React', code: '<Button />' },
    { key: 'html', label: 'HTML', code: '<eui-button></eui-button>' },
    { key: 'vue', label: 'Vue', code: '<EuiButton />' },
  ];
  it('the line under the open tab slides to the picked tab', async () => {
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const index = (el) => (el.getAttribute('role') === 'tab' ? [...el.parentNode.querySelectorAll('[role="tab"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return index(this) >= 0 ? 60 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return index(this) >= 0 ? index(this) * 60 : 0; } });
    try {
      const { container, getByRole } = render(<CodeBlock items={ITEMS} />);
      const ink = part(container, 'code-block-indicator');
      expect(ink.className).toContain('transition-[left,width]');
      expect([ink.style.left, ink.style.width]).toEqual(['8px', '44px']);
      expect(getByRole('tab', { name: 'React' }).className).not.toContain('after:bg-');
      await userEvent.click(getByRole('tab', { name: 'Vue' }));
      expect(part(container, 'code-block-indicator')).toBe(ink);
      expect(ink.style.left).toBe('128px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });

  it('without layout the open tab keeps its own line', () => {
    const { container, getByRole } = render(<CodeBlock items={ITEMS} />);
    expect(part(container, 'code-block-indicator')).toBeNull();
    expect(getByRole('tab', { name: 'React' }).className).toContain('after:bg-primary-light');
  });
});
