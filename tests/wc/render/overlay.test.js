// <eui-modal>, the confirm / info / ... functions and <eui-drawer>.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import { confirm, info, modal as modalFns } from '@klaveriuzent/essential-ui-wc/modal.js';
import '@klaveriuzent/essential-ui-wc/drawer.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick(); // mutation observers
  await el.updateComplete;
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

const popup = () => document.body.querySelector(':scope > [data-eui-overlay]');
const dialog = () => document.querySelector('[role="dialog"], [role="alertdialog"]');
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

afterEach(async () => {
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  await tick(300);
});

describe('<eui-modal>', () => {
  it('renders nothing in the page until opened; content waits out of the page', async () => {
    const el = await mount('<eui-modal title="Approve">Body text</eui-modal>');
    expect(popup()).toBeNull();
    expect(document.body.textContent).not.toContain('Body text');
    el.open = true;
    await settle(el);
    expect(popup()).not.toBeNull();
    expect(dialog().textContent).toContain('Body text');
  });

  it('opens into <body> (no data-popup, so the focus trap holds), the same parts and look as React, labelled dialog with focus', async () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();
    const el = await mount('<eui-modal open title="Approve request" class="mt-2">Approve PR-0012?</eui-modal>');
    const root = popup();
    expect(root.hasAttribute('data-popup')).toBe(false);
    expect(root.style.position).toBe('fixed');
    expect(root.style.zIndex).toBe('1000');
    expect(root.querySelector('[data-slot="modal-mask"]').getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('[data-slot="modal-wrapper"]').className).toContain('pt-[100px]');
    const d = dialog();
    expect(d.getAttribute('data-slot')).toBe('modal');
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.className).toContain('rounded-lg');
    expect(d.className).toContain('mt-2');
    expect(d.style.width).toBe('520px');
    const title = d.querySelector('[data-slot="modal-title"]');
    expect(title.textContent).toBe('Approve request');
    expect(d.getAttribute('aria-labelledby')).toBe(title.id);
    expect(el.hasAttribute('title')).toBe(false);
    expect(d.querySelector('[data-slot="modal-header"]').className).toContain('border-b');
    expect(d.querySelector('[data-slot="modal-body"]').textContent).toBe('Approve PR-0012?');
    expect(d.querySelector('[data-slot="modal-close"]').getAttribute('aria-label')).toBe('Close');
    const footer = d.querySelector('[data-slot="modal-footer"]');
    const [cancel, ok] = footer.querySelectorAll('eui-button');
    await settle(ok);
    expect(cancel.textContent).toBe('Cancel');
    expect(ok.textContent).toBe('OK');
    expect(ok.querySelector('button').className).toContain('bg-primary');
    expect(document.activeElement).toBe(d);
    expect(document.body.style.overflow).toBe('hidden');
    // closing gives focus back
    el.open = false;
    await settle(el);
    expect(document.activeElement).toBe(before);
    expect(document.body.style.overflow).toBe('');
  });

  it('variant classic, centered, width, footer text / null, closable false, close-icon by name', async () => {
    const el = await mount('<eui-modal open variant="classic" centered width="640" footer="Read only" close-icon="minus">B</eui-modal>');
    const d = dialog();
    expect(d.className).toContain('my-auto');
    expect(d.style.width).toBe('640px');
    expect(popup().querySelector('[data-slot="modal-wrapper"]').className).toContain('flex py-8');
    expect(d.querySelector('[data-slot="modal-close"]').className).toContain('size-7');
    expect(d.querySelector('[data-slot="modal-footer"]').textContent).toBe('Read only');
    expect(d.querySelector('[data-slot="modal-footer"]').className).not.toContain('border-t');
    expect(d.querySelector('[data-slot="modal-close"] svg')).not.toBeNull();
    el.footer = null;
    el.closable = false;
    el.width = '80%';
    await settle(el);
    expect(d.querySelector('[data-slot="modal-footer"]')).toBeNull();
    expect(d.querySelector('[data-slot="modal-close"]')).toBeNull();
    expect(d.querySelector('[data-slot="modal-body"]').className).toContain('pb-6');
    expect(d.style.width).toBe('80%');
    el.setAttribute('close-icon', 'false');
    el.closable = true;
    await settle(el);
    expect(d.querySelector('[data-slot="modal-close"]')).toBeNull();
    el.setAttribute('footer', 'null');
    el.footer = undefined;
    await settle(el);
    expect(d.querySelector('[data-slot="modal-footer"]')).toBeNull();
  });

  it('slots: title, footer, close-icon; framework-style insertBefore with a slotted anchor', async () => {
    const el = await mount(
      '<eui-modal open><b slot="title">Edit vendor</b>Name<!--anchor--><i slot="close-icon">x</i><span slot="footer">Custom footer</span></eui-modal>'
    );
    const d = dialog();
    expect(d.querySelector('[data-slot="modal-title"] b').textContent).toBe('Edit vendor');
    expect(d.getAttribute('aria-labelledby')).toBeTruthy();
    expect(d.querySelector('[data-slot="modal-close"] i').textContent).toBe('x');
    expect(d.querySelector('[data-slot="modal-close"] svg')).toBeNull();
    expect(d.querySelector('[data-slot="modal-footer"]').textContent).toBe('Custom footer');
    expect(d.querySelector('[data-slot="modal-footer"] eui-button')).toBeNull();
    const body = d.querySelector('[data-slot="modal-body"]');
    const anchor = [...body.childNodes].find((n) => n.nodeType === 8);
    const input = document.createElement('input');
    el.insertBefore(input, anchor); // the framework still thinks the anchor is a child of the host
    await settle(el);
    expect(body.firstChild.textContent).toBe('Name');
    expect(input.parentNode).toBe(body);
    expect(input.nextSibling).toBe(anchor);
    el.removeChild(input);
    expect(input.parentNode).toBeNull();
  });

  it('cancel: close button, mask, Esc, Cancel button; detail.trigger; preventDefault keeps it open', async () => {
    const el = await mount('<eui-modal open title="T">B</eui-modal>');
    const triggers = [];
    const onChange = vi.fn();
    el.addEventListener('open-change', (e) => onChange(e.detail.open));
    el.addEventListener('cancel', (e) => {
      triggers.push(e.detail.trigger);
      e.preventDefault();
    });
    dialog().querySelector('[data-slot="modal-close"]').click();
    popup().querySelector('[data-slot="modal-wrapper"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    esc();
    const cancelBtn = dialog().querySelector('[data-slot="modal-footer"] eui-button');
    await settle(cancelBtn);
    cancelBtn.querySelector('button').click();
    expect(triggers).toEqual(['close', 'mask', 'escape', 'cancel']);
    expect(el.open).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('cancel closes by default, fires open-change and after-close after the animation, keeps the content (no destroy)', async () => {
    const el = await mount('<eui-modal open title="T"><input name="q"></eui-modal>');
    const changes = [];
    const afterClose = vi.fn();
    el.addEventListener('open-change', (e) => changes.push(e.detail.open));
    el.addEventListener('after-close', afterClose);
    esc();
    await settle(el);
    expect(el.open).toBe(false);
    expect(el.hasAttribute('open')).toBe(false);
    expect(changes).toEqual([false]);
    expect(dialog().className).toContain('opacity-0');
    expect(afterClose).not.toHaveBeenCalled();
    await tick(300);
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(popup().className).toBe('hidden');
    expect(popup().querySelector('input[name="q"]')).not.toBeNull();
  });

  it('destroy-on-hidden: the overlay goes after closing and the content leaves the page', async () => {
    const el = await mount('<eui-modal open destroy-on-hidden><input name="q"></eui-modal>');
    el.close();
    await settle(el);
    await tick(300);
    expect(popup()).toBeNull();
    expect(document.querySelector('input[name="q"]')).toBeNull();
    el.show();
    await settle(el);
    expect(dialog().querySelector('input[name="q"]')).not.toBeNull();
  });

  it('mask-closable false and keyboard false', async () => {
    const el = await mount('<eui-modal open mask-closable="false" keyboard="false">B</eui-modal>');
    const onCancel = vi.fn();
    el.addEventListener('cancel', onCancel);
    popup().querySelector('[data-slot="modal-wrapper"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    esc();
    expect(onCancel).not.toHaveBeenCalled();
    expect(el.open).toBe(true);
  });

  it('mask="false" leaves the mask out', async () => {
    await mount('<eui-modal open mask="false">B</eui-modal>');
    expect(popup().querySelector('[data-slot="modal-mask"]')).toBeNull();
  });

  it('ok: closes; preventDefault keeps it open; waitUntil shows the spinner and closes on resolve, stays on reject', async () => {
    const el = await mount('<eui-modal open ok-text="Approve" ok-type="default" ok-button-props=\'{"danger":true}\'>B</eui-modal>');
    const ok = dialog().querySelectorAll('[data-slot="modal-footer"] eui-button')[1];
    await settle(ok);
    expect(ok.textContent).toBe('Approve');
    expect(ok.querySelector('button').className).toContain('text-danger');

    let stop = true;
    el.addEventListener('ok', (e) => stop && e.preventDefault());
    ok.querySelector('button').click();
    await settle(el);
    expect(el.open).toBe(true);
    stop = false;

    let reject;
    const once = (e) => e.detail.waitUntil(new Promise((_, r) => (reject = r)));
    el.addEventListener('ok', once);
    ok.querySelector('button').click();
    await settle(el);
    await settle(ok);
    expect(ok.loading).toBe(true);
    expect(ok.querySelector('[data-slot="button-spinner"]')).not.toBeNull();
    reject(new Error('no'));
    await settle(el);
    await settle(ok);
    expect(el.open).toBe(true);
    expect(ok.loading).toBe(false);
    el.removeEventListener('ok', once);

    let resolve;
    el.addEventListener('ok', (e) => e.detail.waitUntil(new Promise((r) => (resolve = r))));
    ok.querySelector('button').click();
    await settle(el);
    expect(el.open).toBe(true);
    resolve();
    await settle(el);
    expect(el.open).toBe(false);
  });

  it('confirm-loading attribute puts the spinner on OK', async () => {
    await mount('<eui-modal open confirm-loading>B</eui-modal>');
    const ok = dialog().querySelectorAll('[data-slot="modal-footer"] eui-button')[1];
    await settle(ok);
    expect(ok.querySelector('button').getAttribute('aria-busy')).toBe('true');
  });

  it('classNames / styles per part from a JSON attribute and a property', async () => {
    const el = await mount(`<eui-modal open title="T" class-names='{"body":"p-0","mask":"bg-black/70"}'>B</eui-modal>`);
    expect(dialog().querySelector('[data-slot="modal-body"]').className).toContain('p-0');
    expect(popup().querySelector('[data-slot="modal-mask"]').className).toContain('bg-black/70');
    el.styles = { header: { padding: '4px' } };
    await settle(el);
    expect(dialog().querySelector('[data-slot="modal-header"]').style.padding).toBe('4px');
  });

  it('Tab stays inside the dialog (focus trap)', async () => {
    await mount('<eui-modal open title="T" footer="null"><button id="a">A</button><button id="b">B</button></eui-modal>');
    const d = dialog();
    d.querySelector('#b').focus();
    const e = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(document.activeElement.getAttribute('data-slot')).toBe('modal-close');
  });

  it('nested modals: Esc closes only the top one', async () => {
    const a = await mount('<eui-modal open>A</eui-modal>');
    const b = await mount('<eui-modal open>B</eui-modal>');
    esc();
    await settle(b);
    expect(b.open).toBe(false);
    expect(a.open).toBe(true);
  });

  it('presets, locale and theme from <eui-config-provider> reach the modal and the buttons inside the portal', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider theme='{"primary":"#7c3aed"}' locale='{"Modal":{"okText":"Simpan","cancelText":"Batal","close":"Tutup"}}' components='{"Modal":{"centered":true},"Button":{"shape":"round"}}'>
      <eui-modal open>B</eui-modal></eui-config-provider>`;
    document.body.append(wrap);
    const el = wrap.querySelector('eui-modal');
    await settle(el);
    const d = dialog();
    expect(d.className).toContain('my-auto');
    expect(popup().style.getPropertyValue('--color-primary')).toBe('#7c3aed');
    expect(d.querySelector('[data-slot="modal-close"]').getAttribute('aria-label')).toBe('Tutup');
    const [cancel, ok] = d.querySelectorAll('[data-slot="modal-footer"] eui-button');
    await settle(ok);
    expect(cancel.textContent).toBe('Batal');
    expect(ok.textContent).toBe('Simpan');
    expect(ok.querySelector('button').className).toContain('rounded-full');
  });

  it('configure() presets apply, element props win', async () => {
    configure({ components: { Modal: { variant: 'classic', width: 700 } } });
    const el = await mount('<eui-modal open width="300" footer="x">B</eui-modal>');
    expect(dialog().style.width).toBe('300px');
    expect(dialog().querySelector('[data-slot="modal-close"]').className).toContain('size-7');
    el.remove();
    configure({ components: { Modal: { variant: 'sectioned', width: 520 } } });
  });

  it('removing the element removes the overlay and unlocks the page', async () => {
    const el = await mount('<eui-modal open>B</eui-modal>');
    expect(popup()).not.toBeNull();
    el.remove();
    expect(popup()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('confirm / info / success / warning / error', () => {
  it('confirm opens a dialog in <body> with the type icon, title, content, Cancel and OK', async () => {
    const onOk = vi.fn();
    const afterClose = vi.fn();
    const handle = confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk, afterClose });
    expect(typeof handle.destroy).toBe('function');
    const el = document.querySelector('eui-modal');
    await settle(el);
    const d = dialog();
    expect(d.style.width).toBe('416px');
    expect(d.querySelector('[data-slot="modal-close"]')).toBeNull();
    expect(d.textContent).toContain('Delete draft?');
    expect(d.textContent).toContain('PR-0012 will be removed.');
    expect(d.querySelector('[data-slot="modal-body"] span[aria-hidden="true"]').className).toContain('bg-warning/15');
    const [cancel, ok] = d.querySelectorAll('[data-slot="modal-footer"] eui-button');
    await settle(ok);
    expect(cancel.textContent).toBe('Cancel');
    expect(ok.textContent).toBe('OK');
    ok.querySelector('button').click();
    await settle(el);
    expect(onOk).toHaveBeenCalledTimes(1);
    await tick(300);
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector('eui-modal')).toBeNull();
    expect(popup()).toBeNull();
  });

  it('info has only OK; Esc only closes (onCancel, not onOk); update() changes the content; classic variant', async () => {
    const onOk = vi.fn();
    const onCancel = vi.fn();
    const handle = info({ title: 'Saved', content: 'Done', onOk, onCancel, variant: 'classic' });
    const el = document.querySelector('eui-modal');
    await settle(el);
    expect(dialog().querySelectorAll('[data-slot="modal-footer"] eui-button').length).toBe(1);
    expect(dialog().querySelector('[data-slot="modal-body"] span').className).toContain('text-primary');
    handle.update({ content: 'Updated' });
    await settle(el);
    expect(dialog().textContent).toContain('Updated');
    esc();
    expect(onOk).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('a promise from onOk shows the spinner; rejection keeps it open; destroy() closes', async () => {
    let reject;
    const handle = modalFns.warning({ title: 'Send?', okCancel: true, onOk: () => new Promise((_, r) => (reject = r)) });
    const el = document.querySelector('eui-modal');
    await settle(el);
    const buttons = dialog().querySelectorAll('[data-slot="modal-footer"] eui-button');
    expect(buttons.length).toBe(2);
    const ok = buttons[1];
    ok.querySelector('button').click();
    await settle(ok);
    expect(ok.loading).toBe(true);
    reject(new Error('x'));
    await settle(el);
    await settle(ok);
    expect(ok.loading).toBe(false);
    expect(el.open).toBe(true);
    handle.destroy();
    await settle(el);
    expect(el.open).toBe(false);
  });
});

describe('<eui-modal> forms', () => {
  it('a <form> inside the modal posts its fields (native FormData)', async () => {
    await mount('<eui-modal open title="Vendor"><form id="f"><input name="vendor" value="PT Alfa Jaya"></form></eui-modal>');
    const form = dialog().querySelector('#f');
    expect(new FormData(form).get('vendor')).toBe('PT Alfa Jaya');
  });
});

describe('<eui-drawer>', () => {
  it('opens into <body> with the same parts as React: header (close, title, extra), body, footer', async () => {
    const el = await mount('<eui-drawer open title="Vendor details" extra="Draft" footer="Updated today" class="shadow-none">Office chairs</eui-drawer>');
    const d = dialog();
    expect(d.getAttribute('data-slot')).toBe('drawer');
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.className).toContain('right-0');
    expect(d.className).toContain('shadow-none');
    expect(d.style.width).toBe('378px');
    const header = d.querySelector('[data-slot="drawer-header"]');
    expect([...header.children].map((c) => c.getAttribute('data-slot'))).toEqual(['drawer-close', 'drawer-title', 'drawer-extra']);
    expect(d.getAttribute('aria-labelledby')).toBe(d.querySelector('[data-slot="drawer-title"]').id);
    expect(d.querySelector('[data-slot="drawer-title"]').textContent).toBe('Vendor details');
    expect(d.querySelector('[data-slot="drawer-extra"]').textContent).toBe('Draft');
    expect(d.querySelector('[data-slot="drawer-body"]').textContent).toBe('Office chairs');
    expect(d.querySelector('[data-slot="drawer-footer"]').textContent).toBe('Updated today');
    expect(popup().querySelector('[data-slot="drawer-mask"]')).not.toBeNull();
    expect(document.activeElement).toBe(d);
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('placement, size, height, slots for title / extra / footer', async () => {
    const el = await mount('<eui-drawer open placement="bottom" height="200"><b slot="title">T</b><i slot="extra">E</i><u slot="footer">F</u>Body</eui-drawer>');
    const d = dialog();
    expect(d.className).toContain('bottom-0');
    expect(d.style.height).toBe('200px');
    expect(d.querySelector('[data-slot="drawer-title"] b')).not.toBeNull();
    expect(d.querySelector('[data-slot="drawer-extra"] i')).not.toBeNull();
    expect(d.querySelector('[data-slot="drawer-footer"] u')).not.toBeNull();
    el.placement = 'left';
    el.size = 'large';
    await settle(el);
    expect(d.className).toContain('left-0');
    expect(d.style.width).toBe('736px');
  });

  it('close event from the button, mask and Esc; preventDefault keeps it open; otherwise it closes', async () => {
    const el = await mount('<eui-drawer open title="T">B</eui-drawer>');
    const triggers = [];
    let stop = true;
    el.addEventListener('close', (e) => {
      triggers.push(e.detail.trigger);
      if (stop) e.preventDefault();
    });
    dialog().querySelector('[data-slot="drawer-close"]').click();
    popup().querySelector('[data-slot="drawer-mask"]').click();
    esc();
    expect(triggers).toEqual(['close', 'mask', 'escape']);
    expect(el.open).toBe(true);
    stop = false;
    const after = vi.fn();
    el.addEventListener('after-open-change', (e) => after(e.detail.open));
    esc();
    await settle(el);
    expect(el.open).toBe(false);
    await tick(350);
    expect(after).toHaveBeenLastCalledWith(false);
    expect(popup().className).toBe('hidden');
  });

  it('without a mask: a named complementary panel, no aria-modal, no scroll lock, clicks pass through the overlay root', async () => {
    await mount('<eui-drawer open mask="false" title="Filter">B</eui-drawer>');
    const panel = document.querySelector('[role="complementary"]');
    expect(panel.getAttribute('aria-labelledby')).toBe(panel.querySelector('[data-slot="drawer-title"]').id);
    expect(panel.hasAttribute('aria-modal')).toBe(false);
    expect(popup().style.pointerEvents).toBe('none');
    expect(document.body.style.overflow).toBe('');
  });

  it('without a mask focus stays in the page: on open, and on close when it is outside the drawer', async () => {
    const page = document.createElement('input');
    document.body.append(page);
    page.focus();
    const el = await mount('<eui-drawer open mask="false" title="Filter"><input id="inside"></eui-drawer>');
    expect(document.activeElement).toBe(page);
    esc();
    await settle(el);
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(page);
    // closed from inside: back to the element focused when it opened
    el.open = true;
    await settle(el);
    document.getElementById('inside').focus();
    esc();
    await settle(el);
    expect(document.activeElement).toBe(page);
  });

  it('without a title it is named by aria-label, else by the locale label', async () => {
    const el = await mount('<eui-drawer open aria-label="Detail vendor">B</eui-drawer>');
    expect(dialog().getAttribute('aria-label')).toBe('Detail vendor');
    el.removeAttribute('aria-label');
    el.requestUpdate();
    await settle(el);
    expect(dialog().getAttribute('aria-label')).toBe('Panel');
  });

  it('changing mask while open switches the scroll lock', async () => {
    const el = await mount('<eui-drawer open title="T">B</eui-drawer>');
    expect(document.body.style.overflow).toBe('hidden');
    el.mask = false;
    await tick();
    expect(document.body.style.overflow).toBe('');
    el.mask = true;
    await tick();
    expect(document.body.style.overflow).toBe('hidden');
    el.open = false;
    await tick();
    expect(document.body.style.overflow).toBe('');
  });

  it('opened without a mask: turning the mask on locks the scroll, and removing the element frees it', async () => {
    const el = await mount('<eui-drawer title="T">B</eui-drawer>');
    el.mask = false;
    el.open = true;
    await tick();
    expect(document.body.style.overflow).toBe('');
    el.mask = true;
    await tick();
    expect(document.body.style.overflow).toBe('hidden');
    el.remove();
    await tick();
    expect(document.body.style.overflow).toBe('');
  });

  it('a closed drawer is inert and hidden from screen readers; the hidden attribute after the animation', async () => {
    const el = await mount('<eui-drawer open title="T">B</eui-drawer>');
    el.open = false;
    await settle(el);
    expect(popup().hasAttribute('inert')).toBe(true);
    expect(popup().getAttribute('aria-hidden')).toBe('true');
    await tick(350);
    expect(popup().hasAttribute('hidden')).toBe(true);
  });

  it('dirty: a mask click does nothing, Esc asks first, the close event fires after "Discard changes"', async () => {
    const el = await mount('<eui-drawer open dirty title="T"><input></eui-drawer>');
    const onClose = vi.fn();
    el.addEventListener('close', (e) => onClose(e.detail.trigger));
    popup().querySelector('[data-slot="drawer-mask"]').click();
    expect(onClose).not.toHaveBeenCalled();
    esc();
    await tick();
    const ask = document.querySelector('[role="alertdialog"]');
    expect(ask).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    const okBtn = [...ask.querySelectorAll('[data-slot="modal-footer"] button, [data-slot="modal-footer"] eui-button')].find((b) => b.textContent.includes('Discard changes'));
    okBtn.click();
    await tick(50);
    expect(onClose).toHaveBeenCalledWith('escape');
    await settle(el);
    expect(el.open).toBe(false);
  });

  it('theme from a provider, removal on disconnect', async () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<eui-config-provider theme='{"primary":"#0f766e"}' locale='{"Drawer":{"close":"Tutup"}}'><eui-drawer open>B</eui-drawer></eui-config-provider>`;
    document.body.append(wrap);
    const el = wrap.querySelector('eui-drawer');
    await settle(el);
    expect(popup().style.getPropertyValue('--color-primary')).toBe('#0f766e');
    expect(dialog().querySelector('[data-slot="drawer-close"]').getAttribute('aria-label')).toBe('Tutup');
    wrap.remove();
    expect(popup()).toBeNull();
  });
});
