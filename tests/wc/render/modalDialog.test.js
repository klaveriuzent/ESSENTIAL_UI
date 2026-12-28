// <eui-modal> and confirm(): alertdialog naming, failure message, busy hint, unsaved-changes question, focus.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { confirm } from '@klaveriuzent/essential-ui-wc/modal.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick();
  await el.updateComplete;
};
const waitFor = async (check, ms = 2000) => {
  const end = Date.now() + ms;
  for (;;) {
    try {
      check();
      return;
    } catch (e) {
      if (Date.now() > end) throw e;
      await tick(10);
    }
  }
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.querySelector('eui-modal');
  await settle(el);
  return el;
}

const alertDialog = () => document.querySelector('[role="alertdialog"]');
const footerButtons = (d) => [...d.querySelectorAll('[data-slot="modal-footer"] eui-button')];
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

afterEach(async () => {
  document.body.innerHTML = '';
  document.body.style.overflow = '';
  await tick(300);
});

describe('confirm()', () => {
  it('is an alertdialog named by its title and described by its content; focus on Cancel', async () => {
    confirm({ title: 'Hapus PO-0012?', content: 'PO ini akan dihapus.' });
    const el = document.querySelector('eui-modal');
    await settle(el);
    const d = alertDialog();
    expect(d).not.toBeNull();
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(d.getAttribute('aria-labelledby')).textContent).toBe('Hapus PO-0012?');
    expect(document.getElementById(d.getAttribute('aria-describedby')).textContent).toBe('PO ini akan dihapus.');
    const [cancel] = footerButtons(d);
    await waitFor(() => expect(cancel.contains(document.activeElement)).toBe(true));
  });

  it('a rejected onOk keeps it open and shows the message inside (role="alert"); focus stays inside', async () => {
    confirm({ title: 'Kirim PO?', onOk: () => Promise.reject(new Error('Server tidak menjawab')) });
    const el = document.querySelector('eui-modal');
    await settle(el);
    const d = alertDialog();
    const ok = footerButtons(d)[1];
    await settle(ok);
    ok.querySelector('button').click();
    await waitFor(() => expect(d.querySelector('[role="alert"]').textContent).toBe('Server tidak menjawab'));
    await settle(ok);
    expect(ok.loading).toBe(false);
    expect(el.open).toBe(true);
    expect(d.contains(document.activeElement)).toBe(true);
  });

  it('a rejection without a message shows the locale text; Cancel while pending shows the busy hint', async () => {
    let reject;
    const onCancel = vi.fn();
    confirm({ title: 'Kirim PO?', onOk: () => new Promise((_, r) => (reject = r)), onCancel });
    const el = document.querySelector('eui-modal');
    await settle(el);
    const d = alertDialog();
    const [cancel, ok] = footerButtons(d);
    await settle(ok);
    ok.querySelector('button').click();
    await settle(ok);
    cancel.querySelector('button').click();
    esc();
    expect(onCancel).not.toHaveBeenCalled();
    expect(d.querySelector('[role="status"]').textContent).toBe('Still working. Please wait.');
    reject();
    await waitFor(() => expect(d.querySelector('[role="alert"]').textContent).toBe('Something went wrong. Please try again.'));
    expect(el.open).toBe(true);
  });
});

describe('<eui-modal>', () => {
  it('closing takes the overlay out of the accessibility tree at once (inert, aria-hidden), then hides it', async () => {
    const el = await mount('<eui-modal open title="T">B</eui-modal>');
    const root = document.querySelector('[data-eui-overlay]');
    expect(root.hasAttribute('inert')).toBe(false);
    el.open = false;
    await settle(el);
    expect(root.hasAttribute('inert')).toBe(true);
    expect(root.getAttribute('aria-hidden')).toBe('true');
    await tick(300);
    expect(root.hasAttribute('hidden')).toBe(true);
  });

  it('dialog-role, described-by and the first field focused on open', async () => {
    const el = await mount('<div><p id="why">Alasan</p><eui-modal title="T" dialog-role="alertdialog" described-by="why"><input aria-label="Nama"></eui-modal></div>');
    el.show();
    await settle(el);
    const d = alertDialog();
    expect(d.getAttribute('aria-describedby')).toBe('why');
    await waitFor(() => expect(document.activeElement).toBe(d.querySelector('input')));
  });

  it('while a waitUntil() promise is pending, Esc shows the busy hint instead of closing', async () => {
    const el = await mount('<eui-modal open title="T">B</eui-modal>');
    const onCancel = vi.fn();
    el.addEventListener('cancel', onCancel);
    el.addEventListener('ok', (e) => e.detail.waitUntil(new Promise(() => {})));
    const ok = footerButtons(document.querySelector('[role="dialog"]'))[1];
    await settle(ok);
    ok.querySelector('button').click();
    await settle(el);
    esc();
    expect(onCancel).not.toHaveBeenCalled();
    expect(el.open).toBe(true);
    expect(document.querySelector('[role="dialog"] [role="status"]').textContent).toBe('Still working. Please wait.');
  });

  it('dirty: a mask click does nothing; Esc asks; Keep editing stays; Discard changes fires cancel and closes', async () => {
    const el = await mount('<eui-modal open dirty title="Barang baru"><input aria-label="Nama" value="Helm"></eui-modal>');
    const triggers = [];
    el.addEventListener('cancel', (e) => triggers.push(e.detail.trigger));
    const panel = document.querySelector('[role="dialog"]');
    document.querySelector('[data-slot="modal-wrapper"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(alertDialog()).toBeNull();
    expect(el.open).toBe(true);

    esc();
    await waitFor(() => expect(alertDialog()).not.toBeNull());
    let ask = alertDialog();
    expect(ask.textContent).toContain('Discard changes?');
    const [keep] = footerButtons(ask);
    await waitFor(() => expect(keep.contains(document.activeElement)).toBe(true));
    expect(keep.textContent).toBe('Keep editing');
    keep.querySelector('button').click();
    await tick(300);
    expect(triggers).toEqual([]);
    expect(el.open).toBe(true);
    expect(panel.querySelector('input').value).toBe('Helm');

    panel.querySelector('[data-slot="modal-close"]').click();
    await waitFor(() => expect(alertDialog()).not.toBeNull());
    ask = alertDialog();
    const discard = footerButtons(ask)[1];
    await settle(discard);
    expect(discard.textContent).toBe('Discard changes');
    discard.querySelector('button').click();
    await waitFor(() => expect(triggers).toEqual(['close']));
    await waitFor(() => expect(el.open).toBe(false));
  }, 10000);
});
