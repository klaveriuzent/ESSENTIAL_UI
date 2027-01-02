// <eui-form> and <eui-form-item>: layout, values from the fields, validation, submit, methods, cascading settings.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/form.js';
import '@klaveriuzent/essential-ui-wc/input.js';
import '@klaveriuzent/essential-ui-wc/checkbox.js';
import '@klaveriuzent/essential-ui-wc/switch.js';
import '@klaveriuzent/essential-ui-wc/select.js';
import '@klaveriuzent/essential-ui-wc/input-number.js';
import '@klaveriuzent/essential-ui-wc/radio.js';
import '@klaveriuzent/essential-ui-wc/button.js';
import '@klaveriuzent/essential-ui-wc/card.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  await settle();
  return wrap.firstElementChild;
}

const slot = (root, name) => root.querySelector(`[data-slot="${name}"]`);
function type(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function click(input) {
  input.checked = !input.checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-form> layout', () => {
  it('renders a <form novalidate> with the items: label tied to the field, required mark, extra', async () => {
    const form = await mount(`<eui-form name="po">
      <eui-form-item name="vendor" label="Vendor" rules='[{"required":true}]' extra="As on the invoice"><eui-input></eui-input></eui-form-item>
    </eui-form>`);
    const root = form.firstElementChild;
    expect(root.localName).toBe('form');
    expect(root.noValidate).toBe(true);
    expect(root.getAttribute('data-slot')).toBe('form');
    const item = slot(form, 'form-item');
    expect(item.className).toContain('flex-wrap'); // horizontal by default
    const label = slot(form, 'form-item-label');
    expect(label.textContent).toBe('Vendor*');
    expect(slot(form, 'form-item-required').getAttribute('aria-hidden')).toBe('true');
    const input = form.querySelector('input');
    expect(input.id).toBe('po_vendor');
    expect(label.getAttribute('for')).toBe('po_vendor');
    expect(label.id).toBe('po_vendor-label');
    expect(slot(form, 'form-item-extra').textContent).toBe('As on the invoice');
    expect(slot(form, 'form-item-help')).toBeNull();
  });

  it('vertical / inline layouts, label width, label-align, colon, optional mark, tooltip', async () => {
    const form = await mount(`<eui-form label-width="120" label-align="right" colon required-mark="optional">
      <eui-form-item name="note" label="Note" tooltip="Shown to the vendor"><eui-input></eui-input></eui-form-item>
    </eui-form>`);
    const col = slot(form, 'form-item-label-col');
    expect(col.className).toContain('sm:w-(--label-w)');
    expect(col.className).toContain('sm:text-right');
    expect(col.style.getPropertyValue('--label-w')).toBe('120px');
    expect(slot(form, 'form-item-label').textContent).toBe('Note:(optional)');
    const tip = slot(form, 'form-item-tooltip');
    expect(tip.getAttribute('aria-label')).toBe('Shown to the vendor');
    expect(tip.closest('eui-tooltip')).not.toBeNull();
    form.layout = 'vertical';
    await settle();
    expect(slot(form, 'form-item-label-col').className).toBe('pb-1.5');
    expect(slot(form, 'form-item-label').textContent).toBe('Note(optional)'); // no colon outside horizontal
    form.layout = 'inline';
    await settle();
    expect(form.firstElementChild.className).toContain('flex-wrap');
    expect(slot(form, 'form-item').className).toContain('mb-4');
  });

  it('label-col / wrapper-col spans and a label-less item keep the columns', async () => {
    const form = await mount(`<eui-form label-col='{"span":6}' wrapper-col='{"span":18}'>
      <eui-form-item label="A"><eui-input></eui-input></eui-form-item>
      <eui-form-item><eui-button html-type="submit">Save</eui-button></eui-form-item>
    </eui-form>`);
    const [first, second] = form.querySelectorAll('[data-slot="form-item"]');
    expect(first.querySelector('[data-slot="form-item-label-col"]').style.getPropertyValue('--col')).toBe('25%');
    expect(first.querySelector('[data-slot="form-item-wrapper"]').style.getPropertyValue('--col')).toBe('75%');
    const spacer = second.firstElementChild;
    expect(spacer.className).toContain('hidden sm:block');
  });
});

describe('<eui-form> values and validation', () => {
  it('initial-values reach the fields; typing updates the values and fires values-change; errors show and clear', async () => {
    const form = await mount(`<eui-form initial-values='{"vendor":"PT Alfa Jaya"}'>
      <eui-form-item name="vendor" label="Vendor" rules='[{"required":true},{"min":3}]'><eui-input></eui-input></eui-form-item>
    </eui-form>`);
    const input = form.querySelector('input');
    expect(input.value).toBe('PT Alfa Jaya');
    const changes = [];
    form.addEventListener('values-change', (e) => changes.push(e.detail));
    type(input, 'ab');
    await settle();
    expect(changes.at(-1)).toEqual({ changedValues: { vendor: 'ab' }, allValues: { vendor: 'ab' } });
    // no error while typing: it shows when the user leaves the field
    expect(slot(form, 'form-item-help')).toBeNull();
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    const help = slot(form, 'form-item-help');
    expect(help.textContent).toBe('Vendor must be at least 3 characters');
    expect(help.hasAttribute('role')).toBe(false);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(help.id);
    type(input, 'abcd');
    await settle();
    expect(slot(form, 'form-item-help')).toBeNull();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(form.getFieldsValue()).toEqual({ vendor: 'abcd' });
  });

  it('submit validates every field: finish-failed with the errors, then finish with the values', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item name="email" label="Email" rules='[{"required":true},{"type":"email"}]'><eui-input></eui-input></eui-form-item>
      <eui-form-item name="agree"><eui-checkbox>I agree</eui-checkbox></eui-form-item>
      <eui-button html-type="submit">Send</eui-button>
    </eui-form>`);
    // a checkbox's false is a value for `required`, as in React: a validator asks for true
    form.querySelectorAll('eui-form-item')[1].rules = [{ validator: (_r, v) => (v ? undefined : Promise.reject(new Error('Please agree'))) }];
    const failed = [];
    const done = [];
    form.addEventListener('finish-failed', (e) => failed.push(e.detail));
    form.addEventListener('finish', (e) => done.push(e.detail));
    form.querySelector('form').requestSubmit();
    await settle();
    expect(failed).toHaveLength(1);
    expect(failed[0].errorFields).toEqual([
      { name: 'email', errors: ['Email is required'] },
      { name: 'agree', errors: ['Please agree'] },
    ]);
    expect(form.querySelectorAll('[data-slot="form-item-help"]').length).toBe(2);
    type(form.querySelector('eui-input input'), 'buyer@example.com');
    click(form.querySelector('eui-checkbox input'));
    await settle();
    await form.submit();
    await settle();
    expect(done.map((d) => d.values)).toEqual([{ email: 'buyer@example.com', agree: true }]);
  });

  it('methods: validate rejects with errorFields, setFieldsValue writes the fields, resetFields goes back', async () => {
    const form = await mount(`<eui-form initial-values='{"qty":2}'>
      <eui-form-item name="qty" label="Qty" rules='[{"type":"number","max":10}]'><eui-input-number></eui-input-number></eui-form-item>
      <eui-form-item name="code" label="Code" rules='[{"pattern":"^PO-\\\\d+$","message":"Use PO-123"}]'><eui-input></eui-input></eui-form-item>
      <eui-form-item name="urgent" label="Urgent"><eui-switch></eui-switch></eui-form-item>
    </eui-form>`);
    form.setFieldsValue({ qty: 20, code: 'X1', urgent: true });
    await settle();
    expect(form.querySelector('eui-input-number').value).toBe(20);
    expect(form.querySelector('eui-input input').value).toBe('X1');
    expect(form.querySelector('eui-switch').checked).toBe(true);
    let error;
    await form.validate().catch((e) => (error = e));
    expect(error.errorFields.map((f) => f.name)).toEqual(['qty', 'code']);
    expect(error.errorFields[1].errors).toEqual(['Use PO-123']);
    expect(form.getFieldError('qty')).toEqual(['Qty cannot be more than 10']);
    form.resetFields();
    await settle();
    expect(form.getFieldsValue()).toEqual({ qty: 2, code: '', urgent: false });
    expect(form.querySelector('eui-input-number').value).toBe(2);
    expect(form.getFieldError('qty')).toEqual([]);
    expect(form.querySelector('[data-slot="form-item-help"]')).toBeNull();
  });

  it('validator functions as a property, has-feedback icons, validate-trigger blur', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item name="vendor" label="Vendor" has-feedback validate-trigger="blur"><eui-input></eui-input></eui-form-item>
    </eui-form>`);
    const item = form.querySelector('eui-form-item');
    item.rules = [{ validator: async (_rule, value) => { if (value === 'taken') throw new Error('Already registered'); } }];
    const input = form.querySelector('input');
    type(input, 'taken');
    await settle();
    expect(slot(form, 'form-item-help')).toBeNull(); // only on blur
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(slot(form, 'form-item-help').textContent).toBe('Already registered');
    expect(slot(form, 'form-item-feedback').getAttribute('class')).toContain('text-danger');
    type(input, 'free');
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(slot(form, 'form-item-feedback').getAttribute('class')).toContain('text-success');
  });

  it('select, radio group and native fields: values by name, aria on the inner control', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item name="vendor" label="Vendor" rules='[{"required":true}]'>
        <eui-select options='[{"value":"alfa","label":"PT Alfa Jaya"}]'></eui-select>
      </eui-form-item>
      <eui-form-item name="delivery" label="Delivery" rules='[{"required":true}]'>
        <eui-radio-group options='["Pickup","Courier"]'></eui-radio-group>
      </eui-form-item>
      <eui-form-item name="memo" label="Memo" rules='[{"required":true}]'><textarea></textarea></eui-form-item>
    </eui-form>`);
    await form.validate().catch(() => {});
    await settle();
    const combo = form.querySelector('eui-select [role=combobox]');
    expect(combo.getAttribute('aria-invalid')).toBe('true');
    expect(combo.getAttribute('aria-describedby')).toMatch(/_vendor_help$/);
    expect(combo.getAttribute('aria-labelledby')).toMatch(/_vendor-label$/);
    const group = form.querySelector('[role=radiogroup]');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    const memo = form.querySelector('textarea');
    expect(memo.getAttribute('aria-invalid')).toBe('true');
    expect(memo.id).toMatch(/_memo$/);
    click(form.querySelectorAll('eui-radio-group input')[1]);
    type(memo, 'Deliver after 10am');
    await settle();
    expect(form.getFieldsValue()).toMatchObject({ delivery: 'Courier', memo: 'Deliver after 10am' });
    expect(group.hasAttribute('aria-invalid')).toBe(false);
    expect(memo.hasAttribute('aria-invalid')).toBe(false);
  });

  it('errors and validate-status from outside (server messages), help over errors', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item label="Vendor" errors='["Vendor is blocked"]'><eui-input></eui-input></eui-form-item>
      <eui-form-item label="Note" validate-status="warning" help="Check the note"><eui-input></eui-input></eui-form-item>
    </eui-form>`);
    const [a, b] = form.querySelectorAll('[data-slot="form-item-help"]');
    expect(a.textContent).toBe('Vendor is blocked');
    expect(a.className).toContain('text-danger');
    expect(form.querySelector('eui-input').status).toBe('error');
    expect(b.textContent).toBe('Check the note');
    expect(b.className).toContain('text-amber-600');
    expect(form.querySelectorAll('eui-input')[1].status).toBe('warning');
  });
});

describe('<eui-form> settings for the fields', () => {
  it('size / disabled / variant reach the fields under their own props', async () => {
    const form = await mount(`<eui-form size="large" disabled variant="filled">
      <eui-form-item label="A"><eui-input></eui-input></eui-form-item>
      <eui-form-item label="B"><eui-input disabled="false" size="small"></eui-input></eui-form-item>
      <eui-form-item label="C"><eui-checkbox>Yes</eui-checkbox></eui-form-item>
    </eui-form>`);
    const [a, b] = form.querySelectorAll('eui-input');
    expect(a.querySelector('input').disabled).toBe(true);
    expect(a.props.size).toBe('large');
    expect(a.props.variant).toBe('filled');
    expect(b.querySelector('input').disabled).toBe(false);
    expect(b.props.size).toBe('small');
    expect(form.querySelector('eui-checkbox input').disabled).toBe(true);
    form.disabled = false;
    await settle();
    expect(a.querySelector('input').disabled).toBe(false);
  });

  it('a form inside another form renders a <div>; a reset puts the starting values back', async () => {
    const outer = await mount(`<form><eui-form><eui-form-item name="x" label="X"><eui-input value="start"></eui-input></eui-form-item></eui-form></form>`);
    const form = outer.querySelector('eui-form');
    expect(form.firstElementChild.localName).toBe('div');
    type(form.querySelector('input'), 'changed');
    await settle();
    expect(form.getFieldValue('x')).toBe('changed');
    form.resetFields();
    await settle();
    expect(form.querySelector('input').value).toBe('start');
  });

  it('values property (v-model) replaces the values it names; scrollToField focuses the first error', async () => {
    const form = await mount(`<eui-form><eui-form-item name="a" label="A" rules='[{"required":true}]'><eui-input></eui-input></eui-form-item></eui-form>`);
    form.values = { a: 'from app' };
    await settle();
    expect(form.querySelector('input').value).toBe('from app');
    form.values = { a: '' };
    await settle();
    await form.validate().catch(() => {});
    await settle();
    form.scrollToField();
    expect(document.activeElement).toBe(form.querySelector('input'));
  });
});

describe('<eui-form> submit flow', () => {
  it('a failed submit shows the summary with links and focuses it; fixing the errors removes it', async () => {
    const form = await mount(`<eui-form name="po">
      <eui-form-item name="vendor" label="Vendor" rules='[{"required":true}]'><eui-input></eui-input></eui-form-item>
      <eui-form-item name="email" label="Email" rules='[{"required":true}]'><input /></eui-form-item>
    </eui-form>`);
    expect(slot(form, 'form-required-hint').textContent).toBe('Fields marked * are required');
    await form.submit();
    await settle();
    const summary = slot(form, 'form-error-summary');
    expect(document.activeElement).toBe(summary);
    expect(document.getElementById(summary.getAttribute('aria-labelledby')).textContent).toBe('2 fields need fixing');
    const links = [...summary.querySelectorAll('a')];
    expect(links.map((a) => a.textContent)).toEqual(['Vendor is required', 'Email is required']);
    const native = form.querySelector('eui-form-item:nth-of-type(2) input');
    expect(native.getAttribute('aria-required')).toBe('true');
    links[1].click();
    expect(document.activeElement).toBe(native);
    type(native, 'a@b.co');
    type(form.querySelector('eui-input input'), 'CV Beta');
    await settle();
    expect(slot(form, 'form-error-summary')).toBeNull();
  });

  it('error-summary="false" focuses the first field with an error', async () => {
    const form = await mount(`<eui-form error-summary="false">
      <eui-form-item name="note" label="Note"><input /></eui-form-item>
      <eui-form-item name="code" label="Code" rules='[{"required":true}]'><input /></eui-form-item>
    </eui-form>`);
    await form.submit();
    await settle();
    expect(slot(form, 'form-error-summary')).toBeNull();
    expect(document.activeElement).toBe(form.querySelectorAll('input')[1]);
  });

  it('waitUntil keeps the form busy: a second submit is ignored, the submit button loads', async () => {
    const form = await mount(`<eui-form initial-values='{"note":"x"}'>
      <eui-form-item name="note" label="Note"><input /></eui-form-item>
      <eui-button html-type="submit">Send</eui-button>
    </eui-form>`);
    let resolve;
    let calls = 0;
    form.addEventListener('finish', (e) => {
      calls++;
      e.detail.waitUntil(new Promise((r) => (resolve = r)));
    });
    const first = form.submit();
    await settle();
    expect(form.submitting).toBe(true);
    expect(form.querySelector('form').getAttribute('aria-busy')).toBe('true');
    expect(form.querySelector('eui-button').loading).toBe(true);
    await form.submit();
    expect(calls).toBe(1);
    resolve();
    await first;
    expect(form.submitting).toBe(false);
    expect(form.querySelector('eui-button').loading).toBe(false);
    expect(form.querySelector('form').hasAttribute('aria-busy')).toBe(false);
  });

  it('dependencies: checked again on leaving the other field; a shown error at once; an empty untouched field is left alone', async () => {
    const form = await mount(`<eui-form initial-values='{"start":"1","end":"5"}'>
      <eui-form-item name="start" label="Start"><input /></eui-form-item>
      <eui-form-item name="end" label="End" dependencies='["start"]'><input /></eui-form-item>
      <eui-form-item name="note" label="Note" dependencies='["start"]' rules='[{"required":true}]'><input /></eui-form-item>
    </eui-form>`);
    form.querySelector('eui-form-item[name="end"]').rules = [
      ({ getFieldValue }) => ({ validator: async (_, v) => { if (v <= getFieldValue('start')) throw new Error('After start'); } }),
    ];
    await settle();
    const start = form.querySelector('input');
    type(start, '7');
    await settle();
    expect(form.getFieldError('end')).toEqual([]);
    start.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(form.getFieldError('end')).toEqual(['After start']);
    expect(form.getFieldError('note')).toEqual([]);
    type(start, '2');
    await settle();
    expect(form.getFieldError('end')).toEqual([]);
  });

  it('help and errors show together; message-label names the field; touched state', async () => {
    const form = await mount(`<eui-form>
      <eui-form-item name="po" help="Like PO-123" message-label="PO number" rules='[{"required":true}]'><span slot="label"><b>PO</b></span><input /></eui-form-item>
    </eui-form>`);
    const input = form.querySelector('input');
    expect(form.isFieldsTouched()).toBe(false);
    await form.validate().catch(() => {});
    await settle();
    const help = slot(form, 'form-item-help');
    expect([...help.children].map((d) => d.textContent)).toEqual(['Like PO-123', 'PO number is required']);
    expect(input.getAttribute('aria-describedby')).toBe(help.id);
    type(input, 'PO-1');
    await settle();
    expect(form.isFieldTouched('po')).toBe(true);
    expect(form.isFieldsTouched(['po'], true)).toBe(true);
  });

  it('native fields follow the form disabled and come back after', async () => {
    const form = await mount(`<eui-form disabled>
      <eui-form-item name="note" label="Note"><input /></eui-form-item>
      <eui-form-item name="kept" label="Kept"><input disabled /></eui-form-item>
    </eui-form>`);
    const [note, kept] = form.querySelectorAll('input');
    expect(note.disabled).toBe(true);
    form.disabled = false;
    await settle();
    expect(note.disabled).toBe(false);
    expect(kept.disabled).toBe(true);
  });

  describe('native fields outside a form item', () => {
    const states = (form) => Object.fromEntries([...form.querySelectorAll('[id]')].filter((e) => 'disabled' in e && e.id.length === 1).map((e) => [e.id, e.disabled]));

    it('follow the form disabled; fields the app disabled itself stay disabled after', async () => {
      const form = await mount(`<eui-form disabled>
        <input id="a" value="1" /><p><select id="b"><option>x</option></select></p><textarea id="c">text</textarea><input type="checkbox" id="d" checked />
        <input id="e" disabled />
      </eui-form>`);
      expect(states(form)).toEqual({ a: true, b: true, c: true, d: true, e: true });
      form.disabled = false;
      await settle();
      expect(states(form)).toEqual({ a: false, b: false, c: false, d: false, e: true });
      expect([form.querySelector('#a').value, form.querySelector('#c').value, form.querySelector('#d').checked]).toEqual(['1', 'text', true]);
      form.disabled = true;
      await settle();
      expect(states(form)).toEqual({ a: true, b: true, c: true, d: true, e: true });
    });

    it('buttons stay usable, like eui-button and the Button of a disabled React form', async () => {
      const form = await mount('<eui-form disabled><button id="a">Close</button><input type="submit" id="b" /><eui-button>Save</eui-button></eui-form>');
      expect(states(form)).toEqual({ a: false, b: false });
      expect(form.querySelector('eui-button button').disabled).toBe(false);
    });

    it('fields added later, and removed ones, while the form is disabled', async () => {
      const form = await mount('<eui-form disabled><div class="box"><input id="a" /></div></eui-form>');
      const box = form.querySelector('.box');
      box.insertAdjacentHTML('beforeend', '<span><input id="b" /><input id="c" disabled /></span>');
      const a = form.querySelector('#a');
      await settle();
      expect(states(form)).toEqual({ a: true, b: true, c: true });
      document.body.append(a); // moved out of the form
      await settle();
      expect(a.disabled).toBe(false);
      form.disabled = false;
      await settle();
      expect(states(form)).toEqual({ b: false, c: true });
    });

    it('the app changes disabled while the form is disabled: it holds once the form is enabled', async () => {
      const form = await mount('<eui-form disabled><input id="a" /><input id="b" disabled /><input id="c" /><input id="d" disabled /></eui-form>');
      const at = (id) => form.querySelector(`#${id}`);
      at('a').setAttribute('disabled', '');
      at('b').disabled = false;
      await settle();
      expect(states(form)).toEqual({ a: true, b: true, c: true, d: true });
      // in the same turn as the form itself
      at('c').setAttribute('disabled', '');
      at('d').disabled = false;
      form.disabled = false;
      await settle();
      expect(states(form)).toEqual({ a: true, b: false, c: true, d: false });
    });

    it('inside a card or a settings provider too, but not the inner fields of other elements', async () => {
      const form = await mount(`<eui-form disabled><eui-card title="Notes"><input id="a" /></eui-card>
        <eui-config-provider><input id="b" /></eui-config-provider><eui-input disabled="false"></eui-input></eui-form>`);
      expect(states(form)).toEqual({ a: true, b: true });
      expect(form.querySelector('eui-input input').disabled).toBe(false);
    });

    it('leaves the fields of another form alone', async () => {
      const wrap = await mount(`<div><form id="other"></form><eui-form disabled class="outer"><input id="a" form="other" /><input id="b" />
        <eui-form class="inner"><input id="c" /></eui-form></eui-form></div>`);
      expect(states(wrap)).toEqual({ a: false, b: true, c: false });
      const inner = await mount('<form><input id="a" /><eui-form disabled><input id="b" /></eui-form></form>');
      expect(states(inner)).toEqual({ a: false, b: true });
    });
  });
});
