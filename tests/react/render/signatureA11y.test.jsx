// Signature: typing the name instead of drawing, "Undo clear", names from Form.Item, announcements, target sizes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Signature from '@/components/Signature/Signature.tsx';
import Form from '@/components/Form/Form.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const restore = [];
let texts;

beforeEach(() => {
  texts = [];
  const RealRO = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class {
    constructor(cb) {
      this.cb = cb;
    }
    observe() {
      this.cb([{ contentRect: { width: 300 } }]);
    }
    disconnect() {}
  };
  const ctx = {
    setTransform() {},
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    stroke() {},
    drawImage() {},
    measureText: (t) => ({ width: t.length * 10 }),
    fillText: (t) => texts.push(t),
  };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
  let n = 0;
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => `data:image/png;base64,${++n}`);
  restore.push(() => {
    globalThis.ResizeObserver = RealRO;
    getContext.mockRestore();
    toDataURL.mockRestore();
  });
});
afterEach(() => {
  while (restore.length) restore.pop()();
});

const part = (c, p) => c.querySelector(`[data-slot="${p}"]`);
const draw = (canvas) => {
  fireEvent.pointerDown(canvas, { button: 0, clientX: 5, clientY: 5, pointerId: 1 });
  fireEvent.pointerMove(canvas, { clientX: 25, clientY: 15, pointerId: 1 });
  fireEvent.pointerUp(canvas, { pointerId: 1 });
};

describe('Signature typing mode', () => {
  it('a keyboard user can type the name: onChange gets a PNG data URL, empty text gives null', () => {
    const onChange = vi.fn();
    const { container } = render(<Signature onChange={onChange} />);
    const typeBtn = screen.getByRole('button', { name: 'Type' });
    expect(typeBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(typeBtn);
    const input = screen.getByRole('textbox', { name: 'Type your name' });
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'Budi Santoso' } });
    expect(onChange).toHaveBeenLastCalledWith(expect.stringMatching(/^data:image\/png/));
    expect(texts).toContain('Budi Santoso');
    expect(part(container, 'signature-input')).toBe(input);
    fireEvent.change(input, { target: { value: '   ' } });
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('a required Form.Item is filled from the keyboard alone', async () => {
    const onFinish = vi.fn();
    render(
      <Form onFinish={onFinish}>
        <Form.Item label="Approver signature" name="signature" rules={[{ required: true, message: 'Please sign' }]}>
          <Signature />
        </Form.Item>
        <button type="submit">Approve</button>
      </Form>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Type your name' }), { target: { value: 'Budi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalled());
    expect(onFinish.mock.calls[0][0].signature).toMatch(/^data:image\/png/);
  });

  it('allowType={false}, readOnly and disabled show no switch', () => {
    const { rerender } = render(<Signature allowType={false} />);
    expect(screen.queryByRole('button', { name: 'Type' })).toBeNull();
    rerender(<Signature readOnly />);
    expect(screen.queryByRole('button', { name: 'Type' })).toBeNull();
    rerender(<Signature disabled />);
    expect(screen.queryByRole('button', { name: 'Type' })).toBeNull();
  });

  it('switching back to Draw shows the typed signature as the image', () => {
    const onChange = vi.fn();
    const { container } = render(<Signature onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Budi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Draw' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(part(container, 'signature-canvas').getAttribute('aria-label')).toBe('Signature pad: signed');
  });
});

describe('Signature undo clear', () => {
  it('Clear can be undone until signing starts again; it brings every stroke back', () => {
    const onChange = vi.fn();
    const { container } = render(<Signature onChange={onChange} />);
    const canvas = part(container, 'signature-canvas');
    draw(canvas);
    draw(canvas);
    const signed = onChange.mock.lastCall[0];
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    const undoClear = screen.getByRole('button', { name: 'Undo clear' });
    expect(document.activeElement).toBe(undoClear);
    fireEvent.click(undoClear);
    expect(onChange).toHaveBeenLastCalledWith(signed);
    // both strokes are back: undo takes them back one by one
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    draw(canvas);
    expect(screen.queryByRole('button', { name: 'Undo clear' })).toBeNull();
  });

  it('restores a signature from outside and a typed name', () => {
    const saved = 'data:image/png;base64,c2F2ZWQ=';
    const onChange = vi.fn();
    render(<Signature defaultValue={saved} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo clear' }));
    expect(onChange).toHaveBeenLastCalledWith(saved);

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Budi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox').value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Undo clear' }));
    expect(screen.getByRole('textbox').value).toBe('Budi');
  });

  it('a new value from outside drops the Undo clear', () => {
    const { rerender } = render(<Signature value="data:image/png;base64,YQ==" />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: 'Undo clear' })).toBeTruthy();
    rerender(<Signature value="data:image/png;base64,Yg==" />);
    expect(screen.queryByRole('button', { name: 'Undo clear' })).toBeNull();
  });
});

describe('Signature names and states', () => {
  it('is named by the Form.Item label; the built-in name only without a label', () => {
    const { container, unmount } = render(
      <Form>
        <Form.Item label="Approver signature" name="sig">
          <Signature />
        </Form.Item>
      </Form>
    );
    const group = part(container, 'signature');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBeNull();
    const labelEl = document.getElementById(group.getAttribute('aria-labelledby'));
    expect(labelEl.textContent).toContain('Approver signature');
    expect(screen.getByRole('group', { name: /Approver signature/ })).toBe(group);
    unmount();
    render(<Signature />);
    expect(screen.getByRole('group', { name: 'Signature pad' })).toBeTruthy();
  });

  it('aria-invalid is not on role="img"; the canvas says empty / signed, alt describes a signed pad', () => {
    const { container, rerender } = render(<Signature status="error" />);
    const canvas = part(container, 'signature-canvas');
    expect(canvas.hasAttribute('aria-invalid')).toBe(false);
    expect(canvas.getAttribute('aria-label')).toBe('Signature pad: empty');
    rerender(<Signature status="error" value="data:image/png;base64,YQ==" readOnly alt="Signature of Budi Santoso" />);
    expect(canvas.getAttribute('aria-label')).toBe('Signature of Budi Santoso');
  });

  it('announces empty <-> signed, clear and restore politely', () => {
    const { container } = render(<Signature />);
    const status = screen.getByRole('status');
    draw(part(container, 'signature-canvas'));
    expect(status.textContent).toBe('Signature added');
    draw(part(container, 'signature-canvas'));
    expect(status.textContent).toBe('Signature added');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(status.textContent).toBe('Signature cleared');
    fireEvent.click(screen.getByRole('button', { name: 'Undo clear' }));
    expect(status.textContent).toBe('Signature restored');
  });

  it('Undo and Clear carry words, 44 px targets, 16 px apart and a focus ring', () => {
    const { container } = render(<Signature />);
    draw(part(container, 'signature-canvas'));
    expect(part(container, 'signature-toolbar').className).toContain('gap-4');
    for (const p of ['signature-undo', 'signature-clear']) {
      const b = part(container, p);
      expect(b.className).toContain('min-h-11');
      expect(b.className).toContain('min-w-11');
      expect(b.className).toContain('focus-visible:ring-2');
      expect(b.textContent).toMatch(/Undo|Clear/);
    }
    expect(part(container, 'signature-placeholder')).toBeNull();
  });

  it('the placeholder uses a readable size and color', () => {
    const { container } = render(<Signature />);
    const ph = part(container, 'signature-placeholder');
    expect(ph.className).toContain('text-sm');
    expect(ph.className).toContain('text-gray-600');
  });

  it('Indonesian texts come from the locale', () => {
    render(
      <ConfigProvider locale={idID}>
        <Signature />
      </ConfigProvider>
    );
    expect(screen.getByRole('group', { name: 'Bidang tanda tangan' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ketik' })).toBeTruthy();
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Ketik' })));
    expect(screen.getByRole('textbox', { name: 'Ketik nama Anda' })).toBeTruthy();
  });
});
