// Avatar, Badge, Tag and SlaBadge for screen readers and keyboards: names, words instead of bare numbers,
// focus after a tag is closed, the "+N" button of Avatar.Group, the near-deadline state of SlaBadge.
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Avatar from '@/components/Avatar/Avatar.tsx';
import Badge from '@/components/Badge/Badge.tsx';
import Tag from '@/components/Tag/Tag.tsx';
import SlaBadge from '@/components/SlaBadge/SlaBadge.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Badge', () => {
  it('the count is read as words that describe the wrapped button, the bare number is hidden', () => {
    const { container } = render(
      <Badge count={5}>
        <button type="button">Notifikasi</button>
      </Badge>
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAccessibleName('Notifikasi');
    expect(button).toHaveAccessibleDescription('5 new');
    expect(part(container, 'badge-count').getAttribute('aria-hidden')).toBe('true');
  });

  it('label replaces the words, keeps an own aria-describedby, and the locale gives Indonesian', () => {
    render(
      <ConfigProvider locale={idID}>
        <Badge count={5} label="5 belum dibaca">
          <button type="button" aria-describedby="hint">
            Notifikasi
          </button>
        </Badge>
        <span id="hint">Pesan masuk</span>
        <Badge count={120} />
      </ConfigProvider>
    );
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Pesan masuk 5 belum dibaca');
    expect(screen.getByText('lebih dari 99 baru')).toBeTruthy();
  });

  it('a dot has words too', () => {
    const { container } = render(
      <Badge dot>
        <a href="#x">Persetujuan</a>
      </Badge>
    );
    expect(screen.getByRole('link')).toHaveAccessibleDescription('New items');
    expect(part(container, 'badge-dot').getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Tag', () => {
  it('the close button says what it removes', () => {
    render(
      <>
        <Tag closable>Urgent</Tag>
        <ConfigProvider locale={idID}>
          <Tag closable>Gudang</Tag>
        </ConfigProvider>
      </>
    );
    expect(screen.getByRole('button', { name: 'Remove Urgent' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hapus Gudang' })).toBeTruthy();
  });

  function List({ initial }) {
    const [tags, setTags] = useState(initial);
    return (
      <div data-testid="box">
        {tags.map((t) => (
          <Tag key={t} closable onClose={() => setTags((all) => all.filter((x) => x !== t))}>
            {t}
          </Tag>
        ))}
      </div>
    );
  }

  it('after closing, focus goes to the next tag, then the previous one, then the box; never to body', async () => {
    render(<List initial={['A', 'B', 'C']} />);
    const b = screen.getByRole('button', { name: 'Remove B' });
    b.focus();
    fireEvent.click(b);
    await waitFor(() => expect(screen.queryByText('B')).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove C' }));
    fireEvent.click(document.activeElement);
    await waitFor(() => expect(screen.queryByText('C')).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove A' }));
    fireEvent.click(document.activeElement);
    await waitFor(() => expect(screen.queryByText('A')).toBeNull());
    expect(document.activeElement).toBe(screen.getByTestId('box'));
    expect(screen.getByTestId('box').getAttribute('tabindex')).toBe('-1');
  });

  it('preventDefault keeps the tag and the focus', () => {
    render(
      <Tag closable onClose={(e) => e.preventDefault()}>
        Tetap
      </Tag>
    );
    const button = screen.getByRole('button');
    button.focus();
    fireEvent.click(button);
    expect(screen.getByText('Tetap')).toBeTruthy();
    expect(document.activeElement).toBe(button);
  });
});

describe('Avatar', () => {
  it('name is read instead of the initials; a failed image falls back to its alt as the name', () => {
    const { container } = render(
      <>
        <Avatar name="Rina Wati" />
        <Avatar src="broken.png" alt="Budi Santoso">
          BS
        </Avatar>
      </>
    );
    expect(screen.getByRole('img', { name: 'Rina Wati' })).toBeTruthy();
    expect(part(container, 'avatar-text').textContent).toBe('RW');
    expect(part(container, 'avatar-text').getAttribute('aria-hidden')).toBe('true');
    fireEvent.error(container.querySelector('img'));
    expect(screen.getByRole('img', { name: 'Budi Santoso' })).toBeTruthy();
  });

  it('"+N" is a named button: Enter opens the list, Escape closes it and focus stays on the button', async () => {
    render(
      <Avatar.Group max={{ count: 1 }}>
        <Avatar name="Admin Demo" />
        <Avatar name="Budi Santoso" />
        <Avatar name="Sari Dewi" />
      </Avatar.Group>
    );
    const more = screen.getByRole('button', { name: '2 more people' });
    more.focus();
    fireEvent.focus(more);
    expect(more.getAttribute('aria-expanded')).toBe('false'); // focus alone does not open it
    fireEvent.click(more); // Enter / Space on a button
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByRole('img', { name: 'Sari Dewi' })).toBeTruthy();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await waitFor(() => expect(more.getAttribute('aria-expanded')).toBe('false'));
    expect(document.activeElement).toBe(more);
  });
});

describe('SlaBadge', () => {
  it('near the deadline: an hourglass and "almost due" words, not only a color', () => {
    const { container } = render(
      <>
        <SlaBadge deadline={Date.now() + 30 * 6e4 + 5000} data-testid="near" />
        <SlaBadge deadline={Date.now() + 5 * 864e5} data-testid="ok" />
      </>
    );
    const near = screen.getByTestId('near');
    const ok = screen.getByTestId('ok');
    expect(part(near, 'sla-badge-label').textContent).toBe('Almost due, 30m left');
    expect(part(ok, 'sla-badge-label').textContent).toMatch(/ left$/);
    // another icon shape, so the two differ without color
    expect(part(near, 'sla-badge-icon').innerHTML).not.toBe(part(ok, 'sla-badge-icon').innerHTML);
    expect(container.querySelectorAll('[aria-live]')).toHaveLength(0);
  });

  it('screen readers hear full unit words and the deadline', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <SlaBadge deadline={Date.now() + 2 * 864e5 + 5 * 36e5 + 30e3} />
      </ConfigProvider>
    );
    expect(part(container, 'sla-badge-label').textContent).toBe('sisa 2hr 5j');
    expect(part(container, 'sla-badge-label').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.sr-only').textContent).toMatch(/^sisa 2 hari 5 jam\. Batas waktu: /);
  });
});
