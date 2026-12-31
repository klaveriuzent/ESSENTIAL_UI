// DatePicker, RangePicker and TimePicker: loose typing in the locale format, messages for wrong input, the named
// calendar grid, month / year views, and the extra keys.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import TimePicker from '@/components/TimePicker/TimePicker.tsx';
import Form from '@/components/Form/Form.tsx';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const id = (ui) => <ConfigProvider locale={idID}>{ui}</ConfigProvider>;
const active = (input) => document.getElementById(input.getAttribute('aria-activedescendant'));

describe('DatePicker typing in the locale format', { timeout: 20000 }, () => {
  it.each(['25/12/2026', '25-12-26', '25.12.2026', '2026-12-25'])('reads %s as 2026-12-25 and shows 25/12/2026', async (typed) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(id(<DatePicker aria-label="Tanggal" onChange={onChange} />));
    const input = screen.getByRole('combobox', { name: 'Tanggal' });
    await user.type(input, typed);
    await user.keyboard('{Tab}');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-25', '2026-12-25');
    expect(input).toHaveValue('25/12/2026');
  }, 15000);

  it('a day that does not exist stays, with a suggestion, aria-invalid and aria-describedby', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(id(<DatePicker aria-label="Tanggal" onChange={onChange} />));
    const input = screen.getByRole('combobox', { name: 'Tanggal' });
    await user.type(input, '31/02/2026');
    await user.keyboard('{Tab}');
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('31/02/2026');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('31/02/2026 tidak ada. Maksudnya 28/02/2026?');
    expect(input.getAttribute('aria-describedby').split(' ')).toContain(alert.id);
    // the format hint is linked too
    expect(input).toHaveAccessibleDescription(/Format: hh\/bb\/tttt/);
    // typing again clears the message
    await user.type(input, '{Backspace}');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a date past max names the limit', async () => {
    const user = userEvent.setup();
    render(id(<DatePicker aria-label="Tanggal" max="2026-06-30" />));
    await user.type(screen.getByRole('combobox'), '01/07/2026');
    await user.keyboard('{Tab}');
    expect(screen.getByRole('alert')).toHaveTextContent('Paling akhir 30/06/2026.');
  });
});

describe('DatePicker calendar grid', { timeout: 20000 }, () => {
  it('has rows, full weekday names from Monday (id_ID) and full day names on the arrow day', async () => {
    const user = userEvent.setup();
    render(id(<DatePicker aria-label="Tanggal" defaultValue="2026-12-02" />));
    const input = screen.getByRole('combobox');
    await user.click(input);
    const grid = screen.getByRole('grid');
    const rows = within(grid).getAllByRole('row');
    expect(rows).toHaveLength(7);
    const headers = within(rows[0]).getAllByRole('columnheader');
    expect(headers[0]).toHaveAccessibleName('Senin');
    expect(headers[6]).toHaveAccessibleName('Minggu');
    expect(within(rows[1]).getAllByRole('gridcell')).toHaveLength(7);
    await user.keyboard('{ArrowRight}');
    expect(active(input)).toHaveAccessibleName('Kamis, 3 Desember 2026');
    await user.keyboard('{ArrowLeft}');
    expect(active(input)).toHaveAccessibleName('Rabu, 2 Desember 2026, terpilih');
    // Home / End: start and end of the week (Monday .. Sunday)
    await user.keyboard('{Home}');
    expect(active(input)).toHaveAccessibleName(/^Senin, 30 November 2026/);
    await user.keyboard('{End}');
    expect(active(input)).toHaveAccessibleName(/^Minggu, 6 Desember 2026/);
  });

  it('a blocked day says why (disabledDate reason) and cannot be picked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-15" disabledDate={(d) => (d === '2026-03-17' ? 'Public holiday' : false)} onChange={onChange} />);
    await user.click(screen.getByRole('combobox'));
    const cell = screen.getByRole('gridcell', { name: 'Tuesday, 17 March 2026, Public holiday' });
    expect(cell).toHaveAttribute('aria-disabled', 'true');
    await user.click(cell);
    expect(onChange).not.toHaveBeenCalled();
    expect(within(screen.getByRole('dialog')).getByText('Public holiday')).toBeInTheDocument();
  });

  it('the title opens the month view, then the year view (birth dates)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Tanggal lahir" defaultValue="2026-03-15" onChange={onChange} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.click(screen.getByRole('button', { name: /Mar 2026, Choose month and year/ }));
    await user.click(screen.getByRole('button', { name: /^2026, Choose month and year/ }));
    expect(screen.getByRole('gridcell', { name: '2016' })).toBeInTheDocument();
    // 2016-2027 -> 2004-2015 -> 1992-2003 -> 1980-1991
    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: 'Previous 12 years' }));
    await user.click(screen.getByRole('gridcell', { name: '1990' }));
    await user.click(screen.getByRole('gridcell', { name: 'June 1990' }));
    await user.click(screen.getByRole('gridcell', { name: 'Friday, 15 June 1990' }));
    expect(onChange).toHaveBeenLastCalledWith('1990-06-15', '1990-06-15');
  }, 15000);

  it('keyboard in the month view: arrows, Enter goes to the days, Esc goes back', async () => {
    const user = userEvent.setup();
    render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-15" />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.click(screen.getByRole('button', { name: /Choose month and year/ }));
    expect(active(input)).toHaveAccessibleName('March 2026, selected');
    await user.keyboard('{ArrowDown}');
    expect(active(input)).toHaveAccessibleName('June 2026');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog', { name: 'Jun 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Choose month and year/ }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Jun 2026' })).toBeInTheDocument();
  });

  it('picker="month" picks a month from its own panel and reads typed months', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(id(<DatePicker picker="month" aria-label="Periode" onChange={onChange} />));
    const input = screen.getByRole('combobox', { name: 'Periode' });
    await user.type(input, '3/2027');
    await user.keyboard('{Tab}');
    expect(onChange).toHaveBeenLastCalledWith('2027-03', '2027-03');
    expect(input).toHaveValue('03/2027');
    await user.click(input);
    await user.click(screen.getByRole('gridcell', { name: 'Mei 2027' }));
    expect(onChange).toHaveBeenLastCalledWith('2027-05', '2027-05');
  });
});

describe('RangePicker names and typing', { timeout: 20000 }, () => {
  it('names the group, both inputs and the dialog', async () => {
    const user = userEvent.setup();
    render(id(<DatePicker.RangePicker />));
    expect(screen.getByRole('group', { name: 'Rentang tanggal' })).toBeInTheDocument();
    const start = screen.getByRole('combobox', { name: 'Tanggal mulai' });
    expect(screen.getByRole('combobox', { name: 'Tanggal selesai' })).toBeInTheDocument();
    await user.click(start);
    expect(screen.getByRole('dialog', { name: 'Rentang tanggal' })).toBeInTheDocument();
  });

  it('inside Form.Item each input name joins the label', () => {
    render(
      id(
        <Form>
          <Form.Item name="periode" label="Periode laporan">
            <DatePicker.RangePicker />
          </Form.Item>
        </Form>
      )
    );
    expect(screen.getByRole('combobox', { name: 'Periode laporan Tanggal mulai' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Periode laporan Tanggal selesai' })).toBeInTheDocument();
  });

  it('reads dd/mm/yyyy in both inputs and shows a message for a wrong one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      id(
        <>
          <DatePicker.RangePicker onChange={onChange} />
          <button type="button">lain</button>
        </>
      )
    );
    const start = screen.getByRole('combobox', { name: 'Tanggal mulai' });
    const end = screen.getByRole('combobox', { name: 'Tanggal selesai' });
    await user.type(start, '01/12/2026');
    await user.type(end, '31/12/26');
    await user.keyboard('{Tab}');
    expect(onChange).toHaveBeenLastCalledWith(['2026-12-01', '2026-12-31'], ['2026-12-01', '2026-12-31']);
    expect(start).toHaveValue('01/12/2026');
    await user.clear(end);
    await user.type(end, '32/12/2026');
    await user.click(screen.getByRole('button', { name: 'lain' }));
    expect(screen.getByRole('alert')).toHaveTextContent('32/12/2026 bukan tanggal yang benar.');
    expect(end).toHaveAttribute('aria-invalid', 'true');
  }, 20000);

  it('presets follow the locale week start (Monday in id_ID)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(id(<DatePicker.RangePicker presets={['thisWeek']} onChange={onChange} />));
    await user.click(screen.getByRole('combobox', { name: 'Tanggal mulai' }));
    await user.click(screen.getByRole('button', { name: 'Minggu ini' }));
    const [a, b] = onChange.mock.calls[0][0];
    expect(new Date(`${a}T00:00`).getDay()).toBe(1);
    expect(new Date(`${b}T00:00`).getDay()).toBe(0);
  });
});

describe('TimePicker messages and keys', { timeout: 20000 }, () => {
  it('a typed text that is not a time stays with a message', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(id(<TimePicker aria-label="Jam" onChange={onChange} />));
    const input = screen.getByRole('combobox', { name: 'Jam' });
    await user.type(input, '25:99');
    await user.keyboard('{Tab}');
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('25:99');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('25:99 bukan jam yang benar.');
    expect(input.getAttribute('aria-describedby')).toContain(screen.getByRole('alert').id);
  });

  it('a time before min names the limit', async () => {
    const user = userEvent.setup();
    render(id(<TimePicker aria-label="Jam" min="08:00" />));
    await user.type(screen.getByRole('combobox'), '07:30');
    await user.keyboard('{Tab}');
    expect(screen.getByRole('alert')).toHaveTextContent('Paling awal 08.00.');
  });

  it('Home / End / PageDown move in the column', async () => {
    const user = userEvent.setup();
    render(<TimePicker aria-label="Jam" defaultValue="08:30" />);
    const input = screen.getByRole('combobox');
    input.focus();
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{End}');
    expect(active(input)).toHaveTextContent('23');
    await user.keyboard('{Home}');
    expect(active(input)).toHaveTextContent('00');
    await user.keyboard('{PageDown}');
    expect(active(input)).toHaveTextContent('05');
  });
});
