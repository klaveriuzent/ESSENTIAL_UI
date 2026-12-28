// <eui-compare>: the same parts as the React Compare; slots, keyboard, drag, hover, controlled value.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/compare.js';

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
const box = (el) => {
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0 });
};
const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-compare>', () => {
  it('slots go to their layers; clip, divider, slider, labels, height', async () => {
    const el = await mount('<eui-compare before-label="2024" after-label="2026" height="320"><p slot="before">Lama</p><p slot="after">Baru</p></eui-compare>');
    const root = part(el, 'compare');
    expect(root.style.height).toBe('320px');
    expect(part(el, 'compare-before').textContent).toBe('Lama');
    expect(part(el, 'compare-after').textContent).toBe('Baru');
    expect(part(el, 'compare-before').style.clipPath).toBe('inset(0 50% 0 0)');
    expect(part(el, 'compare-divider').style.left).toBe('50%');
    const slider = part(el, 'compare-handle');
    expect(slider.getAttribute('role')).toBe('slider');
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    expect(slider.getAttribute('aria-label')).toBe('Comparison position: 2024 / 2026');
    expect(slider.getAttribute('aria-valuetext')).toBe('2024 50%, 2026 50%');
    // by default only the line; handle adds the round handle with arrows
    expect(slider.querySelectorAll('svg').length).toBe(0);
    expect(slider.className).not.toContain('rounded-full');
    el.handle = true;
    await settle(el);
    expect(slider.querySelectorAll('svg').length).toBe(2);
    expect(slider.className).toContain('rounded-full');
    const labels = [...el.querySelectorAll('[data-slot="compare-label"]')];
    expect(labels.map((l) => l.textContent)).toEqual(['2024', '2026']);
    expect(labels.every((l) => !l.hidden)).toBe(true);
  });

  it('keyboard moves it and fires change; no labels stay hidden', async () => {
    const el = await mount('<eui-compare default-value="20" step="5"></eui-compare>');
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    const slider = part(el, 'compare-handle');
    key(slider, 'ArrowRight');
    await settle(el);
    expect(seen).toEqual([25]);
    expect(slider.getAttribute('aria-valuenow')).toBe('25');
    key(slider, 'Home');
    key(slider, 'Home');
    await settle(el);
    expect(seen).toEqual([25, 0]);
    expect(el.querySelectorAll('[data-slot="compare-label"]').length).toBe(0);
  });

  it('drag on the handle; hover over the area; vertical', async () => {
    const el = await mount('<eui-compare></eui-compare>');
    box(part(el, 'compare'));
    const slider = part(el, 'compare-handle');
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: 40, bubbles: true }));
    await settle(el);
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    slider.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, bubbles: true, cancelable: true }));
    slider.dispatchEvent(new PointerEvent('pointermove', { clientX: 40, bubbles: true }));
    await settle(el);
    expect(slider.getAttribute('aria-valuenow')).toBe('20');
    slider.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));

    const v = await mount('<eui-compare trigger="hover" layout="vertical"></eui-compare>');
    const root = part(v, 'compare');
    box(root);
    root.dispatchEvent(new PointerEvent('pointermove', { clientY: 75, bubbles: true }));
    await settle(v);
    expect(part(v, 'compare-before').style.clipPath).toBe('inset(0 0 25% 0)');
    expect(part(v, 'compare-divider').style.top).toBe('75%');
    expect(part(v, 'compare-handle').getAttribute('aria-orientation')).toBe('vertical');
  });

  it('value wins over moves; locale', async () => {
    const el = await mount(`<eui-compare value="30" locale='{"label":"Posisi"}'></eui-compare>`);
    const slider = part(el, 'compare-handle');
    expect(slider.getAttribute('aria-label')).toBe('Posisi');
    key(slider, 'End');
    await settle(el);
    expect(slider.getAttribute('aria-valuenow')).toBe('30');
    el.value = 80;
    await settle(el);
    expect(slider.getAttribute('aria-valuenow')).toBe('80');
  });

  it('a tap on the area moves the divider there with one change; taps on buttons inside and drags do not', async () => {
    const el = await mount('<eui-compare><p slot="before">Lama</p><div slot="after"><p>Baru</p><button type="button">Detail</button></div></eui-compare>');
    box(part(el, 'compare'));
    const seen = [];
    el.addEventListener('change', (e) => seen.push(e.detail.value));
    const down = (t, id, x, button = 0) => t.dispatchEvent(new PointerEvent('pointerdown', { button, pointerId: id, clientX: x, bubbles: true }));
    const up = (t, id, x, button = 0) => t.dispatchEvent(new PointerEvent('pointerup', { button, pointerId: id, clientX: x, bubbles: true }));
    const p = el.querySelector('[slot="after"] p');
    down(p, 3, 40);
    up(p, 3, 42);
    await settle(el);
    expect(seen).toEqual([21]);
    expect(part(el, 'compare-handle').getAttribute('aria-valuenow')).toBe('21');
    down(p, 4, 40);
    up(p, 4, 140);
    const button = el.querySelector('button');
    down(button, 5, 150);
    up(button, 5, 150);
    down(p, 6, 150, 2);
    up(p, 6, 150, 2);
    await settle(el);
    expect(seen).toEqual([21]);
  });

  it('Up and PageUp go the same way per layout', async () => {
    const el = await mount('<eui-compare></eui-compare>');
    const slider = part(el, 'compare-handle');
    key(slider, 'ArrowUp');
    key(slider, 'PageUp');
    await settle(el);
    expect(slider.getAttribute('aria-valuenow')).toBe('61');
    expect(slider.getAttribute('aria-valuetext')).toBe('Before 61%, After 39%');
    const v = await mount('<eui-compare layout="vertical"></eui-compare>');
    const vs = part(v, 'compare-handle');
    key(vs, 'ArrowUp');
    key(vs, 'PageUp');
    await settle(v);
    expect(vs.getAttribute('aria-valuenow')).toBe('39');
  });
});
