// The Vue components EuiSteps, EuiBreadcrumb and the notification functions.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiBreadcrumb, EuiSteps, components, notification } from '@klaveriuzent/essential-ui-vue';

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

afterEach(async () => {
  app?.unmount();
  app = null;
  notification.destroy();
  await new Promise((r) => setTimeout(r, 250));
  document.body.innerHTML = '';
});

const items = [{ title: 'Request' }, { title: 'Approval' }, { title: 'Order' }];

describe('Vue EuiSteps / EuiBreadcrumb / notification', () => {
  it('are registered in components; notification is exported', () => {
    expect(components.EuiSteps.__eui.tag).toBe('eui-steps');
    expect(components.EuiBreadcrumb.__eui.tag).toBe('eui-breadcrumb');
    expect(typeof notification.success).toBe('function');
  });

  it('v-model:current makes the steps clickable and drives them; the element does not move itself', async () => {
    const current = ref(0);
    const seen = [];
    const root = mount(() => h(EuiSteps, { items, type: 'numbered', current: current.value, 'onUpdate:current': (v) => seen.push(v) }));
    await settle();
    const active = () => [...root.querySelectorAll('[data-slot="steps-item"]')].findIndex((i) => i.getAttribute('aria-current') === 'step');
    expect(active()).toBe(0);
    const buttons = root.querySelectorAll('button');
    expect(buttons.length).toBe(2);
    buttons[1].click();
    await settle();
    expect(seen).toEqual([2]);
    expect(active()).toBe(0); // not taken by the app
    current.value = 2;
    await settle();
    expect(active()).toBe(2);
  });

  it('without v-model or @change the steps are not clickable', async () => {
    const root = mount(() => h(EuiSteps, { items, current: 1 }));
    await settle();
    expect(root.querySelector('button')).toBeNull();
  });

  it('EuiBreadcrumb: items, @navigate (cancelable) with the detail and the event', async () => {
    const seen = [];
    const root = mount(() =>
      h(EuiBreadcrumb, {
        items: [{ title: 'Home', href: '/' }, { title: 'Orders', href: '/orders' }, { title: 'PO-0012' }],
        onNavigate: (detail, event) => {
          seen.push(detail.href);
          event.preventDefault();
        },
      })
    );
    await settle();
    expect(root.querySelector('[aria-current="page"]').textContent).toBe('PO-0012');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    root.querySelectorAll('a')[1].dispatchEvent(click);
    expect(seen).toEqual(['/orders']);
    expect(click.defaultPrevented).toBe(true);
  });

  it('notification from the Vue package shows a card', async () => {
    notification.info({ message: 'From Vue', duration: 0 });
    await new Promise((r) => setTimeout(r, 120));
    expect(document.body.querySelector('[data-eui-notification] [data-slot="notification-title"]').textContent).toBe('From Vue');
  });
});
