// The Vue components EuiPopover (v-model:open, #title / #content) and EuiPopconfirm (@confirm with a
// promise, @cancel).
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiPopconfirm, EuiPopover, components } from '@klaveriuzent/essential-ui-vue';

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
const bubble = (slot) => document.body.querySelector(`:scope > [data-slot="${slot}"]`);

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

describe('Vue EuiPopover / EuiPopconfirm', () => {
  it('are registered in components', () => {
    expect(components.EuiPopover.__eui.tag).toBe('eui-popover');
    expect(components.EuiPopconfirm.__eui.tag).toBe('eui-popconfirm');
  });

  it('v-model:open on a popover with #title / #content slots', async () => {
    const open = ref(true);
    mount(() =>
      h(
        EuiPopover,
        { trigger: 'click', open: open.value, 'onUpdate:open': (v) => (open.value = v) },
        { default: () => h('button', 'Vendor'), title: () => 'Vendor', content: () => h('b', 'PT Sinar Maju Abadi') }
      )
    );
    await settle();
    const root = bubble('popover');
    expect(root.querySelector('[data-slot="popover-title"]').textContent).toBe('Vendor');
    expect(root.querySelector('[data-slot="popover-content"] b').textContent).toBe('PT Sinar Maju Abadi');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(open.value).toBe(false);
    expect(bubble('popover')).toBeNull();
  });

  it('@confirm returning a promise keeps OK loading, called once; @cancel', async () => {
    let calls = 0;
    let finish;
    const cancels = [];
    mount(() =>
      h(
        EuiPopconfirm,
        {
          title: 'Delete this draft?',
          okButtonProps: { danger: true },
          onConfirm: () => {
            calls++;
            return new Promise((r) => (finish = r));
          },
          onCancel: (detail) => cancels.push(detail),
        },
        () => h('button', 'Delete')
      )
    );
    await settle();
    document.querySelector('eui-popconfirm button').click();
    await settle();
    const ok = () => bubble('popconfirm').querySelectorAll('[data-slot="popconfirm-buttons"] eui-button')[1];
    expect(ok().danger).toBe(true);
    ok().querySelector('button').click();
    await settle();
    expect(calls).toBe(1);
    expect(ok().loading).toBe(true);
    finish();
    await settle();
    expect(bubble('popconfirm')).toBeNull();

    document.querySelector('eui-popconfirm button').click();
    await settle();
    bubble('popconfirm').querySelectorAll('[data-slot="popconfirm-buttons"] eui-button')[0].querySelector('button').click();
    await settle();
    expect(cancels.length).toBe(1);
    expect(cancels[0].originalEvent).toBeTruthy();
    expect(bubble('popconfirm')).toBeNull();
  });
});
