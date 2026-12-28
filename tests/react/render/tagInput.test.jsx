// TagInput: announcements, two-step Backspace, undo, the full-list hint, grouped rejection messages,
// list semantics, focus after removing and unique ids.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Form from '@/components/Form/Form.tsx';
import TagInput from '@/components/TagInput/TagInput.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const live = (container) => container.querySelector('[aria-live="polite"]');
const liveText = (container) => live(container).textContent.replace(/\u00a0/g, '').trim();

function Controlled({ initial = [], ...props }) {
  const [tags, setTags] = useState(initial);
  return <TagInput aria-label="Email" value={tags} onChange={setTags} {...props} />;
}

describe('TagInput announcements', () => {
  it('announces an added tag with the count, politely and without moving focus', () => {
    const { container } = render(<Controlled initial={['a@x.id', 'b@x.id']} maxCount={6} />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    input.focus();
    fireEvent.change(input, { target: { value: 'c@x.id' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(liveText(container)).toBe('Tag c@x.id added, 3 of 6');
    expect(document.activeElement).toBe(input);
  });

  it('uses the Indonesian texts from the locale', () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <Controlled initial={['a@x.id', 'b@x.id']} maxCount={6} />
      </ConfigProvider>
    );
    const input = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.change(input, { target: { value: 'c@x.id' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(liveText(container)).toBe('Tag c@x.id ditambahkan, 3 dari 6');
    fireEvent.click(screen.getByRole('button', { name: 'Hapus tag a@x.id' }));
    expect(liveText(container)).toBe('Tag a@x.id dihapus');
  });

  it('announces a removal by × and by Backspace', () => {
    const { container } = render(<Controlled initial={['a', 'b', 'c']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag b' }));
    expect(liveText(container)).toBe('Tag b removed');
    const input = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(liveText(container)).toBe('Tag c removed');
  });
});

describe('TagInput Backspace and undo', () => {
  it('the first Backspace marks the last chip, the second removes it', () => {
    const onChange = vi.fn();
    const { container } = render(<TagInput aria-label="Tags" defaultValue={['a', 'b']} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
    expect(liveText(container)).toBe('Press Backspace again to remove tag b');
    const items = screen.getAllByRole('listitem');
    expect(items[1]).toHaveAttribute('data-highlighted', 'true');
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).toHaveBeenLastCalledWith(['a']);
  });

  it('another key between the two presses cancels the mark', () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="Tags" defaultValue={['a', 'b']} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('Ctrl+Z puts the removed tag back at its place and calls onChange', () => {
    const onChange = vi.fn();
    const { container } = render(<TagInput aria-label="Tags" defaultValue={['a', 'b', 'c']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag b' }));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'c']);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b', 'c']);
    expect(liveText(container)).toBe('Tag b restored');
  });

  it('the Undo button does the same; typing hides it', () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="Tags" defaultValue={['a', 'b']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag a' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Tags' }), { target: { value: 'x' } });
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('Ctrl+Z with typed text is left to the browser', () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="Tags" defaultValue={['a', 'b']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag a' }));
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.change(input, { target: { value: 'x' } });
    onChange.mockClear();
    fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('TagInput limit', () => {
  it('when full, focus shows the hint linked through aria-describedby; it goes after a removal', () => {
    render(<Controlled initial={['1', '2', '3', '4', '5', '6']} maxCount={6} />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.focus(input);
    const hint = screen.getByText('At most 6 items. Remove a tag to add another.');
    expect(hint).not.toHaveClass('sr-only');
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
    expect(input).toHaveAttribute('readonly');
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag 6' }));
    expect(screen.queryByText('At most 6 items. Remove a tag to add another.')).toBeNull();
    expect(input).not.toHaveAttribute('readonly');
  });

  it('showCount shows "n/max" and names it for screen readers', () => {
    render(<TagInput aria-label="Tags" defaultValue={['a', 'b', 'c']} maxCount={6} showCount />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    expect(screen.getByText('3/6')).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription('3 of 6 items');
  });

  it('a paste over the limit keeps the rest in the field and says how many were not added', () => {
    const onChange = vi.fn();
    const { container } = render(<TagInput aria-label="Tags" defaultValue={['a']} maxCount={2} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.paste(input, { clipboardData: { getData: () => 'b, c, d, a' } });
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(input).toHaveValue('c, d');
    const msg = container.querySelector('[data-slot="tag-input-error"]');
    expect(msg).toHaveTextContent('"a" is already in the list. 2 entries not added: at most 2 items');
    expect(msg).not.toHaveAttribute('role'); // not urgent: read through the polite region
    expect(liveText(container)).toContain('2 entries not added');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('an invalid entry stays, is an alert and marks the input invalid', () => {
    render(<TagInput aria-label="Tags" validate={(t) => t.includes('@')} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.change(input, { target: { value: 'salah' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('alert')).toHaveTextContent('"salah" is not valid; check how it is written');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveValue('salah');
  });

  it('a duplicate marks the chip it repeats for a moment', async () => {
    render(<TagInput aria-label="Tags" defaultValue={['Kursi', 'Meja']} />);
    const input = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.change(input, { target: { value: 'kursi' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('data-highlighted', 'true');
    await waitFor(() => expect(screen.getAllByRole('listitem')[0]).not.toHaveAttribute('data-highlighted'), { timeout: 3000 });
  });
});

describe('TagInput structure and focus', () => {
  it('chips form a named list', () => {
    render(<TagInput aria-label="Email" defaultValue={['a', 'b']} />);
    const list = screen.getByRole('list', { name: 'Tags: Email' });
    expect(list.querySelectorAll('[role="listitem"]')).toHaveLength(2);
  });

  it('removing by × focuses the next ×, or the input after the last chip', async () => {
    render(<TagInput aria-label="Tags" defaultValue={['a', 'b', 'c']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag b' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove tag c' })));
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag c' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Tags' })));
  });

  it('two fields without id get different message ids', () => {
    render(
      <>
        <TagInput aria-label="A" validate={() => false} />
        <TagInput aria-label="B" validate={() => false} />
      </>
    );
    for (const name of ['A', 'B']) {
      const input = screen.getByRole('textbox', { name });
      fireEvent.change(input, { target: { value: 'x' } });
      fireEvent.keyDown(input, { key: 'Enter' });
    }
    const [a, b] = ['A', 'B'].map((name) => screen.getByRole('textbox', { name }).getAttribute('aria-describedby'));
    expect(a).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it('takes aria-describedby / aria-required from Form.Item', () => {
    render(
      <Form>
        <Form.Item name="tags" label="Kata kunci" extra="Pisahkan dengan koma" rules={[{ required: true }]}>
          <TagInput />
        </Form.Item>
      </Form>
    );
    const input = screen.getByRole('textbox', { name: 'Kata kunci' });
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAccessibleDescription(/Pisahkan dengan koma/);
  });

  it('unmounting while a duplicate is marked leaves no timer behind', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<TagInput aria-label="Tags" defaultValue={['a']} />);
      const input = screen.getByRole('textbox', { name: 'Tags' });
      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      unmount();
      act(() => vi.runAllTimers());
    } finally {
      vi.useRealTimers();
    }
  });
});
