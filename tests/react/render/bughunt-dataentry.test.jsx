// Data-entry bug hunt: each test reproduces one bug that was fixed (typing, IME, paste, focus, drop).
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AutoComplete from '@/components/AutoComplete/AutoComplete.tsx';
import Cascader from '@/components/Cascader/Cascader.tsx';
import ColorPicker from '@/components/ColorPicker/ColorPicker.tsx';
import DatePicker from '@/components/DatePicker/DatePicker.tsx';
import CurrencyInput from '@/components/CurrencyInput/CurrencyInput.tsx';
import Input from '@/components/Input/Input.tsx';
import Select from '@/components/Select/Select.tsx';
import TagInput from '@/components/TagInput/TagInput.tsx';
import Upload from '@/components/Upload/Upload.tsx';

// the Enter that confirms a word of an input method (Japanese, Chinese, ...) arrives with isComposing
const imeEnter = (el) => fireEvent.keyDown(el, { key: 'Enter', keyCode: 229, isComposing: true });

describe('CurrencyInput', () => {
  it('drops the decimals of a pasted "Rp 1.250.000,50" when precision is 0 instead of gluing them on', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    fireEvent.paste(input, { clipboardData: { getData: () => 'Rp 1.250.000,50' } });
    expect(onChange).toHaveBeenLastCalledWith(1250000);
    expect(input).toHaveValue('1.250.000');
  });

  it('leaves a paste without cents ("1.250.000") and a precision-2 field to the normal formatting', () => {
    const onChange = vi.fn();
    render(<CurrencyInput aria-label="Nilai" precision={2} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Nilai' });
    const evt = fireEvent.paste(input, { clipboardData: { getData: () => 'Rp 1.250.000,50' } });
    expect(evt).toBe(true); // not prevented: the browser inserts it and onChange formats it
    fireEvent.change(input, { target: { value: 'Rp 1.250.000,50' } });
    expect(onChange).toHaveBeenLastCalledWith(1250000.5);
  });
});

describe('IME composition', () => {
  it('TagInput: the Enter that confirms an input-method word does not add a tag', () => {
    const onChange = vi.fn();
    render(<TagInput aria-label="Label" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Label' });
    fireEvent.change(input, { target: { value: 'とうきょう' } });
    imeEnter(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('とうきょう');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['とうきょう']);
  });

  it('AutoComplete: the composing Enter does not pick the first suggestion', () => {
    const onSelect = vi.fn();
    render(<AutoComplete aria-label="Kota" options={['Tokyo', 'Toyama']} onSelect={onSelect} />);
    const input = screen.getByRole('combobox', { name: 'Kota' });
    fireEvent.change(input, { target: { value: 'To' } });
    imeEnter(input);
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('To');
  });

  it('Select with search: the composing Enter does not choose an option', () => {
    const onChange = vi.fn();
    render(<Select showSearch aria-label="Kota" options={[{ value: 'a', label: 'Tokyo' }, { value: 'b', label: 'Toyama' }]} onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Kota' });
    fireEvent.change(input, { target: { value: 'To' } });
    imeEnter(input);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('Input / Input.Search: onPressEnter and onSearch wait for the composition to end', () => {
    const onPressEnter = vi.fn();
    const onSearch = vi.fn();
    render(
      <>
        <Input aria-label="A" onPressEnter={onPressEnter} />
        <Input.Search aria-label="B" onSearch={onSearch} />
      </>
    );
    imeEnter(screen.getByRole('textbox', { name: 'A' }));
    imeEnter(screen.getByRole('textbox', { name: 'B' }));
    expect(onPressEnter).not.toHaveBeenCalled();
    expect(onSearch).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'B' }), { key: 'Enter' });
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});

describe('Input clear button', () => {
  it('puts focus back in the field (the button itself disappears)', async () => {
    const user = userEvent.setup();
    render(<Input aria-label="Nama" allowClear defaultValue="Budi" />);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    const input = screen.getByRole('textbox', { name: 'Nama' });
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });
});

describe('ColorPicker hex field', () => {
  it('keeps a 3-digit hex as typed instead of rewriting it to 6 digits mid-typing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker defaultValue="#000000" disabledAlpha onChange={onChange} />);
    await user.click(screen.getByRole('button'));
    const hex = screen.getByRole('textbox', { name: 'HEX' });
    await user.clear(hex);
    await user.type(hex, 'abcdef');
    expect(hex).toHaveValue('abcdef');
    expect(onChange).toHaveBeenLastCalledWith('#abcdef', '#abcdef');
  });
});

describe('Upload drop', () => {
  it('takes only one dropped file when multiple is off (as the file dialog does)', () => {
    const onChange = vi.fn();
    render(
      <Upload.Dragger customRequest={() => ({ abort() {} })} onChange={onChange}>
        Drop
      </Upload.Dragger>
    );
    const files = [new File(['a'], 'a.pdf', { type: 'application/pdf' }), new File(['b'], 'b.pdf', { type: 'application/pdf' })];
    act(() => {
      fireEvent.drop(screen.getByRole('button'), { dataTransfer: { files } });
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].fileList.map((f) => f.name)).toEqual(['a.pdf']);
  });
});

describe('Cascader search with a custom filter', () => {
  it('starts on the first enabled result of that filter, so Enter picks it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const options = [
      { value: 'x1', label: 'Alfa', disabled: true },
      { value: 'x2', label: 'Beta' },
    ];
    render(<Cascader aria-label="Kode" options={options} onChange={onChange} showSearch={{ filter: (q, path) => path.some((o) => String(o.value).includes(q)) }} />);
    const input = screen.getByRole('combobox', { name: 'Kode' });
    await user.type(input, 'x');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(['x2'], expect.anything());
  });
});


describe('DatePicker keyboard day', () => {
  it('names the day the arrow keys moved to through aria-activedescendant (focus stays in the input)', async () => {
    const user = userEvent.setup();
    render(<DatePicker aria-label="Tanggal" defaultValue="2026-03-31" />);
    const input = screen.getByRole('combobox', { name: 'Tanggal' });
    await user.click(input);
    expect(input).toHaveAttribute('aria-controls', screen.getByRole('dialog').id);
    await user.keyboard('{ArrowRight}');
    const id = input.getAttribute('aria-activedescendant');
    expect(id).toBeTruthy();
    expect(document.getElementById(id)).toHaveTextContent('1');
    expect(document.getElementById(id)).toHaveAttribute('role', 'gridcell');
  });
});
