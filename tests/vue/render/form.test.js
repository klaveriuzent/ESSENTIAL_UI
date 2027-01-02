// The Vue form: v-model of the values, @finish / @finish-failed, the form's methods on a template ref.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiForm, EuiFormItem, EuiInput, EuiSwitch } from '@klaveriuzent/essential-ui-vue';

const settle = async () => {
  await nextTick();
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
  await nextTick();
};

let app;
function mount(render) {
  const root = document.createElement('div');
  document.body.append(root);
  app = createApp(defineComponent({ render }));
  app.mount(root);
  return root;
}

function type(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

describe('Vue form', () => {
  it('v-model gives all values on each change; setting the model writes the fields', async () => {
    const model = ref({ vendor: 'PT Alfa Jaya', urgent: false });
    const root = mount(() =>
      h(EuiForm, { modelValue: model.value, 'onUpdate:modelValue': (v) => (model.value = v), layout: 'vertical' }, () => [
        h(EuiFormItem, { name: 'vendor', label: 'Vendor', rules: [{ required: true }] }, () => h(EuiInput)),
        h(EuiFormItem, { name: 'urgent', label: 'Urgent' }, () => h(EuiSwitch)),
      ])
    );
    await settle();
    const input = root.querySelector('eui-input input');
    expect(input.value).toBe('PT Alfa Jaya');
    expect(root.querySelector('[data-slot="form-item-label"]').textContent).toBe('Vendor*');
    type(input, 'CV Beta Mandiri');
    await settle();
    expect(model.value).toEqual({ vendor: 'CV Beta Mandiri', urgent: false });
    model.value = { ...model.value, urgent: true };
    await settle();
    expect(root.querySelector('eui-switch').checked).toBe(true);
    type(input, '');
    await settle();
    // checked when the user leaves the field, not while typing
    expect(root.querySelector('[data-slot="form-item-help"]')).toBeNull();
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(root.querySelector('[data-slot="form-item-help"]').textContent).toBe('Vendor is required');
  });

  it('a template ref gives validate() / resetFields(); @finish and @finish-failed after a submit', async () => {
    const form = ref(null);
    const finished = [];
    const failed = [];
    const root = mount(() =>
      h(EuiForm, { ref: form, initialValues: { qty: '1' }, onFinish: (d) => finished.push(d.values), onFinishFailed: (d) => failed.push(d.errorFields.map((f) => f.name)) }, () => [
        h(EuiFormItem, { name: 'qty', label: 'Qty' }, () => h(EuiInput)),
        h(EuiFormItem, { name: 'note', label: 'Note', rules: [{ required: true }] }, () => h(EuiInput)),
      ])
    );
    await settle();
    let error;
    await form.value.validate().catch((e) => (error = e));
    expect(error.errorFields).toEqual([{ name: 'note', errors: ['Note is required'] }]);
    await form.value.submit();
    expect(failed).toEqual([['note']]);
    type(root.querySelectorAll('eui-input input')[1], 'Rush');
    await settle();
    await form.value.submit();
    expect(finished).toEqual([{ qty: '1', note: 'Rush' }]);
    form.value.resetFields();
    await settle();
    expect(form.value.getFieldsValue()).toEqual({ qty: '1', note: '' });
    expect(form.value.el.localName).toBe('eui-form');
  });

  it('disabled reaches native fields placed directly in the form; the app keeps its own disabled', async () => {
    const off = ref(true);
    const locked = ref(false);
    const more = ref(false);
    const root = mount(() => h(EuiForm, { disabled: off.value }, () => [h('input', { class: 'a', disabled: locked.value }), h('select', { class: 'b' }), more.value ? h('textarea', { class: 'c' }) : null]));
    const states = () => [...root.querySelectorAll('input,select,textarea')].map((e) => e.disabled);
    await settle();
    expect(states()).toEqual([true, true]);
    more.value = true;
    locked.value = true;
    await settle();
    expect(states()).toEqual([true, true, true]);
    off.value = false;
    await settle();
    expect(states()).toEqual([true, false, false]);
    off.value = true;
    await settle();
    locked.value = false;
    await settle();
    expect(states()).toEqual([true, true, true]);
    off.value = false;
    await settle();
    expect(states()).toEqual([false, false, false]);
  });
});
