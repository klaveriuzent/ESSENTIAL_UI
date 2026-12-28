// Checkbox and Radio accessibility: status / aria-invalid on groups and inputs, the Form.Item's error text
// and required rule on the group, description / disabledReason, indeterminate after a click, and the look
// fixes (line contrast, 24px targets, focus outline, wrapping segments).
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Form from '@/components/Form/Form.tsx';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';
import Radio from '@/components/Radio/Radio.tsx';
import { CHOICE_PARTS, choiceInputClass, radioButtonClass, radioGroupClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';

describe('Radio status', () => {
  it('Radio.Group status="error" marks the group and every radio aria-invalid', () => {
    render(<Radio.Group aria-label="Priority" status="error" options={['a', 'b']} />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true');
    for (const r of screen.getAllByRole('radio')) expect(r).toHaveAttribute('aria-invalid', 'true');
  });

  it('button look radios also get aria-invalid; a lone Radio takes its own status', () => {
    render(
      <>
        <Radio.Group aria-label="Period" optionType="button" status="error" options={['x']} />
        <Radio status="error">Alone</Radio>
        <Radio>Fine</Radio>
      </>
    );
    expect(screen.getByRole('radio', { name: 'x' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('radio', { name: 'Alone' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('radio', { name: 'Fine' })).not.toHaveAttribute('aria-invalid');
  });

  it('without status nothing is marked; own aria-describedby reaches the group', () => {
    render(<Radio.Group aria-label="P" aria-describedby="hint" options={['a']} />);
    const g = screen.getByRole('radiogroup');
    expect(g).not.toHaveAttribute('aria-invalid');
    expect(g).toHaveAttribute('aria-describedby', 'hint');
  });
});

describe('Groups inside a Form.Item', () => {
  it('a required radio group gets aria-required, and after a failed submit aria-invalid and the error text', async () => {
    let form;
    function Demo() {
      [form] = Form.useForm();
      return (
        <Form form={form}>
          <Form.Item name="ship" label="Shipping" rules={[{ required: true, message: 'Pick one' }]}>
            <Radio.Group options={['pickup', 'courier']} />
          </Form.Item>
          <Form.Item name="docs" label="Documents" rules={[{ required: true, message: 'Check one' }]}>
            <Checkbox.Group options={['invoice', 'receipt']} />
          </Form.Item>
        </Form>
      );
    }
    render(<Demo />);
    const radios = screen.getByRole('radiogroup');
    const boxes = screen.getByRole('group', { name: 'Documents' });
    expect(radios).toHaveAttribute('aria-required', 'true');
    // role group takes no aria-required
    expect(boxes).not.toHaveAttribute('aria-required');
    await act(async () => {
      await form.validateFields().catch(() => {});
    });
    await waitFor(() => expect(radios).toHaveAttribute('aria-invalid', 'true'));
    expect(boxes).toHaveAttribute('aria-invalid', 'true');
    const radioMsg = document.getElementById(radios.getAttribute('aria-describedby').split(' ')[0]);
    expect(radioMsg.textContent).toContain('Pick one');
    const boxMsg = document.getElementById(boxes.getAttribute('aria-describedby').split(' ')[0]);
    expect(boxMsg.textContent).toContain('Check one');
    for (const r of screen.getAllByRole('radio')) expect(r).toHaveAttribute('aria-invalid', 'true');
    for (const c of screen.getAllByRole('checkbox')) expect(c).toHaveAttribute('aria-invalid', 'true');
    // picking a value clears the error
    fireEvent.click(screen.getByRole('radio', { name: 'courier' }));
    await waitFor(() => expect(radios).not.toHaveAttribute('aria-invalid'));
    expect(radios).not.toHaveAttribute('aria-describedby');
  });
});

describe('description and disabledReason', () => {
  it('Checkbox: description is linked and left out of the name; the reason shows only while disabled', () => {
    const { rerender } = render(
      <Checkbox description="Daily summary" disabledReason="Not verified" aria-describedby="own">
        Email
      </Checkbox>
    );
    const box = screen.getByRole('checkbox', { name: 'Email' });
    const ids = box.getAttribute('aria-describedby').split(' ');
    expect(ids[0]).toBe('own');
    const desc = document.getElementById(ids[1]);
    expect(desc).toHaveAttribute('aria-hidden', 'true');
    expect(desc.textContent).toBe('Daily summary');
    expect(box).toHaveAccessibleDescription(/Daily summary/);
    rerender(
      <Checkbox description="Daily summary" disabledReason="Not verified" disabled>
        Email
      </Checkbox>
    );
    expect(screen.getByRole('checkbox', { name: 'Email' })).toHaveAccessibleDescription('Daily summary Not verified');
    // the root does not fade (the reason stays readable); the box and the label do
    const root = screen.getByRole('checkbox').closest('label');
    expect(root.className).not.toContain('opacity-50');
    expect(root.querySelector('[data-slot="checkbox-label"]').className).toContain('opacity-50');
  });

  it('options of both groups take description / disabledReason', () => {
    render(
      <>
        <Checkbox.Group aria-label="N" options={[{ label: 'SMS', value: 'sms', disabled: true, disabledReason: 'No phone' }]} />
        <Radio.Group aria-label="P" options={[{ label: 'Yearly', value: 'y', disabled: true, disabledReason: 'Needs 12 months' }]} />
        <Radio.Group aria-label="Q" optionType="button" options={[{ label: 'Seg', value: 's', description: 'Tip' }]} />
      </>
    );
    expect(screen.getByRole('checkbox', { name: 'SMS' })).toHaveAccessibleDescription('No phone');
    expect(screen.getByRole('radio', { name: 'Yearly' })).toHaveAccessibleDescription('Needs 12 months');
    const seg = screen.getByRole('radio', { name: 'Seg' });
    expect(seg).toHaveAccessibleDescription('Tip');
    expect(seg.closest('label')).toHaveAttribute('title', 'Tip');
  });

  it('without a description nothing extra is rendered', () => {
    render(<Checkbox disabledReason="Why">Plain</Checkbox>);
    const box = screen.getByRole('checkbox', { name: 'Plain' });
    expect(box).not.toHaveAttribute('aria-describedby');
    expect(box.closest('label').className).toContain('items-center');
  });
});

describe('Checkbox indeterminate', () => {
  it('stays indeterminate after a click when the prop does not change', () => {
    function Demo() {
      return <Checkbox indeterminate>All</Checkbox>;
    }
    render(<Demo />);
    const box = screen.getByRole('checkbox');
    expect(box.indeterminate).toBe(true);
    fireEvent.click(box);
    expect(box.indeterminate).toBe(true);
  });
});

describe('look', () => {
  it('empty box line uses the 3:1 field line; 24px hit area; button look focus outline, wrap and 24px small segment', () => {
    expect(choiceInputClass('checkbox')).toContain('border-line-field');
    expect(choiceInputClass('checkbox')).toContain('dark:border-line-field-dark');
    expect(choiceInputClass('checkbox')).not.toContain('border-ink/30');
    expect(CHOICE_PARTS.wrapper).toContain('before:-inset-[3px]');
    const seg = radioButtonClass({ size: 'small', checked: true });
    expect(seg).toContain('min-h-6');
    expect(seg).toContain('has-focus-visible:outline-primary');
    expect(seg).toContain('ring-line-field');
    expect(radioGroupClass('button')).toContain('flex-wrap');
  });
});
