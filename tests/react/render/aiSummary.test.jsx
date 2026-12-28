// AISummary: one status message per run (never the text), focus kept in the panel, Regenerate keeps the old
// summary, generatedAt / stale, empty result, disabled, feedback that can be changed, copy messages, source links.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AISummary from '@/components/AISummary/AISummary.tsx';

const status = (container) => container.querySelector('[role="status"]');
const part = (container, name) => container.querySelector(`[data-slot="ai-summary-${name}"]`);

/** A stream the test drives by hand: push(chunk), end(), fail(err). Honours the abort signal. */
function manualStream() {
  let wake = () => {};
  const queue = [];
  let ended = false;
  let error = null;
  const api = {
    push(c) {
      queue.push(c);
      wake();
    },
    end() {
      ended = true;
      wake();
    },
    fail(err) {
      error = err;
      wake();
    },
    gen: async function* (signal) {
      for (;;) {
        if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
        if (error) throw error;
        if (queue.length) {
          yield queue.shift();
          continue;
        }
        if (ended) return;
        await new Promise((r) => {
          wake = r;
          signal?.addEventListener('abort', r, { once: true });
        });
      }
    },
  };
  return api;
}

afterEach(() => vi.restoreAllMocks());

describe('AISummary announcements', () => {
  it('has one live region: "writing" once, then "done"; the body is not live', async () => {
    const s = manualStream();
    const { container } = render(<AISummary onGenerate={({ signal }) => s.gen(signal)} />);
    expect(container.querySelectorAll('[aria-live], [role="status"], [role="alert"]').length).toBe(1);
    expect(part(container, 'body').hasAttribute('aria-live')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    expect(status(container).textContent).toBe('Writing the summary…');
    await act(async () => s.push('Satu '));
    await act(async () => s.push('dua'));
    await waitFor(() => expect(part(container, 'body').textContent).toContain('Satu dua'));
    // chunks never reach the live region
    expect(status(container).textContent).toBe('Writing the summary…');
    await act(async () => s.end());
    await waitFor(() => expect(status(container).textContent).toBe('The summary is ready.'));
    expect(container.querySelectorAll('[aria-live], [role="status"], [role="alert"]').length).toBe(1);
  });

  it('announces a failure and keeps the text that came before it', async () => {
    const s = manualStream();
    const { container } = render(<AISummary onGenerate={({ signal }) => s.gen(signal)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await act(async () => s.push('Sebagian teks'));
    await act(async () => s.fail(new Error('503')));
    await waitFor(() => expect(part(container, 'error')).not.toBeNull());
    expect(status(container).textContent).toContain('could not be made');
    expect(part(container, 'body').textContent).toContain('Sebagian teks');
    expect(part(container, 'error').textContent).toContain('Try again in a moment');
  });
});

describe('AISummary focus', () => {
  it('moves focus to Stop after Summarize, to Regenerate after Stop, to Stop after Regenerate, and to Regenerate when done', async () => {
    let s = manualStream();
    const { container } = render(<AISummary onGenerate={({ signal }) => s.gen(signal)} />);
    const summarize = screen.getByRole('button', { name: 'Summarize' });
    summarize.focus();
    fireEvent.click(summarize);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stop' })));
    await act(async () => s.push('Teks pertama'));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Regenerate' })));
    expect(container.contains(document.activeElement)).toBe(true);

    s = manualStream();
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stop' })));
    await act(async () => s.push('Teks kedua'));
    await act(async () => s.end());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Regenerate' })));
  });

  it('keeps the thumbs in place with aria-pressed, lets the rating change and offers reasons', async () => {
    const onFeedback = vi.fn();
    const { container } = render(<AISummary defaultText="Isi" onFeedback={onFeedback} feedbackReasons={['Angka salah', 'Terlalu panjang']} />);
    const up = screen.getByRole('button', { name: 'Helpful' });
    up.focus();
    fireEvent.click(up);
    expect(document.activeElement).toBe(up);
    expect(up.getAttribute('aria-pressed')).toBe('true');
    expect(status(container).textContent).toBe('Thanks for the feedback.');
    expect(onFeedback).toHaveBeenLastCalledWith('up', 'Isi');
    fireEvent.click(up); // same rating again: nothing new
    expect(onFeedback).toHaveBeenCalledTimes(1);
    const down = screen.getByRole('button', { name: 'Not helpful' });
    fireEvent.click(down);
    expect(down.getAttribute('aria-pressed')).toBe('true');
    expect(up.getAttribute('aria-pressed')).toBe('false');
    expect(onFeedback).toHaveBeenLastCalledWith('down', 'Isi');
    const group = screen.getByRole('group', { name: 'What was wrong?' });
    fireEvent.click(screen.getByRole('button', { name: 'Angka salah' }));
    expect(onFeedback).toHaveBeenLastCalledWith('down', 'Isi', 'Angka salah');
    expect(group.querySelector('[aria-pressed="true"]').textContent).toBe('Angka salah');
  });
});

describe('AISummary Regenerate keeps the old summary', () => {
  it('a failed Regenerate shows the previous summary again, unchanged', async () => {
    const s = manualStream();
    const { container } = render(<AISummary defaultText="Versi lama" onGenerate={({ signal }) => s.gen(signal)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await act(async () => s.push('Versi baru sebagian'));
    await act(async () => s.fail(new Error('500')));
    await waitFor(() => expect(part(container, 'error')).not.toBeNull());
    expect(part(container, 'body').textContent).toContain('Versi lama');
    expect(part(container, 'body').textContent).not.toContain('Versi baru');
    expect(status(container).textContent).toContain('The previous summary is shown again.');
  });

  it('a stopped Regenerate shows the previous summary again', async () => {
    const s = manualStream();
    const { container } = render(<AISummary defaultText="Versi lama" onGenerate={({ signal }) => s.gen(signal)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await act(async () => s.push('Versi baru'));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(part(container, 'body').textContent).toContain('Versi lama'));
    expect(part(container, 'body').textContent).not.toContain('Versi baru');
    expect(part(container, 'stopped')).toBeNull();
  });

  it('after a new summary the previous one can still be opened', async () => {
    const onDone = vi.fn();
    const { container } = render(<AISummary defaultText="Versi lama" onGenerate={() => 'Versi baru'} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await waitFor(() => expect(part(container, 'body').textContent).toContain('Versi baru'));
    expect(onDone).toHaveBeenCalledWith('Versi baru');
    const toggle = screen.getByRole('button', { name: 'Show previous version' });
    fireEvent.click(toggle);
    expect(part(container, 'body').textContent).toContain('Versi lama');
    expect(part(container, 'previous').textContent).toBe('Previous version');
    fireEvent.click(screen.getByRole('button', { name: 'Show latest version' }));
    expect(part(container, 'body').textContent).toContain('Versi baru');
  });
});

describe('AISummary time and stale data', () => {
  it('shows "Generated <date, time>" from generatedAt, and the new time after Regenerate', async () => {
    const { container } = render(<AISummary defaultText="Isi" generatedAt={new Date(2020, 11, 22, 14, 5)} onGenerate={() => 'Baru'} />);
    const time = part(container, 'time');
    expect(time.textContent).toMatch(/^Generated /);
    expect(time.textContent).toContain('2020');
    fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await waitFor(() => expect(part(container, 'body').textContent).toContain('Baru'));
    expect(part(container, 'time').textContent).not.toContain('2020');
  });

  it('stale shows a note with Regenerate, announced politely, and hides it once a new summary is made', async () => {
    const { container } = render(<AISummary defaultText="Isi" stale onGenerate={() => 'Isi baru'} />);
    const note = part(container, 'stale');
    expect(note.textContent).toContain('The data changed after this summary was made.');
    await waitFor(() => expect(status(container).textContent).toBe('The data changed after this summary was made.'));
    fireEvent.click(note.querySelector('button'));
    await waitFor(() => expect(part(container, 'body').textContent).toContain('Isi baru'));
    expect(part(container, 'stale')).toBeNull();
    expect(part(container, 'time')).toBeNull(); // no generatedAt given: no stamp
  });
});

describe('AISummary empty, disabled, copy, sources, AI note', () => {
  it('an empty result says there is nothing to summarize instead of showing a blank "done"', async () => {
    const onDone = vi.fn();
    const { container } = render(<AISummary onGenerate={() => '   '} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await waitFor(() => expect(part(container, 'empty')).not.toBeNull());
    expect(part(container, 'empty').textContent).toContain('There is nothing to summarize yet.');
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Summarize/ })).toBeTruthy();
  });

  it('disabled shows the reason and never calls onGenerate, also with autoGenerate', () => {
    const onGenerate = vi.fn(() => 'x');
    const { container } = render(<AISummary onGenerate={onGenerate} autoGenerate disabled disabledReason="Dokumen masih kosong" />);
    expect(container.textContent).toContain('Dokumen masih kosong');
    fireEvent.click(screen.getByRole('button', { name: /Summarize/ }));
    expect(onGenerate).not.toHaveBeenCalled();
  });

  it('announces a copy, and says so when copying fails', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { container } = render(<AISummary defaultText="**Isi**" />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));
    expect(status(container).textContent).toContain('Could not copy');
    expect(part(container, 'body').textContent).toContain('Could not copy');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })));
    expect(writeText).toHaveBeenLastCalledWith('Isi');
    expect(status(container).textContent).toBe('Copied');
  });

  it('a source link says it opens a new tab', () => {
    render(<AISummary defaultText="Isi" sources={[{ title: 'PO-1', href: '#po' }]} />);
    expect(screen.getByRole('link').textContent).toContain('(opens in a new tab)');
  });

  it('the AI note shows while the text streams, and stays with the badge when disclaimer is false', async () => {
    const s = manualStream();
    const { container, unmount } = render(<AISummary onGenerate={({ signal }) => s.gen(signal)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await act(async () => s.push('Teks'));
    await waitFor(() => expect(part(container, 'disclaimer')).not.toBeNull());
    unmount();
    const r = render(<AISummary defaultText="Isi" disclaimer={false} />);
    expect(part(r.container, 'disclaimer')).toBeNull();
    expect(part(r.container, 'badge').textContent).toContain('may contain mistakes');
  });

  it('does not update after unmount while a run is in flight', async () => {
    const s = manualStream();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<AISummary autoGenerate onGenerate={({ signal }) => s.gen(signal)} />);
    unmount();
    await act(async () => s.push('late'));
    expect(error).not.toHaveBeenCalled();
  });
});
