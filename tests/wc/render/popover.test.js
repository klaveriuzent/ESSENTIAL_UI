// <eui-popover> and <eui-popconfirm>: the same parts and looks as the React components, triggers,
// focus handling, Esc inside a modal, async confirm.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc/config.js';
import { resetPopoverWarning } from '@klaveriuzent/essential-ui-core/Popover/keyboard.js';
import '@klaveriuzent/essential-ui-wc/popover.js';
import '@klaveriuzent/essential-ui-wc/popconfirm.js';
import '@klaveriuzent/essential-ui-wc/modal.js';
import '@klaveriuzent/essential-ui-wc/button.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick();
  await el.updateComplete;
  await tick();
};
async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}
const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const bubble = (slot) => document.body.querySelector(`:scope > [data-slot="${slot}"]`);
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

afterEach(async () => {
  configure({ locale: {} });
  document.body.innerHTML = '';
  await tick();
});

describe('<eui-popover>', () => {
  it('hover opens the card into <body> with title and content parts; a tooltip role linked by aria-describedby', async () => {
    const el = await mount('<eui-popover title="PR-0012" content="Office chairs, 12 units" mouse-enter-delay="0" mouse-leave-delay="0" class="max-w-96"><button>Details</button></eui-popover>');
    expect(el.hasAttribute('title')).toBe(false);
    const button = el.querySelector('button');
    const changes = [];
    el.addEventListener('open-change', (e) => changes.push(e.detail.open));
    button.parentElement.dispatchEvent(new MouseEvent('mouseenter'));
    await tick(5);
    await settle(el);
    const root = bubble('popover');
    expect(root).not.toBeNull();
    expect(root.hasAttribute('data-popup')).toBe(true);
    expect(root.getAttribute('role')).toBe('tooltip');
    expect(root.style.zIndex).toBe('1030');
    expect(root.className).toContain('rounded-lg');
    expect(root.className).toContain('max-w-96');
    expect(part(root, 'popover-title').textContent).toBe('PR-0012');
    expect(part(root, 'popover-title').className).toContain('border-b');
    expect(part(root, 'popover-content').textContent).toBe('Office chairs, 12 units');
    expect(part(root, 'popover-arrow').className).toContain('border-line');
    expect(button.getAttribute('aria-describedby')).toBe(root.id);
    button.parentElement.dispatchEvent(new MouseEvent('mouseleave'));
    await tick(5);
    await settle(el);
    expect(bubble('popover')).toBeNull();
    expect(button.hasAttribute('aria-describedby')).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it('click trigger with focusable content: a dialog, aria-expanded / aria-controls, focus moves in and back on Esc', async () => {
    const el = await mount(
      '<eui-popover trigger="click"><span slot="title">Vendor</span><div slot="content">PT Sinar Maju Abadi <a href="#v">Open</a></div><button>Vendor</button></eui-popover>'
    );
    const button = el.querySelector('button');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    button.focus();
    button.click();
    await settle(el);
    const root = bubble('popover');
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-labelledby')).toBe(part(root, 'popover-title').id);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(root.id);
    expect(document.activeElement).toBe(root.querySelector('a'));
    esc();
    await settle(el);
    expect(bubble('popover')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.hasAttribute('aria-controls')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('hover with a link: a dialog that warns once; Tab moves into it, Shift+Tab back, Tab past the link to the element after', async () => {
    resetPopoverWarning();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const wrap = document.createElement('div');
    wrap.innerHTML = '<eui-popover title="Vendor" mouse-enter-delay="0"><div slot="content"><a href="#v">Open</a></div><button>Vendor</button></eui-popover><button id="after">After</button>';
    document.body.append(wrap);
    const el = wrap.firstElementChild;
    await settle(el);
    const button = el.querySelector('button');
    button.focus();
    await settle(el);
    const root = bubble('popover');
    expect(root.getAttribute('role')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(button); // opened by focus: focus stays on the trigger
    const link = root.querySelector('a');
    const tab = (target, shiftKey = false) => {
      const ev = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
      target.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    expect(tab(button)).toBe(true);
    expect(document.activeElement).toBe(link);
    expect(tab(link, true)).toBe(true);
    expect(document.activeElement).toBe(button);
    tab(button);
    expect(tab(link)).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('after'));
    await settle(el);
    expect(bubble('popover')).toBeNull();
    warn.mockRestore();
  });

  it('a press outside closes a click popover; contextmenu opens one; open is controlled; nothing to show = no bubble', async () => {
    const el = await mount('<eui-popover content="Details" trigger="click"><button>Info</button></eui-popover>');
    el.querySelector('button').click();
    await settle(el);
    expect(bubble('popover')).not.toBeNull();
    bubble('popover').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(bubble('popover')).not.toBeNull(); // a press inside
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await settle(el);
    expect(bubble('popover')).toBeNull();

    const menu = await mount('<eui-popover content="Row actions" trigger="contextMenu"><span>Row</span></eui-popover>');
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    menu.querySelector('span').dispatchEvent(ev);
    await settle(menu);
    expect(ev.defaultPrevented).toBe(true);
    expect(part(bubble('popover'), 'popover-content').textContent).toBe('Row actions');
    menu.remove();
    await settle(el);
    expect(bubble('popover')).toBeNull();

    const fixed = await mount('<eui-popover content="Always" open><span>x</span></eui-popover>');
    expect(bubble('popover')).not.toBeNull();
    esc();
    await settle(fixed);
    expect(bubble('popover')).not.toBeNull(); // controlled: the app closes it
    fixed.open = false;
    await settle(fixed);
    expect(bubble('popover')).toBeNull();

    await mount('<eui-popover open><span>y</span></eui-popover>');
    expect(bubble('popover')).toBeNull();
  });

  it('click trigger: Tab out closes it and keeps the focus where Tab went; focus moved by the app does not close it', async () => {
    const el = await mount('<eui-popover title="Vendor" trigger="click"><button>Info</button><a slot="content" href="#v">Buka profil</a></eui-popover><button id="next">Sesudah</button>');
    const next = document.getElementById('next');
    el.querySelector('button').click();
    await settle(el);
    const link = bubble('popover').querySelector('a');
    expect(document.activeElement).toBe(link);
    next.focus();
    await settle(el);
    expect(bubble('popover')).not.toBeNull();
    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    await settle(el);
    expect(bubble('popover')).toBeNull();
    expect(document.activeElement).toBe(next);
  });

  it('inside an open modal: Esc closes only the popover', async () => {
    const modal = await mount('<eui-modal open title="Edit"><eui-popover content="Hint" trigger="click"><button>Hint</button></eui-popover></eui-modal>');
    const pop = document.querySelector('eui-popover');
    pop.querySelector('button').click();
    await settle(pop);
    expect(bubble('popover')).not.toBeNull();
    let cancelled = 0;
    modal.addEventListener('cancel', () => cancelled++);
    esc();
    await settle(pop);
    expect(bubble('popover')).toBeNull();
    expect(cancelled).toBe(0);
    expect(modal.open).toBe(true);
  });
});

describe('<eui-popconfirm>', () => {
  it('opens on click: alertdialog with icon, title, description, locale buttons; focus on Cancel; Esc = cancel and focus back', async () => {
    const el = await mount('<eui-popconfirm title="Delete this draft?" description="PR-0012 will be removed."><button>Delete</button></eui-popconfirm>');
    const button = el.querySelector('button');
    const events = [];
    for (const name of ['confirm', 'cancel', 'open-change']) el.addEventListener(name, (e) => events.push(name === 'open-change' ? `open:${e.detail.open}` : name));
    button.focus();
    button.click();
    await settle(el);
    const root = bubble('popconfirm');
    expect(root.getAttribute('role')).toBe('alertdialog');
    expect(root.style.zIndex).toBe('1060');
    expect(root.getAttribute('aria-labelledby')).toBe(part(root, 'popconfirm-title').id);
    expect(root.getAttribute('aria-describedby')).toBe(part(root, 'popconfirm-description').id);
    expect(part(root, 'popconfirm-title').textContent).toBe('Delete this draft?');
    expect(part(root, 'popconfirm-icon').className).toContain('text-warning');
    expect(part(root, 'popconfirm-icon').querySelector('svg')).not.toBeNull();
    const [cancelBtn, okBtn] = part(root, 'popconfirm-buttons').querySelectorAll('eui-button');
    expect(cancelBtn.textContent).toBe('Cancel');
    expect(okBtn.textContent).toBe('OK');
    expect(okBtn.type).toBe('primary');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(cancelBtn.contains(document.activeElement)).toBe(true);
    esc();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(events).toEqual(['open:true', 'cancel', 'open:false']);
  });

  it('OK closes with confirm; danger, show-cancel, ok-text, icon="false"; locale from configure', async () => {
    configure({ locale: { Popconfirm: { okText: 'Ya', cancelText: 'Batal' } } });
    const el = await mount('<eui-popconfirm title="Hapus?" ok-button-props=\'{"danger":true}\' icon="trash-2"><button>Hapus</button></eui-popconfirm>');
    el.querySelector('button').click();
    await settle(el);
    let root = bubble('popconfirm');
    expect(part(root, 'popconfirm-icon').className).toContain('text-danger-strong');
    const [cancelBtn, okBtn] = part(root, 'popconfirm-buttons').querySelectorAll('eui-button');
    expect(cancelBtn.textContent).toBe('Batal');
    expect(okBtn.textContent).toBe('Ya');
    expect(okBtn.danger).toBe(true);
    let confirmed = 0;
    el.addEventListener('confirm', () => confirmed++);
    okBtn.querySelector('button').click();
    await settle(el);
    expect(confirmed).toBe(1);
    expect(bubble('popconfirm')).toBeNull();

    const bare = await mount('<eui-popconfirm title="Sure?" icon="false" show-cancel="false" ok-text="Go"><button>Go</button></eui-popconfirm>');
    bare.querySelector('button').click();
    await settle(bare);
    root = bubble('popconfirm');
    expect(part(root, 'popconfirm-icon')).toBeNull();
    expect(part(root, 'popconfirm-buttons').querySelectorAll('eui-button').length).toBe(1);
    expect(part(root, 'popconfirm-buttons').textContent).toBe('Go');
  });

  it('async onConfirm: OK loading until the promise settles; a rejection keeps it open; waitUntil works too', async () => {
    const el = await mount('<eui-popconfirm title="Approve?"><button>Approve</button></eui-popconfirm>');
    let finish;
    let fail;
    el.onConfirm = () => new Promise((resolve, reject) => ((finish = resolve), (fail = reject)));
    el.querySelector('button').click();
    await settle(el);
    const okBtn = () => part(bubble('popconfirm'), 'popconfirm-buttons').querySelectorAll('eui-button')[1];
    okBtn().querySelector('button').click();
    await settle(el);
    expect(okBtn().loading).toBe(true);
    fail(new Error('no'));
    await settle(el);
    expect(bubble('popconfirm')).not.toBeNull();
    expect(okBtn().loading).toBe(false);
    okBtn().querySelector('button').click();
    await settle(el);
    expect(okBtn().loading).toBe(true);
    finish();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();

    el.onConfirm = undefined;
    let release;
    el.addEventListener('confirm', (e) => e.detail.waitUntil(new Promise((r) => (release = r))));
    el.querySelector('button').click();
    await settle(el);
    okBtn().querySelector('button').click();
    await settle(el);
    expect(okBtn().loading).toBe(true);
    release();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();
  });

  it('a rejection shows the message (role="alert"); Esc / outside are ignored while waiting; a retry works; the error prop', async () => {
    const el = await mount('<eui-popconfirm title="Ajukan?" ok-text="Ajukan" ok-button-props=\'{"danger":true}\'><button>Ajukan</button></eui-popconfirm>');
    let fail;
    let finish;
    let calls = 0;
    el.onConfirm = () => (++calls === 1 ? new Promise((_, reject) => (fail = reject)) : new Promise((resolve) => (finish = resolve)));
    const cancels = [];
    el.addEventListener('cancel', () => cancels.push(1));
    el.querySelector('button').click();
    await settle(el);
    const buttons = () => part(bubble('popconfirm'), 'popconfirm-buttons').querySelectorAll('eui-button');
    expect(buttons()[0].contains(document.activeElement)).toBe(true);
    buttons()[1].querySelector('button').click();
    await settle(el);
    esc();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await settle(el);
    expect(bubble('popconfirm')).not.toBeNull();
    expect(cancels.length).toBe(0);
    fail(new Error('Server tidak menjawab'));
    await settle(el);
    const alert = bubble('popconfirm').querySelector('[role="alert"]');
    expect(alert.textContent).toBe('Server tidak menjawab');
    expect(buttons()[1].loading).toBe(false);
    buttons()[1].querySelector('button').click();
    await settle(el);
    expect(calls).toBe(2);
    expect(alert.textContent).toBe('');
    finish();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();

    el.setAttribute('error', 'true');
    el.querySelector('button').click();
    await settle(el);
    expect(bubble('popconfirm').querySelector('[role="alert"]').textContent).toBe('Something went wrong. Please try again.');
    // a press outside is a cancel too
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();
    expect(cancels.length).toBe(1);
  });

  it('ok-button-props loading: false does not hide the spinner of a pending OK', async () => {
    const el = await mount('<eui-popconfirm title="Kirim PO?" ok-text="Kirim PO"><button>Kirim</button></eui-popconfirm>');
    el.okButtonProps = { loading: false };
    let done;
    el.addEventListener('confirm', (e) => e.detail.waitUntil(new Promise((r) => (done = r))));
    el.querySelector('button').click();
    await settle(el);
    const ok = [...bubble('popconfirm').querySelectorAll('eui-button')].at(-1);
    ok.querySelector('button').click();
    await settle(el);
    expect(ok.loading).toBe(true);
    done();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();
  });

  it('removed after OK (its row was deleted): focus moves to the next row, not <body>', async () => {
    const list = await mount('<ul><li id="r1"><eui-popconfirm title="Hapus PO-1?" ok-text="Hapus"><button>Hapus PO-1</button></eui-popconfirm></li><li><button id="next">Hapus PO-2</button></li></ul>');
    const el = list.querySelector('eui-popconfirm');
    await settle(el);
    el.addEventListener('confirm', () => list.querySelector('#r1').remove());
    el.querySelector('button').focus();
    el.querySelector('button').click();
    await settle(el);
    const ok = part(bubble('popconfirm'), 'popconfirm-buttons').querySelectorAll('eui-button')[1].querySelector('button');
    ok.focus();
    ok.click();
    await settle(el);
    await tick(5);
    expect(document.activeElement?.id).toBe('next');
  });

  it('disabled (or a disabled child) does not open; preventDefault on confirm keeps it open', async () => {
    const el = await mount('<eui-popconfirm title="x" disabled><button>a</button></eui-popconfirm>');
    el.querySelector('button').click();
    await settle(el);
    expect(bubble('popconfirm')).toBeNull();
    const child = await mount('<eui-popconfirm title="x"><button disabled>b</button></eui-popconfirm>');
    child.querySelector('span').click();
    await settle(child);
    expect(bubble('popconfirm')).toBeNull();

    const kept = await mount('<eui-popconfirm title="x"><button>c</button></eui-popconfirm>');
    kept.addEventListener('confirm', (e) => e.preventDefault());
    kept.querySelector('button').click();
    await settle(kept);
    part(bubble('popconfirm'), 'popconfirm-buttons').querySelectorAll('eui-button')[1].querySelector('button').click();
    await settle(kept);
    expect(bubble('popconfirm')).not.toBeNull();
  });
});
