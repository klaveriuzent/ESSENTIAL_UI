// Customization contract for Tooltip, Popover, Popconfirm, message, notification, Tour, BottomSheet and
// FloatButton: data-slot on every part (popups render in a portal, so parts are looked up in
// document.body), classNames / styles per part, ConfigProvider `components` presets, and the new props.
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Tooltip from '@/components/Tooltip/Tooltip.tsx';
import Popover from '@/components/Popover/Popover.tsx';
import Popconfirm from '@/components/Popconfirm/Popconfirm.tsx';
import message from '@/components/Message/Message.tsx';
import notification from '@/components/Notification/Notification.tsx';
import Tour from '@/components/Tour/Tour.tsx';
import BottomSheet from '@/components/BottomSheet/BottomSheet.tsx';
import FloatButton from '@/components/FloatButton/FloatButton.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const b = () => document.body;

describe('Tooltip', () => {
  it('puts className / style / rest on the bubble and marks the arrow', () => {
    render(
      <Tooltip open title="Hint" id="t1" data-test="x" className="rounded-none" style={{ maxWidth: 100 }} classNames={{ arrow: 'hidden' }} styles={{ arrow: { opacity: 0.5 } }}>
        <button type="button">Trigger</button>
      </Tooltip>
    );
    const bubble = part(b(), 'tooltip');
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(bubble.id).toBe('t1');
    expect(bubble.dataset.test).toBe('x');
    expect(bubble.className).toContain('rounded-none');
    expect(bubble.className).not.toContain('rounded-md');
    expect(bubble.style.maxWidth).toBe('100px');
    expect(screen.getByText('Trigger').getAttribute('aria-describedby')).toBe('t1');
    const arrow = part(b(), 'tooltip-arrow');
    expect(arrow.className).toContain('hidden');
    expect(arrow.className).toContain('bg-inherit');
    expect(arrow.style.opacity).toBe('0.5');
  });

  it('popupClassName / classNames.popup are names for the bubble; color takes any CSS color', () => {
    render(
      <Tooltip open title="Hint" color="#123456" popupClassName="text-ink" classNames={{ popup: 'px-4' }} popupStyle={{ fontSize: 14 }}>
        <span>T</span>
      </Tooltip>
    );
    const bubble = part(b(), 'tooltip');
    expect(bubble.className).toContain('text-ink');
    expect(bubble.className).not.toContain('text-white');
    expect(bubble.className).toContain('px-4');
    expect(bubble.className).not.toContain('px-2');
    expect(bubble.className).not.toContain('bg-neutral-800');
    expect(bubble.style.background).toBe('#123456');
    expect(bubble.style.fontSize).toBe('14px');
  });

  it('arrow={false} hides the arrow; a ConfigProvider preset applies and own props win', () => {
    render(
      <ConfigProvider components={{ Tooltip: { arrow: false, className: 'text-sm', placement: 'bottom' } }}>
        <Tooltip open title="A">
          <span>a</span>
        </Tooltip>
        <Tooltip open title="B" arrow className="text-base">
          <span>b</span>
        </Tooltip>
      </ConfigProvider>
    );
    const [a, bb] = b().querySelectorAll('[data-slot="tooltip"]');
    expect(part(a, 'tooltip-arrow')).toBeNull();
    expect(a.className).toContain('text-sm');
    expect(a.className).not.toContain('text-xs');
    expect(part(bb, 'tooltip-arrow')).not.toBeNull();
    expect(bb.className).toContain('text-base');
    expect(bb.className).not.toContain('text-sm');
  });
});

describe('Popover', () => {
  it('marks bubble, arrow, title and content', () => {
    render(
      <Popover open title="Vendor" content="PT Alfa Jaya" id="p1" className="max-w-md" classNames={{ title: 'py-1', content: 'p-0' }} styles={{ content: { color: 'red' }, arrow: { opacity: 0 } }}>
        <button type="button">Open</button>
      </Popover>
    );
    const bubble = part(b(), 'popover');
    expect(bubble.id).toBe('p1');
    // hover with text only: a tooltip, as in the Web Components version (a click popover is a dialog)
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(bubble.className).toContain('max-w-md');
    expect(bubble.className).not.toContain('max-w-80');
    expect(part(b(), 'popover-title').className).toContain('py-1');
    expect(part(b(), 'popover-title').className).not.toContain('py-2.5');
    expect(part(b(), 'popover-content').className).not.toContain('px-4');
    expect(part(b(), 'popover-content').style.color).toBe('red');
    expect(part(b(), 'popover-arrow').style.opacity).toBe('0');
  });

  it('takes a preset; arrow={false} hides the arrow', () => {
    render(
      <ConfigProvider components={{ Popover: { classNames: { title: 'text-primary' }, arrow: false } }}>
        <Popover open title="T" content="C">
          <span>x</span>
        </Popover>
      </ConfigProvider>
    );
    expect(part(b(), 'popover-title').className).toContain('text-primary');
    expect(part(b(), 'popover-arrow')).toBeNull();
  });
});

describe('Popconfirm', () => {
  it('marks its parts; okButtonProps / cancelButtonProps / icon / showCancel still work', () => {
    render(
      <Popconfirm
        open
        title="Hapus baris?"
        description="Tidak bisa dibatalkan"
        id="pc1"
        className="min-w-0"
        classNames={{ body: 'p-2', icon: 'rounded-full', title: 'text-danger', description: 'text-xs', buttons: 'justify-start' }}
        styles={{ buttons: { gap: 2 } }}
        okButtonProps={{ danger: true, 'data-ok': '1' }}
        cancelButtonProps={{ 'data-cancel': '1' }}
      >
        <button type="button">Hapus</button>
      </Popconfirm>
    );
    const bubble = part(b(), 'popconfirm');
    expect(bubble.id).toBe('pc1');
    expect(bubble.getAttribute('role')).toBe('alertdialog');
    expect(bubble.className).toContain('min-w-0');
    expect(bubble.className).not.toContain('min-w-60');
    expect(part(b(), 'popconfirm-body').className).toContain('p-2');
    expect(part(b(), 'popconfirm-body').className).not.toContain('p-3');
    expect(part(b(), 'popconfirm-icon').className).toContain('rounded-full');
    expect(part(b(), 'popconfirm-icon').className).toContain('bg-danger/10');
    expect(part(b(), 'popconfirm-title').className).toContain('text-danger');
    expect(part(b(), 'popconfirm-description').className).toContain('text-xs');
    expect(part(b(), 'popconfirm-buttons').className).toContain('justify-start');
    expect(part(b(), 'popconfirm-buttons').className).not.toContain('justify-end');
    expect(part(b(), 'popconfirm-buttons').style.gap).toBe('2px');
    expect(b().querySelector('[data-ok]')).not.toBeNull();
    expect(b().querySelector('[data-cancel]')).not.toBeNull();
    expect(part(b(), 'popconfirm-arrow')).not.toBeNull();
  });

  it('icon={null} hides the icon, showCancel={false} hides Cancel, arrow={false}; preset under own props', () => {
    render(
      <ConfigProvider components={{ Popconfirm: { showCancel: false, arrow: false, classNames: { title: 'text-sm' } } }}>
        <Popconfirm open title="A" icon={null} okText="Ya">
          <span>a</span>
        </Popconfirm>
      </ConfigProvider>
    );
    expect(part(b(), 'popconfirm-icon')).toBeNull();
    expect(part(b(), 'popconfirm-arrow')).toBeNull();
    expect(part(b(), 'popconfirm-buttons').querySelectorAll('button')).toHaveLength(1);
    expect(part(b(), 'popconfirm-title').className).toContain('text-sm');
  });
});

describe('message', () => {
  afterEach(async () => {
    act(() => message.destroy());
    message.config({ classNames: undefined, className: undefined });
    await new Promise((r) => setTimeout(r, 250));
  });

  it('takes className / style / classNames / styles in the call; config() sets defaults under them', async () => {
    message.config({ classNames: { content: 'font-semibold', icon: 'opacity-50' } });
    act(() => {
      message.success({
        content: 'Tersimpan',
        duration: 0,
        className: 'rounded-none',
        style: { top: 4 },
        classNames: { content: 'text-lg' },
        styles: { icon: { color: 'red' } },
      });
    });
    await waitFor(() => expect(part(b(), 'message')).not.toBeNull());
    const item = part(b(), 'message');
    expect(item.className).toContain('rounded-none');
    expect(item.className).not.toContain('rounded-md');
    expect(item.className).toContain('border-l-success');
    expect(item.style.top).toBe('4px');
    const content = part(item, 'message-content');
    expect(content.textContent).toBe('Tersimpan');
    expect(content.className).toContain('font-semibold'); // from config
    expect(content.className).toContain('text-lg'); // own
    expect(part(item, 'message-icon').className).toContain('opacity-50');
    expect(part(item, 'message-icon').style.color).toBe('red');
  });
});

describe('notification', () => {
  afterEach(async () => {
    act(() => notification.destroy());
    notification.config({ classNames: undefined, closeIcon: undefined });
    await new Promise((r) => setTimeout(r, 250));
  });

  it('marks its parts; classNames / styles in the call; config() defaults incl. closeIcon', async () => {
    notification.config({ classNames: { title: 'text-primary' }, closeIcon: <b data-own-close="1">x</b> });
    act(() => {
      notification.success({
        message: 'PO disetujui',
        description: 'PO-2026-0012',
        btn: <button type="button">Lihat</button>,
        duration: 0,
        className: 'w-80',
        classNames: { icon: 'rounded-full', description: 'text-xs', actions: 'justify-end', close: 'top-1' },
        styles: { title: { color: 'red' } },
      });
    });
    await waitFor(() => expect(part(b(), 'notification')).not.toBeNull());
    const item = part(b(), 'notification');
    expect(item.className).toContain('w-80');
    expect(item.className).not.toContain('w-96');
    expect(part(item, 'notification-strip').className).toContain('bg-success');
    expect(part(item, 'notification-icon').className).toContain('rounded-full');
    expect(part(item, 'notification-icon').className).not.toContain('rounded-md');
    expect(part(item, 'notification-title').className).toContain('text-primary');
    expect(part(item, 'notification-title').style.color).toBe('red');
    expect(part(item, 'notification-description').className).toContain('text-xs');
    expect(part(item, 'notification-actions').className).toContain('justify-end');
    expect(part(item, 'notification-content')).not.toBeNull();
    const close = part(item, 'notification-close');
    expect(close.className).toContain('top-1');
    expect(close.className).not.toContain('top-3');
    expect(close.querySelector('[data-own-close]')).not.toBeNull();
  });

  it('closeIcon={null} in the call removes the close button set by config()', async () => {
    notification.config({ closeIcon: <b>x</b> });
    act(() => {
      notification.open({ message: 'Info', duration: 0, closeIcon: null });
    });
    await waitFor(() => expect(part(b(), 'notification')).not.toBeNull());
    expect(part(b(), 'notification-close')).toBeNull();
  });
});

describe('Tour', () => {
  const steps = [
    { title: 'Langkah 1', description: 'Isi data vendor', className: 'w-72', style: { opacity: 0.9 } },
    { title: 'Langkah 2', description: 'Kirim' },
  ];

  it('marks its parts; className on the panel; a step adds its own className / style', () => {
    render(
      <Tour
        open
        steps={steps}
        id="tour1"
        className="rounded-none"
        classNames={{ mask: 'ring-0', title: 'text-lg', description: 'text-xs', footer: 'pb-2', indicators: 'gap-2', indicator: 'h-2', next: 'rounded-full', close: 'top-1' }}
        styles={{ header: { paddingTop: 4 } }}
      />
    );
    const panel = part(b(), 'tour');
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.id).toBe('tour1');
    expect(panel.className).toContain('rounded-none');
    expect(panel.className).toContain('w-72'); // step
    expect(panel.className).not.toContain('w-[min(360px,calc(100vw-16px))]');
    expect(panel.style.opacity).toBe('0.9');
    expect(part(b(), 'tour-mask')).not.toBeNull();
    expect(part(b(), 'tour-title').className).toContain('text-lg');
    expect(part(b(), 'tour-title').className).not.toContain('text-base');
    expect(part(b(), 'tour-description').className).toContain('text-xs');
    expect(part(b(), 'tour-header').style.paddingTop).toBe('4px');
    expect(part(b(), 'tour-footer').className).toContain('pb-2');
    expect(part(b(), 'tour-indicators').className).toContain('gap-2');
    expect(b().querySelectorAll('[data-slot="tour-indicator"]')).toHaveLength(2);
    expect(part(b(), 'tour-indicator').className).toContain('h-2');
    expect(part(b(), 'tour-next').className).toContain('rounded-full');
    expect(part(b(), 'tour-close').className).toContain('top-1');
    expect(part(b(), 'tour-prev')).toBeNull(); // first step
  });

  it('indicatorsRender replaces the dots; preset under own props', () => {
    render(
      <ConfigProvider components={{ Tour: { classNames: { title: 'text-primary' }, indicatorsRender: (c, n) => <i data-ind="1">{`${c + 1} dari ${n}`}</i> } }}>
        <Tour open steps={steps} classNames={{ next: 'px-6' }} />
      </ConfigProvider>
    );
    expect(b().querySelector('[data-ind]').textContent).toBe('1 dari 2');
    expect(part(b(), 'tour-indicators')).toBeNull();
    expect(part(b(), 'tour-title').className).toContain('text-primary');
    expect(part(b(), 'tour-next').className).toContain('px-6');
  });
});

describe('BottomSheet', () => {
  it('marks its parts; className / style / rest on the panel', () => {
    render(
      <BottomSheet
        open
        title="Filter"
        footer={<button type="button">Terapkan</button>}
        id="bs1"
        className="rounded-t-none"
        style={{ color: 'red' }}
        classNames={{ mask: 'bg-black/70', handle: 'h-8', header: 'border-b-0', title: 'text-lg', close: 'rounded-md', body: 'px-2', footer: 'border-t-0' }}
        styles={{ body: { color: 'blue' } }}
      >
        Isi
      </BottomSheet>
    );
    const panel = part(b(), 'bottom-sheet');
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.id).toBe('bs1');
    expect(panel.className).toContain('rounded-t-none');
    expect(panel.className).not.toContain('rounded-t-2xl');
    expect(panel.style.color).toBe('red');
    expect(panel.style.pointerEvents).toBe('auto'); // built-in style kept
    expect(part(b(), 'bottom-sheet-mask').className).toContain('bg-black/70');
    expect(part(b(), 'bottom-sheet-mask').className).not.toContain('bg-black/45');
    expect(part(b(), 'bottom-sheet-handle').className).toContain('h-8');
    expect(part(b(), 'bottom-sheet-header').className).toContain('border-b-0');
    expect(part(b(), 'bottom-sheet-title').className).toContain('text-lg');
    expect(panel.getAttribute('aria-labelledby')).toBe(part(b(), 'bottom-sheet-title').id);
    expect(part(b(), 'bottom-sheet-close').className).toContain('rounded-md');
    expect(part(b(), 'bottom-sheet-close').className).not.toContain('rounded-full');
    expect(part(b(), 'bottom-sheet-body').className).not.toContain('px-4');
    expect(part(b(), 'bottom-sheet-body').style.color).toBe('blue');
    expect(part(b(), 'bottom-sheet-footer').className).toContain('border-t-0');
  });

  it('takes a preset; own props win', () => {
    render(
      <ConfigProvider components={{ BottomSheet: { handle: false, classNames: { body: 'text-base' } } }}>
        <BottomSheet open title="A" classNames={{ body: 'text-xs' }}>
          x
        </BottomSheet>
      </ConfigProvider>
    );
    expect(part(b(), 'bottom-sheet-handle')).toBeNull();
    expect(part(b(), 'bottom-sheet-body').className).toContain('text-xs');
    expect(part(b(), 'bottom-sheet-body').className).not.toContain('text-base');
  });
});

describe('FloatButton', () => {
  it('marks the button, icon, description; style places the wrapper; color takes any CSS color', () => {
    const { container } = render(
      <FloatButton
        shape="square"
        icon={<svg />}
        description="Bantuan"
        badge={{ count: 3 }}
        data-test="fb"
        className="rounded-none"
        style={{ right: 80 }}
        color="#00aa00"
        classNames={{ icon: 'text-lg', description: 'text-xs', badge: 'ml-1' }}
        styles={{ root: { width: 60 } }}
      />
    );
    const btn = part(container, 'float-button');
    expect(btn.tagName).toBe('BUTTON');
    expect(btn.dataset.test).toBe('fb');
    expect(btn.className).toContain('rounded-none');
    expect(btn.className).not.toContain('rounded-lg');
    expect(btn.className).not.toContain('bg-surface');
    expect(btn.style.background).toBe('#00aa00');
    expect(btn.style.width).toBe('60px');
    expect(btn.parentElement.closest('.fixed').style.right).toBe('80px');
    expect(part(btn, 'float-button-icon').className).toContain('text-lg');
    expect(part(btn, 'float-button-description').className).toContain('text-xs');
    expect(part(btn, 'float-button-description').className).not.toContain('text-[10px]');
    expect(part(container, 'badge').className).toContain('ml-1');
  });

  it('theme color names map to theme variables; preset applies, own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ FloatButton: { shape: 'square', classNames: { icon: 'opacity-50' } } }}>
        <FloatButton color="danger" />
        <FloatButton shape="circle" classNames={{ icon: 'opacity-100' }} />
      </ConfigProvider>
    );
    const [a, c] = container.querySelectorAll('[data-slot="float-button"]');
    expect(a.style.background).toContain('var(--color-danger)');
    expect(a.className).toContain('rounded-lg'); // square from the preset
    expect(part(a, 'float-button-icon').className).toContain('opacity-50');
    expect(c.className).toContain('rounded-full');
    expect(part(c, 'float-button-icon').className).toContain('opacity-100');
    expect(part(c, 'float-button-icon').className).not.toContain('opacity-50');
  });

  it('Group marks root, trigger and menu', () => {
    const { container } = render(
      <FloatButton.Group trigger="click" open id="g1" className="gap-1" classNames={{ trigger: 'shadow-none', menu: 'gap-2' }} styles={{ menu: { opacity: 0.8 } }}>
        <FloatButton tooltip="Satu" className="ring-0" />
      </FloatButton.Group>
    );
    const root = part(container, 'float-button-group');
    expect(root.id).toBe('g1');
    expect(root.className).toContain('gap-1');
    expect(root.className).not.toContain('gap-3');
    const trigger = part(container, 'float-button-group-trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.className).toContain('shadow-none');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = part(container, 'float-button-group-menu');
    expect(menu.className).toContain('gap-2');
    expect(menu.style.opacity).toBe('0.8');
    expect(part(menu, 'float-button').className).toContain('ring-0');
  });

  it('BackTop takes a preset and marks its wrapper', () => {
    const { container } = render(
      <ConfigProvider components={{ 'FloatButton.BackTop': { className: 'bottom-4' } }}>
        <FloatButton.BackTop classNames={{ icon: 'text-primary' }} />
      </ConfigProvider>
    );
    const wrap = part(container, 'float-button-back-top');
    expect(wrap.className).toContain('bottom-4');
    expect(part(wrap, 'float-button-icon').className).toContain('text-primary');
  });
});
