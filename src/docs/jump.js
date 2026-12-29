/*
 * Jumps inside a docs page. Examples are drawn when they come near the screen (WhenNear.jsx), so the page above and
 * around the target can still grow after the jump: the target is kept in place until the page has settled or the
 * reader scrolls, clicks or types.
 */
const HEADER = 72; // the sticky header plus a little room
const SETTLE = 2500;
const TAKE_OVER = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

let stop = () => {};

/** Ends the jump under way, e.g. when another page opens. */
export const stopJump = () => stop();

/** Scrolls to the element with this id and holds it there while the page settles. False when it is not on the page. */
export function jumpTo(id) {
  stop();
  const target = document.getElementById(id);
  if (!target) return false;
  const align = () => {
    const off = target.getBoundingClientRect().top - HEADER;
    if (Math.abs(off) > 1) window.scrollBy({ top: off, behavior: 'instant' });
  };
  const ro = new ResizeObserver(align);
  // the key press or click that started the jump may still be on its way to window: it does not end the jump
  const started = performance.now();
  const takeOver = (e) => e.timeStamp > started && stop();
  const timer = setTimeout(() => stop(), SETTLE);
  stop = () => {
    stop = () => {};
    ro.disconnect();
    clearTimeout(timer);
    for (const type of TAKE_OVER) window.removeEventListener(type, takeOver);
  };
  align();
  ro.observe(document.body);
  for (const type of TAKE_OVER) window.addEventListener(type, takeOver, { passive: true });
  return true;
}
