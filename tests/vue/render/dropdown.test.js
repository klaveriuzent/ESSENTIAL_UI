// The Vue components EuiDropdown and EuiDropdownButton.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref } from 'vue';
import { EuiDropdown, EuiDropdownButton, components } from '@klaveriuzent/essential-ui-vue';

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

const menu = [
  { key: 'edit', label: 'Edit' },
  { type: 'divider' },
  { key: 'more', label: 'More', children: [{ key: 'pdf', label: 'Export PDF' }] },
];
const popup = () => document.body.querySelector(':scope > [data-slot="dropdown-popup"]');

describe('Vue dropdown components', () => {
  it('are registered in components', () => {
    expect(components.EuiDropdown.__eui.tag).toBe('eui-dropdown');
    expect(components.EuiDropdownButton.__eui.tag).toBe('eui-dropdown-button');
  });

  it('menu prop, slot trigger, v-model:open, @select with keyPath, v-model:selectedKeys', async () => {
    const open = ref(false);
    const keys = ref(['edit']);
    const picked = [];
    const root = mount(() =>
      h(
        EuiDropdown,
        {
          menu,
          trigger: 'click',
          selectable: true,
          open: open.value,
          'onUpdate:open': (v) => (open.value = v),
          selectedKeys: keys.value,
          'onUpdate:selectedKeys': (v) => (keys.value = v),
          onSelect: (d) => picked.push(d.keyPath),
        },
        () => h('button', 'Actions')
      )
    );
    await settle();
    expect(popup()).toBeNull();
    root.querySelector('button').click();
    await settle();
    expect(open.value).toBe(true);
    expect(popup().querySelector('[data-key="edit"]').getAttribute('aria-checked')).toBe('true');
    popup().querySelector('[data-key="more"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    popup().querySelector('[data-key="pdf"]').click();
    await settle();
    expect(picked).toEqual([['pdf', 'more']]);
    expect(keys.value).toEqual(['pdf']);
    expect(open.value).toBe(false);
    expect(popup()).toBeNull();
  });

  it('EuiDropdownButton: main @click, the arrow opens the menu', async () => {
    let clicks = 0;
    const picked = [];
    const root = mount(() => h(EuiDropdownButton, { menu, type: 'primary', onClick: () => clicks++, onSelect: (d) => picked.push(d.key) }, () => 'Approve'));
    await settle();
    const [main, arrow] = root.querySelectorAll('button');
    expect(main.textContent).toContain('Approve');
    main.click();
    arrow.click();
    await settle();
    expect(clicks).toBe(1);
    popup().querySelector('[data-key="edit"]').click();
    await settle();
    expect(picked).toEqual(['edit']);
  });
});
