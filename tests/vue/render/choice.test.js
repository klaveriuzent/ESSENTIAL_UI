// The Vue choice and number components: v-model on EuiCheckbox, EuiCheckboxGroup, EuiRadioGroup, EuiSwitch, EuiInputNumber.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiCheckbox, EuiCheckboxGroup, EuiInputNumber, EuiRadio, EuiRadioGroup, EuiSwitch } from '@klaveriuzent/essential-ui-vue';

const settle = async () => {
  await nextTick();
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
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

function click(input) {
  if (input.type === 'radio') input.checked = true;
  else input.checked = !input.checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

describe('Vue choice components', () => {
  it('v-model:checked on a checkbox: the bound value decides, the element does not toggle by itself', async () => {
    const checked = ref(false);
    let accept = true;
    const root = mount(() => h(EuiCheckbox, { checked: checked.value, 'onUpdate:checked': (v) => accept && (checked.value = v), name: 'agree' }, () => 'I agree'));
    await settle();
    const input = root.querySelector('input');
    expect(input.name).toBe('agree');
    expect(root.querySelector('[data-slot="checkbox-label"]').textContent).toBe('I agree');
    click(input);
    await settle();
    expect(checked.value).toBe(true);
    expect(input.checked).toBe(true);
    accept = false;
    click(input);
    await settle();
    expect(checked.value).toBe(true);
    expect(input.checked).toBe(true);
  });

  it('v-model on a checkbox group gives the values; @change gets the detail', async () => {
    const value = ref(['b']);
    const changes = [];
    const root = mount(() =>
      h(EuiCheckboxGroup, { options: ['a', 'b', 'c'], modelValue: value.value, 'onUpdate:modelValue': (v) => (value.value = v), onChange: (d) => changes.push(d.value) })
    );
    await settle();
    const inputs = root.querySelectorAll('input');
    expect([...inputs].map((i) => i.checked)).toEqual([false, true, false]);
    click(inputs[2]);
    await settle();
    expect(value.value).toEqual(['b', 'c']);
    expect(changes).toEqual([['b', 'c']]);
    value.value = [];
    await settle();
    expect([...root.querySelectorAll('input')].map((i) => i.checked)).toEqual([false, false, false]);
  });

  it('v-model on a radio group; slotted EuiRadio children', async () => {
    const value = ref('low');
    const root = mount(() =>
      h(EuiRadioGroup, { modelValue: value.value, 'onUpdate:modelValue': (v) => (value.value = v), name: 'priority' }, () => [
        h(EuiRadio, { value: 'low' }, () => 'Low'),
        h(EuiRadio, { value: 'high' }, () => 'High'),
      ])
    );
    await settle();
    const inputs = root.querySelectorAll('input');
    expect([...inputs].map((i) => [i.name, i.checked])).toEqual([
      ['priority', true],
      ['priority', false],
    ]);
    click(inputs[1]);
    await settle();
    expect(value.value).toBe('high');
    expect([...root.querySelectorAll('input')].map((i) => i.checked)).toEqual([false, true]);
  });

  it('v-model:checked on a switch', async () => {
    const on = ref(true);
    const root = mount(() => h(EuiSwitch, { checked: on.value, 'onUpdate:checked': (v) => (on.value = v), 'aria-label': 'Notify' }));
    await settle();
    const btn = root.querySelector('button');
    expect(btn.getAttribute('aria-checked')).toBe('true');
    btn.click();
    await settle();
    expect(on.value).toBe(false);
    expect(btn.getAttribute('aria-checked')).toBe('false');
  });

  it('v-model on an input number: a number, null when empty', async () => {
    const qty = ref(2);
    const root = mount(() => h(EuiInputNumber, { modelValue: qty.value, 'onUpdate:modelValue': (v) => (qty.value = v), min: 1, max: 5 }));
    await settle();
    const input = root.querySelector('input');
    expect(input.value).toBe('2');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    await settle();
    expect(qty.value).toBe(3);
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(qty.value).toBe(null);
    qty.value = 4;
    await settle();
    expect(root.querySelector('input').value).toBe('4');
  });
});
