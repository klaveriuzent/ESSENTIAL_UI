// <eui-tooltip> for keyboard and screen reader users: a disabled button's reason reached with Tab, the
// element's own aria-describedby kept, a warning for a trigger that cannot take focus, readable custom colors.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetTooltipWarning } from '@klaveriuzent/essential-ui-core/recipes/tooltip.js';
import '@klaveriuzent/essential-ui-wc/tooltip.js';
import '@klaveriuzent/essential-ui-wc/button.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const settle = async (el) => {
  await el.updateComplete;
  await tick();
  await el.updateComplete;
  await tick();
};
async function mount(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  await settle(el);
  return el;
}
const tip = () => document.body.querySelector(':scope > [role="tooltip"]');
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

afterEach(async () => {
  vi.restoreAllMocks();
  resetTooltipWarning();
  document.body.innerHTML = '';
  await tick();
});

describe('<eui-tooltip> keyboard', () => {
  it('a native disabled button: the wrapper takes the Tab stop, opens on focus and is described by the hint', async () => {
    const el = await mount('<eui-tooltip title="Printing is not available yet"><button disabled aria-label="Print">P</button></eui-tooltip>');
    const button = el.querySelector('button');
    const wrapper = button.parentElement;
    expect(wrapper.getAttribute('tabindex')).toBe('0');
    expect(wrapper.className).toContain('focus-visible:ring-2');
    wrapper.focus();
    await settle(el);
    expect(tip()).not.toBeNull();
    expect(wrapper.getAttribute('aria-describedby')).toBe(tip().id);
    expect(button.hasAttribute('aria-describedby')).toBe(false);
    esc();
    await settle(el);
    expect(tip()).toBeNull();
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false);
  });

  it('an eui-button with disabled-reason keeps its own Tab stop', async () => {
    const el = await mount('<eui-tooltip title="Zoom"><eui-button disabled disabled-reason="Already at the largest zoom">+</eui-button></eui-tooltip>');
    const host = el.querySelector('eui-button');
    expect(host.parentElement.hasAttribute('tabindex')).toBe(false);
  });

  it('a light custom color gets dark text', async () => {
    const el = await mount('<eui-tooltip title="Kuning muda" color="#fef9c3" open><button>A</button></eui-tooltip>');
    await settle(el);
    expect(tip().className).toContain('text-ink');
    expect(tip().className).not.toContain('text-white');
  });

  it('warns once in development when nothing inside can take focus; a tabindex span does not warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mount('<eui-tooltip title="Hint"><span tabindex="0">Focusable</span></eui-tooltip>');
    await tick(5);
    expect(warn).not.toHaveBeenCalled();
    await mount('<eui-tooltip title="Hint"><span>Plain</span></eui-tooltip>');
    await mount('<eui-tooltip title="Hint"><span>Plain too</span></eui-tooltip>');
    await tick(5);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('Tooltip');
  });

  it('opened by keyboard focus: the pointer passing over and away keeps it open, blur closes it', async () => {
    const el = await mount('<eui-tooltip title="Cetak PO" mouse-enter-delay="0" mouse-leave-delay="0"><button>Cetak</button></eui-tooltip>');
    const button = el.querySelector('button');
    const matches = button.matches.bind(button);
    button.matches = (s) => s === ':focus-visible' || matches(s);
    button.focus();
    await settle(el);
    expect(tip()).not.toBeNull();
    button.parentElement.dispatchEvent(new MouseEvent('mouseenter'));
    button.parentElement.dispatchEvent(new MouseEvent('mouseleave'));
    await tick(20);
    await settle(el);
    expect(tip()).not.toBeNull();
    button.blur();
    await settle(el);
    expect(tip()).toBeNull();
  });
});
