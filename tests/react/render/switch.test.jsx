// Switch: focus kept while loading, async save with roll back, disabled reason, names, small size.
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Switch from '@/components/Switch/Switch.tsx';
import { switchRootClass, switchLabelClass, switchSegmentedRootClass, SWITCH_SEGMENTED_ROOT } from '@klaveriuzent/essential-ui-core/recipes/switch.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Switch a11y', () => {
  it('loading keeps focus on the switch; Space / Enter do nothing; loading is announced', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Switch aria-label="Sinkron" onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Sinkron' });
    sw.focus();
    rerender(<Switch aria-label="Sinkron" onChange={onChange} loading />);
    expect(document.activeElement).toBe(sw);
    expect(sw).not.toBeDisabled();
    expect(sw).toHaveAttribute('aria-disabled', 'true');
    expect(sw).toHaveAttribute('aria-busy', 'true');
    await user.keyboard(' ');
    await user.keyboard('{Enter}');
    await user.click(sw);
    expect(onChange).not.toHaveBeenCalled();
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await waitFor(() => expect(document.querySelector('[data-eui-announcer]')?.textContent).toBe('Saving…'));
  });

  it('onChange returning a Promise: busy until it settles, back to the old state when it rejects', async () => {
    const user = userEvent.setup();
    let reject;
    const onChange = vi.fn(() => new Promise((_, r) => (reject = r)));
    render(<Switch aria-label="Notifikasi" onChange={onChange} />);
    const sw = screen.getByRole('switch');
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(sw).toHaveAttribute('aria-busy', 'true');
    // a second click while saving does nothing
    await user.click(sw);
    expect(onChange).toHaveBeenCalledTimes(1);
    await act(async () => reject(new Error('offline')));
    await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'false'));
    expect(sw).not.toHaveAttribute('aria-busy');
    const ids = sw.getAttribute('aria-describedby').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toContain('Could not save, the switch is back to its previous state');
    // the next try clears the message
    onChange.mockImplementation(() => Promise.resolve());
    await user.click(sw);
    await waitFor(() => expect(sw).not.toHaveAttribute('aria-busy'));
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(sw.getAttribute('aria-describedby')).toBeNull();
  });

  it('unmount while saving does not warn', async () => {
    const user = userEvent.setup();
    let resolve;
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<Switch aria-label="X" onChange={() => new Promise((r) => (resolve = r))} />);
    await user.click(screen.getByRole('switch'));
    unmount();
    await act(async () => resolve());
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });

  it('disabledReason: focusable, aria-disabled, the reason is its description', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Arsip" disabled disabledReason="Hanya admin yang bisa mengubah" onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Arsip' });
    expect(sw).not.toBeDisabled();
    expect(sw).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => expect(sw).toHaveAccessibleDescription('Hanya admin yang bisa mengubah'));
    await user.click(sw);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('with a name, the text inside is hidden from screen readers; without, it stays the name', () => {
    const { container } = render(
      <>
        <Switch aria-label="Persetujuan otomatis" checkedChildren="ON" unCheckedChildren="OFF" />
        <Switch checkedChildren="ON" unCheckedChildren="OFF" defaultChecked data-testid="unnamed" />
        <label htmlFor="lang">Bahasa Inggris</label>
        <Switch id="lang" variant="segmented" unCheckedChildren="ID" checkedChildren="EN" />
      </>
    );
    const labels = container.querySelectorAll('[data-slot="switch-label"]');
    expect(labels[0]).toHaveAttribute('aria-hidden', 'true');
    expect(labels[1]).not.toHaveAttribute('aria-hidden');
    expect(screen.getByTestId('unnamed')).toHaveAccessibleName('ON');
    const seg = screen.getByRole('switch', { name: 'Bahasa Inggris' });
    for (const side of seg.querySelectorAll('[data-slot="switch-option"]')) expect(side).toHaveAttribute('aria-hidden', 'true');
  });

  it('segmented without a name keeps the side name next to the loading spinner', () => {
    render(<Switch variant="segmented" defaultChecked loading unCheckedChildren="ID" checkedChildren="EN" />);
    expect(screen.getByRole('switch')).toHaveAccessibleName('ID EN');
  });

  it('small size shows a check on the knob when on', () => {
    const { container } = render(<Switch aria-label="Ringkas" size="small" defaultChecked />);
    expect(part(container, 'switch-thumb').querySelector('svg')).not.toBeNull();
  });

  it('keeps the app onClick and lets it cancel the change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Switch aria-label="Y" onClick={(e) => e.preventDefault()} onChange={onChange} />);
    await user.click(screen.getByRole('switch'));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Switch recipe', () => {
  it('off track is dark enough, focus ring is solid with a gap, motion can be reduced', () => {
    const off = switchRootClass({ checked: false });
    expect(off).toContain('bg-secondary');
    expect(off).not.toContain('bg-black/20');
    expect(off).toContain('focus-visible:ring-primary');
    expect(off).not.toContain('ring-primary/30');
    expect(off).toContain('focus-visible:ring-offset-2');
    expect(off).toContain('motion-reduce:transition-none');
    expect(switchLabelClass({ checked: false })).toContain('dark:text-black');
  });

  it('small sizes get a 24 px click area', () => {
    expect(switchRootClass({ small: true })).toContain('before:-inset-y-1');
    expect(switchRootClass({ small: false })).not.toContain('before:-inset-y-1');
    expect(switchSegmentedRootClass({ small: true })).toContain('before:-inset-y-1');
    expect(switchSegmentedRootClass()).toBe(SWITCH_SEGMENTED_ROOT);
  });
});
