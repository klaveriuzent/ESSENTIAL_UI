// Customization contract for AISummary, AISuggestion (+ Group), NotificationCenter, PullToRefresh and
// SwipeAction: data-slot on every part, classNames / styles per part, className over a default class,
// rest props on the root, ConfigProvider `components` presets, and the new props.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import AISummary from '@/components/AISummary/AISummary.tsx';
import AISuggestion from '@/components/AISuggestion/AISuggestion.tsx';
import NotificationCenter from '@/components/NotificationCenter/NotificationCenter.tsx';
import PullToRefresh from '@/components/PullToRefresh/PullToRefresh.tsx';
import SwipeAction from '@/components/SwipeAction/SwipeAction.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('AISummary', () => {
  it('marks its parts and takes classNames / styles; className beats the default rounding', () => {
    const { container } = render(
      <AISummary
        defaultText="Isi **PO**"
        onFeedback={() => {}}
        id="s1"
        data-test="x"
        className="rounded-none"
        style={{ width: 400 }}
        classNames={{ header: 'px-2', title: 'text-lg', body: 'px-0', footer: 'bg-page', accent: 'h-1' }}
        styles={{ icon: { color: 'red' }, disclaimer: { fontStyle: 'italic' } }}
      />
    );
    const root = part(container, 'ai-summary');
    expect(root.tagName).toBe('SECTION');
    expect(root.id).toBe('s1');
    expect(root.dataset.test).toBe('x');
    expect(root.style.width).toBe('400px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(root.getAttribute('aria-label')).toBe('Summary');
    expect(part(container, 'ai-summary-header').className).toContain('px-2');
    expect(part(container, 'ai-summary-header').className).not.toContain('px-4');
    expect(part(container, 'ai-summary-title').className).toContain('text-lg');
    expect(part(container, 'ai-summary-body').className).toContain('px-0');
    expect(part(container, 'ai-summary-body').className).not.toContain('px-4');
    expect(part(container, 'ai-summary-accent').className).toContain('h-1');
    expect(part(container, 'ai-summary-accent').className).not.toContain('h-0.5');
    expect(part(container, 'ai-summary-icon').style.color).toBe('red');
    expect(part(container, 'ai-summary-badge')).not.toBeNull();
    expect(part(container, 'ai-summary-actions')).not.toBeNull();
    expect(part(container, 'ai-summary-footer').className).toContain('bg-page');
    expect(part(container, 'ai-summary-disclaimer').style.fontStyle).toBe('italic');
    expect(part(container, 'ai-summary-feedback')).not.toBeNull();
  });

  it('idle parts: intro', () => {
    const { container } = render(<AISummary classNames={{ intro: 'gap-1' }} />);
    expect(part(container, 'ai-summary-intro').className).toContain('gap-1');
    expect(part(container, 'ai-summary-intro').className).not.toContain('gap-3');
  });

  it('shows sources (strings, objects, links), renderSource and header actions', () => {
    const { container, rerender } = render(
      <AISummary defaultText="Ringkasan" sources={['Riwayat harga', { key: 'po', title: 'PO-0057', href: '#po' }]} actions={<button type="button">Kirim</button>} classNames={{ source: 'rounded-full' }} />
    );
    expect(part(container, 'ai-summary-sources')).not.toBeNull();
    const items = parts(container, 'ai-summary-source');
    expect(items).toHaveLength(2);
    expect(items[0].className).toContain('rounded-full');
    expect(items[0].className).not.toContain('rounded-md');
    expect(items[0].textContent).toBe('Riwayat harga');
    expect(items[1].querySelector('a').getAttribute('href')).toBe('#po');
    expect(container.textContent).toContain('Sources:');
    // extra header actions sit before the built-in Copy button
    const actions = part(container, 'ai-summary-actions');
    expect(actions.firstElementChild.textContent).toBe('Kirim');
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();

    rerender(<AISummary defaultText="Ringkasan" sources={[{ title: 'A' }]} renderSource={(s, i) => <b>{`${i}:${s.title}`}</b>} />);
    expect(parts(container, 'ai-summary-source')[0].innerHTML).toBe('<b>0:A</b>');
  });

  it('gives every source its own React key, also text sources and repeated titles', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<AISummary defaultText="Ringkasan" sources={['Riwayat harga', 'Kontrak', 'Kontrak', { title: 'PO-0057' }, { title: 'PO-0057' }, { title: <b>x</b> }]} />);
    expect(container.querySelectorAll('[data-slot="ai-summary-source"]').length).toBe(6);
    expect(error.mock.calls.some((c) => String(c[0]).includes('same key'))).toBe(false);
  });

  it('no sources block while idle', () => {
    const { container } = render(<AISummary sources={['A']} />);
    expect(part(container, 'ai-summary-sources')).toBeNull();
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ AISummary: { title: 'Ringkasan AI', disclaimer: false, classNames: { title: 'text-primary' } } }}>
        <AISummary defaultText="A" />
        <AISummary defaultText="B" title="Milik sendiri" classNames={{ title: 'text-danger' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'ai-summary');
    expect(part(a, 'ai-summary-title').textContent).toBe('Ringkasan AI');
    expect(part(a, 'ai-summary-title').className).toContain('text-primary');
    expect(part(a, 'ai-summary-footer')).toBeNull(); // disclaimer: false from the preset
    expect(part(b, 'ai-summary-title').textContent).toBe('Milik sendiri');
    expect(part(b, 'ai-summary-title').className).toContain('text-danger');
    expect(part(b, 'ai-summary-title').className).not.toContain('text-primary');
  });
});

describe('AISuggestion', () => {
  it('inline: marks parts, takes classNames / styles, rest on the root', async () => {
    const onAccept = vi.fn();
    const { container } = render(
      <AISuggestion
        value="Helm keselamatan"
        confidence={0.9}
        reason="Sering dipakai"
        onAccept={onAccept}
        id="sg"
        aria-describedby="hint"
        className="mt-0"
        style={{ color: 'blue' }}
        classNames={{ label: 'font-bold', value: 'bg-page', accept: 'text-success', dismiss: 'px-2' }}
        styles={{ confidence: { color: 'red' } }}
      />
    );
    const root = part(container, 'ai-suggestion');
    expect(root.id).toBe('sg');
    expect(root.getAttribute('aria-describedby')).toBe('hint');
    expect(root.getAttribute('role')).toBeNull(); // only the live region inside announces, not the buttons
    expect(root.className).toContain('mt-0');
    expect(root.className).not.toContain('mt-1');
    expect(root.style.color).toBe('blue');
    expect(part(container, 'ai-suggestion-icon')).not.toBeNull();
    expect(part(container, 'ai-suggestion-label').className).toContain('font-bold');
    expect(part(container, 'ai-suggestion-value').className).toContain('bg-page');
    expect(part(container, 'ai-suggestion-value').textContent).toBe('Helm keselamatan');
    expect(part(container, 'ai-suggestion-confidence').style.color).toBe('red');
    expect(part(container, 'ai-suggestion-actions')).not.toBeNull();
    expect(part(container, 'ai-suggestion-why')).not.toBeNull();
    expect(part(container, 'ai-suggestion-dismiss').className).toContain('px-2');
    expect(part(container, 'ai-suggestion-dismiss').className).not.toContain('px-1 ');
    const accept = part(container, 'ai-suggestion-accept');
    expect(accept.className).toContain('text-success');
    expect(accept.className).not.toContain('text-primary-strong');
    await userEvent.click(accept);
    expect(onAccept).toHaveBeenCalledWith('Helm keselamatan');
  });

  it('callout: title and reason parts', () => {
    const { container } = render(<AISuggestion variant="callout" value="A" reason="Karena" title="Saran" classNames={{ title: 'text-sm', reason: 'italic' }} />);
    expect(part(container, 'ai-suggestion-title').className).toContain('text-sm');
    expect(part(container, 'ai-suggestion-title').className).not.toContain('text-xs');
    expect(part(container, 'ai-suggestion-reason').className).toContain('italic');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ AISuggestion: { variant: 'callout', classNames: { root: 'bg-page' } } }}>
        <AISuggestion value="A" />
        <AISuggestion value="B" variant="inline" classNames={{ root: 'bg-surface' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'ai-suggestion');
    expect(part(a, 'ai-suggestion-title')).not.toBeNull(); // callout from the preset
    expect(a.className).toContain('bg-page');
    expect(part(b, 'ai-suggestion-title')).toBeNull();
    expect(b.className).toContain('bg-surface');
    expect(b.className).not.toContain('bg-page');
  });
});

describe('AISuggestion.Group', () => {
  const items = [
    { key: 'a', title: 'Cost center', value: 'CC-1', confidence: 0.9 },
    { key: 'b', title: 'Vendor', value: 'CV Beta Mandiri', confidence: 0.5 },
  ];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <AISuggestion.Group items={items} id="g" className="rounded-none" classNames={{ header: 'px-2', item: 'py-4', 'item-title': 'font-bold', list: 'divide-y-0' }} styles={{ title: { color: 'red' } }} />
    );
    const root = part(container, 'ai-suggestion-group');
    expect(root.id).toBe('g');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(part(container, 'ai-suggestion-group-header').className).toContain('px-2');
    expect(part(container, 'ai-suggestion-group-header').className).not.toContain('px-4');
    expect(part(container, 'ai-suggestion-group-title').style.color).toBe('red');
    expect(part(container, 'ai-suggestion-group-toolbar')).not.toBeNull();
    expect(part(container, 'ai-suggestion-group-list').className).toContain('divide-y-0');
    const rows = parts(container, 'ai-suggestion-group-item');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('py-4');
    expect(rows[0].className).not.toContain('py-2');
    expect(parts(container, 'ai-suggestion-group-item-title')[0].className).toContain('font-bold');
    expect(parts(container, 'ai-suggestion-group-accept')).toHaveLength(2);
    expect(parts(container, 'ai-suggestion-group-dismiss')).toHaveLength(2);
    expect(parts(container, 'ai-suggestion-group-confidence')).toHaveLength(2);
  });

  it('itemRender gets the built-in content plus accept / dismiss', async () => {
    const onAccept = vi.fn();
    const { container } = render(
      <AISuggestion.Group
        items={items}
        onAccept={onAccept}
        classNames={{ empty: 'py-8' }}
        itemRender={(item, { origin, accept }) =>
          item.key === 'b' ? (
            <button type="button" onClick={accept}>
              Terima {item.title}
            </button>
          ) : (
            origin
          )
        }
      />
    );
    expect(parts(container, 'ai-suggestion-group-item-title')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Terima Vendor' }));
    expect(onAccept).toHaveBeenCalledWith(items[1]);
    expect(parts(container, 'ai-suggestion-group-item')).toHaveLength(1);
    await userEvent.click(part(container, 'ai-suggestion-group-accept'));
    expect(part(container, 'ai-suggestion-group-empty').className).toContain('py-8');
  });

  it("uses the 'AISuggestion.Group' preset; own props win", () => {
    const { container } = render(
      <ConfigProvider components={{ 'AISuggestion.Group': { title: 'Saran PR', classNames: { header: 'bg-page' } } }}>
        <AISuggestion.Group items={items} />
        <AISuggestion.Group items={items} title="Lain" />
      </ConfigProvider>
    );
    const titles = parts(container, 'ai-suggestion-group-title');
    expect(titles[0].textContent).toBe('Saran PR');
    expect(titles[1].textContent).toBe('Lain');
    expect(part(container, 'ai-suggestion-group-header').className).toContain('bg-page');
  });
});

describe('NotificationCenter', () => {
  const now = Date.now();
  const items = [
    { key: 1, type: 'warning', title: 'PR-0138 SLA', description: 'Toner printer', time: now - 60000 },
    { key: 2, avatar: { name: 'Rina Wati' }, title: 'Rina menyebut Anda', time: now - 120000, read: true },
  ];

  it('marks the trigger, popup and panel parts; className stays on the panel', () => {
    const { container } = render(
      <NotificationCenter
        items={items}
        open
        onViewAll={() => {}}
        id="nc"
        className="w-96"
        style={{ fontSize: 12 }}
        classNames={{ trigger: 'rounded-full', popup: 'rounded-xl', header: 'px-2', item: 'py-1', 'item-title': 'text-base', 'item-time': 'text-primary', footer: 'py-1' }}
        styles={{ popup: { minWidth: 300 }, list: { maxHeight: 100 }, 'group-title': { color: 'red' } }}
      />
    );
    const trigger = part(container, 'notification-center-trigger');
    expect(trigger.className).toContain('rounded-full');
    expect(trigger.className).not.toContain('rounded-md');
    expect(part(container, 'notification-center-badge')).not.toBeNull();
    const b = document.body;
    const root = part(b, 'notification-center');
    expect(root.id).toBe('nc');
    expect(root.className).toContain('w-96');
    expect(root.className).not.toContain('w-[22rem]');
    expect(root.style.fontSize).toBe('12px');
    const popup = screen.getByRole('dialog');
    expect(popup.contains(root)).toBe(true);
    expect(popup.className).toContain('rounded-xl');
    expect(popup.className).not.toContain('rounded-lg');
    expect(popup.style.minWidth).toBe('300px');
    expect(part(b, 'notification-center-header').className).toContain('px-2');
    expect(part(b, 'notification-center-header').className).not.toContain('px-4');
    for (const name of ['title', 'count', 'read-all', 'tabs', 'group', 'item-icon', 'item-content', 'item-description', 'item-dot']) {
      expect(part(b, `notification-center-${name}`), name).not.toBeNull();
    }
    expect(parts(b, 'notification-center-tab')).toHaveLength(2);
    expect(part(b, 'notification-center-list').style.maxHeight).toBe('100px');
    expect(part(b, 'notification-center-group-title').style.color).toBe('red');
    const rows = parts(b, 'notification-center-item');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('py-1');
    expect(rows[0].className).not.toContain('py-3');
    expect(rows[0].className).toContain('bg-primary/[0.04]'); // unread tint kept
    expect(rows[1].dataset.read).toBe('true');
    expect(parts(b, 'notification-center-item-title')[0].className).toContain('text-base');
    expect(parts(b, 'notification-center-item-time')[0].className).toContain('text-primary');
    expect(part(b, 'notification-center-footer').className).toContain('py-1');
    expect(part(b, 'notification-center-footer').className).not.toContain('py-2.5');
  });

  it('empty part', () => {
    render(<NotificationCenter items={[]} open classNames={{ empty: 'py-4' }} />);
    const empty = part(document.body, 'notification-center-empty');
    expect(empty.className).toContain('py-4');
    expect(empty.className).not.toContain('py-10');
  });

  it('itemRender draws the content inside the clickable row', async () => {
    const onItemClick = vi.fn();
    render(<NotificationCenter items={items} open groupByDay={false} onItemClick={onItemClick} itemRender={(it, { read, origin }) => (it.key === 1 ? <span>{`custom ${read}`}</span> : origin)} />);
    const rows = parts(document.body, 'notification-center-item');
    expect(rows[0].textContent).toBe('Unread: custom false'); // status text for screen readers comes first
    expect(rows[1].querySelector('[data-slot="notification-center-item-title"]').textContent).toBe('Rina menyebut Anda');
    await userEvent.click(rows[0]);
    expect(onItemClick).toHaveBeenCalledWith(items[0]);
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    render(
      <ConfigProvider components={{ NotificationCenter: { title: 'Kabar', tabs: false, classNames: { header: 'bg-page' } } }}>
        <NotificationCenter items={items} open title="Milik sendiri" />
      </ConfigProvider>
    );
    const b = document.body;
    expect(part(b, 'notification-center-tabs')).toBeNull();
    expect(part(b, 'notification-center-title').textContent).toBe('Milik sendiri');
    expect(part(b, 'notification-center-header').className).toContain('bg-page');
  });
});

describe('PullToRefresh', () => {
  it('marks its parts, takes classNames / styles, rest on the root', () => {
    const { container } = render(
      <PullToRefresh height={200} id="ptr" aria-label="Daftar" className="overflow-y-scroll" style={{ width: 300 }} classNames={{ content: 'p-3', refresh: 'focus:bg-success' }} styles={{ indicator: { background: 'red' } }}>
        <p>Isi</p>
      </PullToRefresh>
    );
    const root = part(container, 'pull-to-refresh');
    expect(root.id).toBe('ptr');
    expect(root.getAttribute('aria-label')).toBe('Daftar');
    expect(root.style.height).toBe('200px');
    expect(root.style.width).toBe('300px');
    expect(root.className).toContain('overflow-y-scroll');
    expect(root.className).not.toContain('overflow-y-auto');
    expect(part(container, 'pull-to-refresh-refresh').className).toContain('focus:bg-success');
    expect(part(container, 'pull-to-refresh-refresh').className).not.toContain('focus:bg-primary');
    const indicator = part(container, 'pull-to-refresh-indicator');
    expect(indicator.style.background).toBe('red');
    expect(indicator.style.height).toBe('0px');
    const content = part(container, 'pull-to-refresh-content');
    expect(content.className).toContain('p-3');
    expect(content.textContent).toBe('Isi');
  });

  it('style.height still wins over the height prop', () => {
    const { container } = render(<PullToRefresh height={200} style={{ height: 150 }} />);
    expect(part(container, 'pull-to-refresh').style.height).toBe('150px');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ PullToRefresh: { disabled: true, classNames: { content: 'p-2' } } }}>
        <PullToRefresh />
        <PullToRefresh disabled={false} classNames={{ content: 'p-4' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'pull-to-refresh');
    expect(part(a, 'pull-to-refresh-refresh')).toBeNull(); // disabled from the preset
    expect(part(a, 'pull-to-refresh-content').className).toContain('p-2');
    expect(part(b, 'pull-to-refresh-refresh')).not.toBeNull();
    expect(part(b, 'pull-to-refresh-content').className).toContain('p-4');
    expect(part(b, 'pull-to-refresh-content').className).not.toContain('p-2');
  });
});

describe('SwipeAction', () => {
  const left = [{ key: 'ok', text: 'Setujui', color: 'success', icon: <svg /> }];
  const right = [
    { key: 'hold', text: 'Tahan', color: '#7c3aed', className: 'px-6', style: { fontStyle: 'italic' } },
    { key: 'no', text: 'Tolak', color: 'danger' },
  ];

  it('marks its parts, takes classNames / styles, rest on the root', () => {
    const { container } = render(
      <SwipeAction
        leftActions={left}
        rightActions={right}
        id="sw"
        data-row="1"
        className="overflow-visible"
        style={{ width: 320 }}
        classNames={{ actions: 'gap-px', action: 'text-sm', 'action-icon': 'scale-90', 'action-text': 'uppercase', content: 'bg-page' }}
        styles={{ content: { minHeight: 60 }, action: { letterSpacing: '1px' } }}
      >
        Baris
      </SwipeAction>
    );
    const root = part(container, 'swipe-action');
    expect(root.id).toBe('sw');
    expect(root.dataset.row).toBe('1');
    expect(root.style.width).toBe('320px');
    expect(root.className).toContain('overflow-visible');
    expect(root.className).not.toContain('overflow-hidden');
    const groups = parts(container, 'swipe-action-actions');
    expect([...groups].map((g) => g.dataset.side)).toEqual(['left', 'right']);
    expect(groups[0].className).toContain('gap-px');
    const actions = parts(container, 'swipe-action-action');
    expect(actions).toHaveLength(3);
    expect(actions[0].className).toContain('text-sm');
    expect(actions[0].className).not.toContain('text-xs');
    expect(actions[0].style.letterSpacing).toBe('1px');
    expect(part(container, 'swipe-action-action-icon').className).toContain('scale-90');
    expect(parts(container, 'swipe-action-action-text')[0].className).toContain('uppercase');
    const content = part(container, 'swipe-action-content');
    expect(content.hasAttribute('data-swipe-content')).toBe(true);
    expect(content.className).toContain('bg-page');
    expect(content.className).not.toContain('bg-surface ');
    expect(content.style.minHeight).toBe('60px');
    expect(content.style.transform).toContain('translate3d(0px');
  });

  it('per-action className / style / any CSS color win over the shared action part', () => {
    const { container } = render(<SwipeAction rightActions={right} classNames={{ action: 'px-2' }} styles={{ action: { fontStyle: 'normal', opacity: 0.9 } }} />);
    const [hold, no] = parts(container, 'swipe-action-action');
    expect(hold.className).toContain('px-6');
    expect(hold.className).not.toContain('px-2');
    expect(hold.className).not.toContain('px-3');
    expect(hold.style.fontStyle).toBe('italic');
    expect(hold.style.opacity).toBe('0.9');
    expect(hold.style.background).toBe('#7c3aed');
    expect(no.className).toContain('px-2');
    expect(no.className).toContain('bg-danger');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ SwipeAction: { disabled: true, classNames: { content: 'px-4' } } }}>
        <SwipeAction rightActions={right} />
        <SwipeAction rightActions={right} disabled={false} classNames={{ content: 'px-6' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'swipe-action');
    expect(part(a, 'swipe-action-action').tabIndex).toBe(-1); // disabled from the preset
    expect(part(a, 'swipe-action-content').className).toContain('px-4');
    expect(part(b, 'swipe-action-action').tabIndex).toBe(0);
    expect(part(b, 'swipe-action-content').className).toContain('px-6');
    expect(part(b, 'swipe-action-content').className).not.toContain('px-4');
  });

  it('a tap on the outer action of a long-swipe side flies out first; inner actions and swipeOut()', () => {
    vi.useFakeTimers();
    try {
      const onAction = vi.fn();
      const ref = createRef();
      const { container } = render(<SwipeAction ref={ref} rightActions={right} fullSwipe onAction={onAction} />);
      const [hold, no] = parts(container, 'swipe-action-action');
      fireEvent.click(hold); // inner action: runs at once
      expect(onAction).toHaveBeenLastCalledWith(right[0], 'right', { full: false });
      fireEvent.click(no); // outer action: the content flies out, then it runs
      expect(onAction).toHaveBeenCalledTimes(1);
      expect(part(container, 'swipe-action-content').className).toContain('ease-in');
      act(() => vi.advanceTimersByTime(220));
      expect(onAction).toHaveBeenLastCalledWith(right[1], 'right', { full: false });
      act(() => ref.current.swipeOut('right'));
      expect(onAction).toHaveBeenCalledTimes(2);
      act(() => vi.advanceTimersByTime(220));
      expect(onAction).toHaveBeenCalledTimes(3);
      // without a long swipe on that side, a tap runs at once
      const once = vi.fn();
      const { container: c2 } = render(<SwipeAction rightActions={right} fullSwipe="left" onAction={once} />);
      fireEvent.click(parts(c2, 'swipe-action-action')[1]);
      expect(once).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
