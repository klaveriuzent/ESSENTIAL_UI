// Breadcrumb, Pagination and Steps: keyboard, screen reader texts and focus.
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb.tsx';
import Pagination from '@/components/Pagination/Pagination.tsx';
import Steps from '@/components/Steps/Steps.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const frame = () => act(() => new Promise((r) => requestAnimationFrame(() => r())));

describe('Breadcrumb', () => {
  const menu = { items: [{ key: 'a', label: 'Sales' }, { key: 'b', label: 'Stock' }] };

  it('an item with a menu is a button: Enter opens the menu on its first entry, Escape gives the focus back', async () => {
    const { container } = render(<Breadcrumb items={[{ title: 'Home', href: '/' }, { title: 'Reports', menu }, { title: 'Monthly' }]} />);
    const trigger = container.querySelector('li button');
    expect(trigger.textContent).toBe('Reports');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    await frame();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const first = document.querySelector('[role="menuitem"]');
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Escape' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('opens on click (tap), not on hover; a pick gives the focus back', async () => {
    const picked = [];
    const { container } = render(<Breadcrumb items={[{ title: 'Reports', menu: { ...menu, onClick: ({ key }) => picked.push(key) } }, { title: 'Now' }]} />);
    const trigger = container.querySelector('li button');
    fireEvent.mouseEnter(trigger.parentElement);
    await act(() => new Promise((r) => setTimeout(r, 150)));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const item = document.querySelectorAll('[role="menuitem"]')[1];
    item.focus();
    fireEvent.click(item);
    expect(picked).toEqual(['b']);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('a link with a menu keeps its link and gets a chevron button; the last item with a menu stays the current page', () => {
    const { container } = render(<Breadcrumb items={[{ title: 'Home', href: '/home', menu }, { title: 'Here', menu }]} />);
    const [first, last] = parts(container, 'breadcrumb-item');
    expect(first.querySelector('a').getAttribute('href')).toBe('/home');
    expect(first.querySelector('button').getAttribute('aria-label')).toBe('Other pages: Home');
    const current = last.querySelector('button');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.dataset.slot).toBe('breadcrumb-current');
  });

  it('maxItems folds the middle into a "…" button that shows the whole trail', async () => {
    const items = ['A', 'B', 'C', 'D'].map((t) => ({ title: t, href: `/${t.toLowerCase()}` })).concat({ title: 'E' });
    const { container } = render(<Breadcrumb maxItems={3} items={items} />);
    const texts = () => parts(container, 'breadcrumb-item').map((li) => li.textContent);
    expect(texts()).toEqual(['A', '…', 'D', 'E']);
    expect(parts(container, 'breadcrumb-separator')).toHaveLength(3);
    const more = container.querySelector('button[aria-label="Show the whole path"]');
    more.focus();
    fireEvent.click(more);
    await frame();
    expect(texts()).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(document.activeElement.getAttribute('href')).toBe('/b');
  });

  it('links are at least 24px tall, 44px on touch screens', () => {
    const { container } = render(<Breadcrumb items={[{ title: 'Home', href: '/' }, { title: 'Now' }]} />);
    expect(part(container, 'breadcrumb-link').className).toContain('min-h-6');
    expect(part(container, 'breadcrumb-link').className).toContain('pointer-coarse:min-h-11');
  });
});

describe('Pagination', () => {
  it('reads out the new page in every form; showTotal true uses the locale', () => {
    const { container } = render(<Pagination total={230} showTotal />);
    expect(part(container, 'pagination-total').textContent).toBe('1–10 of 230');
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('Page 1 of 23');
    fireEvent.click(part(container, 'pagination-next'));
    expect(live.textContent).toBe('Page 2 of 23');
    expect(part(container, 'pagination-total').textContent).toBe('11–20 of 230');
    const simple = render(<Pagination simple total={50} />).container;
    expect(simple.querySelector('[aria-live="polite"]').textContent).toBe('Page 1 of 5');
    const id = render(
      <ConfigProvider locale={idID}>
        <Pagination total={230} showTotal />
      </ConfigProvider>
    ).container;
    expect(part(id, 'pagination-total').textContent).toBe('1–10 dari 230');
  });

  it('a page that does not exist shows a message and stays; leaving the field does not jump', () => {
    const changes = [];
    const { container } = render(<Pagination total={120} showQuickJumper onChange={(p) => changes.push(p)} />);
    const input = part(container, 'pagination-quick-jumper').querySelector('input');
    fireEvent.change(input, { target: { value: '7' } });
    fireEvent.blur(input);
    expect(changes).toEqual([]);
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(changes).toEqual([]);
    const alert = container.querySelector('[role="alert"]');
    expect(alert.textContent).toBe('Pages 1–12 only');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);
    fireEvent.change(input, { target: { value: '4' } });
    expect(container.querySelector('[role="alert"]')).toBeNull();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(changes).toEqual([4]);
    expect(container.querySelector('[aria-current="page"]').textContent).toBe('4');
  });

  it('the focus moves to the current page when the focused button is disabled or gone', () => {
    const { container } = render(<Pagination total={200} defaultCurrent={19} />);
    const next = part(container, 'pagination-next');
    next.focus();
    fireEvent.click(next);
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(container.querySelector('[aria-current="page"]'));
    expect(document.activeElement.textContent).toBe('20');
    // a jump button that goes away (page 8 -> 3: no more "previous 5")
    const other = render(<Pagination total={200} defaultCurrent={8} />).container;
    const jump = part(other, 'pagination-jump');
    jump.focus();
    fireEvent.click(jump);
    expect(part(other, 'pagination-jump').getAttribute('aria-label')).toBe('Next 5 pages');
    expect(document.activeElement).toBe(other.querySelector('[aria-current="page"]'));
    expect(document.activeElement.textContent).toBe('3');
  });

  it('page buttons are 44px on touch screens, pills too', () => {
    const { container } = render(<Pagination total={50} variant="pills" size="small" />);
    expect(part(container, 'pagination-item').className).toContain('pointer-coarse:h-11');
    expect(part(container, 'pagination-item').className).toContain('pointer-coarse:min-w-11');
  });
});

describe('Steps', () => {
  const items = [{ title: 'Request' }, { title: 'Approval' }, { title: 'Order' }];
  const words = (root) => parts(root, 'steps-item').map((it) => it.querySelector('.sr-only').textContent);

  it('each step says its status in words, in every look', () => {
    for (const props of [{}, { type: 'numbered' }, { progressDot: true }, { direction: 'vertical' }]) {
      const { container, unmount } = render(<Steps current={1} status="error" items={items} {...props} />);
      expect(words(container)).toEqual(['Finished', 'Failed', 'Not started']);
      unmount();
    }
  });

  it('a failed step differs from a finished one without color: a cross in the bar, a diamond dot', () => {
    const bar = render(<Steps current={1} status="error" items={items} />).container;
    expect(parts(bar, 'steps-label')[1].querySelector('svg')).not.toBeNull();
    expect(parts(bar, 'steps-label')[0].querySelector('svg')).toBeNull();
    expect(parts(bar, 'steps-title')[0].className).not.toContain('truncate');
    const dots = render(<Steps progressDot current={1} status="error" items={items} />).container;
    expect(parts(dots, 'steps-icon')[1].firstElementChild.className).toContain('rotate-45');
    expect(parts(dots, 'steps-icon')[0].firstElementChild.className).toContain('rounded-full');
  });

  it('the bar caption and status words come from the locale', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Steps current={1} items={items} />
      </ConfigProvider>
    );
    expect(parts(container, 'steps-label').map((l) => l.textContent)).toEqual(['Langkah 1', 'Langkah 2', 'Langkah 3']);
    expect(words(container)).toEqual(['Selesai', 'Sedang berjalan', 'Belum dimulai']);
    const own = render(<Steps current={0} items={items} stepLabel={(n) => `#${n}`} />).container;
    expect(part(own, 'steps-label').textContent).toBe('#1');
  });

  it('clickable: arrow keys, Home and End move between the steps; disabled is a disabled button; the current one is aria-disabled', () => {
    const list = [{ title: 'A' }, { title: 'B' }, { title: 'C', disabled: true }, { title: 'D' }];
    const { container } = render(<Steps type="numbered" current={0} items={list} onChange={() => {}} />);
    const buttons = [...container.querySelectorAll('[role="listitem"] > button')];
    expect(buttons).toHaveLength(4);
    expect(buttons[0].getAttribute('aria-disabled')).toBe('true');
    expect(buttons[2].disabled).toBe(true);
    expect(container.querySelector('div[aria-disabled]')).toBeNull();
    buttons[1].focus();
    fireEvent.keyDown(buttons[1], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[3]); // skips the disabled one
    fireEvent.keyDown(buttons[3], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.keyDown(buttons[1], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(buttons[1]); // the current step is not a stop
    fireEvent.keyDown(buttons[1], { key: 'End' });
    expect(document.activeElement).toBe(buttons[3]);
    fireEvent.keyDown(buttons[3], { key: 'Home' });
    expect(document.activeElement).toBe(buttons[1]);
  });

  it('without onChange the steps are plain boxes', () => {
    const { container } = render(<Steps current={0} items={[{ title: 'A' }, { title: 'B', disabled: true }]} />);
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('[aria-disabled]')).toBeNull();
  });
});
