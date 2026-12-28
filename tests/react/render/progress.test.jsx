// Progress: status shown by icon and text (not color alone), aria-valuetext, built-in name, unknown amount,
// polite announcements, rounding and number format.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Progress from '@/components/Progress/Progress.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const bar = (root) => root.querySelector('[role="progressbar"]');

describe('Progress', () => {
  it('bold: failed and done show a ✓ / ✕ icon next to the number', () => {
    for (const type of ['line', 'circle']) {
      const failed = render(<Progress type={type} percent={70} status="exception" />);
      expect(bar(failed.container).querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      failed.unmount();
      const done = render(<Progress type={type} percent={100} />);
      expect(done.container.querySelectorAll('[data-slot="progress-text"] svg')).toHaveLength(1);
      done.unmount();
    }
    const normal = render(<Progress percent={40} />);
    expect(normal.container.querySelector('[data-slot="progress-text"] svg')).toBeNull();
  });

  it('reads the status in aria-valuetext with the name', () => {
    const { container, rerender } = render(<Progress aria-label="Unggah berkas" percent={70} status="exception" />);
    expect(bar(container).getAttribute('aria-label')).toBe('Unggah berkas');
    expect(bar(container).getAttribute('aria-valuetext')).toBe('70%, Failed');
    rerender(<Progress aria-label="Unggah berkas" percent={100} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('100%, Done');
    rerender(<Progress aria-label="Unggah berkas" percent={40} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('40%');
  });

  it('reads the same text as a custom format shows; valueText replaces it', () => {
    const { container, rerender } = render(<Progress percent={80} success={{ percent: 45 }} format={(p, s) => `${s}% / ${p}%`} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('45% / 80%');
    rerender(<Progress percent={92} type="circle" format={(p) => <span>{p}%<br />budget</span>} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('92% budget');
    rerender(<Progress percent={60} valueText="3 of 5 files" />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('3 of 5 files');
    rerender(<Progress percent={60} valueText={(p) => `${p} percent`} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('60 percent');
  });

  it('has a built-in name unless aria-label or aria-labelledby is given', () => {
    const { container, rerender } = render(<Progress percent={10} />);
    expect(bar(container).getAttribute('aria-label')).toBe('Progress');
    rerender(<Progress percent={10} aria-labelledby="x" />);
    expect(bar(container).hasAttribute('aria-label')).toBe(false);
    rerender(
      <ConfigProvider locale={idID}>
        <Progress percent={70} status="exception" />
      </ConfigProvider>,
    );
    expect(bar(container).getAttribute('aria-label')).toBe('Progres');
    expect(bar(container).getAttribute('aria-valuetext')).toBe('70%, Gagal');
  });

  it('percent={null}: no aria-valuenow, a sliding segment and "Loading…"', () => {
    const { container } = render(<Progress percent={null} />);
    expect(bar(container).hasAttribute('aria-valuenow')).toBe(false);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('Loading…');
    expect(container.querySelector('[data-slot="progress-track"]').className).toContain('progress-indeterminate');
    expect(container.textContent).toContain('Loading…');
    const circle = render(<Progress type="circle" percent={null} />);
    expect(bar(circle.container).hasAttribute('aria-valuenow')).toBe(false);
  });

  it('rounds down below 100 and formats decimals by the locale', () => {
    const { container, rerender } = render(<Progress percent={99.6} />);
    expect(bar(container).getAttribute('aria-valuenow')).toBe('99.6');
    expect(container.textContent).not.toContain('100');
    rerender(<Progress percent={99.96} />);
    expect(bar(container).getAttribute('aria-valuetext')).toBe('99.9%');
    rerender(
      <ConfigProvider locale={idID}>
        <Progress percent={45.5} />
      </ConfigProvider>,
    );
    expect(bar(container).getAttribute('aria-valuetext')).toBe('45,5%');
    expect(container.textContent).toContain('45,5');
  });

  it('announce: milestones once, then Done / Failed', () => {
    const { container, rerender } = render(<Progress announce aria-label="Unggah" percent={10} />);
    const live = container.querySelector('[role="status"]');
    expect(live.textContent).toBe('');
    rerender(<Progress announce aria-label="Unggah" percent={30} />);
    expect(live.textContent).toBe('Unggah, 25%');
    rerender(<Progress announce aria-label="Unggah" percent={55} />);
    expect(live.textContent).toBe('Unggah, 50%');
    rerender(<Progress announce aria-label="Unggah" percent={40} />);
    rerender(<Progress announce aria-label="Unggah" percent={60} />);
    expect(live.textContent).toBe('Unggah, 50%');
    rerender(<Progress announce aria-label="Unggah" percent={100} />);
    expect(live.textContent).toBe('Unggah, Done');
    rerender(<Progress announce aria-label="Unggah" percent={20} status="exception" />);
    expect(live.textContent).toBe('Unggah, Failed');
    const off = render(<Progress percent={30} />);
    expect(off.container.querySelector('[role="status"]')).toBeNull();
  });

  it('outer text keeps room for about 4 characters', () => {
    const { container } = render(<Progress percent={30} />);
    expect(container.querySelector('[data-slot="progress-text"]').className).toContain('min-w-[4ch]');
  });
});
