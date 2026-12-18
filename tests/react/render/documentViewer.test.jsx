// DocumentViewer: picks the right preview per file, blocks script URLs, moves between files.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import DocumentViewer from '@/components/DocumentViewer/DocumentViewer.tsx';

const files = [
  { key: 'po', name: 'PO-1.pdf', url: 'https://files.example/PO-1.pdf', size: 2048 },
  { key: 'sj', name: 'SJ.png', url: 'https://files.example/SJ.png' },
  { key: 'x', name: 'Harga.xlsx', url: 'https://files.example/Harga.xlsx' },
];

describe('DocumentViewer', () => {
  it('shows a PDF in a frame, with tabs for several files', () => {
    render(<DocumentViewer files={files} />);
    const frame = document.querySelector('iframe');
    expect(frame.getAttribute('src')).toBe('https://files.example/PO-1.pdf');
    expect(frame.getAttribute('title')).toBe('PO-1.pdf');
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain('PO-1.pdf');
    expect(screen.getByText('2.0 KB')).toBeTruthy();
    expect(screen.getByText('1 of 3')).toBeTruthy();
  });

  it('moves between files with the arrows and calls onChange', () => {
    const onChange = vi.fn();
    render(<DocumentViewer files={files} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('sj', files[1]);
    expect(document.querySelector('img').getAttribute('src')).toBe('https://files.example/SJ.png');
    expect(screen.getByRole('button', { name: 'Rotate' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next file' }));
    expect(screen.getByText(/No preview for this file type/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Download/ })[0].getAttribute('href')).toBe('https://files.example/Harga.xlsx');
  });

  it('never loads a script URL', () => {
    render(<DocumentViewer files={[{ name: 'bad.pdf', url: 'javascript:alert(1)' }]} />);
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.getByText('This address cannot be shown.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Download' })).toBeNull();
  });

  it('blocks data: pages hidden by tabs or control characters; text files load sandboxed', () => {
    const { rerender } = render(<DocumentViewer files={[{ key: 'a', name: 'a.txt', url: 'da\tta:text/html,<script>parent.x=1</script>' }]} />);
    expect(document.querySelector('iframe')).toBeNull();
    rerender(<DocumentViewer files={[{ key: 'b', name: 'b.txt', url: '\u0001data:text/html,<script>parent.x=1</script>' }]} />);
    expect(document.querySelector('iframe')).toBeNull();
    rerender(<DocumentViewer files={[{ key: 'c', name: 'c.txt', url: 'https://files.example/c.txt' }]} />);
    expect(document.querySelector('iframe').getAttribute('sandbox')).toBe('');
    rerender(<DocumentViewer files={[{ key: 'd', name: 'd.pdf', url: 'https://files.example/d.pdf' }]} />);
    expect(document.querySelector('iframe').hasAttribute('sandbox')).toBe(false);
  });
  it('reads a blob: PDF first and shows it unsandboxed only when it really is a PDF', async () => {
    const bodies = { 'blob:app/real': ['application/pdf', '%PDF-1.7 ...'], 'blob:app/page': ['text/html', '<script>parent.x=1</script>'], 'blob:app/named': ['', '<html><script>parent.x=1</script>'] };
    const fetchMock = vi.fn(async (u) => ({
      ok: true,
      headers: new Headers({ 'content-type': bodies[u][0] }),
      blob: async () => ({ slice: () => ({ arrayBuffer: async () => new TextEncoder().encode(bodies[u][1]).buffer }) }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      const { rerender } = render(<DocumentViewer files={[{ key: 'a', name: 'a.pdf', url: 'blob:app/real' }]} />);
      // nothing loads while the file is being read
      expect(document.querySelector('iframe')).toBeNull();
      await act(async () => {});
      expect(document.querySelector('iframe').getAttribute('src')).toBe('blob:app/real');
      expect(document.querySelector('iframe').hasAttribute('sandbox')).toBe(false);
      expect(screen.getByRole('link', { name: 'Open in new tab' })).toBeTruthy();
      // a page named .pdf / typed PDF: no frame, no open-in-tab link
      rerender(<DocumentViewer files={[{ key: 'b', name: 'invoice.pdf', type: 'application/pdf', url: 'blob:app/page' }]} />);
      await act(async () => {});
      expect(document.querySelector('iframe')).toBeNull();
      expect(screen.getByText(/No preview for this file type/)).toBeTruthy();
      expect(screen.queryByRole('link', { name: 'Open in new tab' })).toBeNull();
      rerender(<DocumentViewer files={[{ key: 'c', name: 'c.pdf', url: 'blob:app/named' }]} />);
      await act(async () => {});
      expect(document.querySelector('iframe')).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(3);
      // a data: PDF is checked without reading; http(s) files are not read at all
      rerender(<DocumentViewer files={[{ key: 'd', name: 'd.pdf', url: `data:application/pdf;base64,${btoa('<script>x</script>')}` }]} />);
      expect(document.querySelector('iframe')).toBeNull();
      rerender(<DocumentViewer files={[{ key: 'e', name: 'e.pdf', url: `data:application/pdf;base64,${btoa('%PDF-1.4')}` }]} />);
      expect(document.querySelector('iframe').hasAttribute('sandbox')).toBe(false);
      rerender(<DocumentViewer files={[{ key: 'f', name: 'f.pdf', url: 'https://files.example/f.pdf' }]} />);
      expect(document.querySelector('iframe').getAttribute('src')).toBe('https://files.example/f.pdf');
      expect(fetchMock).toHaveBeenCalledTimes(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
