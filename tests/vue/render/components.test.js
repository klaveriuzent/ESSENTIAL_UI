// The Vue package: Vue components over the <eui-*> elements (mounted with createApp, no test helpers).
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import EssentialUI, { EuiAnchor, EuiCompare, EuiRibbon, EuiBackground, EuiButton, EuiCodeBlock, EuiCard, EuiChat, EuiConversations, EuiInput, EuiModal, EuiSelect, EuiTabs, EuiCheckableTag, configure } from '@klaveriuzent/essential-ui-vue';

const settle = async () => {
  await nextTick();
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  await nextTick();
};

let app;
function mount(render, setup = () => ({})) {
  const root = document.createElement('div');
  document.body.append(root);
  app = createApp(defineComponent({ setup, render }));
  app.mount(root);
  return root;
}

afterEach(() => {
  app?.unmount();
  app = null;
  document.body.innerHTML = '';
});

describe('Vue components', () => {
  it('plain props become attributes, data props become properties; class and attrs reach the element', async () => {
    const root = mount(() => h(EuiButton, { type: 'primary', danger: true, class: 'w-full', id: 'save', icon: 'plus' }, () => 'Save'));
    await settle();
    const host = root.querySelector('eui-button');
    expect(host.getAttribute('type')).toBe('primary');
    expect(host.getAttribute('danger')).toBe('');
    expect(host.id).toBe('save');
    const btn = host.querySelector('button');
    expect(btn.className).toContain('w-full');
    expect(btn.className).toContain('text-');
    expect(btn.querySelector('[data-slot="button-label"]').textContent).toBe('Save');
  });

  it('named slots go to the element slot of the same name', async () => {
    const root = mount(() =>
      h(EuiCard, { title: 'Order' }, { default: () => 'Body text', extra: () => h('a', { href: '/pr/1' }, 'Open'), actions: () => [h(EuiButton, null, () => 'A'), h(EuiButton, null, () => 'B')] })
    );
    await settle();
    expect(root.querySelector('[data-slot="card-extra"] a').textContent).toBe('Open');
    expect(root.querySelector('[data-slot="card-body"]').textContent).toContain('Body text');
    expect(root.querySelectorAll('[data-slot="card-action"]').length).toBe(2);
  });

  it('v-model on a text field updates per keystroke, .lazy on commit', async () => {
    const text = ref('');
    const lazy = ref('');
    const root = mount(() => [
      h(EuiInput, { modelValue: text.value, 'onUpdate:modelValue': (v) => (text.value = v), class: 'a' }),
      h(EuiInput, { modelValue: lazy.value, modelModifiers: { lazy: true }, 'onUpdate:modelValue': (v) => (lazy.value = v), class: 'b' }),
    ]);
    await settle();
    const [a, b] = root.querySelectorAll('eui-input input');
    a.value = 'PT Alfa';
    a.dispatchEvent(new Event('input', { bubbles: true }));
    b.value = 'CV Beta';
    b.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(text.value).toBe('PT Alfa');
    expect(lazy.value).toBe('');
    b.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(lazy.value).toBe('CV Beta');
  });

  it('element events are emitted with their detail and the original event', async () => {
    const seen = [];
    const root = mount(() =>
      h(EuiSelect, {
        options: [
          { value: 'a', label: 'PT Alfa Jaya' },
          { value: 'b', label: 'CV Beta Mandiri' },
        ],
        onChange: (detail, event) => seen.push([detail.value, event instanceof CustomEvent]),
      })
    );
    await settle();
    root.querySelector('eui-select').dispatchEvent(new CustomEvent('change', { detail: { value: 'b' } }));
    expect(seen).toEqual([['b', true]]);
  });

  it('events from a nested element are not taken for the outer component', async () => {
    const tabsChanges = [];
    const root = mount(() =>
      h(
        EuiTabs,
        { items: [{ key: 'one', label: 'One' }], onChange: (d) => tabsChanges.push(d) },
        { one: () => h(EuiSelect, { options: [{ value: 'x', label: 'X' }] }) }
      )
    );
    await settle();
    root.querySelector('eui-select').dispatchEvent(new CustomEvent('change', { detail: { value: 'x' }, bubbles: true }));
    expect(tabsChanges).toEqual([]);
  });

  it('v-model:open: a cancel request updates the state and the element does not close by itself', async () => {
    const open = ref(true);
    const root = mount(() => h(EuiModal, { open: open.value, 'onUpdate:open': (v) => (open.value = v), title: 'Confirm' }, () => 'Sure?'));
    await settle();
    const host = root.querySelector('eui-modal');
    const cancel = new CustomEvent('cancel', { detail: { trigger: 'close' }, cancelable: true });
    host.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(open.value).toBe(false);
  });

  it('v-model:checked on a checkable tag: the bound value decides', async () => {
    const checked = ref(false);
    const root = mount(() => h(EuiCheckableTag, { checked: checked.value, 'onUpdate:checked': (v) => (checked.value = v) }, () => 'Open only'));
    await settle();
    const host = root.querySelector('eui-checkable-tag');
    const change = new CustomEvent('change', { detail: { checked: true }, cancelable: true });
    host.dispatchEvent(change);
    expect(change.defaultPrevented).toBe(true);
    expect(checked.value).toBe(true);
  });

  it('the plugin registers every component and passes options to configure()', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    app = createApp(defineComponent({ render: () => h('div', [h(app.component('EuiButton'), null, () => 'Go')]) }));
    app.use(EssentialUI, { components: { Button: { type: 'primary' } } });
    app.mount(root);
    await settle();
    expect(root.querySelector('eui-button button').className).toContain('bg-primary');
    configure({ components: { Button: { type: 'default' } } });
  });

  it('server rendering writes the element with its plain props as attributes', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(EuiButton, { type: 'primary', disabled: true }, () => 'Save') }));
    expect(html).toContain('<eui-button');
    expect(html).toContain('type="primary"');
    expect(html).toMatch(/ disabled[ >=]/); // a boolean attribute, with or without =""
    expect(html).toContain('Save');
  });

  it('EuiBackground: props as properties, children above the layer', async () => {
    const root = mount(() => h(EuiBackground, { variant: 'mesh', colors: ['primary', 'purple'], fade: 'bottom' }, () => h('h2', 'Portal')));
    await settle();
    const host = root.querySelector('eui-background');
    expect(host.querySelector('[data-slot="background-paint"]').style.backgroundImage).toContain('var(--color-primary)');
    expect(host.querySelector('[data-slot="background-layer"]').getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('[data-slot="background"] h2').textContent).toBe('Portal');
  });

  it('EuiBackground: paused and scrim reach the element', async () => {
    const root = mount(() => h(EuiBackground, { variant: 'aurora', animated: true, paused: true, scrim: 0.5 }, () => h('h2', 'Portal')));
    await settle();
    const host = root.querySelector('eui-background');
    expect(host.querySelector('[data-slot="background-paint"]').className).toContain('background-paused');
    expect(host.querySelector('[data-slot="background-scrim"]').style.opacity).toBe('0.5');
  });

  it('EuiRibbon: text and color, the default slot wrapped', async () => {
    const root = mount(() => h(EuiRibbon, { text: 'Baru', color: 'purple' }, () => h('p', 'Kartu')));
    await settle();
    const host = root.querySelector('eui-ribbon');
    expect(host.querySelector('[data-slot="ribbon-text"]').textContent).toBe('Baru');
    expect(host.querySelector('[data-slot="ribbon-ribbon"]').className).toContain('bg-purple-600');
    expect(host.querySelector('[data-slot="ribbon"] p').textContent).toBe('Kartu');
  });

  it('EuiCompare: slots, v-model on the position', async () => {
    const pos = ref(40);
    const root = mount(() =>
      h(EuiCompare, { modelValue: pos.value, 'onUpdate:modelValue': (v) => (pos.value = v), beforeLabel: '2024' }, { before: () => h('p', { slot: 'before' }, 'Lama'), after: () => h('p', { slot: 'after' }, 'Baru') })
    );
    await settle();
    const host = root.querySelector('eui-compare');
    expect(host.querySelector('[data-slot="compare-before"]').textContent).toBe('Lama');
    expect(host.querySelector('[data-slot="compare-after"]').textContent).toBe('Baru');
    const slider = host.querySelector('[role="slider"]');
    expect(slider.getAttribute('aria-valuenow')).toBe('40');
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await settle();
    expect(pos.value).toBe(41);
    expect(slider.getAttribute('aria-valuenow')).toBe('41');
  });

  it('EuiAnchor: items as a property, affix-top, @navigate', async () => {
    const seen = [];
    const root = mount(() =>
      h(EuiAnchor, { items: [{ href: '#a', title: 'A', children: [{ href: '#b', title: 'B' }] }], affixTop: 48, onNavigate: (d) => seen.push(d.href) })
    );
    await settle();
    const host = root.querySelector('eui-anchor');
    expect(host.getAttribute('affix-top')).toBe('48');
    expect(host.querySelector('nav').style.top).toBe('48px');
    expect([...host.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['A', 'B']);
    host.querySelector('a').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(seen).toEqual(['#a']);
  });

  it('EuiCodeBlock: items as a property, v-model:activeKey, code as text', async () => {
    const key = ref('html');
    const items = [
      { key: 'html', label: 'HTML', language: 'html', code: '<b>x</b>' },
      { key: 'vue', label: 'Vue', language: 'vue', code: '<EuiButton />' },
    ];
    const root = mount(() => h(EuiCodeBlock, { items, activeKey: key.value, 'onUpdate:activeKey': (v) => (key.value = v), lineNumbers: true }));
    await settle();
    const host = root.querySelector('eui-code-block');
    expect(host.querySelector('b')).toBeNull();
    expect(host.querySelector('[data-slot="code-block-lineNumber"]').textContent).toBe('1');
    host.querySelectorAll('[role="tab"]')[1].click();
    await settle();
    expect(key.value).toBe('vue');
    expect(host.querySelector('[role="tabpanel"]').textContent).toBe('1<EuiButton />');
  });

  it('EuiChat: messages as a property, slot extra, @send with the text', async () => {
    const sent = [];
    const root = mount(() =>
      h(
        EuiChat,
        { title: 'Rina', currentUser: 'Me', messages: [{ key: 1, author: 'Rina', content: 'Hello' }], onSend: (d) => sent.push(d.text) },
        { extra: () => h('button', 'Call') }
      )
    );
    await settle();
    const host = root.querySelector('eui-chat');
    expect(host.querySelector('[data-slot="chat-title"]').textContent).toBe('Rina');
    expect(host.querySelector('[data-slot="chat-extra"]').textContent).toBe('Call');
    expect(host.querySelector('[data-slot="chat-bubble"]').textContent).toContain('Hello');
    const ta = host.querySelector('textarea');
    ta.value = 'hi';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(sent).toEqual(['hi']);
  });

  it('EuiConversations: v-model:activeKey follows a pick', async () => {
    const active = ref('a');
    const items = [
      { key: 'a', title: 'Rina Wati' },
      { key: 'b', title: 'Warehouse' },
    ];
    const root = mount(() => h(EuiConversations, { items, activeKey: active.value, 'onUpdate:activeKey': (k) => (active.value = k) }));
    await settle();
    const rows = root.querySelectorAll('[data-slot="conversations-item"]');
    expect(rows[0].getAttribute('aria-current')).toBe('true');
    rows[1].click();
    await settle();
    expect(active.value).toBe('b');
    expect(root.querySelectorAll('[data-slot="conversations-item"]')[1].getAttribute('aria-current')).toBe('true');
  });
});
