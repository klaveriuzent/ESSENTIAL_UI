// Background: the layers sit behind the children, ignore the mouse and screen readers, and follow the
// options; ConfigProvider presets and part classes apply.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Background from '@/components/Background/Background.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Background', () => {
  it('children on top; the layer is decorative', () => {
    const { container } = render(
      <Background id="hero" className="min-h-64">
        <button type="button">Go</button>
      </Background>
    );
    const root = part(container, 'background');
    expect(root.id).toBe('hero');
    expect(root.className).toContain('min-h-64');
    expect(root.className).toContain('isolate');
    const layer = part(root, 'background-layer');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.className).toContain('pointer-events-none');
    expect(part(layer, 'background-paint').style.backgroundImage).toContain('radial-gradient');
    expect(part(root, 'background-grain')).toBeNull();
    expect(screen.getByRole('button', { name: 'Go' }).parentElement).toBe(root);
  });

  it('variant, colors, fade, grain and animation reach the layers', () => {
    const { container } = render(<Background variant="gradient" colors={['danger', 'url(x)', '#123456']} fade="top" grain={0.3} animated speed={2} />);
    const layer = part(container, 'background-layer');
    const paint = part(container, 'background-paint');
    expect(paint.style.backgroundImage).toBe('linear-gradient(135deg, var(--color-danger), #123456)');
    expect(paint.style.backgroundImage).not.toContain('url(');
    expect(paint.className).toContain('background-pan');
    expect(paint.style.animationDuration).toBe('8.00s');
    expect(layer.style.maskImage).toContain('linear-gradient(to bottom');
    const grain = part(container, 'background-grain');
    expect(grain.getAttribute('aria-hidden')).toBe('true');
    expect(grain.style.opacity).toBe('0.3');
  });

  it('presets from ConfigProvider and part classes', () => {
    const { container } = render(
      <ConfigProvider components={{ Background: { variant: 'grid', size: 40 } }}>
        <Background classNames={{ paint: 'my-paint' }} styles={{ layer: { opacity: 0.5 } }} />
      </ConfigProvider>
    );
    const paint = part(container, 'background-paint');
    expect(paint.className).toContain('my-paint');
    expect(paint.style.backgroundSize).toBe('40px 40px');
    expect(paint.style.backgroundImage).toContain('linear-gradient(to right');
    expect(part(container, 'background-layer').style.opacity).toBe('0.5');
  });

  it('paused holds the movement and resumes; a pause button can drive it', () => {
    function Page() {
      const [paused, setPaused] = useState(false);
      return (
        <>
          <button type="button" aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
            Jeda gerakan
          </button>
          <Background variant="aurora" animated paused={paused} />
        </>
      );
    }
    const { container } = render(<Page />);
    const paint = () => part(container, 'background-paint');
    expect(paint().className).toContain('background-aurora');
    expect(paint().className).not.toContain('background-paused');
    fireEvent.click(screen.getByRole('button', { name: 'Jeda gerakan' }));
    expect(paint().className).toContain('background-paused');
    expect(paint().className).toContain('background-aurora');
    fireEvent.click(screen.getByRole('button', { name: 'Jeda gerakan' }));
    expect(paint().className).not.toContain('background-paused');
  });

  it('scrim sits above the colors and below the children; the root does not clip', () => {
    const { container } = render(
      <Background variant="gradient" scrim={0.5} className="rounded-lg">
        <p>Teks</p>
      </Background>
    );
    const root = part(container, 'background');
    expect(root.className).not.toContain('overflow-hidden');
    const scrim = part(root, 'background-scrim');
    expect(scrim.getAttribute('aria-hidden')).toBe('true');
    expect(scrim.style.opacity).toBe('0.5');
    expect(scrim.previousElementSibling).toBe(part(root, 'background-layer'));
    expect(scrim.nextElementSibling.tagName).toBe('P');
    expect(part(root, 'background-layer').className).toContain('rounded-[inherit]');
  });
});
