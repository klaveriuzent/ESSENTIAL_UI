// Upload feedback: refused files explained, failed uploads retried, progress and results announced,
// buttons always visible, remove with Undo and focus kept, texts from the locale.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Upload from '@/components/Upload/Upload.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const pdf = (name, size = 10) => new File(['x'.repeat(size)], name, { type: 'application/pdf' });
const drop = (target, files) =>
  act(async () => {
    fireEvent.drop(target, { dataTransfer: { files } });
  });

/** A customRequest whose calls the test finishes by hand. */
function manualRequest() {
  const calls = [];
  const request = vi.fn((options) => {
    calls.push(options);
    return { abort: vi.fn() };
  });
  return { request, calls };
}

describe('Upload refused files', () => {
  it('explains a wrong type near the area and announces it', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Upload.Dragger accept=".pdf,.xlsx" multiple customRequest={() => ({})} onChange={onChange}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [new File(['a'], 'laporan.docx', { type: 'application/msword' }), pdf('a.pdf')]);
    const notice = container.querySelector('[data-slot="upload-notice"]');
    expect(notice.textContent).toContain('laporan.docx cannot be added. Only PDF, XLSX files are allowed.');
    expect(screen.getByRole('alert').textContent).toContain('laporan.docx');
    expect(onChange.mock.calls[0][0].fileList.map((f) => f.name)).toEqual(['a.pdf']);
    // the drop area points to the message
    expect(screen.getByRole('button', { name: /Drop/ }).getAttribute('aria-describedby')).toBe(notice.querySelector('[id]').id);
  });

  it('refuses files larger than maxSize with the limit in words', async () => {
    const { container } = render(
      <Upload.Dragger maxSize={1024} customRequest={() => ({})}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('besar.pdf', 2048)]);
    expect(container.querySelector('[data-slot="upload-notice"]').textContent).toContain('besar.pdf cannot be added: it is larger than 1 KB.');
  });

  it('maxCount > 1 refuses the extra files instead of dropping old ones', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Upload.Dragger multiple maxCount={2} defaultFileList={[{ uid: 'o', name: 'old.pdf', status: 'done' }]} customRequest={() => ({})} onChange={onChange}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('a.pdf'), pdf('b.pdf')]);
    expect(onChange.mock.calls.at(-1)[0].fileList.map((f) => f.name)).toEqual(['old.pdf', 'a.pdf']);
    expect(container.querySelector('[data-slot="upload-notice"]').textContent).toContain('b.pdf was not added: at most 2 files.');
  });

  it('maxCount 1 still replaces the old file, announced politely', async () => {
    const onChange = vi.fn();
    render(
      <Upload.Dragger maxCount={1} defaultFileList={[{ uid: 'o', name: 'old.pdf', status: 'done' }]} customRequest={() => ({})} onChange={onChange}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('new.pdf')]);
    expect(onChange.mock.calls.at(-1)[0].fileList.map((f) => f.name)).toEqual(['new.pdf']);
    expect(screen.getByRole('status').textContent).toContain('old.pdf was replaced by new.pdf.');
  });

  it('a rejected beforeUpload shows its reason; LIST_IGNORE stays silent', async () => {
    const { container, rerender } = render(
      <Upload.Dragger beforeUpload={() => Promise.reject(new Error('nomor vendor belum diisi'))} customRequest={() => ({})}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('a.pdf')]);
    expect(container.querySelector('[data-slot="upload-notice"]').textContent).toContain('a.pdf was not added: nomor vendor belum diisi');
    rerender(
      <Upload.Dragger beforeUpload={() => Upload.LIST_IGNORE} customRequest={() => ({})}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('b.pdf')]);
    expect(container.querySelector('[data-slot="upload-notice"]')).toBeNull();
  });

  it('the message can be closed', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Upload.Dragger accept=".pdf" customRequest={() => ({})}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [new File(['a'], 'x.png', { type: 'image/png' })]);
    await user.click(screen.getByRole('button', { name: 'Close message' }));
    expect(container.querySelector('[data-slot="upload-notice"]')).toBeNull();
  });
});

describe('Upload failed and retried', () => {
  it('shows "Failed", the reason and an always visible Try again that sends the same file', async () => {
    const user = userEvent.setup();
    const { request, calls } = manualRequest();
    const { container } = render(
      <Upload.Dragger customRequest={request}>
        Drop
      </Upload.Dragger>
    );
    const file = pdf('laporan.pdf');
    await drop(screen.getByRole('button', { name: /Drop/ }), [file]);
    const bar = screen.getByRole('progressbar', { name: 'Uploading laporan.pdf' });
    act(() => calls[0].onProgress({ percent: 42.4 }));
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    act(() => calls[0].onError(new Error('Server sedang sibuk')));
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="upload-item"]').textContent).toContain('Failed: Server sedang sibuk');
    expect(screen.getByRole('alert').textContent).toContain('laporan.pdf failed to upload');
    const retry = screen.getByRole('button', { name: 'Try again laporan.pdf' });
    expect(retry.className).not.toContain('opacity-0');
    retry.focus();
    await user.keyboard('{Enter}');
    expect(request).toHaveBeenCalledTimes(2);
    expect(calls[1].file).toBe(file);
    // focus stays in the row instead of falling to the page
    expect(document.activeElement).not.toBe(document.body);
    act(() => calls[1].onSuccess({}));
    expect(screen.getByRole('status').textContent).toContain('laporan.pdf uploaded');
    expect(screen.queryByText('Failed')).toBeNull();
  });

  it('built-in errors are shown in the locale words, not as technical text', async () => {
    const xhrs = [];
    class FakeXhr {
      upload = {};
      open() {}
      setRequestHeader() {}
      send() {
        xhrs.push(this);
      }
      abort() {}
    }
    const orig = globalThis.XMLHttpRequest;
    globalThis.XMLHttpRequest = FakeXhr;
    try {
      render(
        <ConfigProvider locale={idID}>
          <Upload.Dragger action="/api/upload">Seret</Upload.Dragger>
        </ConfigProvider>
      );
      await drop(screen.getByRole('button', { name: /Seret/ }), [pdf('a.pdf')]);
      act(() => {
        xhrs[0].status = 413;
        xhrs[0].responseText = '';
        xhrs[0].onload();
      });
      expect(document.querySelector('[data-slot="upload-item"]').textContent).toContain('Gagal: Server menolak file (413).');
      expect(screen.queryByText(/Upload failed/)).toBeNull();
      expect(screen.getByRole('button', { name: 'Coba lagi a.pdf' })).toBeInTheDocument();
    } finally {
      globalThis.XMLHttpRequest = orig;
    }
  });

  it('a file that failed before beforeUpload=false or without a source has no Try again', () => {
    render(<Upload defaultFileList={[{ uid: 'e', name: 'lama.pdf', status: 'error', error: new Error('x') }]} />);
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('ignores calls of a request after the component is gone', async () => {
    const { request, calls } = manualRequest();
    const onChange = vi.fn();
    const { unmount } = render(
      <Upload.Dragger customRequest={request} onChange={onChange}>
        Drop
      </Upload.Dragger>
    );
    await drop(screen.getByRole('button', { name: /Drop/ }), [pdf('a.pdf')]);
    onChange.mockClear();
    unmount();
    calls[0].onSuccess({});
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Upload remove', () => {
  const files = [
    { uid: '1', name: 'a.pdf', status: 'done' },
    { uid: '2', name: 'b.pdf', status: 'done' },
  ];

  it('buttons are always visible and the list has a name', () => {
    render(<Upload defaultFileList={files} />);
    expect(screen.getByRole('list', { name: 'Attached files' })).toBeInTheDocument();
    for (const b of screen.getAllByRole('button', { name: /Remove/ })) expect(b.className).not.toContain('opacity-0');
  });

  it('moves focus to the next row, offers Undo, and Undo puts the file back in place', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Upload defaultFileList={files} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(onChange.mock.calls.at(-1)[0].fileList.map((f) => f.name)).toEqual(['b.pdf']);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove b.pdf' })));
    expect(screen.getByRole('status').textContent).toContain('a.pdf removed.');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onChange.mock.calls.at(-1)[0].fileList.map((f) => f.name)).toEqual(['a.pdf', 'b.pdf']);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove a.pdf' })));
  });

  it('a second click while onRemove waits removes only once', async () => {
    let resolve;
    const onRemove = vi.fn(() => new Promise((r) => (resolve = r)));
    const onChange = vi.fn();
    render(<Upload defaultFileList={files} onRemove={onRemove} onChange={onChange} />);
    const btn = screen.getByRole('button', { name: 'Remove a.pdf' });
    fireEvent.click(btn);
    fireEvent.click(btn);
    await act(async () => resolve(true));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('a rejected onRemove keeps the file', async () => {
    const onChange = vi.fn();
    render(<Upload defaultFileList={files} onRemove={() => Promise.reject(new Error('no'))} onChange={onChange} />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' })));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Upload picture-card', () => {
  it('failed tiles say "Failed" in text, and a full list shows the limit instead of hiding the add tile', () => {
    const { container } = render(
      <Upload
        listType="picture-card"
        maxCount={2}
        defaultFileList={[
          { uid: '1', name: 'foto.png', status: 'done', url: 'data:image/png;base64,AA==', type: 'image/png' },
          { uid: '2', name: 'rusak.png', status: 'error', error: new Error('Terlalu besar') },
        ]}
      >
        Tambah
      </Upload>
    );
    expect(screen.getByText('Failed')).toBeInTheDocument();
    const reason = screen.getByText('Terlalu besar'); // under the tile, for everyone
    expect(reason).toHaveTextContent('Failed: Terlalu besar');
    expect(reason).not.toHaveClass('sr-only');
    expect(screen.getByText('Max 2 files')).toBeInTheDocument();
    expect(screen.queryByText('Tambah')).toBeNull();
    // the thumbnail is decorative (the name is read instead); the add tile is not a role=button li
    expect(container.querySelector('img').getAttribute('alt')).toBe('');
    expect(container.querySelector('li[role="button"]')).toBeNull();
  });

  it('uses file.alt as the picture description', () => {
    const { container } = render(<Upload listType="picture-card" defaultFileList={[{ uid: '1', name: 'f.png', status: 'done', url: 'data:image/png;base64,AA==', alt: 'Gudang depan' }]} />);
    expect(container.querySelector('img').getAttribute('alt')).toBe('Gudang depan');
  });
});
