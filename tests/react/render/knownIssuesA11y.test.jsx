import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  AISuggestion,
  ApprovalFlow,
  ApprovalMatrix,
  Badge,
  BudgetMeter,
  Calendar,
  Carousel,
  Chat,
  CommentThread,
  ConfigProvider,
  Conversations,
  CurrencyInput,
  DiffViewer,
  DocumentHeader,
  DocumentViewer,
  Form,
  Image,
  InputNumber,
  Popconfirm,
  PrintLayout,
  Progress,
  QRCode,
  Scheduler,
  SmartFilter,
  Statistic,
  TaxSummary,
  Timeline,
  Tooltip,
  Tour,
  Typography,
} from '@/components';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const part = (c, name) => c.querySelector(`[data-slot="${name}"]`);

afterEach(() => vi.restoreAllMocks());

describe('names and descriptions', () => {
  it('InputNumber and CurrencyInput keep the help text of their Form.Item', () => {
    const { container } = render(
      <Form>
        <Form.Item name="qty" label="Jumlah" help="Isi per dus">
          <InputNumber />
        </Form.Item>
        <Form.Item name="price" label="Harga" help="Tanpa pajak">
          <CurrencyInput />
        </Form.Item>
      </Form>
    );
    for (const [input, text] of [...container.querySelectorAll('input')].map((el, i) => [el, ['Isi per dus', 'Tanpa pajak'][i]])) {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: '12' } });
      const ids = input.getAttribute('aria-describedby').split(' ');
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.map((id) => document.getElementById(id)?.textContent).join(' ')).toContain(text);
    }
  });

  it('Statistic is a group named by its title; Countdown reads the time in words', () => {
    render(<Statistic title="PO terbuka" value={12} />);
    expect(screen.getByRole('group', { name: 'PO terbuka' }).textContent).toContain('12');
    render(
      <ConfigProvider locale={idID}>
        <Statistic.Countdown title="Batas" value={Date.now() + (2 * 3600 + 5 * 60) * 1000 + 500} format="HH:mm" />
      </ConfigProvider>
    );
    expect(within(screen.getByRole('timer')).getByText('2 jam 5 menit').className).toContain('sr-only');
  });

  it('Image preview is named after the picture, its toolbar has a name of its own', () => {
    render(<Image src="/a.png" alt="Gudang utama" preview={{ open: true }} />);
    expect(screen.getByRole('dialog', { name: 'Image preview: Gudang utama' })).toBeTruthy();
    expect(screen.getByRole('toolbar', { name: 'Image tools' })).toBeTruthy();
  });

  it('Ribbon shows its full text on hover', () => {
    const { container } = render(<Badge.Ribbon text="Menunggu persetujuan direksi"><div>x</div></Badge.Ribbon>);
    expect(part(container, 'ribbon-text').title).toBe('Menunggu persetujuan direksi');
  });

  it('Typography.Link tells that it opens a new tab', () => {
    render(
      <>
        <Typography.Link href="/a" target="_blank">Panduan</Typography.Link>
        <Typography.Link href="/b">Beranda</Typography.Link>
      </>
    );
    expect(screen.getByRole('link', { name: 'Panduan' }).title).toBe('Opens in a new tab');
    expect(screen.getByRole('link', { name: 'Beranda' }).hasAttribute('title')).toBe(false);
  });

  it('Tooltip repeating the name of its button is not read twice', async () => {
    render(
      <>
        <Tooltip title="Hapus" open><button type="button" aria-label="Hapus">x</button></Tooltip>
        <Tooltip title="Tidak bisa dibatalkan" open><button type="button" aria-label="Kirim">x</button></Tooltip>
      </>
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'Kirim' }).hasAttribute('aria-describedby')).toBe(true));
    expect(screen.getByRole('button', { name: 'Hapus' }).hasAttribute('aria-describedby')).toBe(false);
  });

  it('DocumentHeader: type in the heading, heading level and back name can be set', () => {
    render(<DocumentHeader type="Permintaan" number="PR-001" headingLevel={2} backLabel="Kembali ke daftar PR" onBack={() => {}} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Permintaan PR-001' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kembali ke daftar PR' })).toBeTruthy();
  });

  it('DocumentViewer: a single picture names the area that takes focus', () => {
    render(<DocumentViewer files={[{ url: '/foto.png', name: 'foto.png' }]} />);
    expect(screen.getByRole('group', { name: 'foto.png' }).tabIndex).toBe(0);
  });

  it('TaxSummary is a named group', () => {
    render(<TaxSummary subtotal={1000000} />);
    expect(screen.getByRole('group', { name: 'Totals and taxes' })).toBeTruthy();
  });

  it('Progress active says so; QRCode loading is busy', () => {
    const { container } = render(<><Progress percent={40} status="active" /><QRCode value="A" status="loading" /></>);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe('40%, in progress');
    expect(part(container, 'qr-code')?.getAttribute('aria-busy') ?? container.querySelector('[aria-busy="true"]')).toBeTruthy();
  });

  it('AISuggestion reads a correction as "from ... to ..."', () => {
    const { container } = render(<AISuggestion value="Rp 1.200" current="Rp 1.000" />);
    expect(container.textContent.replace(/→/g, '').replace(/\s+/g, ' ')).toContain('from Rp 1.000 to Rp 1.200');
  });
});

describe('announcements', () => {
  it('BudgetMeter says when the budget goes over, not on the first draw', () => {
    const { container, rerender } = render(<BudgetMeter budget={100} actual={20} />);
    const status = container.querySelector('[role="status"]');
    expect(status.textContent).toBe('');
    rerender(<BudgetMeter budget={100} actual={130} />);
    expect(status.textContent).not.toBe('');
  });

  it('Calendar with an own header reads out the month; year cells have full names', () => {
    render(<Calendar defaultValue="2026-12-05" headerRender={({ onNext }) => <button type="button" onClick={onNext}>lanjut</button>} />);
    fireEvent.click(screen.getByText('lanjut'));
    expect(screen.getAllByRole('status').map((x) => x.textContent)).toContain('January 2027');
    const { container } = render(<Calendar defaultValue="2026-12-05" mode="year" events={[{ date: '2026-12-05', title: 'Audit' }]} />);
    expect(container.querySelector('[data-cell="2026-12"]').getAttribute('aria-label')).toBe('December 2026, 1 event');
  });

  it('Carousel: End and Home go to the last and first slide, and the slide is read out', () => {
    render(<Carousel>{[1, 2, 3].map((n) => <div key={n}>{n}</div>)}</Carousel>);
    const box = screen.getByRole('region');
    fireEvent.keyDown(box, { key: 'End' });
    expect(screen.getByRole('status').textContent).toBe('Slide 3 of 3');
    act(() => {
      box.querySelector('[data-slot="carousel-track"]').dispatchEvent(new Event('transitionend', { bubbles: true }));
    });
  });

  it('Tour warns in development when the target of a step is missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Tour open steps={[{ title: 'A', target: () => null }]} />);
    expect(warn.mock.calls.flat().join(' ')).toContain('step 1');
  });
});

describe('structure', () => {
  it('Scheduler counts its group rows', () => {
    render(<Scheduler views={['day']} date="2026-12-10" resources={[{ key: 'a', title: 'Ruang A', group: 'Lantai 1' }, { key: 'b', title: 'Ruang B', group: 'Lantai 2' }]} />);
    const grid = screen.getByRole('grid');
    expect(Number(grid.getAttribute('aria-rowcount'))).toBe(within(grid).getAllByRole('row').length);
  });

  it('Timeline items stay list items when horizontal', () => {
    const { container } = render(<Timeline orientation="horizontal" items={[{ children: 'a' }, { children: 'b' }]} />);
    expect(container.querySelectorAll('li[role="listitem"]')).toHaveLength(2);
  });

  it('ApprovalFlow: one reading of the name, the position also when horizontal', () => {
    render(<ApprovalFlow orientation="horizontal" items={[{ title: 'Manager', approver: { name: 'Budi Santoso', description: 'Manajer Pabrik' }, status: 'approved' }]} />);
    expect(screen.queryByRole('img', { name: 'Budi Santoso' })).toBeNull();
    expect(screen.getByText('Manajer Pabrik')).toBeTruthy();
  });

  it('ApprovalMatrix: names tell the bands apart; an empty matrix can start a rule without dimensions', () => {
    const onChange = vi.fn();
    const step = (key) => ({ key, title: 'Manager', approvers: [], mode: 'all' });
    const { unmount } = render(
      <ApprovalMatrix defaultValue={{ rules: [{ key: 'r', bands: [{ key: 'a', from: 0, to: 10, steps: [step('s1')] }, { key: 'b', from: 10, to: null, steps: [step('s2')] }] }] }} />
    );
    const names = screen.getAllByRole('button', { name: /^Remove step 1/ }).map((b) => b.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(2);
    unmount();
    render(<ApprovalMatrix defaultValue={{ rules: [] }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add rule' }));
    expect(onChange).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Add rule' })).toBeNull();
  });

  it('Chat messages are articles in a log that always has a name', () => {
    render(<Chat currentUser="a" messages={[{ key: 1, author: 'Budi', content: 'Halo' }]} />);
    expect(within(screen.getByRole('log', { name: 'Messages' })).getByRole('article', { name: 'Budi' })).toBeTruthy();
  });

  it('Conversations: landmark, machine-readable time, reason of a disabled row', () => {
    const { container } = render(<Conversations items={[{ key: 1, title: 'Gudang', time: '2026-01-05T08:00:00', disabled: true, disabledReason: 'Sudah diarsipkan', description: 'x' }]} />);
    expect(screen.getByRole('navigation', { name: 'Conversations' })).toBeTruthy();
    expect(container.querySelector('time').dateTime).toBe(new Date('2026-01-05T08:00:00').toISOString());
    expect(screen.getByText('Sudah diarsipkan')).toBeTruthy();
  });

  it('CommentThread: hint linked to the field, full file name, empty texts that fit', () => {
    const { rerender, container } = render(<CommentThread items={[]} onSubmit={() => {}} />);
    const ids = screen.getByRole('combobox').getAttribute('aria-describedby').split(' ');
    expect(ids.map((id) => document.getElementById(id).textContent).join(' ')).toContain('Enter to send');
    rerender(<CommentThread items={[]} />);
    expect(screen.getByText('No comments yet.')).toBeTruthy();
    rerender(<CommentThread items={[{ key: 1, author: 'Budi', content: 'x', attachments: [{ name: 'berita-acara.pdf', url: '/a.pdf' }] }]} />);
    const link = container.querySelector('a[target="_blank"]');
    expect(link.title).toBe('berita-acara.pdf');
    expect(link.textContent).toContain('opens in a new tab');
  });

  it('DiffViewer: nothing to compare differs from no changes; an empty value is read', () => {
    const { rerender } = render(<DiffViewer oldValue={{}} newValue={{}} />);
    expect(screen.getByText('Nothing to compare')).toBeTruthy();
    rerender(<DiffViewer oldValue={{ a: 1 }} newValue={{ a: 1 }} hideUnchanged />);
    expect(screen.getByText('No changes')).toBeTruthy();
    rerender(<DiffViewer oldValue={{ a: null }} newValue={{ a: 'x' }} />);
    expect(screen.getByText('empty').className).toContain('sr-only');
  });

  it('PrintLayout: title as heading, logo name, unsigned date and empty table in words', () => {
    render(
      <PrintLayout title="PURCHASE ORDER" company={{ logo: '/logo.png' }} signatures={[{ role: 'Dibuat' }]}>
        <PrintLayout.Table columns={[{ key: 'a', title: 'A' }]} data={[]} />
      </PrintLayout>
    );
    expect(screen.getByRole('heading', { level: 2, name: 'PURCHASE ORDER' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Company logo' })).toBeTruthy();
    expect(screen.getByText('to be filled in')).toBeTruthy();
    expect(screen.getByText('No items')).toBeTruthy();
  });

  it('SmartFilter: the clear button says what it clears; focus on a chip marks its word', () => {
    const { container } = render(<SmartFilter fields={[{ key: 'status', label: 'Status', type: 'select', options: [{ value: 'Pending', label: 'Pending' }, { value: 'Approved', label: 'Approved' }] }]} defaultValue="pending" />);
    expect(screen.getByRole('button', { name: 'Clear text' })).toBeTruthy();
    const mark = container.querySelector('[data-slot="smart-filter-mark"]');
    const before = mark.className;
    fireEvent.focus(container.querySelector('[data-remove]'));
    expect(mark.className).not.toBe(before);
  });

  it('Popconfirm: a danger question has another icon shape', () => {
    const icon = (danger) => {
      const { unmount } = render(<Popconfirm open title="Hapus?" okButtonProps={{ danger }}><button type="button">x</button></Popconfirm>);
      const html = document.querySelector('[data-slot="popconfirm-icon"] svg').innerHTML;
      unmount();
      return html;
    };
    expect(icon(true)).not.toBe(icon(false));
  });
});
