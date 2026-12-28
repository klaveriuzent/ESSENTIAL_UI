// Customization contract of the choice and picker fields: Checkbox, Radio, Switch, Slider, Rate, Upload,
// Signature, Transfer and Calendar. data-slot on every part, classNames / styles per part, ConfigProvider
// `components` presets, and the props added with it.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Form from '@/components/Form/Form.tsx';
import Checkbox from '@/components/Checkbox/Checkbox.tsx';
import Radio from '@/components/Radio/Radio.tsx';
import Switch from '@/components/Switch/Switch.tsx';
import Slider from '@/components/Slider/Slider.tsx';
import Rate from '@/components/Rate/Rate.tsx';
import Upload from '@/components/Upload/Upload.tsx';
import Signature from '@/components/Signature/Signature.tsx';
import Transfer from '@/components/Transfer/Transfer.tsx';
import Calendar from '@/components/Calendar/Calendar.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('Checkbox', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Checkbox
        className="gap-4 mb-1"
        style={{ marginTop: 3 }}
        classNames={{ control: 'rounded-full', indicator: 'text-yellow-300', label: 'font-semibold' }}
        styles={{ label: { color: 'red' } }}
        name="agree"
        data-testid="agree"
        aria-describedby="hint"
      >
        I agree
      </Checkbox>
    );
    const root = part(container, 'checkbox');
    expect(root.tagName).toBe('LABEL');
    expect(root.className).toContain('gap-4');
    expect(root.className).not.toContain('gap-2');
    expect(root.style.marginTop).toBe('3px');
    const control = part(container, 'checkbox-control');
    expect(control.tagName).toBe('INPUT');
    expect(control.className).toContain('rounded-full');
    expect(control.className).not.toContain('rounded-[5px]');
    // rest still reaches the native input
    expect(control.getAttribute('name')).toBe('agree');
    expect(control.getAttribute('aria-describedby')).toBe('hint');
    expect(screen.getByTestId('agree')).toBe(control);
    expect(parts(container, 'checkbox-indicator')).toHaveLength(2);
    expect(part(container, 'checkbox-indicator').getAttribute('class')).toContain('text-yellow-300');
    expect(part(container, 'checkbox-label').className).toContain('font-semibold');
    expect(part(container, 'checkbox-label').style.color).toBe('red');
  });

  it('Group: root and item parts, rest on the root', () => {
    const { container } = render(
      <Checkbox.Group
        options={['A', 'B']}
        data-testid="grp"
        className="gap-x-8"
        classNames={{ item: 'text-primary' }}
        styles={{ item: { padding: 2 } }}
        aria-label="Pick"
      />
    );
    const root = part(container, 'checkbox-group');
    expect(root).toBe(screen.getByTestId('grp'));
    expect(root.className).toContain('gap-x-8');
    expect(root.className).not.toContain('gap-x-4');
    const items = parts(container, 'checkbox');
    expect(items).toHaveLength(2);
    items.forEach((i) => {
      expect(i.className).toContain('text-primary');
      expect(i.style.padding).toBe('2px');
    });
  });

  it('presets from ConfigProvider; own props and Form win', () => {
    const { container } = render(
      <ConfigProvider components={{ Checkbox: { disabled: true, classNames: { label: 'italic' } }, 'Checkbox.Group': { className: 'flex-col' } }}>
        <Checkbox>a</Checkbox>
        <Checkbox disabled={false} classNames={{ label: 'not-italic' }}>
          b
        </Checkbox>
        <Form disabled={false}>
          <Checkbox>c</Checkbox>
        </Form>
        <Checkbox.Group options={['x']} />
      </ConfigProvider>
    );
    const [a, b, c] = parts(container, 'checkbox-control');
    expect(a).toBeDisabled();
    expect(b).not.toBeDisabled();
    expect(c).not.toBeDisabled();
    const labels = parts(container, 'checkbox-label');
    expect(labels[0].className).toContain('italic');
    expect(labels[1].className).toContain('not-italic');
    expect(part(container, 'checkbox-group').className).toContain('flex-col');
  });
});

describe('Radio', () => {
  it('marks its parts; group items take classNames.item', () => {
    const { container } = render(
      <Radio.Group
        options={['A', 'B']}
        defaultValue="A"
        data-testid="rg"
        classNames={{ item: 'text-lg' }}
      />
    );
    expect(part(container, 'radio-group')).toBe(screen.getByTestId('rg'));
    const items = parts(container, 'radio');
    expect(items).toHaveLength(2);
    expect(items[0].className).toContain('text-lg');
    expect(part(items[0], 'radio-control').tagName).toBe('INPUT');
    expect(part(items[0], 'radio-indicator')).not.toBeNull();
    expect(part(items[0], 'radio-label').textContent).toBe('A');
  });

  it('single radio: classNames / styles, rest on the input', () => {
    const { container } = render(
      <Radio className="mr-4" classNames={{ control: 'size-6', indicator: 'size-3' }} styles={{ label: { fontWeight: 700 } }} aria-describedby="h">
        Yes
      </Radio>
    );
    expect(part(container, 'radio').className).toContain('mr-4');
    const control = part(container, 'radio-control');
    expect(control.className).toContain('size-6');
    expect(control.className).not.toContain('size-[18px]');
    expect(control.getAttribute('aria-describedby')).toBe('h');
    expect(part(container, 'radio-indicator').className).toContain('size-3');
    expect(part(container, 'radio-label').style.fontWeight).toBe('700');
  });

  it('button radios: solid style, Radio.Button preset, Radio.Group preset size; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ 'Radio.Group': { size: 'large' }, 'Radio.Button': { className: 'px-6' } }}>
        <Radio.Group optionType="button" buttonStyle="solid" defaultValue="a">
          <Radio.Button value="a">A</Radio.Button>
          <Radio.Button value="b" className="px-2">
            B
          </Radio.Button>
        </Radio.Group>
        <Radio.Group optionType="button" size="small" options={['x']} />
      </ConfigProvider>
    );
    const [a, b, x] = parts(container, 'radio');
    expect(a.className).toContain('bg-primary');
    expect(a.className).toContain('h-9');
    expect(a.className).toContain('px-6');
    expect(b.className).toContain('px-2');
    expect(b.className).not.toContain('px-6');
    expect(x.className).toContain('min-h-6');
    expect(part(a, 'radio-control').className).toContain('sr-only');
  });
});

describe('Switch', () => {
  it('marks root, label and thumb; rest reaches the button', () => {
    const { container } = render(
      <Switch
        defaultChecked
        checkedChildren="On"
        className="bg-success"
        classNames={{ thumb: 'bg-yellow-100', label: 'font-bold' }}
        styles={{ root: { minWidth: 60 } }}
        data-testid="sw"
        title="Toggle"
        aria-label="Active"
      />
    );
    const root = part(container, 'switch');
    expect(root).toBe(screen.getByTestId('sw'));
    expect(root.getAttribute('title')).toBe('Toggle');
    expect(root.className).toContain('bg-success');
    expect(root.className).not.toContain('bg-primary');
    expect(root.style.minWidth).toBe('60px');
    expect(part(container, 'switch-thumb').className).toContain('bg-yellow-100');
    expect(part(container, 'switch-thumb').className).not.toContain('bg-white');
    expect(part(container, 'switch-label').textContent).toBe('On');
  });

  it('segmented options, loading busy state and presets', async () => {
    const { container } = render(
      <ConfigProvider components={{ Switch: { variant: 'segmented', classNames: { option: 'uppercase' } } }}>
        <Switch aria-label="lang" />
        <Switch aria-label="pill" variant="pill" loading />
      </ConfigProvider>
    );
    const [seg, pill] = parts(container, 'switch');
    expect(parts(seg, 'switch-option')).toHaveLength(2);
    expect(part(seg, 'switch-option').className).toContain('uppercase');
    expect(part(pill, 'switch-thumb')).not.toBeNull();
    expect(pill).toHaveAttribute('aria-busy', 'true');
    // loading keeps focus: aria-disabled instead of the native disabled
    expect(pill).toHaveAttribute('aria-disabled', 'true');
    expect(pill).not.toBeDisabled();
  });
});

describe('Slider', () => {
  it('marks rail, track, dot, handle, tooltip and mark', () => {
    const { container } = render(
      <Slider
        defaultValue={40}
        marks={{ 0: '0', 50: '50' }}
        tooltip={{ open: true, formatter: (v) => `${v}%` }}
        className="w-40"
        classNames={{ track: 'bg-success', handle: 'border-success', tooltip: 'bg-success', mark: 'font-bold' }}
        styles={{ rail: { height: 6 } }}
        data-testid="sl"
        aria-label="Discount"
      />
    );
    const root = part(container, 'slider');
    expect(root).toBe(screen.getByTestId('sl'));
    expect(root.className).toContain('w-40');
    expect(root.className).not.toContain('w-full');
    expect(part(container, 'slider-rail').style.height).toBe('6px');
    const track = part(container, 'slider-track');
    expect(track.className).toContain('bg-success');
    expect(track.className).not.toContain('bg-primary/70');
    expect(track.style.width).toBe('40%');
    expect(parts(container, 'slider-dot')).toHaveLength(2);
    expect(part(container, 'slider-handle').className).toContain('border-success');
    expect(part(container, 'slider-tooltip').textContent).toBe('40%');
    expect(part(container, 'slider-tooltip').className).not.toContain('bg-neutral-800');
    expect(part(container, 'slider-mark').className).toContain('font-bold');
  });

  it('preset disabled sits under Form and own props', () => {
    const { container } = render(
      <ConfigProvider components={{ Slider: { disabled: true } }}>
        <Slider aria-label="a" />
        <Slider aria-label="b" disabled={false} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'slider-handle');
    expect(a).toHaveAttribute('aria-disabled', 'true');
    expect(b).not.toHaveAttribute('aria-disabled');
  });
});

describe('Rate', () => {
  it('marks root and items; preset color, own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Rate: { count: 3, classNames: { item: 'mx-1' } } }}>
        <Rate aria-label="a" data-testid="r1" className="gap-3" />
        <Rate aria-label="b" count={4} classNames={{ item: 'mx-2' }} styles={{ item: { opacity: 0.5 } }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'rate');
    expect(a).toBe(screen.getByTestId('r1'));
    expect(a.className).toContain('gap-3');
    expect(a.className).not.toContain('gap-1');
    expect(parts(a, 'rate-item')).toHaveLength(3);
    expect(part(a, 'rate-item').className).toContain('mx-1');
    expect(parts(b, 'rate-item')).toHaveLength(4);
    expect(part(b, 'rate-item').className).toContain('mx-2');
    expect(part(b, 'rate-item').className).not.toContain('mx-1');
    expect(part(b, 'rate-item').style.opacity).toBe('0.5');
  });
});

describe('Upload', () => {
  const files = [
    { uid: '1', name: 'quote.pdf', status: 'done', url: 'https://example.com/quote.pdf' },
    { uid: '2', name: 'photo.png', status: 'uploading', percent: 30 },
  ];

  it('marks trigger, list, item, item-icon, item-name, item-action and progress', () => {
    const { container } = render(
      <Upload
        defaultFileList={files}
        className="w-80"
        classNames={{ list: 'mt-4', item: 'rounded-none', 'item-name': 'font-mono' }}
        styles={{ progress: { height: 6 } }}
        data-testid="up"
      >
        <span>Pick file</span>
      </Upload>
    );
    const root = part(container, 'upload');
    expect(root).toBe(screen.getByTestId('up'));
    expect(root.className).toContain('w-80');
    expect(root.className).not.toContain('w-full');
    expect(part(container, 'upload-trigger').textContent).toBe('Pick file');
    expect(part(container, 'upload-list').className).toContain('mt-4');
    expect(part(container, 'upload-list').className).not.toContain('mt-2');
    expect(parts(container, 'upload-item')).toHaveLength(2);
    expect(part(container, 'upload-item').className).toContain('rounded-none');
    expect(part(container, 'upload-item-name').className).toContain('font-mono');
    expect(parts(container, 'upload-item-icon')).toHaveLength(2);
    expect(parts(container, 'upload-item-action')).toHaveLength(2);
    expect(part(container, 'upload-progress').style.height).toBe('6px');
  });

  it('showUploadList options hide the buttons; picture-card has item-actions', () => {
    const { container } = render(
      <Upload listType="picture-card" defaultFileList={[files[0]]} showUploadList={{ showRemoveIcon: false }}>
        +
      </Upload>
    );
    expect(part(container, 'upload-item-actions')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /remove/i })).toBeNull();
    expect(screen.getByRole('button', { name: /preview/i })).toBeInTheDocument();
  });

  it('itemRender wraps the built-in row and gets actions', async () => {
    const onRemove = vi.fn();
    render(
      <Upload
        defaultFileList={[files[0]]}
        onRemove={onRemove}
        itemRender={(origin, file, list, actions) => (
          <div data-testid="custom-row">
            {origin}
            <button type="button" onClick={actions.remove}>
              Drop {file.name} of {list.length}
            </button>
          </div>
        )}
      />
    );
    const row = screen.getByTestId('custom-row');
    expect(row.querySelector('[data-slot="upload-item"]').tagName).toBe('DIV');
    await userEvent.click(screen.getByRole('button', { name: 'Drop quote.pdf of 1' }));
    expect(onRemove).toHaveBeenCalledWith(expect.objectContaining({ uid: '1' }));
  });

  it('Dragger preset on top of Upload preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Upload: { classNames: { trigger: 'py-4' } }, 'Upload.Dragger': { classNames: { trigger: 'py-12' } } }}>
        <Upload.Dragger>drop</Upload.Dragger>
        <Upload.Dragger classNames={{ trigger: 'py-2' }}>drop</Upload.Dragger>
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'upload-trigger');
    expect(a.className).toContain('py-12');
    expect(a.className).not.toContain('py-8');
    expect(b.className).toContain('py-2');
  });
});

describe('Signature', () => {
  it('marks its parts; root style keeps the height', () => {
    const { container } = render(
      <Signature
        height={120}
        className="rounded-none"
        style={{ marginTop: 2 }}
        classNames={{ canvas: 'bg-yellow-50', placeholder: 'text-primary', line: 'border-solid' }}
        data-testid="sig"
      />
    );
    const root = part(container, 'signature');
    expect(root).toBe(screen.getByTestId('sig'));
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    expect(root.style.height).toBe('120px');
    expect(root.style.marginTop).toBe('2px');
    expect(part(container, 'signature-canvas').className).toContain('bg-yellow-50');
    expect(part(container, 'signature-line').className).toContain('border-solid');
    expect(part(container, 'signature-line').className).not.toContain('border-dashed');
    expect(part(container, 'signature-placeholder').className).toContain('text-primary');
  });

  it('takes a preset; toolbar parts show with ink', () => {
    const { container } = render(
      <ConfigProvider components={{ Signature: { classNames: { toolbar: 'top-4' } } }}>
        <Signature defaultValue="data:image/png;base64,AAAA" />
      </ConfigProvider>
    );
    expect(part(container, 'signature-toolbar').className).toContain('top-4');
    // undo takes back strokes of this session only, so a signature from outside shows no undo button
    expect(part(container, 'signature-undo')).toBeNull();
    expect(part(container, 'signature-clear')).not.toBeNull();
  });
});

describe('Transfer', () => {
  const data = [
    { key: 'a', title: 'Office chairs' },
    { key: 'b', title: 'Printer toner' },
  ];

  it('marks lists, headers, bodies, items and the operation column', () => {
    const { container } = render(
      <Transfer
        dataSource={data}
        defaultTargetKeys={['b']}
        titles={['Source', 'Target']}
        showSearch
        className="gap-6"
        classNames={{ list: 'rounded-none', 'list-header': 'bg-page', item: 'min-h-12', operation: 'gap-4' }}
        styles={{ 'list-body': { height: 100 } }}
        data-testid="tr"
        footer={({ direction }) => (direction === 'left' ? <span>left foot</span> : null)}
      />
    );
    const root = part(container, 'transfer');
    expect(root).toBe(screen.getByTestId('tr'));
    expect(root.className).toContain('gap-6');
    expect(root.className).not.toContain('gap-3');
    expect(parts(container, 'transfer-list')).toHaveLength(2);
    expect(part(container, 'transfer-list').className).toContain('rounded-none');
    expect(part(container, 'transfer-list-header').className).toContain('bg-page');
    expect(part(container, 'transfer-list-title').textContent).toBe('Source');
    expect(parts(container, 'transfer-search')).toHaveLength(2);
    expect(part(container, 'transfer-list-body').style.height).toBe('100px');
    expect(part(container, 'transfer-item').className).toContain('min-h-12');
    expect(part(container, 'transfer-item').className).not.toContain('min-h-9');
    expect(part(container, 'transfer-operation').className).toContain('gap-4');
    // footer only where the function returns something
    expect(parts(container, 'transfer-list-footer')).toHaveLength(1);
    expect(screen.getByText('left foot')).toBeInTheDocument();
  });

  it('preset under own props', () => {
    const { container } = render(
      <ConfigProvider components={{ Transfer: { listHeight: 80, oneWay: true } }}>
        <Transfer dataSource={data} defaultTargetKeys={['a']} />
        <Transfer dataSource={data} listHeight={150} />
      </ConfigProvider>
    );
    const bodies = parts(container, 'transfer-list-body');
    expect(bodies[0].style.height).toBe('80px');
    expect(bodies[2].style.height).toBe('150px');
    expect(screen.getAllByRole('button', { name: /remove/i })).toHaveLength(1);
  });
});

describe('Calendar', () => {
  it('marks header, title, grid, weekday, cell, cell-date, cell-content and event', () => {
    const { container } = render(
      <Calendar
        defaultValue="2026-03-10"
        events={[{ date: '2026-03-10', title: 'Delivery' }]}
        className="text-sm"
        classNames={{ header: 'mb-6', cell: 'min-h-20', 'cell-date': 'font-bold', event: 'rounded-none' }}
        styles={{ weekday: { color: 'red' } }}
        data-testid="cal"
      />
    );
    const root = part(container, 'calendar');
    expect(root).toBe(screen.getByTestId('cal'));
    expect(root.className).toContain('text-sm');
    expect(part(container, 'calendar-header').className).toContain('mb-6');
    expect(part(container, 'calendar-header').className).not.toContain('mb-3');
    expect(part(container, 'calendar-title').textContent).toBe('March 2026');
    expect(part(container, 'calendar-grid').getAttribute('role')).toBe('grid');
    expect(parts(container, 'calendar-weekday')).toHaveLength(7);
    expect(part(container, 'calendar-weekday').style.color).toBe('red');
    const cell = part(container, 'calendar-cell');
    expect(cell.className).toContain('min-h-20');
    expect(cell.className).not.toContain('min-h-28');
    expect(part(container, 'calendar-cell-date').className).toContain('font-bold');
    expect(part(container, 'calendar-cell-content')).not.toBeNull();
    const ev = part(container, 'calendar-event');
    expect(ev.textContent).toBe('Delivery');
    expect(ev.className).toContain('rounded-none');
  });

  it('fullCellRender replaces the cell content; the cell still selects', async () => {
    const onChange = vi.fn();
    render(<Calendar defaultValue="2026-03-10" onChange={onChange} fullCellRender={(date, info) => <b data-testid={`c-${date}`}>{info.type}</b>} />);
    expect(screen.getByTestId('c-2026-03-11').textContent).toBe('date');
    expect(document.querySelector('[data-slot="calendar-cell-date"]')).toBeNull();
    await userEvent.click(screen.getByTestId('c-2026-03-11'));
    expect(onChange).toHaveBeenCalledWith('2026-03-11');
  });

  it('headerRender replaces the header and gets its controls', async () => {
    const onPanelChange = vi.fn();
    render(
      <Calendar
        defaultValue="2026-03-10"
        onPanelChange={onPanelChange}
        headerRender={({ title, onNext, onModeChange, mode }) => (
          <div>
            <span data-testid="t">
              {title} / {mode}
            </span>
            <button type="button" onClick={onNext}>
              next
            </button>
            <button type="button" onClick={() => onModeChange('year')}>
              year
            </button>
          </div>
        )}
      />
    );
    expect(screen.getByTestId('t').textContent).toBe('March 2026 / month');
    await userEvent.click(screen.getByRole('button', { name: 'next' }));
    expect(screen.getByTestId('t').textContent).toBe('April 2026 / month');
    await userEvent.click(screen.getByRole('button', { name: 'year' }));
    expect(screen.getByTestId('t').textContent).toBe('2026 / year');
    expect(onPanelChange).toHaveBeenLastCalledWith(expect.any(String), 'year');
  });

  it('takes a preset; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Calendar: { fullscreen: false, classNames: { title: 'text-primary' } } }}>
        <Calendar defaultValue="2026-03-10" />
        <Calendar defaultValue="2026-03-10" fullscreen classNames={{ title: 'text-danger' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'calendar');
    expect(a.className).toContain('w-80');
    expect(b.className).not.toContain('w-80');
    expect(part(a, 'calendar-title').className).toContain('text-primary');
    expect(part(b, 'calendar-title').className).toContain('text-danger');
    expect(part(b, 'calendar-title').className).not.toContain('text-primary');
  });
});
