// CodeBlock: code shown as text with colored pieces, tabs with arrow keys, copy with feedback, line numbers,
// highlights, ConfigProvider locale.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import CodeBlock from '@/components/CodeBlock/CodeBlock.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

const items = [
  { key: 'html', label: 'HTML', language: 'html', code: '<eui-button>Save</eui-button>' },
  { key: 'vue', label: 'Vue', language: 'vue', code: '<EuiButton>Save</EuiButton>' },
  { key: 'blazor', label: 'Blazor', language: 'razor', code: '<EuiButton>Save</EuiButton>\n@code { }' },
];

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('CodeBlock', () => {
  it('code is text, never markup; colored pieces; title in the header', () => {
    const code = '<img src=x onerror="window.__hit=1"><script>window.__hit=2</script>';
    const { container } = render(<CodeBlock id="snip" language="html" title="index.html" code={code} />);
    const root = part(container, 'code-block');
    expect(root.id).toBe('snip');
    expect(container.querySelector('img, script')).toBeNull();
    expect(window.__hit).toBeUndefined();
    expect(part(root, 'code-block-body').textContent).toBe(code);
    expect(part(root, 'code-block-title').textContent).toBe('index.html');
    expect(part(root, 'code-block-body').querySelector('span.min-w-0 span[class*="text-"]')).not.toBeNull();
    expect(part(root, 'code-block-body').tabIndex).toBe(0);
  });

  it('tabs: the open tab drives the code; arrows, Home, End; onChange', () => {
    const onChange = vi.fn();
    const { container } = render(<CodeBlock items={items} onChange={onChange} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['HTML', 'Vue', 'Blazor']);
    expect(screen.getByRole('tablist').getAttribute('aria-label')).toBe('Code versions');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].tabIndex).toBe(-1);
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
    expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.textContent).toBe(items[0].code);

    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('vue');
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(screen.getAllByRole('tab')[1]);
    fireEvent.keyDown(screen.getAllByRole('tab')[1], { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('blazor');
    expect(parts(container, 'code-block-line').map((l) => l.textContent).join('\n')).toBe(items[2].code);
    fireEvent.keyDown(screen.getAllByRole('tab')[2], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('html');
    fireEvent.keyDown(screen.getAllByRole('tab')[0], { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('blazor');
    fireEvent.click(screen.getAllByRole('tab')[1]);
    expect(onChange).toHaveBeenLastCalledWith('vue');
  });

  it('controlled activeKey stays until the parent changes it; unknown keys open the first tab', () => {
    const { rerender } = render(<CodeBlock items={items} activeKey="vue" />);
    fireEvent.click(screen.getAllByRole('tab')[2]);
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
    rerender(<CodeBlock items={items} activeKey="nope" />);
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');
  });

  it('copy: the open code goes to the clipboard, the button and the status say so, onCopied', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onCopied = vi.fn();
    render(<CodeBlock items={items} defaultActiveKey="vue" onCopied={onCopied} />);
    const button = screen.getByRole('button', { name: 'Copy code' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith(items[1].code);
    expect(onCopied).toHaveBeenCalledWith(items[1].code, 'vue');
    expect(button.getAttribute('aria-label')).toBe('Copied');
    expect(screen.getByRole('status').textContent).toBe('Copied');
  });

  it('copy failure is told, not thrown; copyable=false drops the button', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true });
    document.execCommand = vi.fn(() => false);
    const onCopied = vi.fn();
    const { rerender } = render(<CodeBlock code="x" onCopied={onCopied} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    });
    expect(screen.getByRole('status').textContent).toBe('Could not copy. Select the code and press Ctrl+C.');
    expect(onCopied).not.toHaveBeenCalled();
    rerender(<CodeBlock code="x" copyable={false} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('a failed copy stays visible with what to do instead, until the next copy or tab', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const writeText = vi.fn(() => Promise.reject(new Error('no')));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    document.execCommand = vi.fn(() => false);
    const { container } = render(<CodeBlock items={items} />);
    const button = screen.getByRole('button', { name: 'Copy code' });
    button.focus();
    await act(async () => {
      fireEvent.click(button);
    });
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Could not copy. Select the code and press Ctrl+C.');
    expect(status.className).not.toContain('sr-only');
    expect(status.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Could not copy');
    expect(document.activeElement).toBe(button);
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByRole('status').textContent).toContain('Ctrl+C');
    fireEvent.click(screen.getAllByRole('tab')[1]);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(part(container, 'code-block-status').className).toContain('sr-only');
    // a later copy that works clears the message
    writeText.mockImplementation(() => Promise.resolve());
    await act(async () => {
      fireEvent.click(button);
    });
    expect(screen.getByRole('status').textContent).toBe('Copied');
  });

  it('without tabs the scrolling code area is a named region with an inner focus ring', () => {
    const { container, rerender } = render(<CodeBlock title="orders.js" code="x" />);
    const body = part(container, 'code-block-body');
    expect(body.getAttribute('role')).toBe('region');
    expect(body.getAttribute('aria-label')).toBe('Code orders.js');
    expect(body.className).toContain('focus-visible:ring-inset');
    rerender(<CodeBlock code="x" />);
    expect(part(container, 'code-block-body').getAttribute('aria-label')).toBe('Code');
    rerender(<CodeBlock title={<b>orders.js</b>} code="x" />);
    expect(part(container, 'code-block-body').getAttribute('aria-labelledby')).toBe(part(container, 'code-block-title').id);
  });

  it('a code area whose code fits takes no tab stop', () => {
    const sizes = { clientWidth: 300, clientHeight: 100, scrollWidth: 300, scrollHeight: 100 };
    for (const [k, v] of Object.entries(sizes)) Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get: () => v });
    try {
      const { container } = render(<CodeBlock code="x" />);
      const body = part(container, 'code-block-body');
      expect(body.hasAttribute('tabindex')).toBe(false);
      expect(body.getAttribute('role')).toBeNull();
    } finally {
      for (const k of Object.keys(sizes)) delete HTMLElement.prototype[k];
    }
  });

  it('highlighted lines sit in a <mark>; long lines wrap on narrow screens unless wrap is set', () => {
    const { container, rerender } = render(<CodeBlock code={'a\nb'} highlightLines={[2]} />);
    const lines = parts(container, 'code-block-line');
    expect(lines[0].querySelector('mark')).toBeNull();
    expect(lines[1].querySelector('mark').textContent).toBe('b');
    expect(part(container, 'code-block-body').className).toContain('max-sm:whitespace-pre-wrap');
    rerender(<CodeBlock code="a" wrap={false} />);
    expect(part(container, 'code-block-body').className).not.toContain('pre-wrap');
    expect(part(container, 'code-block-body').querySelector('code').className).toContain('w-max');
  });

  it('line numbers (from a start), highlighted lines, wrap, maxHeight', () => {
    const { container } = render(<CodeBlock code={'a\nb\nc\n\ne'} lineNumbers={9} highlightLines="2, 4-5" wrap maxHeight={200} />);
    const lines = parts(container, 'code-block-line');
    expect(lines).toHaveLength(5);
    const numbers = parts(container, 'code-block-lineNumber');
    expect(numbers.map((n) => n.textContent)).toEqual(['9', '10', '11', '12', '13']);
    expect(numbers[0].getAttribute('aria-hidden')).toBe('true');
    expect(numbers[0].className).toContain('select-none');
    expect(lines.map((l) => l.className.includes('bg-white/10'))).toEqual([false, true, false, true, true]);
    const body = part(container, 'code-block-body');
    expect(body.style.maxHeight).toBe('200px');
    expect(body.className).toContain('overflow-auto');
    expect(body.className).toContain('whitespace-pre-wrap');
    expect(body.querySelector('code').className).not.toContain('w-max');
  });

  it('light variant; ConfigProvider locale; part classes', () => {
    const { container } = render(
      <ConfigProvider locale={{ CodeBlock: { copy: 'Salin kode' } }}>
        <CodeBlock variant="light" code="x" classNames={{ body: 'my-body' }} />
      </ConfigProvider>
    );
    expect(screen.getByRole('button', { name: 'Salin kode' })).toBeTruthy();
    expect(part(container, 'code-block').className).toContain('dark:');
    expect(part(container, 'code-block-body').className).toContain('my-body');
    expect(part(container, 'code-block-header')).toBeNull();
  });
});
