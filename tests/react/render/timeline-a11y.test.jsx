// Timeline: status words for screen readers, the pending step, list semantics, the scroll area and the
// two-sided layout folding to one side on narrow screens.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import Timeline from '@/components/Timeline/Timeline.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const ITEMS = [
  { content: 'Dibuat', color: 'green' },
  { content: 'Ditolak', color: 'red' },
  { content: 'Catatan', color: 'blue' },
];

describe('Timeline accessibility', () => {
  it.each(['compact', 'card', 'steps', 'classic'])('%s: green / red / pending events carry a status word', (variant) => {
    const { container } = render(<Timeline variant={variant} items={ITEMS} pending />);
    const items = parts(container, 'timeline-item');
    expect(items[0].textContent).toContain('Finished');
    expect(items[1].textContent).toContain('Failed');
    expect(items[2].textContent).not.toMatch(/Finished|Failed|In progress/);
    // pending={true}: visible built-in text, marked as the current step
    expect(items[3].textContent).toBe('In progress');
    expect(items[3].getAttribute('aria-current')).toBe('step');
    expect(items[0].getAttribute('aria-current')).toBeNull();
  });

  it.each(['compact', 'classic'])('%s: finished and failed dots have a mark, not only a color', (variant) => {
    const { container } = render(<Timeline variant={variant} items={ITEMS} />);
    const dots = parts(container, 'timeline-dot');
    expect(dots[0].querySelector('svg')).not.toBeNull();
    expect(dots[1].querySelector('svg')).not.toBeNull();
    expect(dots[2].querySelector('svg')).toBeNull();
  });

  it('status texts come from the locale (id_ID) and the locale prop', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Timeline items={[{ content: 'A', color: 'green' }]} pending />
        <Timeline items={[{ content: 'B', color: 'red' }]} pending="Menunggu kurir" locale={{ failed: 'Batal' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'timeline');
    expect(a.textContent).toContain('Selesai');
    expect(a.textContent).toContain('Sedang berlangsung');
    expect(b.textContent).toContain('Batal');
    // a pending step with its own text still says it is in progress
    expect(parts(b, 'timeline-item')[1].textContent).toBe('Menunggu kurir, Sedang berlangsung');
  });

  it('is an ordered list; reverse is announced', () => {
    const { container, rerender } = render(<Timeline items={ITEMS} />);
    const root = part(container, 'timeline');
    expect(root.tagName).toBe('OL');
    expect(root.hasAttribute('aria-label')).toBe(false);
    rerender(<Timeline items={ITEMS} reverse aria-label="Riwayat" />);
    expect(part(container, 'timeline').getAttribute('aria-label')).toBe('Riwayat, Newest first');
    expect(part(container, 'timeline').hasAttribute('reversed')).toBe(true);
  });

  it('horizontal: the scroll area takes focus and has a name', () => {
    const { container } = render(<Timeline orientation="horizontal" items={ITEMS} />);
    const root = part(container, 'timeline');
    expect(root.tabIndex).toBe(0);
    expect(root.getAttribute('aria-label')).toBe('Timeline');
  });

  it('horizontal, other side: the label still comes before the content in the DOM', () => {
    const { container } = render(<Timeline orientation="horizontal" mode="alternate" items={[{ label: '09:00', content: 'A' }, { label: '10:00', content: 'B' }]} />);
    const second = parts(container, 'timeline-item')[1];
    expect(second.textContent.indexOf('10:00')).toBeLessThan(second.textContent.indexOf('B'));
  });

  it('alternate: label before content in the DOM, one column below sm', () => {
    const { container } = render(
      <Timeline
        mode="alternate"
        items={[
          { label: '09:00', content: 'A' },
          { label: '10:00', content: 'B' },
        ]}
      />
    );
    const items = parts(container, 'timeline-item');
    for (const item of items) {
      expect(item.className).toContain('grid-cols-[auto_minmax(0,1fr)]');
      expect(item.className).toContain('sm:grid-cols-[1fr_auto_1fr]');
      const label = part(item, 'timeline-label');
      const content = part(item, 'timeline-content');
      expect(label.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // the second item puts its content on the left from sm up
    expect(part(items[1], 'timeline-content').closest('.sm\\:col-start-1')).not.toBeNull();
  });

  it('warning / info: steps number uses the darker text color', () => {
    const { container } = render(<Timeline variant="steps" items={[{ content: 'A', color: 'warning' }]} />);
    expect(part(container, 'timeline-dot').style.color).toBe('var(--fg-warning)');
  });
});
