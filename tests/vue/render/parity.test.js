// Vue: the number format of EuiInputNumber, #checked / #unchecked slots of EuiSwitch, status of
// EuiCheckboxGroup and the show-total template of EuiPagination (props made from the elements).
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiCheckboxGroup, EuiInputNumber, EuiPagination, EuiSwitch } from '@klaveriuzent/essential-ui-vue';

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

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

describe('Vue parity options', () => {
  it('EuiInputNumber format / separators / formatter props', async () => {
    const value = ref(1250000);
    const root = mount(() => [
      h(EuiInputNumber, { value: value.value, format: 'thousands', groupSeparator: ',', decimalSeparator: '.' }),
      h(EuiInputNumber, { value: 3, formatter: (t) => `${t} pcs` }),
    ]);
    await settle();
    const [a, b] = root.querySelectorAll('input');
    expect(a.value).toBe('1,250,000');
    expect(b.value).toBe('3 pcs');
    value.value = 42000.5;
    await settle();
    expect(a.value).toBe('42,000.5');
  });

  it('EuiSwitch #checked / #unchecked slots', async () => {
    const on = ref(false);
    const root = mount(() => h(EuiSwitch, { checked: on.value }, { checked: () => h('b', 'Y'), unchecked: () => h('i', 'N') }));
    await settle();
    const label = root.querySelector('[data-slot="switch-label"]');
    expect(label.textContent).toBe('N');
    on.value = true;
    await settle();
    expect(label.textContent).toBe('Y');
  });

  it('EuiCheckboxGroup status and EuiPagination showTotal template', async () => {
    const root = mount(() => [
      h(EuiCheckboxGroup, { options: ['A', 'B'], status: 'error' }),
      h(EuiPagination, { total: 45, current: 2, showTotal: '{from}-{to} of {total}' }),
    ]);
    await settle();
    expect([...root.querySelectorAll('eui-checkbox input')].every((i) => i.getAttribute('aria-invalid') === 'true')).toBe(true);
    expect(root.querySelector('[data-slot="pagination-total"]').textContent).toBe('11-20 of 45');
    expect(root.querySelector('nav').getAttribute('aria-label')).toBe('Pagination');
  });
});
