// Hardening against untrusted data: schema props, oversized diffs, card cover URLs and local SVG files.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import SchemaForm from '@/components/SchemaForm/SchemaForm.tsx';
import DiffViewer from '@/components/DiffViewer/DiffViewer.tsx';
import KanbanBoard from '@/components/KanbanBoard/KanbanBoard.tsx';
import Upload from '@/components/Upload/Upload.tsx';

describe('SchemaForm allowFieldProps', () => {
  const schemaWith = (onClick) => ({ fields: [{ name: 'note', label: 'Note', type: 'text', props: { onClick, placeholder: 'Type here' } }] });

  it('drops event handlers from field.props by default, keeps the other props', () => {
    const onClick = vi.fn();
    const { container } = render(<SchemaForm schema={schemaWith(onClick)} />);
    const input = container.querySelector('input[placeholder="Type here"]');
    expect(input).toBeTruthy();
    fireEvent.click(input);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('passes them through with allowFieldProps', () => {
    const onClick = vi.fn();
    const { container } = render(<SchemaForm schema={schemaWith(onClick)} allowFieldProps />);
    fireEvent.click(container.querySelector('input[placeholder="Type here"]'));
    expect(onClick).toHaveBeenCalled();
  });
});

describe('DiffViewer size limit', () => {
  it('shows a short note instead of building a huge comparison', () => {
    const oldText = Array.from({ length: 2001 }, (_, i) => `old ${i}`).join('\n');
    const newText = Array.from({ length: 2001 }, (_, i) => `new ${i}`).join('\n');
    const { container } = render(<DiffViewer oldValue={oldText} newValue={newText} context={0} locale={{ tooLarge: 'Too big' }} />);
    expect(container.textContent).toContain('Too big');
  }, 20000); // over 4000 rows: slow when every test file runs at once

  it('shows no note for normal texts', () => {
    const { container } = render(<DiffViewer oldValue={'a\nb'} newValue={'a\nc'} locale={{ tooLarge: 'Too big' }} />);
    expect(container.textContent).not.toContain('Too big');
  });
});

describe('KanbanBoard cover', () => {
  it('keeps a cover URL inside one url()', () => {
    const items = [{ key: 'a', column: 'todo', title: 'Chairs', cover: '/img/a.png"), url("https://tracker.example/p' }];
    const { container } = render(<KanbanBoard columns={[{ key: 'todo', title: 'To do' }]} items={items} />);
    const cover = [...container.querySelectorAll('[aria-hidden="true"]')].find((el) => (el.getAttribute('style') ?? '').includes('url('));
    expect(cover).toBeTruthy();
    expect(cover.getAttribute('style').match(/url\(/g)).toHaveLength(1);
  });
});

describe('Upload local SVG', () => {
  it('a blob: SVG link downloads instead of opening as a page', () => {
    const files = [
      { uid: '1', name: 'logo.svg', status: 'done', url: 'blob:http://localhost/1', type: 'image/svg+xml' },
      { uid: '2', name: 'photo.png', status: 'done', url: 'blob:http://localhost/2', type: 'image/png' },
    ];
    const { container } = render(<Upload defaultFileList={files} />);
    const links = [...container.querySelectorAll('a')];
    expect(links.find((a) => a.textContent === 'logo.svg').getAttribute('download')).toBe('logo.svg');
    expect(links.find((a) => a.textContent === 'photo.png').hasAttribute('download')).toBe(false);
  });
});
