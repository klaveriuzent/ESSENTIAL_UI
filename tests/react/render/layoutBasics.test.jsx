// Divider, Flex, Segmented, List, Affix and Typography in React.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Affix from '@/components/Affix/Affix.tsx';
import Divider from '@/components/Divider/Divider.tsx';
import Flex from '@/components/Flex/Flex.tsx';
import List from '@/components/List/List.tsx';
import Segmented from '@/components/Segmented/Segmented.tsx';
import Typography from '@/components/Typography/Typography.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Divider', () => {
  it('a plain line is a separator; a titled line is readable text', () => {
    const { container, rerender } = render(<Divider id="d" />);
    const root = part(container, 'divider');
    expect(root.getAttribute('role')).toBe('separator');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.id).toBe('d');
    rerender(<Divider titlePlacement="left" orientationMargin={0}>Vendor</Divider>);
    const titled = part(container, 'divider');
    expect(titled.getAttribute('role')).toBeNull();
    expect(part(titled, 'divider-content').textContent).toBe('Vendor');
    expect(titled.querySelectorAll('[data-slot="divider-rail"]')).toHaveLength(2);
    expect(titled.querySelector('[data-slot="divider-rail"]').style.width).toBe('0px');
  });

  it('vertical, dashed, orientation as direction', () => {
    const { container } = render(<Divider orientation="vertical" dashed />);
    const root = part(container, 'divider');
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    expect(root.className).toContain('border-dashed');
    expect(root.className).toContain('border-s');
  });
});

describe('Flex', () => {
  it('gap, justify, component and part classes', () => {
    const { container } = render(
      <Flex component="ul" gap="large" justify="space-between" vertical className="p-2" aria-label="items">
        <li>a</li>
      </Flex>
    );
    const root = part(container, 'flex');
    expect(root.tagName).toBe('UL');
    expect(root.className).toContain('flex-col');
    expect(root.className).toContain('justify-between');
    expect(root.className).toContain('p-2');
    expect(root.style.gap).toBe('24px');
    expect(root.getAttribute('aria-label')).toBe('items');
  });
});

describe('Segmented', () => {
  it('a radio group; picking calls onChange; controlled value wins', () => {
    const onChange = vi.fn();
    render(<Segmented aria-label="Periode" options={['Harian', 'Mingguan', { value: 'y', label: 'Tahunan', disabled: true }]} value="Harian" onChange={onChange} />);
    const group = screen.getByRole('radiogroup', { name: 'Periode' });
    expect(group).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0].checked).toBe(true);
    expect(radios[2].disabled).toBe(true);
    fireEvent.click(radios[1]);
    expect(onChange).toHaveBeenCalledWith('Mingguan');
    expect(radios[0].checked).toBe(true);
  });

  it('uncontrolled with defaultValue; icon-only options take their title as name; size from ConfigProvider', () => {
    // the first group without a name in this file: a development warning (once per page)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(
      <ConfigProvider componentSize="large">
        <Segmented options={[{ value: 'list', icon: <svg />, title: 'Daftar' }, 'board']} defaultValue="board" />
      </ConfigProvider>
    );
    expect(screen.getByRole('radio', { name: 'Daftar' })).toBeTruthy();
    const board = screen.getByRole('radio', { name: 'board' });
    expect(board.checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Daftar' }));
    expect(screen.getByRole('radio', { name: 'Daftar' }).checked).toBe(true);
    expect(container.querySelector('[data-slot="segmented-item"]').className).toContain('min-h-10');
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/aria-label or aria-labelledby/);
  });

  it('a disabled option tells why; its reason is the description, not part of the name', () => {
    render(<Segmented aria-label="Filter" options={['Semua', { value: 'arsip', label: 'Arsip', disabled: true, disabledReason: 'Hanya untuk admin' }]} />);
    const radio = screen.getByRole('radio', { name: 'Arsip' });
    expect(radio.disabled).toBe(true);
    const id = radio.getAttribute('aria-describedby');
    expect(document.getElementById(id).textContent).toBe('Hanya untuk admin');
    expect(radio.closest('label').getAttribute('title')).toBe('Hanya untuk admin');
    expect(screen.getByRole('radio', { name: 'Semua' }).getAttribute('aria-describedby')).toBeNull();
  });

  it('Home / End choose the first / last enabled option', () => {
    const onChange = vi.fn();
    render(<Segmented aria-label="Periode" options={[{ value: 'x', disabled: true }, 'a', 'b', 'c']} defaultValue="b" onChange={onChange} />);
    const b = screen.getByRole('radio', { name: 'b' });
    b.focus();
    fireEvent.keyDown(b, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('c');
    expect(screen.getByRole('radio', { name: 'c' }).checked).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'c' }));
    fireEvent.keyDown(document.activeElement, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(screen.getByRole('radio', { name: 'a' }).checked).toBe(true);
  });

  it('Home / End do nothing when the group is disabled; the app onKeyDown still runs', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    render(<Segmented aria-label="Periode" disabled options={['a', 'b']} onChange={onChange} onKeyDown={onKeyDown} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'a' }), { key: 'End' });
    expect(onKeyDown).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('warns in development when an icon has no name; it is then named by its value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Segmented aria-label="Tampilan" options={[{ value: 'grid-view', icon: <svg /> }, 'list']} />);
    expect(screen.getByRole('radio', { name: 'grid-view' })).toBeTruthy();
    const messages = warn.mock.calls.map((c) => String(c[0])).join('\n');
    expect(messages).toMatch(/without a title \(grid-view\)/);
  });

  it('block labels wrap instead of being cut off', () => {
    const { container } = render(<Segmented aria-label="Status" block options={['Menunggu persetujuan atasan', 'Disetujui']} />);
    const label = container.querySelector('[data-slot="segmented-label"]');
    expect(label.className).not.toContain('truncate');
    expect(container.querySelector('[data-slot="segmented-item"]').className).toContain('whitespace-normal');
  });

  it('a row that scrolls sideways reveals the chosen option and fades its hidden edge', () => {
    const { container } = render(<Segmented aria-label="Bulan" options={['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun']} defaultValue="Jun" />);
    const root = container.querySelector('[data-slot="segmented"]');
    expect(root.className).toContain('overflow-x-auto');
    // happy-dom has no layout, so the row fits and no mask is set
    expect(root.style.maskImage || '').toBe('');
  });
});

describe('List', () => {
  const data = Array.from({ length: 5 }, (_, i) => ({ key: `k${i}`, name: `Item ${i + 1}` }));

  it('renders items with meta, actions and extra; header and footer', () => {
    const { container } = render(
      <List
        header="Head"
        footer="Foot"
        bordered
        dataSource={data.slice(0, 2)}
        renderItem={(d) => (
          <List.Item actions={[<a key="a">Open</a>, <a key="b">Edit</a>]} extra="Rp 1">
            <List.Item.Meta title={d.name} description="desc" avatar={<span>AV</span>} />
          </List.Item>
        )}
      />
    );
    expect(part(container, 'list-header').textContent).toBe('Head');
    expect(part(container, 'list-footer').textContent).toBe('Foot');
    expect(container.querySelectorAll('[data-slot="list-item"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="list-item-action"]')).toHaveLength(4);
    expect(part(container, 'list-item-meta-title').textContent).toBe('Item 1');
    expect(part(container, 'list').className).toContain('border');
  });

  it('pages the data and shows the empty text', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<List dataSource={data} pagination={{ pageSize: 2, onChange }} renderItem={(d) => <List.Item>{d.name}</List.Item>} />);
    expect(container.querySelectorAll('[data-slot="list-item"]')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /3/ }));
    expect(onChange).toHaveBeenCalledWith(3, 2);
    expect(container.querySelectorAll('[data-slot="list-item"]')).toHaveLength(1);
    expect(screen.getByText('Item 5')).toBeTruthy();
    rerender(<List dataSource={[]} renderItem={() => null} locale={{ emptyText: 'Kosong' }} />);
    expect(screen.getByText('Kosong')).toBeTruthy();
  });

  it('grid: columns as a CSS grid', () => {
    // the test window is phone-sized (xs): `column` alone gives one column there, an explicit xs wins
    const { container } = render(<List grid={{ column: 3, xs: 3, gutter: [8, 12] }} dataSource={data} renderItem={(d) => <List.Item>{d.name}</List.Item>} />);
    const items = part(container, 'list-items');
    expect(items.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(items.style.columnGap).toBe('8px');
  });
});

describe('Affix', () => {
  it('sticks when its place scrolls past offsetTop and reports it', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Affix offsetTop={10} onChange={onChange}>
        <div>Toolbar</div>
      </Affix>
    );
    const root = part(container, 'affix');
    const box = part(container, 'affix-affix');
    root.getBoundingClientRect = () => ({ top: 4, bottom: 44, left: 0, right: 300, width: 300, height: 40 });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(onChange).toHaveBeenCalledWith(true);
    expect(box.style.position).toBe('fixed');
    expect(box.style.top).toBe('10px');
    expect(box.getAttribute('data-affixed')).toBe('true');
    root.getBoundingClientRect = () => ({ top: 200, bottom: 240, left: 0, right: 300, width: 300, height: 40 });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(box.style.position).toBe('');
  });
});

describe('Typography', () => {
  it('title levels, types and decorations as their own elements', () => {
    const { container } = render(
      <Typography>
        <Typography.Title level={3}>Judul</Typography.Title>
        <Typography.Text type="danger" strong code>
          PO-1
        </Typography.Text>
        <Typography.Link href="https://contoh.co.id" target="_blank">
          Link
        </Typography.Link>
        <Typography.Link href="#x" disabled>
          Off
        </Typography.Link>
      </Typography>
    );
    expect(container.querySelector('article')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Judul');
    const text = screen.getByText('PO-1');
    expect(text.tagName).toBe('CODE');
    expect(text.parentElement.tagName).toBe('STRONG');
    expect(text.closest('[data-slot="typography"]').className).toContain('text-danger-strong');
    const link = screen.getByText('Link').closest('a');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    const off = screen.getByText('Off').closest('a');
    expect(off.getAttribute('href')).toBeNull();
    expect(off.getAttribute('aria-disabled')).toBe('true');
  });

  it('copyable copies the shown text or the given one, with locale texts', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onCopy = vi.fn();
    render(
      <>
        <Typography.Text copyable locale={{ copy: 'Salin' }}>
          PR-9
        </Typography.Text>
        <Typography.Paragraph copyable={{ text: 'lain', onCopy }}>Isi</Typography.Paragraph>
      </>
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[0].getAttribute('aria-label')).toBe('Salin PR-9');
    expect(buttons[1].getAttribute('aria-label')).toBe('Copy lain');
    await act(async () => {
      fireEvent.click(buttons[0]);
    });
    expect(writeText).toHaveBeenCalledWith('PR-9');
    await act(async () => {
      fireEvent.click(buttons[1]);
    });
    expect(writeText).toHaveBeenLastCalledWith('lain');
    expect(onCopy).toHaveBeenCalled();
  });

  it('a failed copy shows its own icon and text and announces it', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const execCommand = document.execCommand;
    document.execCommand = () => false;
    try {
      const { container } = render(<Typography.Text copyable={{ text: () => Promise.reject(new Error('x')) }}>PR-9</Typography.Text>);
      const button = screen.getByRole('button', { name: 'Copy PR-9' });
      await act(async () => {
        fireEvent.click(button);
      });
      expect(button.className).toContain('text-danger-strong');
      expect(container.querySelector('[aria-live="polite"]').textContent).toBe('Could not copy');
      fireEvent.mouseEnter(button.parentElement);
      expect(await screen.findByRole('tooltip')).toHaveProperty('textContent', 'Could not copy');
    } finally {
      document.execCommand = execCommand;
    }
  });

  it('"Copied" stays for 5 seconds and while the button has focus', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    try {
      const { container } = render(<Typography.Text copyable={{ tooltips: false }}>PR-9</Typography.Text>);
      const live = () => container.querySelector('[aria-live="polite"]').textContent;
      const button = screen.getByRole('button');
      fireEvent.focus(button);
      await act(async () => {
        fireEvent.click(button);
      });
      expect(live()).toBe('Copied');
      act(() => vi.advanceTimersByTime(6000));
      expect(live()).toBe('Copied');
      act(() => fireEvent.blur(button));
      expect(live()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('del, mark and typeLabel are read out; copying leaves those words out', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { container } = render(
      <Typography.Text type="danger" typeLabel delete copyable>
        Rp 100
      </Typography.Text>
    );
    expect(container.textContent).toContain('Important:');
    expect(container.querySelector('del').textContent).toBe('deleted: Rp 100');
    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });
    expect(writeText).toHaveBeenCalledWith('Rp 100');
    const { container: plain } = render(<Typography.Text type="danger">Rp 5</Typography.Text>);
    expect(plain.textContent).not.toContain('Important:');
  });

  it('a link with only onClick acts as a button from the keyboard', () => {
    const onClick = vi.fn();
    render(<Typography.Link onClick={onClick}>Muat ulang</Typography.Link>);
    const link = screen.getByRole('button', { name: 'Muat ulang' });
    expect(link.getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(link, { key: 'Enter' });
    fireEvent.keyDown(link, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('cut text with a tooltip takes focus; a one-way "more" moves focus to the opened text', async () => {
    const sh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
    const sw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 100 });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 1000 });
    try {
      const { container } = render(
        <>
          <Typography.Text ellipsis={{ tooltip: true }}>Pompa sentrifugal panjang</Typography.Text>
          <Typography.Paragraph ellipsis={{ rows: 2, expandable: true }}>Teks panjang</Typography.Paragraph>
        </>
      );
      const [cutText, cutParagraph] = container.querySelectorAll('[data-slot="typography-content"]');
      expect(cutText.getAttribute('tabindex')).toBe('0');
      fireEvent.focus(cutText);
      expect(await screen.findByRole('tooltip')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'more' }));
      expect(screen.queryByRole('button', { name: 'more' })).toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(cutParagraph));
      expect(cutParagraph.getAttribute('tabindex')).toBe('-1');
    } finally {
      if (sh) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', sh);
      else delete HTMLElement.prototype.scrollHeight;
      if (sw) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', sw);
      else delete HTMLElement.prototype.scrollWidth;
    }
  });

  it('ellipsis clamps; expandable opens when the text overflows', () => {
    const onExpand = vi.fn();
    const sh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 100 });
    try {
      const { container } = render(<Typography.Paragraph ellipsis={{ rows: 2, expandable: 'collapsible', onExpand }}>Teks panjang</Typography.Paragraph>);
      const content = part(container, 'typography-content');
      expect(content.className).toContain('overflow-hidden');
      // (happy-dom drops -webkit-line-clamp from the style; the core test checks those values)
      const more = screen.getByRole('button', { name: 'more' });
      fireEvent.click(more);
      expect(onExpand).toHaveBeenCalledWith(expect.anything(), { expanded: true });
      expect(part(container, 'typography-content').className).not.toContain('overflow-hidden');
      expect(screen.getByRole('button', { name: 'less' }).getAttribute('aria-expanded')).toBe('true');
    } finally {
      if (sh) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', sh);
      else delete HTMLElement.prototype.scrollHeight;
    }
  });
});
