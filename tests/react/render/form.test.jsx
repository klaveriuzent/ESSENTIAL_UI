import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Form from '@/components/Form/Form.tsx';
import Button from '@/components/Button/Button.tsx';
import Input from '@/components/Input/Input.tsx';
import Switch from '@/components/Switch/Switch.tsx';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';

/** Renders a form and hands the useForm() instance back to the test. */
function renderWithForm(children, props = {}) {
  let form;
  function Harness() {
    [form] = Form.useForm();
    return (
      <Form form={form} {...props}>
        {children}
        <button type="submit">Simpan</button>
        <button type="reset">Ulang</button>
      </Form>
    );
  }
  const utils = render(<Harness />);
  return { ...utils, form: () => form };
}

describe('Form.Item labels', () => {
  it('label htmlFor points at the control id "<form name>_<field>"', () => {
    render(
      <Form name="pr">
        <Form.Item name="title" label="Judul PR">
          <Input />
        </Form.Item>
      </Form>
    );
    const input = screen.getByLabelText('Judul PR');
    expect(input.id).toBe('pr_title');
    expect(document.getElementById('pr_title-label')).toHaveAttribute('for', 'pr_title');
  });

  it('two unnamed forms with the same field get different ids', () => {
    render(
      <>
        <Form>
          <Form.Item name="email" label="Email A">
            <Input />
          </Form.Item>
        </Form>
        <Form>
          <Form.Item name="email" label="Email B">
            <Input />
          </Form.Item>
        </Form>
      </>
    );
    expect(screen.getByLabelText('Email A').id).not.toBe(screen.getByLabelText('Email B').id);
  });

  it('required rule shows the * mark (hidden from screen readers); requiredMark={false} hides it', () => {
    const { unmount } = render(
      <Form>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    );
    const star = screen.getByText('*');
    expect(star).toHaveAttribute('aria-hidden', 'true');
    // the star does not leak into the accessible name
    expect(screen.getByRole('textbox', { name: 'Judul' })).toBeInTheDocument();
    unmount();
    render(
      <Form requiredMark={false}>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.queryByText('*')).toBeNull();
  });

  it('Switch inside Form.Item is named by the label', () => {
    render(
      <Form>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toBeInTheDocument();
  });
});

describe('Form validation', () => {
  it('submitting an empty required field shows the message and calls onFinishFailed', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
        <Input />
      </Form.Item>,
      { onFinish, onFinishFailed }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    const input = screen.getByRole('textbox', { name: 'Judul' });
    await waitFor(() => expect(input).toHaveAccessibleDescription('Judul is required'));
    expect(onFinish).not.toHaveBeenCalled();
    expect(onFinishFailed).toHaveBeenCalledWith({ values: {}, errorFields: [{ name: 'title', errors: ['Judul is required'] }] });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    // no live region per field
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('typing a valid value clears the error, and submit passes the values to onFinish', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true, message: 'Isi judul PR' }]}>
        <Input />
      </Form.Item>,
      { onFinish }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Isi judul PR', { selector: '[data-slot="form-item-help"] div' })).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Judul' }), 'Laptop staf');
    // a shown error goes away as soon as the value is right
    await waitFor(() => expect(screen.queryByText('Isi judul PR')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ title: 'Laptop staf' }));
  });

  it('validates on leaving the field, not while typing; the error clears once the value is right', async () => {
    const user = userEvent.setup();
    const EMAIL_ERROR = 'Email must be an email address, e.g. name@company.com';
    renderWithForm(
      <>
        <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="code" label="Kode" rules={[{ min: 4 }]}>
          <Input />
        </Form.Item>
      </>
    );
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'pengadaan@');
    expect(screen.queryByText(EMAIL_ERROR)).toBeNull();
    await user.tab();
    expect(await screen.findByText(EMAIL_ERROR)).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'alfa.co.id');
    await waitFor(() => expect(screen.queryByText(EMAIL_ERROR)).toBeNull());

    await user.type(screen.getByRole('textbox', { name: 'Kode' }), 'AB');
    expect(screen.queryByText('Kode must be at least 4 characters')).toBeNull();
    await user.tab();
    expect(await screen.findByText('Kode must be at least 4 characters')).toBeInTheDocument();
  });

  it('leaving an untouched empty field shows nothing; validateTrigger="onChange" checks every change', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="code" label="Kode" rules={[{ min: 4 }]} validateTrigger="onChange">
          <Input />
        </Form.Item>
      </>
    );
    await user.click(screen.getByRole('textbox', { name: 'Judul' }));
    await user.tab();
    expect(screen.queryByText('Judul is required')).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Kode' }), 'AB');
    expect(await screen.findByText('Kode must be at least 4 characters')).toBeInTheDocument();
  });

  it('a custom validator rejecting shows its message', async () => {
    const user = userEvent.setup();
    const budget = {
      validator: (_, v) => (Number(v) > 1000 ? Promise.reject(new Error('Melebihi anggaran')) : Promise.resolve()),
    };
    renderWithForm(
      <Form.Item name="amount" label="Nilai" rules={[budget]}>
        <Input />
      </Form.Item>
    );
    await user.type(screen.getByRole('textbox', { name: 'Nilai' }), '5000');
    await user.tab();
    expect(await screen.findByText('Melebihi anggaran')).toBeInTheDocument();
  });

  it('help shows with the errors (help first) and both describe the field; extra too', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <Form.Item name="note" label="Catatan" help="Maksimal 200 karakter" extra="Terlihat oleh vendor" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
    );
    const input = screen.getByRole('textbox', { name: 'Catatan' });
    expect(input).toHaveAccessibleDescription('Maksimal 200 karakter Terlihat oleh vendor');
    expect(input).toHaveAttribute('aria-required', 'true');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(input).toHaveAccessibleDescription('Maksimal 200 karakter Catatan is required Terlihat oleh vendor'));
  });

  it('validateStatus forces a status on the help text', () => {
    render(
      <Form>
        <Form.Item name="note" label="Catatan" help="Maksimal 200 karakter" validateStatus="warning">
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.getByText('Maksimal 200 karakter').parentElement.className).toContain('text-amber-600');
  });

  it('messageLabel names the field in messages when the label is not text', async () => {
    const { form } = renderWithForm(
      <Form.Item name="vendor" label={<b>Vendor</b>} messageLabel="Vendor" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
    );
    let error;
    await act(async () => {
      error = await form()
        .validateFields()
        .catch((e) => e);
    });
    expect(error.errorFields[0].errors).toEqual(['Vendor is required']);
  });
});

describe('Form instance (useForm)', () => {
  it('initialValues fill the fields; getFieldsValue returns them', () => {
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </>,
      { initialValues: { title: 'Kertas A4', urgent: true } }
    );
    expect(screen.getByRole('textbox', { name: 'Judul' })).toHaveValue('Kertas A4');
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toHaveAttribute('aria-checked', 'true');
    expect(form().getFieldsValue()).toEqual({ title: 'Kertas A4', urgent: true });
  });

  it('setFieldsValue updates the controls; user edits update getFieldsValue', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="agree" valuePropName="checked">
          <Checkbox>Setuju</Checkbox>
        </Form.Item>
      </>
    );
    act(() => form().setFieldsValue({ title: 'Tinta printer', urgent: true }));
    expect(screen.getByRole('textbox', { name: 'Judul' })).toHaveValue('Tinta printer');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('switch'));
    await user.click(screen.getByRole('checkbox', { name: 'Setuju' }));
    await user.clear(screen.getByRole('textbox', { name: 'Judul' }));
    await user.type(screen.getByRole('textbox', { name: 'Judul' }), 'Toner');
    expect(form().getFieldsValue()).toEqual({ title: 'Toner', urgent: false, agree: true });
  });

  it('onValuesChange reports the changed field and all values', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn();
    renderWithForm(
      <Form.Item name="qty" label="Jumlah">
        <Input />
      </Form.Item>,
      { onValuesChange, initialValues: { vendor: 'alfa' } }
    );
    await user.type(screen.getByRole('textbox', { name: 'Jumlah' }), '5');
    expect(onValuesChange).toHaveBeenLastCalledWith({ qty: '5' }, { vendor: 'alfa', qty: '5' });
  });

  it('validateFields rejects with errorFields and shows the messages', async () => {
    const { form } = renderWithForm(
      <>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="note" label="Catatan">
          <Input />
        </Form.Item>
      </>
    );
    let error;
    await act(async () => {
      error = await form()
        .validateFields()
        .catch((e) => e);
    });
    expect(error.errorFields).toEqual([{ name: 'title', errors: ['Judul is required'] }]);
    expect(screen.getByText('Judul is required')).toBeInTheDocument();
    // validateFields() from code shows no summary (only a submit does)
    expect(document.querySelector('[data-slot="form-error-summary"]')).toBeNull();
  });

  it('reset restores the initial values and clears errors', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(
      <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
        <Input />
      </Form.Item>,
      { initialValues: { title: 'Awal' } }
    );
    const input = screen.getByRole('textbox', { name: 'Judul' });
    await user.clear(input);
    await user.tab();
    expect(await screen.findByText('Judul is required')).toBeInTheDocument();
    expect(form().isFieldsTouched()).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Ulang' }));
    expect(input).toHaveValue('Awal');
    expect(screen.queryByText('Judul is required')).toBeNull();
    expect(form().getFieldsValue()).toEqual({ title: 'Awal' });
    expect(form().isFieldsTouched()).toBe(false);
  });

  it('reset offers Undo, which brings the values back', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(
      <Form.Item name="title" label="Judul">
        <Input />
      </Form.Item>,
      { initialValues: { title: 'Awal' } }
    );
    const input = screen.getByRole('textbox', { name: 'Judul' });
    await user.clear(input);
    await user.type(input, 'Baru');
    await user.click(screen.getByRole('button', { name: 'Ulang' }));
    expect(input).toHaveValue('Awal');
    expect(screen.getByRole('status')).toHaveTextContent('The form is back to its starting values.');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(input).toHaveValue('Baru');
    expect(form().getFieldValue('title')).toBe('Baru');
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ulang' })).toHaveFocus();
  });

  it('a disabled Form disables its fields', () => {
    render(
      <Form disabled>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="urgent" label="Mendesak" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    );
    expect(screen.getByRole('textbox', { name: 'Judul' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Mendesak' })).toBeDisabled();
  });
});

describe('Form submit flow', () => {
  it('a failed submit shows a summary with links, focuses it once, and a link moves focus to the field', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </>
    );
    expect(screen.getByText('Fields marked * are required')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    const summary = await screen.findByRole('group', { name: '2 fields need fixing' });
    expect(summary).toHaveFocus();
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual(['Judul is required', 'Email is required']);
    await user.click(links[1]);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveFocus();
    // fixing every error takes the summary away
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'a@b.co');
    await user.type(screen.getByRole('textbox', { name: 'Judul' }), 'PR');
    await waitFor(() => expect(screen.queryByRole('group', { name: /need fixing/ })).toBeNull());
  });

  it('errorSummary={false} moves focus to the first field with an error', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </>,
      { errorSummary: false }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Email' })).toHaveFocus());
    expect(screen.queryByRole('group', { name: /need fixing/ })).toBeNull();
  });

  it('an onFinish Promise: second submit is ignored, useStatus reports submitting', async () => {
    const user = userEvent.setup();
    let resolve;
    const onFinish = vi.fn(() => new Promise((r) => (resolve = r)));
    function Status() {
      const { submitting } = Form.useStatus();
      return <span data-testid="status">{submitting ? 'mengirim' : 'diam'}</span>;
    }
    renderWithForm(
      <>
        <Form.Item name="title" label="Judul">
          <Input />
        </Form.Item>
        <Status />
      </>,
      { onFinish, initialValues: { title: 'PR' } }
    );
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('mengirim'));
    expect(document.querySelector('form')).toHaveAttribute('aria-busy', 'true');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(screen.getByTestId('status')).toHaveTextContent('diam');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(2));
  });

  it('a rejected onFinish keeps the values and lets the user submit again', async () => {
    const onFinish = vi.fn(() => Promise.reject(new Error('Server sibuk')));
    const { form } = renderWithForm(
      <Form.Item name="title" label="Judul">
        <Input />
      </Form.Item>,
      { onFinish, initialValues: { title: 'PR' } }
    );
    // the rejection is not thrown again: the app's own Promise reports it
    await act(async () => {
      await form().submit();
    });
    expect(form().getFieldsValue()).toEqual({ title: 'PR' });
    await act(async () => {
      await form().submit();
    });
    expect(onFinish).toHaveBeenCalledTimes(2);
  });

  it('a plain <input> child gets the id, aria-required, aria-invalid and aria-describedby', async () => {
    const user = userEvent.setup();
    renderWithForm(
      <Form.Item name="code" label="Kode" rules={[{ required: true }]}>
        <input />
      </Form.Item>
    );
    const input = screen.getByRole('textbox', { name: 'Kode' });
    expect(input).toHaveAttribute('aria-required', 'true');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
    expect(input).toHaveAccessibleDescription('Kode is required');
  });

  it('the required hint is not shown without required fields or with requiredHint={false}', () => {
    const { unmount } = render(
      <Form>
        <Form.Item name="note" label="Catatan">
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.queryByText('Fields marked * are required')).toBeNull();
    unmount();
    render(
      <Form requiredHint={false}>
        <Form.Item name="title" label="Judul" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.queryByText('Fields marked * are required')).toBeNull();
  });
});

describe('Form.Item dependencies', () => {
  const after = ({ getFieldValue }) => ({
    validator: (_, v) => (!v || v > getFieldValue('start') ? Promise.resolve() : Promise.reject(new Error('Harus setelah mulai'))),
  });
  const fields = (
    <>
      <Form.Item name="start" label="Mulai">
        <Input />
      </Form.Item>
      <Form.Item name="end" label="Selesai" dependencies={['start']} rules={[{ required: true }, after]}>
        <Input />
      </Form.Item>
    </>
  );

  it('checks the field on leaving the other one, and clears a shown error at once', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(fields, { initialValues: { start: '1', end: '5' } });
    const start = screen.getByLabelText('Mulai');
    await user.clear(start);
    await user.type(start, '7');
    expect(form().getFieldError('end')).toEqual([]); // not while typing
    await user.tab();
    expect(await screen.findByText('Harus setelah mulai')).toBeInTheDocument();
    await user.clear(start);
    await user.type(start, '2');
    await waitFor(() => expect(screen.queryByText('Harus setelah mulai')).toBeNull());
  });

  it('leaves an empty untouched field alone', async () => {
    const user = userEvent.setup();
    const { form } = renderWithForm(fields);
    await user.type(screen.getByLabelText('Mulai'), '7');
    await user.tab();
    await act(async () => {});
    expect(form().getFieldError('end')).toEqual([]);
  });
});

describe('submit Button in a Form', () => {
  it('shows loading by itself while onFinish runs; other buttons and loading={false} do not', async () => {
    const user = userEvent.setup();
    let resolve;
    render(
      <Form onFinish={() => new Promise((r) => (resolve = r))}>
        <Button htmlType="submit">Kirim</Button>
        <Button htmlType="submit" loading={false}>
          Tanpa putaran
        </Button>
        <Button>Batal</Button>
      </Form>
    );
    const button = screen.getByRole('button', { name: 'Kirim' });
    expect(button).not.toHaveAttribute('aria-busy');
    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
    expect(screen.getByRole('button', { name: 'Tanpa putaran' })).not.toHaveAttribute('aria-busy');
    expect(screen.getByRole('button', { name: 'Batal' })).not.toHaveAttribute('aria-busy');
    await act(async () => resolve());
    expect(button).not.toHaveAttribute('aria-busy');
  });
});
