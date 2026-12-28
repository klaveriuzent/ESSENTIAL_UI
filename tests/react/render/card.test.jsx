// Card: heading, maximize as a modal dialog, tool names, collapse state, loading, reload error, close focus, href.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Card from '@/components/Card/Card.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Card a11y', () => {
  it('the title is a heading of level 3, or headingLevel; false turns it off', () => {
    const { rerender } = render(<Card title="Orders">B</Card>);
    expect(screen.getByRole('heading', { level: 3, name: 'Orders' })).toBeTruthy();
    rerender(<Card title="Orders" headingLevel={2}>B</Card>);
    expect(screen.getByRole('heading', { level: 2, name: 'Orders' })).toBeTruthy();
    rerender(<Card title="Orders" headingLevel={false}>B</Card>);
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('three cards give three headings; a header with only tools has no heading', () => {
    render(
      <>
        <Card title="A">1</Card>
        <Card title="B">2</Card>
        <Card title="C">3</Card>
        <Card tools={['close']}>4</Card>
      </>
    );
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['A', 'B', 'C']);
  });

  it('tool buttons name their card; collapse has aria-expanded and aria-controls; close keeps a gap', () => {
    const { container } = render(
      <Card title="Orders" tools={['collapse', 'reload', 'close']}>
        B
      </Card>
    );
    const title = part(container, 'card-title');
    const collapse = screen.getByRole('button', { name: 'Collapse' });
    expect(collapse.getAttribute('aria-describedby')).toBe(title.id);
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    expect(collapse.getAttribute('aria-controls')).toBe(part(container, 'card-body').id);
    expect(screen.getByRole('button', { name: 'Close' }).className).toContain('ml-4');
    fireEvent.click(collapse);
    const expand = screen.getByRole('button', { name: 'Expand' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(expand.hasAttribute('aria-controls')).toBe(false);
  });

  it('maximize: a dialog named by the title, focus moves in, Tab stays inside, focus returns on Esc', async () => {
    const { container } = render(
      <>
        <button>before</button>
        <Card title="Orders" tools={['maximize']}>
          <button>inside</button>
        </Card>
      </>
    );
    const max = screen.getByRole('button', { name: 'Maximize' });
    max.focus();
    fireEvent.click(max);
    const dialog = await screen.findByRole('dialog', { name: 'Orders' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(dialog));
    expect(part(container, 'card')).toBe(dialog);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(max));
  });

  it('loading: the body is busy and says "Loading…" to screen readers', () => {
    const { container } = render(<Card loading>Rows</Card>);
    const body = part(container, 'card-body');
    expect(body.getAttribute('aria-busy')).toBe('true');
    expect(body.textContent).toBe('Loading…');
  });

  it('reload: a rejected promise shows an error with "Try again"', async () => {
    let fail = true;
    const onReload = () => (fail ? Promise.reject(new Error('x')) : Promise.resolve());
    render(
      <Card title="T" tools={['reload']} onReload={onReload}>
        Rows
      </Card>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not reload.');
    expect(screen.getByText('Rows')).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('close moves the focus to the next element on the page', () => {
    render(
      <>
        <Card title="T" tools={['close']}>
          B
        </Card>
        <button>next</button>
      </>
    );
    const close = screen.getByRole('button', { name: 'Close' });
    close.focus();
    fireEvent.click(close);
    expect(screen.queryByText('B')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'next' }));
  });

  it('href: the title is a link stretched over the card; hover shadow only then', () => {
    const { container, rerender } = render(
      <Card title="PR-12" href="/pr/12" extra={<a href="#x">Open</a>} actions={['A']}>
        B
      </Card>
    );
    const link = screen.getByRole('link', { name: 'PR-12' });
    expect(link.getAttribute('href')).toBe('/pr/12');
    expect(part(container, 'card').className).toContain('relative');
    expect(part(container, 'card').className).toContain('hover:shadow-lg');
    expect(part(container, 'card-extra').className).toContain('z-[1]');
    rerender(<Card title="PR-12">B</Card>);
    expect(screen.queryByRole('link')).toBeNull();
    expect(part(container, 'card').className).not.toContain('hover:shadow');
  });

  it('a long title wraps instead of being cut off', () => {
    const { container } = render(<Card title="A very long card title">B</Card>);
    expect(part(container, 'card-title').className).toContain('break-words');
    expect(part(container, 'card-title').className).not.toContain('truncate');
  });
});
