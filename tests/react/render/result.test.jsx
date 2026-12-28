// Result: heading title, live region / focus after an action, screen reader status and locale texts.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Result from '@/components/Result/Result.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

describe('Result', () => {
  it('shows the title as an h2 by default; titleLevel changes the level', () => {
    const { rerender } = render(<Result status="success" title="Request sent" />);
    const h2 = screen.getByRole('heading', { level: 2 });
    expect(h2.textContent).toContain('Request sent');
    expect(h2.getAttribute('data-slot')).toBe('result-title');
    rerender(<Result status="success" title="Request sent" titleLevel={3} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('error and 500 use role="alert", the other statuses role="status"', () => {
    const { rerender } = render(<Result status="error" title="Failed" subTitle="Check the items" />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Failed');
    expect(alert.textContent).toContain('Check the items');
    rerender(<Result status="500" />);
    expect(screen.getByRole('alert')).toBeTruthy();
    for (const status of ['success', 'info', 'warning', '403', '404']) {
      rerender(<Result status={status} title="T" />);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByRole('status')).toBeTruthy();
    }
  });

  it('an own role on the root turns the inner live region off', () => {
    render(<Result status="error" title="Failed" role="region" aria-label="Outcome" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('region')).toBeTruthy();
  });

  it('autoFocus focuses the title after the Result replaces a form, without a second live region', () => {
    function Flow() {
      const [done, setDone] = useState(false);
      return done ? (
        <Result status="success" autoFocus title="Request sent" subTitle="Waiting for approval" />
      ) : (
        <button type="button" onClick={() => setDone(true)}>
          Send
        </button>
      );
    }
    render(<Flow />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    const heading = screen.getByRole('heading', { level: 2 });
    expect(document.activeElement).toBe(heading);
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.getElementById(heading.getAttribute('aria-describedby')).textContent).toBe('Waiting for approval');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not take focus or a tabindex without autoFocus', () => {
    render(<Result status="success" title="Done" />);
    const heading = screen.getByRole('heading');
    expect(heading.hasAttribute('tabindex')).toBe(false);
    expect(document.activeElement).not.toBe(heading);
  });

  it('names the status for screen readers, also without a title', () => {
    const { rerender } = render(<Result status="success" title="Request sent" />);
    expect(screen.getByRole('heading').textContent).toBe('Success: Request sent');
    rerender(<Result status="warning" />);
    expect(screen.getByRole('heading').textContent).toBe('Warning');
    rerender(<Result status="404" />);
    expect(screen.getByRole('heading').textContent).toBe('Error 404: Page not found');
  });

  it('403 / 404 / 500 fall back to plain locale texts; own texts and null win', () => {
    const { rerender, container } = render(<Result status="500" />);
    expect(container.querySelector('[data-slot="result-title"]').textContent).toContain('Something went wrong on our side');
    expect(container.querySelector('[data-slot="result-subtitle"]').textContent).toContain('not your fault');
    rerender(<Result status="404" title="Document not found" subTitle={null} />);
    expect(container.querySelector('[data-slot="result-title"]').textContent).toContain('Document not found');
    expect(container.querySelector('[data-slot="result-subtitle"]')).toBeNull();
    rerender(<Result status="success" />);
    expect(container.querySelector('[data-slot="result-subtitle"]')).toBeNull();
  });

  it('uses the Indonesian texts under ConfigProvider locale', () => {
    render(
      <ConfigProvider locale={idID}>
        <Result status="404" />
        <Result status="error" title="Pengajuan gagal" />
      </ConfigProvider>
    );
    const [a, b] = screen.getAllByRole('heading');
    expect(a.textContent).toBe('Galat 404: Halaman tidak ditemukan');
    expect(b.textContent).toBe('Gagal: Pengajuan gagal');
  });
});
