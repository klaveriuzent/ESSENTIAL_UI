// Form + Collapse: an error field inside a closed (already rendered) panel is revealed before it gets focus,
// both on submit without the error summary and from a link in the summary.
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Form from '@/components/Form/Form.tsx';
import Input from '@/components/Input/Input.tsx';
import Collapse from '@/components/Collapse/Collapse.tsx';

function Setup(props) {
  return (
    <Form {...props}>
      <Collapse
        items={[
          {
            key: 'a',
            label: 'Shipping',
            forceRender: true,
            children: (
              <Form.Item name="city" label="City" rules={[{ required: true, message: 'Enter the city' }]}>
                <Input />
              </Form.Item>
            ),
          },
        ]}
      />
      <button type="submit">Save</button>
    </Form>
  );
}

describe('Form focus on an error opens a closed Collapse panel', () => {
  it('without the summary: opens the panel and focuses the field', async () => {
    const { container } = render(<Setup errorSummary={false} />);
    const title = screen.getByRole('button', { name: 'Shipping' });
    expect(title.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const field = container.querySelector('input');
    await waitFor(() => expect(document.activeElement).toBe(field));
    await waitFor(() => expect(title.getAttribute('aria-expanded')).toBe('true'));
  });

  it('a link in the error summary opens the panel and focuses the field', async () => {
    const { container } = render(<Setup />);
    const title = screen.getByRole('button', { name: 'Shipping' });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const link = await screen.findByRole('link', { name: 'Enter the city' });
    expect(title.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(link);
    expect(document.activeElement).toBe(container.querySelector('input'));
    await waitFor(() => expect(title.getAttribute('aria-expanded')).toBe('true'));
  });
});
