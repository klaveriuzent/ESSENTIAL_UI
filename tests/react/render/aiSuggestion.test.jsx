// AISuggestion: keyboard (Tab only after typing, Alt+Enter), Undo after accept, AI marking, names, status and reveal.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import AISuggestion from '@/components/AISuggestion/AISuggestion.tsx';

function Field({ onAccept, onUndo }) {
  const [v, setV] = useState('');
  return (
    <>
      <input id="vendor" aria-label="Vendor" value={v} onChange={(e) => setV(e.target.value)} />
      <AISuggestion
        for="vendor"
        value="PT Alfa Komputer"
        onAccept={(x) => {
          onAccept?.(x);
          setV(x);
        }}
        onUndo={(x, prev) => {
          onUndo?.(x, prev);
          setV(prev);
        }}
      />
      <button type="button">Berikutnya</button>
    </>
  );
}

describe('AISuggestion keyboard', () => {
  it('Tab in an empty bound field moves on and does not accept', async () => {
    const onAccept = vi.fn();
    render(<Field onAccept={onAccept} />);
    const input = screen.getByRole('textbox', { name: 'Vendor' });
    input.focus();
    await userEvent.tab();
    expect(onAccept).not.toHaveBeenCalled();
    expect(input).toHaveValue('');
    expect(document.activeElement).not.toBe(input);
  });

  it('Tab accepts once the start is typed; Undo restores the previous text and focus stays in the field', async () => {
    const onAccept = vi.fn();
    const onUndo = vi.fn();
    render(<Field onAccept={onAccept} onUndo={onUndo} />);
    const input = screen.getByRole('textbox', { name: 'Vendor' });
    await userEvent.type(input, 'pt al');
    await userEvent.tab();
    expect(onAccept).toHaveBeenCalledWith('PT Alfa Komputer');
    expect(input).toHaveValue('PT Alfa Komputer');
    expect(document.activeElement).toBe(input);
    expect(screen.getByText('Accepted:')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Undo: PT Alfa Komputer' }));
    expect(onUndo).toHaveBeenCalledWith('PT Alfa Komputer', 'pt al');
    expect(input).toHaveValue('pt al');
    await waitFor(() => expect(document.activeElement).toBe(input));
  });

  it('Alt+Enter accepts in an empty field; the hint is linked to the field', async () => {
    const onAccept = vi.fn();
    render(<Field onAccept={onAccept} />);
    const input = screen.getByRole('textbox', { name: 'Vendor' });
    const hint = screen.getByText('Alt+Enter to accept');
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
    input.focus();
    await userEvent.keyboard('{Alt>}{Enter}{/Alt}');
    expect(onAccept).toHaveBeenCalledWith('PT Alfa Komputer');
    expect(input.getAttribute('aria-describedby')).toBeNull();
  });
});

describe('AISuggestion display', () => {
  it('marks the suggestion as AI, names the buttons with the value and puts confidence in words', () => {
    const { container } = render(<AISuggestion value="Perangkat IT" confidence={0.92} reason="Cocok dengan nama barang." />);
    expect(screen.getByText('AI suggestion:')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Accept: Perangkat IT' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dismiss: Perangkat IT' })).toBeTruthy();
    expect(screen.getByText('High confidence (92%)')).toBeTruthy();
    expect(container.querySelector('[data-slot="ai-suggestion-reason"]').textContent).toBe('Cocok dengan nama barang.');
  });

  it('callout with an own title still shows the AI badge', () => {
    const { container } = render(<AISuggestion variant="callout" title="Koreksi qty" value={12} />);
    expect(container.querySelector('[data-slot="ai-suggestion-badge"]').textContent).toBe('AI suggestion');
  });

  it('after a button accept shows "Accepted" and moves focus to Undo, not the page', async () => {
    const onAccept = vi.fn();
    render(<AISuggestion value="APD" onAccept={onAccept} onUndo={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Accept: APD' }));
    const undo = screen.getByRole('button', { name: 'Undo: APD' });
    await waitFor(() => expect(document.activeElement).toBe(undo));
    await userEvent.click(undo);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Accept: APD' })));
  });

  it('announces through a live region that exists before its text', async () => {
    const { container } = render(<AISuggestion value="APD" />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    await waitFor(() => expect(live.textContent).toBe('AI suggestion: APD'));
  });

  it('shows loading, error with retry and empty in place', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<AISuggestion value="A" status="loading" />);
    expect(screen.getAllByText('Looking for an AI suggestion…').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Accept/ })).toBeNull();
    rerender(<AISuggestion value="A" status="error" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<AISuggestion value="A" status="empty" />);
    expect(screen.getAllByText('No suggestion. Choose it yourself.').length).toBeGreaterThan(0);
  });

  it('reveal="onRequest" hides the suggestion until asked', async () => {
    render(<AISuggestion value="APD" reveal="onRequest" />);
    expect(screen.queryByText('APD')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show AI suggestion' }));
    expect(screen.getByText('APD')).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Accept: APD' })));
  });
});

describe('AISuggestion.Group', () => {
  const items = [
    { key: 'cc', title: 'Cost center', value: 'CC-1' },
    { key: 'v', title: 'Vendor', value: 'CV Beta Mandiri' },
  ];

  it('Accept all is not the primary button and one Undo takes back every item', async () => {
    const onAccept = vi.fn();
    const onUndo = vi.fn();
    const { container } = render(<AISuggestion.Group items={items} onAccept={onAccept} onUndo={onUndo} />);
    const all = screen.getByRole('button', { name: /Accept all/ });
    expect(all.className).not.toContain('bg-primary ');
    await userEvent.click(all);
    expect(onAccept).toHaveBeenCalledTimes(2);
    expect(container.querySelectorAll('[data-slot="ai-suggestion-group-item"]')).toHaveLength(0);
    const undo = screen.getByRole('button', { name: 'Undo: 2 suggestions accepted' });
    await waitFor(() => expect(document.activeElement).toBe(undo));
    await userEvent.click(undo);
    expect(onUndo).toHaveBeenCalledWith(items);
    expect(container.querySelectorAll('[data-slot="ai-suggestion-group-item"]')).toHaveLength(2);
  });

  it('row buttons name their row and the live region counts what is left', async () => {
    const { container } = render(<AISuggestion.Group items={items} />);
    await userEvent.click(screen.getByRole('button', { name: 'Accept Cost center: CC-1' }));
    expect(container.querySelector('[aria-live="polite"]').textContent).toBe('Accepted: Cost center. 1 suggestion left');
    expect(screen.getByText('2 AI suggestions')).toBeTruthy();
  });
});
