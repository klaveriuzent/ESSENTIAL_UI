// <eui-background>: the same layers as the React Background, children kept above them.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/background.js';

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

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<eui-background>', () => {
  it('layers first, children after them, decorative and click-through', async () => {
    const el = await mount('<eui-background id="hero"><h2>Portal</h2></eui-background>');
    const root = part(el, 'background');
    expect(root.className).toContain('isolate');
    const layer = part(root, 'background-layer');
    expect(root.firstElementChild).toBe(layer);
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.className).toContain('pointer-events-none');
    expect(root.querySelector('h2').textContent).toBe('Portal');
    expect(part(root, 'background-grain')).toBeNull();
  });

  it('attributes: variant, colors JSON, fade, bare grain, animated', async () => {
    const el = await mount(`<eui-background variant="aurora" colors='["primary","url(x)","#7c3aed"]' fade="edges" grain animated speed="2"><p>x</p></eui-background>`);
    const paint = part(el, 'background-paint');
    expect(paint.style.backgroundImage).toContain('var(--color-primary)');
    expect(paint.style.backgroundImage).toContain('#7c3aed');
    expect(paint.style.backgroundImage).not.toContain('url(');
    expect(paint.className).toContain('background-aurora');
    expect(part(el, 'background-layer').style.getPropertyValue('mask-image')).toContain('radial-gradient');
    const grain = part(el, 'background-grain');
    expect(grain.style.opacity).toBe('0.35');
    expect(grain.previousElementSibling).toBe(part(el, 'background-layer'));
  });

  it('changes follow: grain off, another variant', async () => {
    const el = await mount('<eui-background grain="0.5"><p>x</p></eui-background>');
    expect(part(el, 'background-grain').style.opacity).toBe('0.5');
    el.grain = false;
    el.variant = 'grid';
    await settle(el);
    expect(part(el, 'background-grain')).toBeNull();
    expect(part(el, 'background-paint').style.backgroundImage).toContain('linear-gradient(to right');
    expect(el.querySelector('p').textContent).toBe('x');
  });

  it('paused attribute holds the movement; turning it off resumes', async () => {
    const el = await mount('<eui-background variant="stars" animated paused><p>x</p></eui-background>');
    expect(part(el, 'background-paint').className).toContain('background-paused');
    el.paused = false;
    await settle(el);
    expect(part(el, 'background-paint').className).not.toContain('background-paused');
    expect(part(el, 'background-paint').className).toContain('background-twinkle');
  });

  it('scrim: bare attribute or a strength, after the grain, before the children; removable', async () => {
    const el = await mount('<eui-background variant="gradient" grain scrim><p>x</p></eui-background>');
    const scrim = part(el, 'background-scrim');
    expect(scrim.getAttribute('aria-hidden')).toBe('true');
    expect(scrim.style.opacity).toBe('0.4');
    expect(scrim.previousElementSibling).toBe(part(el, 'background-grain'));
    expect(scrim.nextElementSibling.tagName).toBe('P');
    el.grain = false;
    el.scrim = 0.7;
    await settle(el);
    expect(part(el, 'background-scrim').style.opacity).toBe('0.7');
    expect(part(el, 'background-scrim').previousElementSibling).toBe(part(el, 'background-layer'));
    el.scrim = false;
    await settle(el);
    expect(part(el, 'background-scrim')).toBeNull();
  });

  it('the root does not clip the children (focus rings, popups); the layer does', async () => {
    const el = await mount('<eui-background class="rounded-lg"><p>x</p></eui-background>');
    expect(part(el, 'background').className).not.toContain('overflow-hidden');
    expect(part(el, 'background-layer').className).toContain('overflow-hidden');
    expect(part(el, 'background-layer').className).toContain('rounded-[inherit]');
  });
});
