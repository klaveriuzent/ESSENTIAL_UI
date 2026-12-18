// The Vue components EuiTooltip, EuiSpin, EuiEmpty, EuiPagination and the message functions.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiEmpty, EuiPagination, EuiSpin, EuiTooltip, components, message } from '@klaveriuzent/essential-ui-vue';

const settle = async () => {
  await nextTick();
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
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

describe('Vue feedback components', () => {
  it('are registered in components', () => {
    expect(components.EuiTooltip.__eui.tag).toBe('eui-tooltip');
    expect(components.EuiPagination.__eui.tag).toBe('eui-pagination');
    expect(typeof message.success).toBe('function');
  });

  it('v-model:current drives the pager; the element does not move itself', async () => {
    const page = ref(2);
    const seen = [];
    const root = mount(() => h(EuiPagination, { total: 100, current: page.value, 'onUpdate:current': (v) => seen.push(v) }));
    await settle();
    const current = () => root.querySelector('[aria-current="page"]').textContent;
    expect(current()).toBe('2');
    root.querySelector('[data-slot="pagination-next"]').click();
    await settle();
    expect(seen).toEqual([3]);
    expect(current()).toBe('2'); // not taken by the app
    page.value = 5;
    await settle();
    expect(current()).toBe('5');
  });

  it('v-model:open on a tooltip; Spin and Empty with slots', async () => {
    const open = ref(true);
    const root = mount(() => [
      h(EuiTooltip, { title: 'Approve this request', open: open.value, 'onUpdate:open': (v) => (open.value = v) }, () => h('button', 'Approve')),
      h(EuiSpin, { tip: 'Loading orders' }, () => h('p', 'Orders')),
      h(EuiEmpty, { image: 'simple', description: 'No vendors yet' }, { default: () => h('button', 'Add vendor') }),
    ]);
    await settle();
    expect(document.body.querySelector(':scope > [role="tooltip"]').textContent).toBe('Approve this request');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(open.value).toBe(false);
    expect(document.body.querySelector(':scope > [role="tooltip"]')).toBeNull();
    expect(root.querySelector('[data-slot="spin-tip"]').textContent).toBe('Loading orders');
    expect(root.querySelector('[data-slot="spin-container"] p').textContent).toBe('Orders');
    expect(root.querySelector('[data-slot="empty-description"]').textContent).toBe('No vendors yet');
    expect(root.querySelector('[data-slot="empty-footer"] button').textContent).toBe('Add vendor');
  });
});
