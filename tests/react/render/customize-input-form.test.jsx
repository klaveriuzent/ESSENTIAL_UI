// Customization contract of Input (and its members) and Form / Form.Item: data-slot on every part,
// classNames / styles per part, ConfigProvider `components` presets, and the props added with it.
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Form from '@/components/Form/Form.tsx';
import Input from '@/components/Input/Input.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);

describe('Input', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Input
        defaultValue="abc"
        prefix="Rp"
        suffix="IDR"
        allowClear
        showCount
        maxLength={10}
        className="rounded-none w-40"
        style={{ marginTop: 4 }}
        classNames={{ input: 'text-right', prefix: 'text-primary', count: 'text-danger' }}
        styles={{ suffix: { color: 'red' } }}
        name="amount"
        aria-describedby="hint"
        autoComplete="off"
      />
    );
    const root = part(container, 'input');
    expect(root.tagName).toBe('SPAN');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    expect(root.className).toContain('w-40');
    expect(root.className).not.toContain('w-full');
    expect(root.style.marginTop).toBe('4px');
    const input = part(container, 'input-input');
    expect(input.tagName).toBe('INPUT');
    expect(input.className).toContain('text-right');
    // rest still reaches the native input
    expect(input.getAttribute('name')).toBe('amount');
    // the app's description comes first; the count in words (showCount) is added after it
    expect(input.getAttribute('aria-describedby').split(' ')[0]).toBe('hint');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(part(container, 'input-prefix').className).toContain('text-primary');
    expect(part(container, 'input-suffix').style.color).toBe('red');
    expect(part(container, 'input-clear')).not.toBeNull();
    expect(part(container, 'input-count').className).toContain('text-danger');
    expect(part(container, 'input-count').textContent).toBe('3 / 10');
  });

  it('with addons the wrapper is the root and the bordered box is its own part', () => {
    const { container } = render(<Input addonBefore="https://" addonAfter=".com" className="mb-2" classNames={{ box: 'bg-page', 'addon-before': 'font-mono' }} />);
    const root = part(container, 'input');
    expect(root.tagName).toBe('DIV');
    expect(root.className).toContain('mb-2');
    expect(part(container, 'input-box').className).toContain('bg-page');
    expect(part(container, 'input-addon-before').className).toContain('font-mono');
    expect(part(container, 'input-addon-after').textContent).toBe('.com');
  });

  it('allowClear can replace its icon', () => {
    render(<Input defaultValue="x" allowClear={{ clearIcon: <span data-testid="my-clear">x</span> }} />);
    expect(screen.getByTestId('my-clear')).toBeInTheDocument();
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Input: { size: 'large', classNames: { input: 'font-mono' } } }}>
        <Input aria-label="a" />
        <Input aria-label="b" size="small" classNames={{ input: 'font-sans' }} />
      </ConfigProvider>
    );
    const [a, b] = container.querySelectorAll('[data-slot="input"]');
    expect(a.className).toContain('h-10');
    expect(part(a, 'input-input').className).toContain('font-mono');
    expect(b.className).toContain('h-6');
    expect(part(b, 'input-input').className).toContain('font-sans');
    expect(part(b, 'input-input').className).not.toContain('font-mono');
  });

  it('size order: own prop > Form > components preset > componentSize', () => {
    const { container } = render(
      <ConfigProvider componentSize="small" components={{ Input: { size: 'large' } }}>
        <Input aria-label="preset" />
        <Form size="middle">
          <Form.Item>
            <Input aria-label="form" />
          </Form.Item>
          <Form.Item>
            <Input aria-label="own" size="small" />
          </Form.Item>
        </Form>
      </ConfigProvider>
    );
    const [preset, form, own] = container.querySelectorAll('[data-slot="input"]');
    expect(preset.className).toContain('h-10');
    expect(form.className).toContain('h-8');
    expect(own.className).toContain('h-6');
  });
});

describe('Input.Password', () => {
  it('has a toggle part and iconRender', async () => {
    const { container } = render(
      <Input.Password aria-label="pw" classNames={{ toggle: 'text-primary', input: 'tracking-widest' }} iconRender={(v) => <span>{v ? 'hide' : 'show'}</span>} />
    );
    const toggle = part(container, 'input-toggle');
    expect(toggle.className).toContain('text-primary');
    expect(toggle.textContent).toBe('show');
    expect(part(container, 'input-input').className).toContain('tracking-widest');
    expect(screen.getByLabelText('pw')).toHaveAttribute('type', 'password');
    await userEvent.click(toggle);
    expect(toggle.textContent).toBe('hide');
    expect(screen.getByLabelText('pw')).toHaveAttribute('type', 'text');
  });

  it('uses the Input.Password preset on top of the Input preset; Form size beats the preset', () => {
    const { container } = render(
      <ConfigProvider components={{ Input: { classNames: { input: 'font-mono' } }, 'Input.Password': { size: 'large', classNames: { toggle: 'text-primary' } } }}>
        <Input.Password aria-label="a" />
        <Form size="small">
          <Input.Password aria-label="b" />
        </Form>
      </ConfigProvider>
    );
    const [a, b] = container.querySelectorAll('[data-slot="input"]');
    expect(a.className).toContain('h-10');
    expect(part(a, 'input-input').className).toContain('font-mono');
    expect(part(a, 'input-toggle').className).toContain('text-primary');
    expect(b.className).toContain('h-6');
  });
});

describe('Input.TextArea', () => {
  it('marks root, textarea and count; rest reaches the textarea', () => {
    const { container } = render(
      <Input.TextArea defaultValue="hello" showCount name="note" aria-label="Note" className="mb-1" classNames={{ textarea: 'rounded-none', count: 'text-left' }} styles={{ root: { maxWidth: 200 } }} />
    );
    const root = part(container, 'textarea');
    expect(root.className).toContain('mb-1');
    expect(root.style.maxWidth).toBe('200px');
    const ta = part(container, 'textarea-textarea');
    expect(ta.tagName).toBe('TEXTAREA');
    expect(ta.getAttribute('name')).toBe('note');
    expect(ta.className).toContain('rounded-none');
    expect(ta.className).not.toContain('rounded-md');
    const count = part(container, 'textarea-count');
    expect(count.className).toContain('text-left');
    expect(count.className).not.toContain('text-right');
  });

  it('takes the Input.TextArea preset', () => {
    const { container } = render(
      <ConfigProvider components={{ 'Input.TextArea': { size: 'large', classNames: { textarea: 'font-mono' } } }}>
        <Input.TextArea aria-label="n" />
      </ConfigProvider>
    );
    expect(part(container, 'textarea-textarea').className).toContain('font-mono');
    expect(part(container, 'textarea-textarea').className).toContain('text-base');
  });
});

describe('Input.Search', () => {
  it('has a search part for the button', () => {
    const { container, rerender } = render(<Input.Search aria-label="s" classNames={{ search: 'text-danger' }} />);
    expect(part(container, 'input-search').className).toContain('text-danger');
    rerender(<Input.Search aria-label="s" enterButton classNames={{ search: 'bg-success' }} />);
    const btn = part(container, 'input-search');
    expect(btn.className).toContain('bg-success');
    expect(btn.className).not.toMatch(/(^|\s)bg-primary(\s|$)/);
  });
});

describe('Form / Form.Item', () => {
  it('marks Form and Form.Item parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Form id="pr-form" aria-label="PR" className="max-w-md" style={{ padding: 8 }}>
        <Form.Item
          label="Vendor"
          required
          help="Pick one"
          extra="From the vendor list"
          className="mb-0"
          classNames={{ label: 'font-bold', required: 'text-primary', control: 'gap-2', help: 'italic', extra: 'text-xs', 'label-col': 'pb-0', wrapper: 'pl-1' }}
          styles={{ root: { color: 'red' } }}
        >
          <Input />
        </Form.Item>
      </Form>
    );
    const form = part(container, 'form');
    expect(form.tagName).toBe('FORM');
    expect(form.id).toBe('pr-form');
    expect(form.getAttribute('aria-label')).toBe('PR');
    expect(form.className).toContain('max-w-md');
    expect(form.style.padding).toBe('8px');
    const item = part(container, 'form-item');
    expect(item.className).toContain('mb-0');
    expect(item.className).not.toContain('mb-5');
    expect(item.style.color).toBe('red');
    expect(part(container, 'form-item-label').className).toContain('font-bold');
    expect(part(container, 'form-item-label').className).not.toContain('font-medium');
    expect(part(container, 'form-item-required').className).toContain('text-primary');
    expect(part(container, 'form-item-control').className).toContain('gap-2');
    expect(part(container, 'form-item-help').className).toContain('italic');
    expect(part(container, 'form-item-extra').className).toContain('text-xs');
    expect(part(container, 'form-item-label-col').className).toContain('pb-0');
    expect(part(container, 'form-item-wrapper').className).toContain('pl-1');
  });

  it('itemClassNames / itemStyles set defaults for every Form.Item; own classNames win', () => {
    const { container } = render(
      <Form itemClassNames={{ label: 'text-xs', root: 'mb-2' }} itemStyles={{ control: { minHeight: 40 } }}>
        <Form.Item label="A">
          <Input />
        </Form.Item>
        <Form.Item label="B" classNames={{ label: 'text-base' }}>
          <Input />
        </Form.Item>
      </Form>
    );
    const [a, b] = container.querySelectorAll('[data-slot="form-item"]');
    expect(a.className).toContain('mb-2');
    expect(a.className).not.toContain('mb-5');
    expect(part(a, 'form-item-label').className).toContain('text-xs');
    expect(part(a, 'form-item-control').style.minHeight).toBe('40px');
    expect(part(b, 'form-item-label').className).toContain('text-base');
    expect(part(b, 'form-item-label').className).not.toContain('text-xs');
  });

  it('requiredMark="optional" marks the fields that are not required', () => {
    const { container } = render(
      <Form requiredMark="optional">
        <Form.Item label="Name" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="Note">
          <Input />
        </Form.Item>
      </Form>
    );
    expect(part(container, 'form-item-required')).toBeNull();
    const optional = container.querySelectorAll('[data-slot="form-item-optional"]');
    expect(optional).toHaveLength(1);
    expect(optional[0].textContent).toBe('(optional)');
  });

  it('requiredMark as a function draws the label content; an item can override it', () => {
    render(
      <Form requiredMark={(label, { required }) => (
        <>
          {label}
          {required ? ' [wajib]' : ''}
        </>
      )}>
        <Form.Item label="Qty" required>
          <Input />
        </Form.Item>
        <Form.Item label="Memo" required requiredMark={false}>
          <Input />
        </Form.Item>
      </Form>
    );
    expect(screen.getByText('Qty [wajib]')).toBeInTheDocument();
    expect(screen.getByLabelText('Qty [wajib]')).toBeInTheDocument();
    expect(screen.getByText('Memo').textContent).toBe('Memo');
  });

  it('labelWidth sets a fixed label width in the horizontal layout', () => {
    const { container } = render(
      <Form layout="horizontal" labelWidth={120}>
        <Form.Item label="A">
          <Input />
        </Form.Item>
        <Form.Item label="B" labelWidth="10rem">
          <Input />
        </Form.Item>
      </Form>
    );
    const [a, b] = container.querySelectorAll('[data-slot="form-item-label-col"]');
    expect(a.style.getPropertyValue('--label-w')).toBe('120px');
    expect(a.className).toContain('sm:w-(--label-w)');
    expect(b.style.getPropertyValue('--label-w')).toBe('10rem');
  });

  it('takes Form and Form.Item presets from ConfigProvider components', () => {
    const { container } = render(
      <ConfigProvider components={{ Form: { requiredMark: 'optional' }, 'Form.Item': { classNames: { label: 'uppercase' } } }}>
        <Form>
          <Form.Item label="Note">
            <Input />
          </Form.Item>
        </Form>
      </ConfigProvider>
    );
    expect(part(container, 'form-item-optional')).not.toBeNull();
    expect(part(container, 'form-item-label').className).toContain('uppercase');
  });
});
