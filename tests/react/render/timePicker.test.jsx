import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TimePicker from '@/components/TimePicker/TimePicker.tsx';
import Form from '@/components/Form/Form.tsx';

describe('TimePicker', () => {
  it('opens with arrow keys, moves through columns, and commits with Enter', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker aria-label="Jam mulai" defaultValue="08:30" minuteStep={15} onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Jam mulai' });
    input.focus();
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(input.getAttribute('aria-activedescendant'))).toHaveTextContent('08');
    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowDown}');
    expect(document.getElementById(input.getAttribute('aria-activedescendant'))).toHaveTextContent('45');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('09:45', '09:45');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('typed text is snapped to the step; a time past max stays with a message', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker aria-label="Jam" minuteStep={30} max="17:00" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    await user.type(input, '1012{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('10:00', '10:00');
    await user.clear(input);
    await user.type(input, '18.00');
    await user.tab();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('18.00');
    expect(screen.getByRole('alert')).toHaveTextContent('Latest time: 17:00.');
  });

  it('Escape cancels and min disables earlier options', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker aria-label="Jam" defaultValue="09:30" min="09:00" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(within(screen.getByRole('listbox', { name: 'Hour' })).getByRole('option', { name: '08' })).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{ArrowDown}{Escape}');
    expect(input).toHaveValue('09:30');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('works in Form.Item: the label names it and rules run', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(
      <Form onFinish={onFinish}>
        <Form.Item name="start" label="Jam masuk" rules={[{ required: true, message: 'Pilih jam masuk' }]}>
          <TimePicker />
        </Form.Item>
        <button type="submit">Simpan</button>
      </Form>
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    // the message shows under the field (and in the form's error summary) and describes the field
    const input = screen.getByRole('combobox', { name: 'Jam masuk' });
    await waitFor(() => expect(input).toHaveAccessibleDescription('Pilih jam masuk'));
    await user.type(input, '07:15{Enter}');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ start: '07:15' }));
  });
});

describe('TimePicker.RangePicker', () => {
  it('end offers only times after the start, and a later start clears the end', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker.RangePicker aria-label="Jam rapat" defaultValue={['09:00', '10:00']} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Jam rapat' })).toBeInTheDocument();
    const [start, end] = screen.getAllByRole('combobox');
    await user.click(end);
    expect(within(screen.getByRole('listbox', { name: 'Hour' })).getByRole('option', { name: '08' })).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Escape}');
    await user.clear(start);
    await user.type(start, '11:00{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['11:00', null], ['11:00', '']);
  });
});
