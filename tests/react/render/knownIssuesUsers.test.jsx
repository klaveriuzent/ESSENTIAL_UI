import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  ApprovalInbox,
  Card,
  Carousel,
  Chat,
  ConfigProvider,
  DatePicker,
  DocumentHeader,
  Modal,
  Popover,
  ReasonModal,
  Scheduler,
  Select,
  Statistic,
  SwipeAction,
  TimePicker,
} from '@/components';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const later = () => {
  let settle;
  const promise = new Promise((r) => (settle = r));
  return { promise, settle };
};

describe('RangePicker: one end typed past the other', () => {
  it('keeps both texts and says what is wrong instead of swapping', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker.RangePicker aria-label="Periode" defaultValue={['2026-01-05', '2026-01-10']} onChange={onChange} />);
    const [start, end] = screen.getAllByRole('combobox');
    await user.clear(start);
    await user.type(start, '2026-02-01{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    expect(start).toHaveValue('2026-02-01');
    expect(end).toHaveValue('2026-01-10');
    expect(screen.getByText('The end date is before the start date.')).toBeInTheDocument();
    await user.clear(end);
    await user.type(end, '2026-02-08{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['2026-02-01', '2026-02-08'], ['2026-02-01', '2026-02-08']);
  });
});

describe('TimePicker separator', () => {
  it('Indonesian writes 09.00; the value and timeString keep the colon', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ConfigProvider locale={idID}>
        <TimePicker aria-label="Jam" defaultValue="09:00" onChange={onChange} />
      </ConfigProvider>,
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('09.00');
    await user.clear(input);
    await user.type(input, '10:30{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('10:30', '10:30');
    expect(input).toHaveValue('10.30');
  });
});

describe('Modal on phones', () => {
  it('the close button stays in view like the header', () => {
    render(<Modal open title="Barang" onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: 'Close' }).className).toContain('max-sm:sticky');
  });
});

describe('Chat', () => {
  it('does not invite to write when nobody can', () => {
    const { rerender } = render(<Chat messages={[]} onSend={() => {}} />);
    expect(screen.getByText(/Say hello/)).toBeInTheDocument();
    rerender(<Chat messages={[]} onSend={() => {}} disabled />);
    expect(screen.queryByText(/Say hello/)).toBeNull();
    expect(screen.getByText('No messages yet.')).toBeInTheDocument();
    rerender(<Chat messages={[]} locale={{ empty: 'Kosong' }} />);
    expect(screen.getByText('Kosong')).toBeInTheDocument();
  });
});

describe('Card and Statistic', () => {
  it('many actions wrap', () => {
    const { container } = render(<Card actions={['Ubah', 'Hapus', 'Bagikan']} />);
    expect(container.querySelector('[data-slot="card-actions"]').className).toContain('flex-wrap');
  });

  it('shows plain numbers and only breaks between groups', () => {
    const { container, rerender } = render(<Statistic value={0.1 + 0.2} />);
    const value = () => container.querySelector('[data-slot="statistic-value"]');
    expect(value().textContent).toMatch(/^0[.,]3$/);
    rerender(<Statistic value={1e21} />);
    expect(value().textContent).toBe('1,000,000,000,000,000,000,000');
    rerender(<Statistic value={0.0000001} />);
    expect(value().textContent).toMatch(/^0[.,]0000001$/);
    rerender(<Statistic value={1250000} />);
    expect(value().querySelectorAll('wbr')).toHaveLength(2);
    expect(value().textContent).toBe('1,250,000');
  });
});

describe('Carousel', () => {
  it('a click while a move runs is done afterwards', async () => {
    const user = userEvent.setup();
    const afterChange = vi.fn();
    render(
      <Carousel arrows speed={400} afterChange={afterChange}>
        {['A', 'B', 'C', 'D'].map((t) => (
          <div key={t}>{t}</div>
        ))}
      </Carousel>,
    );
    const next = screen.getByRole('button', { name: /next/i });
    await user.click(next);
    await user.click(next);
    await user.click(next);
    await waitFor(() => expect(afterChange).toHaveBeenLastCalledWith(3), { timeout: 3000 });
    expect(afterChange).toHaveBeenCalledTimes(2);
  });
});

describe('DocumentHeader', () => {
  it('a loading action is locked in the menu too', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<DocumentHeader number="PO-1" actions={[{ key: 'x', label: 'Kirim ulang', overflow: true, loading: true, onClick }]} />);
    await user.click(screen.getByRole('button', { name: /more/i }));
    const item = await screen.findByRole('menuitem', { name: /Kirim ulang/ });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(item);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('text on custom colors', () => {
  it('SwipeAction and Scheduler pick a readable text color', () => {
    const { container } = render(
      <SwipeAction rightActions={[{ key: 'a', text: 'Arsip', color: '#fde047' }]}>
        <div>Baris</div>
      </SwipeAction>,
    );
    expect([...container.querySelectorAll('[style]')].some((el) => /^(#000|rgb\(0, 0, 0\))$/.test(el.style.color))).toBe(true);
    const day = '2026-03-02';
    render(<Scheduler resources={[{ key: 'r', title: 'Ruang A' }]} date={day} views={['day']} events={[{ key: 'e', resource: 'r', start: `${day}T09:00`, end: `${day}T10:00`, title: 'Rapat', color: '#fde047' }]} />);
    expect(document.querySelector('[data-event]').style.color).toMatch(/^(#000|rgb\(0, 0, 0\))$/);
  });
});

describe('ReasonModal while saving', () => {
  it('locks the input and says why it does not close', async () => {
    const user = userEvent.setup();
    const save = later();
    const onCancel = vi.fn();
    render(<ReasonModal open title="Tolak" reasons={['Terlalu mahal']} onOk={() => save.promise} onCancel={onCancel} okText="Tolak PR" />);
    await user.click(screen.getByRole('button', { name: 'Terlalu mahal' }));
    await user.click(screen.getByRole('button', { name: 'Tolak PR' }));
    expect(screen.getByRole('button', { name: 'Terlalu mahal' })).toBeDisabled();
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByText('Still saving. Please wait.')).toBeInTheDocument();
    await act(async () => save.settle());
    expect(screen.queryByText('Still saving. Please wait.')).toBeNull();
  });
});

describe('ApprovalInbox', () => {
  it('drops a click that lands on the next row right after one left', async () => {
    const onApprove = vi.fn();
    const all = ['PR-1', 'PR-2'].map((n) => ({ key: n, number: n, title: `Barang ${n}` }));
    function Inbox() {
      const [items, setItems] = useState(all);
      return (
        <ApprovalInbox
          items={items}
          onApprove={(keys) => {
            onApprove(keys);
            setItems((l) => l.filter((i) => !keys.includes(i.key)));
          }}
        />
      );
    }
    render(<Inbox />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Approve PR-1/ }));
    await user.click(await screen.findByRole('button', { name: /Approve PR-2/ }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    await new Promise((r) => setTimeout(r, 600));
    await user.click(screen.getByRole('button', { name: /Approve PR-2/ }));
    expect(onApprove).toHaveBeenCalledTimes(2);
  });
});

describe('Popover', () => {
  it('hides while its trigger is scrolled out of view', () => {
    render(
      <Popover open content="Isi">
        <button type="button">Buka</button>
      </Popover>,
    );
    const button = screen.getByText('Buka');
    const panel = screen.getByText('Isi').closest('[data-popup]');
    const at = (top) => (button.getBoundingClientRect = () => ({ top, bottom: top + 30, left: 10, right: 90, width: 80, height: 30, x: 10, y: top }));
    at(100);
    fireEvent.scroll(window);
    expect(panel.className).not.toMatch(/\binvisible\b/);
    at(-200);
    fireEvent.scroll(window);
    expect(panel.className).toMatch(/\binvisible\b/);
    at(100);
    fireEvent.scroll(window);
    expect(panel.className).not.toMatch(/\binvisible\b/);
  });
});

describe('Select with a plain label', () => {
  it('is named by <label htmlFor> and focused by a click on it', async () => {
    const user = userEvent.setup();
    render(
      <>
        <label htmlFor="gudang">Gudang</label>
        <Select id="gudang" options={[{ label: 'Pusat', value: 'p' }]} />
      </>,
    );
    const box = screen.getByRole('combobox', { name: 'Gudang' });
    await user.click(screen.getByText('Gudang'));
    expect(box).toHaveFocus();
    await user.click(box);
    expect(within(screen.getByRole('listbox', { name: 'Gudang' })).getByText('Pusat')).toBeInTheDocument();
  });
});
