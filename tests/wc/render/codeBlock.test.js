// <eui-code-block>: the same parts as the React CodeBlock; code from the property, a <template> or text.
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@klaveriuzent/essential-ui-wc/code-block.js';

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

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const shown = (el) => parts(el, 'code-block-line').map((l) => l.textContent).join('\n');

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('<eui-code-block>', () => {
  it('code from a <template>: markup kept, dedented, never run', async () => {
    window.__hit = undefined;
    const el = await mount(`<eui-code-block language="html" title="index.html">
      <template>
        <eui-button type="primary">Save</eui-button>
        <img src=x onerror="window.__hit=1">
      </template>
    </eui-code-block>`);
    expect(shown(el)).toBe('<eui-button type="primary">Save</eui-button>\n<img src="x" onerror="window.__hit=1">');
    expect(part(el, 'code-block-body').querySelector('img, eui-button')).toBeNull();
    expect(window.__hit).toBeUndefined();
    expect(part(el, 'code-block-title').textContent).toBe('index.html');
    expect(el.hasAttribute('title')).toBe(false);
  });

  it('script code in a <template> keeps < > & as typed', async () => {
    const el = await mount(`<eui-code-block language="js"><template>if (a < b && c > d) go();</template></eui-code-block>`);
    expect(shown(el)).toBe('if (a < b && c > d) go();');
  });

  it('the code property wins and is text', async () => {
    const el = await mount('<eui-code-block language="html"></eui-code-block>');
    el.code = '<script>window.__hit=2</script>';
    await settle(el);
    expect(shown(el)).toBe('<script>window.__hit=2</script>');
    expect(el.querySelector('script')).toBeNull();
  });

  it('tabs from items JSON: keys, change event, active-key', async () => {
    const el = await mount(
      `<eui-code-block items='[{"key":"html","label":"HTML","language":"html","code":"<b>x</b>"},{"key":"cs","label":"Blazor","language":"razor","code":"<EuiButton />"}]'></eui-code-block>`
    );
    const changes = [];
    el.addEventListener('change', (e) => changes.push(e.detail.activeKey));
    const tabs = () => [...el.querySelectorAll('[role="tab"]')];
    expect(tabs().map((t) => t.textContent)).toEqual(['HTML', 'Blazor']);
    expect(el.querySelector('[role="tablist"]').getAttribute('aria-label')).toBe('Code versions');
    expect(el.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby')).toBe(tabs()[0].id);
    tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle(el);
    expect(changes).toEqual(['cs']);
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
    expect(shown(el)).toBe('<EuiButton />');
    el.setAttribute('active-key', 'html');
    await settle(el);
    expect(shown(el)).toBe('<b>x</b>');
  });

  it('copy: the clipboard, the copied event, the status', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const el = await mount('<eui-code-block code="npm install"></eui-code-block>');
    const copied = [];
    el.addEventListener('copied', (e) => copied.push(e.detail));
    const button = part(el, 'code-block-copy');
    expect(button.getAttribute('aria-label')).toBe('Copy code');
    button.click();
    await settle(el);
    expect(writeText).toHaveBeenCalledWith('npm install');
    expect(copied).toEqual([{ text: 'npm install', key: undefined }]);
    expect(button.getAttribute('aria-label')).toBe('Copied');
    expect(el.querySelector('[role="status"]').textContent).toBe('Copied');
  });

  it('a failed copy stays visible with what to do instead, until the next copy or tab', async () => {
    const writeText = vi.fn(() => Promise.reject(new Error('no')));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    document.execCommand = vi.fn(() => false);
    const el = await mount(`<eui-code-block items='[{"key":"a","label":"A","code":"x"},{"key":"b","label":"B","code":"y"}]'></eui-code-block>`);
    const button = part(el, 'code-block-copy');
    button.click();
    await settle(el);
    const status = el.querySelector('[role="status"]');
    expect(status.textContent).toBe('Could not copy. Select the code and press Ctrl+C.');
    expect(status.className).not.toContain('sr-only');
    expect(status.querySelector('svg')).not.toBeNull();
    expect(button.getAttribute('aria-label')).toBe('Could not copy');
    expect(button.dataset.icon).toBe('alert');
    await new Promise((r) => setTimeout(r, 1700));
    await settle(el);
    expect(status.textContent).toContain('Ctrl+C');
    el.querySelectorAll('[role="tab"]')[1].click();
    await settle(el);
    expect(status.textContent).toBe('');
    expect(status.className).toContain('sr-only');
    expect(button.dataset.icon).toBe('copy');
  }, 10000);

  it('without tabs: a named region with an inner focus ring; highlighted lines in a <mark>; wrap on narrow screens by default', async () => {
    const el = await mount('<eui-code-block title="orders.js" code="a&#10;b" highlight-lines="2"></eui-code-block>');
    const body = part(el, 'code-block-body');
    expect(body.getAttribute('role')).toBe('region');
    expect(body.getAttribute('aria-label')).toBe('Code orders.js');
    expect(body.className).toContain('focus-visible:ring-inset');
    expect(body.className).toContain('max-sm:whitespace-pre-wrap');
    const lines = parts(el, 'code-block-line');
    expect(lines[0].querySelector('mark')).toBeNull();
    expect(lines[1].querySelector('mark').textContent).toBe('b');
    el.setAttribute('wrap', 'false');
    await settle(el);
    expect(body.className).not.toContain('pre-wrap');
  });

  it('a bare line-numbers, a start number, highlight-lines text, copyable=false, max-height', async () => {
    const el = await mount('<eui-code-block code="a&#10;b&#10;c" line-numbers highlight-lines="2, 3" copyable="false" max-height="120"></eui-code-block>');
    expect(parts(el, 'code-block-lineNumber').map((n) => n.textContent)).toEqual(['1', '2', '3']);
    expect(parts(el, 'code-block-line').map((l) => l.className.includes('bg-white/10'))).toEqual([false, true, true]);
    expect(part(el, 'code-block-copy')).toBeNull();
    expect(part(el, 'code-block-body').style.maxHeight).toBe('120px');
    el.setAttribute('line-numbers', '7');
    await settle(el);
    expect(parts(el, 'code-block-lineNumber').map((n) => n.textContent)).toEqual(['7', '8', '9']);
    el.setAttribute('line-numbers', 'false');
    await settle(el);
    expect(parts(el, 'code-block-lineNumber')).toHaveLength(0);
  });
});

describe('<eui-code-block> tab line', () => {
  it('slides to the picked tab once the tabs are laid out', async () => {
    const w = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const l = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');
    const index = (el) => (el.getAttribute('role') === 'tab' ? [...el.parentNode.querySelectorAll('[role="tab"]')].indexOf(el) : -1);
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() { return index(this) >= 0 ? 60 : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return index(this) >= 0 ? index(this) * 60 : 0; } });
    try {
      const items = JSON.stringify([
        { key: 'react', label: 'React', code: 'a' },
        { key: 'html', label: 'HTML', code: 'b' },
        { key: 'vue', label: 'Vue', code: 'c' },
      ]);
      const el = await mount(`<eui-code-block items='${items}'></eui-code-block>`);
      const ink = part(el, 'code-block-indicator');
      expect([ink.style.left, ink.style.width]).toEqual(['8px', '44px']);
      const tabs = el.querySelectorAll('[role="tab"]');
      expect(tabs[0].className).not.toContain('after:bg-');
      tabs[2].click();
      await settle(el);
      expect(part(el, 'code-block-indicator')).toBe(ink);
      expect(ink.style.left).toBe('128px');
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', w);
      Object.defineProperty(HTMLElement.prototype, 'offsetLeft', l);
    }
  });
});
