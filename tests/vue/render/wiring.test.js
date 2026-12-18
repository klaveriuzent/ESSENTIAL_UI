// The Vue package: events taken from the elements, JSON props in server-rendered HTML, text fields
// held to v-model, and a one-way `open` on a modal.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { components, EuiButton, EuiInput, EuiModal, EuiSelect, EuiTable, EuiTabs } from '@klaveriuzent/essential-ui-vue';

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

const type = (input, text) => {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('Vue wiring', () => {
  it('every component emits exactly the events of its element', () => {
    // EuiPopconfirm: @confirm is the element's onConfirm prop (its promise drives the OK spinner), not a re-emitted event
    const viaProp = { EuiPopconfirm: ['confirm'] };
    for (const [name, c] of Object.entries(components)) expect(c.__eui.events, name).toEqual(Object.keys(c.__eui.eventTypes).filter((e) => !viaProp[name]?.includes(e)));
    expect(Object.keys(components.EuiPopconfirm.__eui.defs)).toContain('onConfirm');
    expect(EuiButton.__eui.events).toEqual(['hold-start', 'hold-cancel', 'hold-progress']);
  });

  it('EuiButton: hold events reach the listeners with their detail and event', async () => {
    const seen = [];
    const root = mount(() => h(EuiButton, { onHoldStart: (d, e) => seen.push(['start', d, e instanceof CustomEvent]), onHoldCancel: (d) => seen.push(['cancel', d.percent]) }, () => 'Hold'));
    await settle();
    const host = root.querySelector('eui-button');
    host.dispatchEvent(new CustomEvent('hold-start'));
    host.dispatchEvent(new CustomEvent('hold-cancel', { detail: { percent: 40 } }));
    expect(seen).toEqual([
      ['start', null, true],
      ['cancel', 40],
    ]);
  });

  it('server rendering writes plain-data JSON props as JSON attributes, never functions', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => [
          h(EuiTabs, { items: [{ key: 'po', label: 'PO "1"' }] }),
          h(EuiSelect, { options: [{ value: 1, label: 'Gudang A' }] }),
          h(EuiTable, { columns: [{ title: 'Name', dataIndex: 'name', render: (v) => v }], dataSource: [{ key: 1, name: 'Kertas A4' }] }),
        ],
      })
    );
    expect(html).toContain('items="[{&quot;key&quot;:&quot;po&quot;,&quot;label&quot;:&quot;PO \\&quot;1\\&quot;&quot;}]"');
    expect(html).toContain('options="[{&quot;value&quot;:1,&quot;label&quot;:&quot;Gudang A&quot;}]"');
    expect(html).toContain('data-source="[{&quot;key&quot;:1,&quot;name&quot;:&quot;Kertas A4&quot;}]"');
    // a column with a render function is not JSON: left to the client
    expect(html).not.toContain('columns=');
  });

  it('on the client JSON props stay properties', async () => {
    const root = mount(() => h(EuiTabs, { items: [{ key: 'a', label: 'A' }] }));
    await settle();
    const host = root.querySelector('eui-tabs');
    expect(host.hasAttribute('items')).toBe(false);
    expect(host.items).toEqual([{ key: 'a', label: 'A' }]);
  });

  it('v-model on a text field: text the app does not take is put back', async () => {
    const text = ref('PT Alfa');
    // only upper-case letters and spaces are taken
    const root = mount(() => h(EuiInput, { modelValue: text.value, 'onUpdate:modelValue': (v) => /^[A-Z ]*$/i.test(v) && (text.value = v.toUpperCase()) }));
    await settle();
    const input = root.querySelector('eui-input input');
    type(input, 'PT Alfa1');
    await settle();
    expect(text.value).toBe('PT Alfa');
    expect(input.value).toBe('PT Alfa');
    type(input, 'PT Alfa b');
    await settle();
    expect(text.value).toBe('PT ALFA B');
    expect(input.value).toBe('PT ALFA B');
    // a later value from the app still replaces the text
    text.value = 'CV Beta';
    await settle();
    expect(input.value).toBe('CV Beta');
  });

  it('a one-way value (no listener) and .lazy stay as before: the typed text is kept', async () => {
    const lazy = ref('');
    const root = mount(() => [h(EuiInput, { modelValue: 'fixed', class: 'a' }), h(EuiInput, { modelValue: lazy.value, modelModifiers: { lazy: true }, 'onUpdate:modelValue': (v) => (lazy.value = v), class: 'b' })]);
    await settle();
    const [a, b] = root.querySelectorAll('eui-input input');
    type(a, 'typed');
    type(b, 'draft');
    await settle();
    expect(a.value).toBe('typed');
    expect(b.value).toBe('draft');
    expect(lazy.value).toBe('');
  });

  it('a one-way open: the modal closes itself (one dev warning), and false then true opens it again', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      // v-model:open: no warning
      const bound = ref(true);
      const first = mount(() => h(EuiModal, { open: bound.value, 'onUpdate:open': (v) => (bound.value = v), title: 'Bound' }, () => 'Sure?'));
      await settle();
      first.querySelector('eui-modal')._cancel('close', new MouseEvent('click'));
      await settle();
      expect(bound.value).toBe(false);
      app.unmount();
      expect(warn).not.toHaveBeenCalled();

      const open = ref(true);
      const root = mount(() => h(EuiModal, { open: open.value, title: 'Confirm' }, () => 'Sure?'));
      await settle();
      const host = root.querySelector('eui-modal');
      expect(host.open).toBe(true);
      host._cancel('close', new MouseEvent('click'));
      await settle();
      expect(host.open).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toContain('v-model:open');
      open.value = false;
      await settle();
      open.value = true;
      await settle();
      expect(host.open).toBe(true);
      host._cancel('close', new MouseEvent('click'));
      await settle();
      expect(warn).toHaveBeenCalledTimes(1); // once
    } finally {
      warn.mockRestore();
    }
  });
  it('EuiTable: named slots fill cells and expanded rows; resizable as a boolean; expand events', async () => {
    const rows = ref([
      { key: 1, name: 'Kertas A4', qty: 5 },
      { key: 2, name: 'Tinta printer', qty: 2 },
    ]);
    const seen = [];
    // a key per slot's content: Vue then moves that node instead of renaming another row's slot
    const slots = () =>
      Object.fromEntries(rows.value.flatMap((r) => [[`cell-${r.key}-qty`, () => h('b', { key: `c${r.key}` }, `${r.qty} pcs`)], [`expanded-${r.key}`, () => h('p', { key: `e${r.key}` }, `Notes for ${r.name}`)]]));
    const root = mount(() =>
      h(EuiTable, { columns: [{ title: 'Item', dataIndex: 'name' }, { title: 'Qty', dataIndex: 'qty' }], dataSource: rows.value, resizable: true, expandable: {}, onExpand: (d) => seen.push(d.expanded) }, slots())
    );
    await settle();
    const host = root.querySelector('eui-table');
    expect([...host.querySelectorAll('tbody td b')].map((b) => b.textContent)).toEqual(['5 pcs', '2 pcs']);
    expect(host.querySelectorAll('th [role="separator"]')).toHaveLength(2);
    host.querySelector('[data-slot="table-expand"] button').click();
    await settle();
    expect(host.querySelector('[data-slot="table-expanded-cell"]').textContent).toBe('Notes for Kertas A4');
    expect(seen).toEqual([true]);
    rows.value = [{ key: 2, name: 'Tinta printer', qty: 3 }];
    await settle();
    expect([...host.querySelectorAll('tbody td b')].map((b) => b.textContent)).toEqual(['3 pcs']);
  });
});
