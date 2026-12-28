import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SchemaForm from '@/components/SchemaForm/SchemaForm.tsx';

const REQUIRED3 = {
  sections: [
    { title: 'Request', fields: [{ name: 'title', label: 'Title', required: true }, { name: 'qty', label: 'Qty', type: 'number', required: true }] },
    { title: 'Notes', fields: [{ name: 'note', label: 'Note', type: 'textarea', required: true }] },
  ],
};

/** A promise the test settles by hand. */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('SchemaForm error summary', () => {
  it('lists every wrong field with a link, focuses the summary and names the count once', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const { container } = render(<SchemaForm schema={REQUIRED3} onFinish={onFinish} />);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    const summary = await waitFor(() => {
      const el = container.querySelector('[data-slot="form-error-summary"]');
      expect(el).toBeTruthy();
      return el;
    });
    expect(summary.querySelectorAll('a')).toHaveLength(3);
    expect(summary).toHaveTextContent('3 fields need fixing');
    expect(summary.textContent).toContain('Title');
    expect(summary.textContent).toContain('Note');
    await waitFor(() => expect(document.activeElement).toBe(summary));
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('a link moves focus to its input, in another section too', async () => {
    const user = userEvent.setup();
    const { container } = render(<SchemaForm schema={REQUIRED3} />);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(container.querySelector('[data-slot="form-error-summary"]')).toBeTruthy());
    const link = [...container.querySelectorAll('[data-slot="form-error-summary"] a')].find((a) => a.textContent.includes('Note'));
    expect(link).toBeTruthy();
    await user.click(link);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Note' })));
  });

  it('errorSummary={false} focuses the first wrong field instead', async () => {
    const user = userEvent.setup();
    const { container } = render(<SchemaForm schema={REQUIRED3} errorSummary={false} />);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Title' })));
    expect(container.querySelector('[data-slot="form-error-summary"]')).toBeNull();
  });
});

describe('SchemaForm submitting', () => {
  const schema = { fields: [{ name: 'title', label: 'Title' }] };

  it('waits for a Promise from onFinish: busy button, a second submit is ignored', async () => {
    const user = userEvent.setup();
    const d = deferred();
    const onFinish = vi.fn(() => d.promise);
    render(<SchemaForm schema={schema} initialValues={{ title: 'Chairs' }} onFinish={onFinish} />);
    const button = screen.getByRole('button', { name: 'Submit' });
    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
    await user.click(button);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    await act(async () => d.resolve());
    await waitFor(() => expect(button).not.toHaveAttribute('aria-busy'));
  });

  // submitted from code: Form's own submit handler leaves a rejected onFinish to the app (see the Form tests)
  it('a rejected Promise keeps the values, shows the reason and offers Try again', async () => {
    const user = userEvent.setup();
    let calls = 0;
    const onFinish = vi.fn(() => (++calls === 1 ? Promise.reject(new Error('Server is busy')) : Promise.resolve()));
    let form;
    function Harness() {
      [form] = SchemaForm.useForm();
      return <SchemaForm form={form} schema={schema} initialValues={{ title: 'Chairs' }} onFinish={onFinish} />;
    }
    render(<Harness />);
    await act(async () => {
      await form.submit().catch(() => {});
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not submit');
    expect(alert).toHaveTextContent('Server is busy');
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Chairs');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('no setState after unmount while onFinish runs', async () => {
    const d = deferred();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let form;
    function Harness() {
      [form] = SchemaForm.useForm();
      return <SchemaForm form={form} schema={schema} initialValues={{ title: 'Chairs' }} onFinish={() => d.promise} />;
    }
    const { unmount } = render(<Harness />);
    let pending;
    await act(async () => {
      pending = form.submit().catch(() => {});
    });
    unmount();
    await act(async () => {
      d.reject(new Error('late'));
      await pending;
    });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('SchemaForm required fields', () => {
  it('aria-required follows required and requiredWhen', async () => {
    const user = userEvent.setup();
    const schema = {
      fields: [
        { name: 'title', label: 'Title', required: true },
        { name: 'urgent', label: 'Urgent', type: 'checkbox' },
        { name: 'reason', label: 'Reason', requiredWhen: { field: 'urgent', truthy: true } },
      ],
    };
    render(<SchemaForm schema={schema} />);
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveAttribute('aria-required', 'true');
    const reason = () => screen.getByRole('textbox', { name: 'Reason' });
    expect(reason()).not.toHaveAttribute('aria-required');
    await user.click(screen.getByRole('checkbox', { name: 'Urgent' }));
    expect(reason()).toHaveAttribute('aria-required', 'true');
    await user.click(screen.getByRole('checkbox', { name: 'Urgent' }));
    expect(reason()).not.toHaveAttribute('aria-required');
  });

  it('a label written as an element never gives "[object Object]" in messages', async () => {
    const user = userEvent.setup();
    const schema = {
      fields: [
        { name: 'agree', label: <b>Terms</b>, type: 'checkbox', required: true },
        { name: 'title', label: <span>Title</span>, required: true },
      ],
    };
    const { container } = render(<SchemaForm schema={schema} />);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(container.textContent).toContain('Terms must be checked'));
    expect(container.textContent).not.toContain('[object Object]');
    expect(container.textContent).toContain('Title is required');
  });
});

describe('SchemaForm details', () => {
  it('shows disabledReason under a disabled field', () => {
    const schema = { fields: [{ name: 'code', label: 'Code', disabled: true, disabledReason: 'Filled by the system' }, { name: 'other', label: 'Other', disabledReason: 'Not shown' }] };
    const { container } = render(<SchemaForm schema={schema} />);
    expect(container.textContent).toContain('Filled by the system');
    expect(container.textContent).not.toContain('Not shown');
  });

  it('read-only empty values read as "Empty", the dash is hidden', () => {
    const { container } = render(<SchemaForm readOnly schema={{ fields: [{ name: 'note', label: 'Note' }] }} />);
    const value = container.querySelector('[data-slot="schema-form-value"]');
    expect(value.querySelector('[aria-hidden="true"]').textContent).toBe('-');
    expect(value.querySelector('.sr-only').textContent).toBe('Empty');
  });

  it('an unknown field type warns in the console and shows no alert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<SchemaForm schema={{ fields: [{ name: 'x', type: 'nope' }] }} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('nope'));
    warn.mockRestore();
  });

  it('announces fields that appear', async () => {
    const user = userEvent.setup();
    const schema = { fields: [{ name: 'urgent', label: 'Urgent', type: 'checkbox' }, { name: 'reason', label: 'Reason', visibleWhen: { field: 'urgent', truthy: true } }] };
    const { container } = render(<SchemaForm schema={schema} />);
    await user.click(screen.getByRole('checkbox', { name: 'Urgent' }));
    await waitFor(() => expect([...container.querySelectorAll('[role="status"]')].some((s) => s.textContent === 'New fields: Reason')).toBe(true));
  });

  it('a hidden field drops its error, so it does not come back', async () => {
    const user = userEvent.setup();
    const schema = { fields: [{ name: 'urgent', label: 'Urgent', type: 'checkbox', defaultValue: true }, { name: 'reason', label: 'Reason', required: true, visibleWhen: { field: 'urgent', truthy: true } }] };
    const { container } = render(<SchemaForm schema={schema} errorSummary={false} />);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(container.textContent).toContain('Reason is required'));
    await user.click(screen.getByRole('checkbox', { name: 'Urgent' }));
    await user.click(screen.getByRole('checkbox', { name: 'Urgent' }));
    expect(screen.getByRole('textbox', { name: 'Reason' })).toBeInTheDocument();
    expect(container.textContent).not.toContain('Reason is required');
  });

  it('reset can be undone (Form offers Undo)', async () => {
    const user = userEvent.setup();
    render(<SchemaForm schema={{ fields: [{ name: 'title', label: 'Title' }] }} />);
    const input = screen.getByRole('textbox', { name: 'Title' });
    await user.type(input, 'Chairs');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(input).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(input).toHaveValue('Chairs');
  });

  it('draft is passed to Form without errors', () => {
    render(<SchemaForm schema={{ fields: [{ name: 'title', label: 'Title' }] }} draft={{ key: 'sf-test-draft' }} />);
    expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument();
  });
});

describe('SchemaForm steps', () => {
  it('one section per step, Next checks the step, a check step before submit', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const { container } = render(<SchemaForm schema={REQUIRED3} steps onFinish={onFinish} />);
    expect(container.textContent).toContain('Step 1 of 3');
    expect(screen.queryByRole('button', { name: 'Submit' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(container.querySelector('[data-slot="form-error-summary"]')).toBeTruthy());
    expect(container.querySelectorAll('[data-slot="form-error-summary"] a')).toHaveLength(2);
    expect(container.textContent).toContain('Step 1 of 3');
    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Chairs');
    await user.type(screen.getByRole('spinbutton', { name: 'Qty' }), '3');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(container.textContent).toContain('Step 2 of 3'));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(container.textContent).toContain('Step 1 of 3'));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(container.textContent).toContain('Step 2 of 3'));
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Soon');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(container.textContent).toContain('Step 3 of 3'));
    expect(container.textContent).toContain('Check your entries');
    expect(container.textContent).toContain('Chairs');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ title: 'Chairs', qty: 3, note: 'Soon' }));
  }, 20000); // many steps of typing: slow when every test file runs at once

  it('a failed submit on the check step opens the step of the first wrong field; summary links switch steps', async () => {
    const user = userEvent.setup();
    let form;
    function Harness() {
      [form] = SchemaForm.useForm();
      return <SchemaForm form={form} schema={REQUIRED3} steps />;
    }
    const { container } = render(<Harness />);
    // submit from code while on step 1: every step's field is checked
    await act(async () => {
      await form.submit();
    });
    await waitFor(() => expect(container.querySelector('[data-slot="form-error-summary"]')).toBeTruthy());
    expect(container.textContent).toContain('Step 1 of 3');
    const link = [...container.querySelectorAll('[data-slot="form-error-summary"] a')].find((a) => a.textContent.includes('Note'));
    await user.click(link);
    await waitFor(() => expect(container.textContent).toContain('Step 2 of 3'));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Note' })));
  });
});
