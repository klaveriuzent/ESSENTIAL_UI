// ColorPicker: keyboard reach of the panel, the trigger's name and state, the hex hint, names of presets,
// Restore after Clear.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ColorPicker from '@/components/ColorPicker/ColorPicker.tsx';
import Form from '@/components/Form/Form.tsx';

const dialog = () => screen.getByRole('dialog');
const area = () => within(dialog()).getByRole('slider', { name: 'Saturation and brightness' });

describe('ColorPicker trigger', () => {
  it('names the trigger with the value and a plain color name, and says whether it is open', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#0d6efd" />);
    const trigger = screen.getByRole('button', { name: 'Choose color: #0D6EFD, blue' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-controls');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog().id);
    expect(dialog()).toHaveAccessibleName('Choose color');
  });

  it('says "No color" without a value, and keeps the shown text in the name', () => {
    render(
      <>
        <ColorPicker />
        <ColorPicker defaultValue="#ff000080" format="rgb" showText aria-label="Label" />
      </>
    );
    expect(screen.getByRole('button', { name: 'Choose color: No color' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Label: #FF0000, red, Opacity 50% rgba(255, 0, 0, 0.5)' })).toBeInTheDocument();
  });

  it('inside a Form.Item, the label names it, followed by the value', () => {
    render(
      <Form initialValues={{ color: '#198754' }}>
        <Form.Item label="Warna label" name="color" help="Dipakai di badge">
          <ColorPicker />
        </Form.Item>
      </Form>
    );
    const trigger = screen.getByRole('button', { name: 'Warna label #198754, green' });
    expect(trigger).toHaveAccessibleDescription(expect.stringContaining('Dipakai di badge'));
  });
});

describe('ColorPicker panel focus', () => {
  it('moves focus into the panel when it opens and back to the trigger on Escape', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#0d6efd" allowClear presets={[{ label: 'Tema', colors: ['#198754'] }]} />);
    const trigger = screen.getByRole('button');
    trigger.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(area()).toHaveFocus());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('a preset closes the panel, focus goes back to the trigger', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#0d6efd" onChange={onChange} presets={[{ label: 'Tema', colors: ['#198754'] }]} />);
    const trigger = screen.getByRole('button');
    await user.click(trigger);
    await user.click(within(dialog()).getByRole('button', { name: 'green #198754' }));
    expect(onChange).toHaveBeenLastCalledWith('#198754', '#198754');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('Shift+Tab from the first control closes the panel and returns to the trigger', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#0d6efd" />);
    const trigger = screen.getByRole('button');
    await user.click(trigger);
    await waitFor(() => expect(area()).toHaveFocus());
    fireEvent.keyDown(area(), { key: 'Tab', shiftKey: true });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('the area takes Home / End / PageUp / PageDown', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="hsb(200, 50%, 50%)" format="hsb" />);
    await user.click(screen.getByRole('button'));
    const thumb = area();
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(thumb).toHaveAttribute('aria-valuenow', '100');
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(thumb).toHaveAttribute('aria-valuenow', '0');
    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(thumb).toHaveAttribute('aria-valuetext', 'Saturation 0%, Brightness 60%');
    fireEvent.keyDown(thumb, { key: 'PageDown' });
    expect(thumb).toHaveAttribute('aria-valuetext', 'Saturation 0%, Brightness 50%');
  });
});

describe('ColorPicker panel texts', () => {
  it('names the hue, the format group and the channel fields', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#0d6efd" format="rgb" />);
    await user.click(screen.getByRole('button'));
    expect(within(dialog()).getByRole('slider', { name: 'Hue' })).toHaveAttribute('aria-valuetext', '216°, blue');
    expect(within(dialog()).getByRole('radiogroup', { name: 'Format' })).toBeInTheDocument();
    for (const name of ['Red', 'Green', 'Blue']) expect(within(dialog()).getByRole('spinbutton', { name })).toBeInTheDocument();
  });

  it('keeps a wrong hex with a hint; Escape takes it back without closing the panel', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#0d6efd" onChange={onChange} />);
    await user.click(screen.getByRole('button'));
    const hex = within(dialog()).getByRole('textbox', { name: 'HEX' });
    await user.clear(hex);
    await user.type(hex, '12g');
    expect(hex).toHaveValue('12g');
    expect(hex).toHaveAttribute('aria-invalid', 'true');
    expect(hex).toHaveAccessibleDescription(expect.stringContaining('3, 4, 6 or 8 digits'));
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(hex).toHaveValue('0d6efd');
    expect(hex).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Escape after a valid code goes back to the color from before the typing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#0d6efd" disabledAlpha onChange={onChange} />);
    await user.click(screen.getByRole('button'));
    const hex = within(dialog()).getByRole('textbox', { name: 'HEX' });
    await user.clear(hex);
    await user.type(hex, 'abc');
    expect(onChange).toHaveBeenLastCalledWith('#aabbcc', '#aabbcc');
    await user.keyboard('{Escape}');
    expect(hex).toHaveValue('0d6efd');
    expect(onChange).toHaveBeenLastCalledWith('#0d6efd', '#0d6efd');
  });

  it('a short code stays with the hint after blur', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#0d6efd" />);
    await user.click(screen.getByRole('button'));
    const hex = within(dialog()).getByRole('textbox', { name: 'HEX' });
    await user.clear(hex);
    await user.type(hex, '12');
    expect(hex).not.toHaveAttribute('aria-invalid');
    fireEvent.blur(hex);
    expect(hex).toHaveValue('12');
    expect(hex).toHaveAttribute('aria-invalid', 'true');
  });

  it('names presets by their label or a plain color name, and marks the chosen one with a check', async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#198754" presets={[{ label: 'Tema', colors: [{ color: '#0d6efd', label: 'Biru utama' }, '#198754'] }]} />);
    await user.click(screen.getByRole('button'));
    const own = within(dialog()).getByRole('button', { name: 'Biru utama #0D6EFD' });
    const chosen = within(dialog()).getByRole('button', { name: 'green #198754' });
    expect(own).toHaveAttribute('aria-pressed', 'false');
    expect(chosen).toHaveAttribute('aria-pressed', 'true');
    expect(chosen.querySelector('svg')).not.toBeNull();
    expect(own.querySelector('svg')).toBeNull();
  });

  it('Clear can be taken back with Restore while the panel is open', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#0d6efd" allowClear onChange={onChange} />);
    await user.click(screen.getByRole('button'));
    await user.click(within(dialog()).getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenLastCalledWith(null, null);
    await user.click(within(dialog()).getByRole('button', { name: 'Restore' }));
    expect(onChange).toHaveBeenLastCalledWith('#0d6efd', '#0d6efd');
    expect(within(dialog()).getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('fields in the panel do not take the Form.Item id or status', async () => {
    const user = userEvent.setup();
    render(
      <Form initialValues={{ color: '#0d6efd' }}>
        <Form.Item label="Warna" name="color" validateStatus="error">
          <ColorPicker />
        </Form.Item>
      </Form>
    );
    const trigger = screen.getByRole('button', { name: /^Warna/ });
    await user.click(trigger);
    const hex = within(dialog()).getByRole('textbox', { name: 'HEX' });
    expect(hex.id).not.toBe(trigger.id);
    expect(hex).not.toHaveAttribute('aria-invalid');
  });
});
