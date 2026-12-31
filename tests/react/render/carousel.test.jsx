// Carousel autoplay control (Pause / Play), pausing on focus and user moves, localized slide labels, dot hit area.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import Carousel from '@/components/Carousel/Carousel.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';

const slidesOf = (n) => Array.from({ length: n }, (_, i) => <div key={i}>Slide {i + 1}</div>);

/** Fake Web Animations: the autoplay timer; `last` is the most recent timer, `paused` its state. */
let anims;
beforeEach(() => {
  anims = [];
  Element.prototype.animate = vi.fn(function animate() {
    const a = { paused: false, cancelled: false, onfinish: null };
    a.pause = vi.fn(() => (a.paused = true));
    a.play = vi.fn(() => (a.paused = false));
    a.cancel = vi.fn(() => (a.cancelled = true));
    anims.push(a);
    return a;
  });
});
afterEach(() => {
  delete Element.prototype.animate;
});
const timer = () => anims.filter((a) => !a.cancelled)[0];

describe('Carousel autoplay control', () => {
  it('shows a Pause button first in Tab order that toggles to Play and stops the timer', () => {
    const { container } = render(<Carousel autoplay>{slidesOf(3)}</Carousel>);
    const focusables = container.querySelectorAll('button');
    const toggle = screen.getByRole('button', { name: 'Pause' });
    expect(focusables[0]).toBe(toggle);
    expect(timer().paused).toBe(false);
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Play' })).toBe(toggle);
    expect(timer().paused).toBe(true);
    // stays stopped after the pointer leaves and focus moves out
    fireEvent.pointerLeave(container.firstChild);
    fireEvent.blur(toggle, { relatedTarget: document.body });
    expect(timer().paused).toBe(true);
    // Play resumes at once, even with the button still focused / hovered
    fireEvent.pointerEnter(container.firstChild, { pointerType: 'mouse' });
    fireEvent.focus(toggle);
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Pause' })).toBe(toggle);
    expect(timer().paused).toBe(false);
  });

  it('a dot or arrow press stops autoplay until Play is pressed', () => {
    render(
      <Carousel autoplay arrows>
        {slidesOf(3)}
      </Carousel>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Slide 2' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(timer().paused).toBe(true);
  });

  it('any focus inside pauses, and the slide status speaks only once the slides stopped', () => {
    const { container } = render(<Carousel autoplay>{slidesOf(3)}</Carousel>);
    const status = container.querySelector('[role="status"]');
    expect(status.textContent).toBe('');
    fireEvent.focus(screen.getByRole('button', { name: 'Slide 1' }));
    expect(timer().paused).toBe(true);
    expect(status.textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Slide 2' }));
    expect(status.textContent).toBe('Slide 2 of 3');
  });

  it('no toggle without autoplay', () => {
    render(<Carousel>{slidesOf(3)}</Carousel>);
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
  });
});

describe('Carousel labels and dots', () => {
  it('slides are named "Slide N of M" through the locale', () => {
    const { container, unmount } = render(<Carousel>{slidesOf(3)}</Carousel>);
    expect(container.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Slide 1 of 3');
    unmount();
    const id = render(
      <ConfigProvider locale={idID}>
        <Carousel autoplay>{slidesOf(3)}</Carousel>
      </ConfigProvider>,
    );
    expect(id.container.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Slide 1 dari 3');
    expect(screen.getByRole('button', { name: 'Jeda' })).toBeTruthy();
  });

  it('dot buttons have a 24 px minimum hit area', () => {
    render(<Carousel>{slidesOf(3)}</Carousel>);
    const dot = screen.getByRole('button', { name: 'Slide 1' });
    expect(dot.className).toContain('min-h-6');
    expect(dot.className).toContain('min-w-6');
  });
});
