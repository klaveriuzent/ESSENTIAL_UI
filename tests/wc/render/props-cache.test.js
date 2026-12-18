// The resolved props of an element are kept between reads and dropped on every change: property,
// attribute, configure() preset, surrounding <eui-config-provider>. Also open="false" then show().
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configure } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/tabs.js';
import '@klaveriuzent/essential-ui-wc/button.js';
import '@klaveriuzent/essential-ui-wc/modal.js';
import '@klaveriuzent/essential-ui-wc/drawer.js';
import '@klaveriuzent/essential-ui-wc/config-provider.js';

const settle = async (el) => {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
};
async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}

afterEach(async () => {
  document.body.innerHTML = '';
  configure({ components: { Button: { shape: 'default' } } });
  await new Promise((r) => setTimeout(r, 300));
});

describe('resolved props', () => {
  it('a JSON attribute is parsed once, and again when it changes', async () => {
    const el = await mount(`<eui-tabs items='[{"key":"a","label":"A"}]'></eui-tabs>`);
    const parse = vi.spyOn(JSON, 'parse');
    const first = el.prop('items');
    for (let i = 0; i < 50; i++) el.prop('items');
    expect(el.prop('items')).toBe(first);
    expect(parse).not.toHaveBeenCalled();
    el.setAttribute('items', '[{"key":"b","label":"B"}]');
    expect(el.prop('items')).toEqual([{ key: 'b', label: 'B' }]);
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it('a property wins over the attribute, and undefined gives the attribute back', async () => {
    const el = await mount('<eui-button type="dashed">Save</eui-button>');
    expect(el.prop('type')).toBe('dashed');
    el.type = 'primary';
    expect(el.prop('type')).toBe('primary');
    el.type = undefined;
    expect(el.prop('type')).toBe('dashed');
    el.removeAttribute('type');
    expect(el.prop('type')).toBe('default');
  });

  it('configure() presets and surrounding providers are followed', async () => {
    const el = await mount('<eui-button>Save</eui-button>');
    expect(el.prop('shape')).toBe('default');
    configure({ components: { Button: { shape: 'round' } } });
    expect(el.prop('shape')).toBe('round');
    const provider = document.createElement('eui-config-provider');
    provider.components = { Button: { shape: 'circle' } };
    document.body.append(provider);
    provider.append(el);
    expect(el.prop('shape')).toBe('circle');
    provider.components = { Button: { shape: 'default' } };
    expect(el.prop('shape')).toBe('default');
    expect(el.config.components.Button.shape).toBe('default');
  });

  it('props returns a copy: changing it does not change the element', async () => {
    const el = await mount('<eui-button type="dashed">Save</eui-button>');
    const p = el.props;
    p.type = 'link';
    expect(el.prop('type')).toBe('dashed');
  });
});

describe('open="false" then show()', () => {
  for (const tag of ['eui-modal', 'eui-drawer']) {
    it(`${tag} opens and closes`, async () => {
      const el = await mount(`<${tag} open="false" title="T">Body</${tag}>`);
      expect(el.open).toBe(false);
      el.show();
      await settle(el);
      expect(el.open).toBe(true);
      expect(el.getAttribute('open')).toBe('');
      el.close();
      await settle(el);
      expect(el.open).toBe(false);
      expect(el.hasAttribute('open')).toBe(false);
    });
  }
});
