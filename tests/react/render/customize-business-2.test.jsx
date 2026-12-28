// Customization of the bigger business tools: className / style / classNames / styles, data-slot on their parts,
// ConfigProvider `components` presets, and the render hooks that redraw items while keeping their behavior.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import KanbanBoard from '@/components/KanbanBoard/KanbanBoard.tsx';
import Scheduler from '@/components/Scheduler/Scheduler.tsx';
import CommentThread from '@/components/CommentThread/CommentThread.tsx';
import ImportWizard from '@/components/ImportWizard/ImportWizard.tsx';
import ExtractReview from '@/components/ExtractReview/ExtractReview.tsx';
import EditableGrid from '@/components/EditableGrid/EditableGrid.tsx';
import FilterBar from '@/components/FilterBar/FilterBar.tsx';
import SmartFilter from '@/components/SmartFilter/SmartFilter.tsx';
import SchemaForm from '@/components/SchemaForm/SchemaForm.tsx';
import DiffViewer from '@/components/DiffViewer/DiffViewer.tsx';
import FlowDiagram from '@/components/FlowDiagram/FlowDiagram.tsx';
import PrintLayout from '@/components/PrintLayout/PrintLayout.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];

describe('KanbanBoard', () => {
  const columns = [
    { key: 'todo', title: 'To do', limit: 3 },
    { key: 'done', title: 'Done' },
  ];
  const items = [
    { key: 'a', column: 'todo', title: 'Office chairs' },
    { key: 'b', column: 'todo', title: 'Printer toner' },
    { key: 'c', column: 'done', title: 'Safety helmets' },
  ];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <KanbanBoard
        columns={columns}
        defaultItems={items}
        onAddItem={() => {}}
        id="kb"
        className="pb-0"
        style={{ width: 600 }}
        classNames={{ column: 'bg-surface', card: 'p-1', add: 'text-primary', count: 'bg-info' }}
        styles={{ card: { color: 'red' }, 'column-header': { color: 'blue' } }}
      />
    );
    const root = part(container, 'kanban-board');
    expect(root.id).toBe('kb');
    expect(root.style.width).toBe('600px');
    expect(root.className).toContain('pb-0');
    expect(root.className).not.toContain('pb-2');
    expect(parts(container, 'kanban-board-column')).toHaveLength(2);
    expect(part(container, 'kanban-board-column').className).toContain('bg-surface');
    expect(part(container, 'kanban-board-column').className).not.toContain('bg-page');
    const cards = parts(container, 'kanban-board-card');
    expect(cards).toHaveLength(3);
    expect(cards[0].className).toContain('p-1');
    expect(cards[0].className).not.toMatch(/\bp-3\b/);
    expect(cards[0].style.color).toBe('red');
    expect(part(container, 'kanban-board-column-header').style.color).toBe('blue');
    expect(part(container, 'kanban-board-count').className).toContain('bg-info');
    expect(parts(container, 'kanban-board-add')[0].className).toContain('text-primary');
    expect(part(container, 'kanban-board-list')).toBeTruthy();
    expect(part(container, 'kanban-board-column-title').textContent).toBe('To do');
  });

  it('takes presets; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ KanbanBoard: { size: 'small', classNames: { card: 'bg-page' } } }}>
        <KanbanBoard columns={columns} defaultItems={items} />
        <KanbanBoard columns={columns} defaultItems={items} size="default" classNames={{ card: 'bg-info' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'kanban-board');
    expect(part(a, 'kanban-board-card').className).toContain('px-2.5');
    expect(part(a, 'kanban-board-card').className).toContain('bg-page');
    expect(part(b, 'kanban-board-card').className).toMatch(/\bp-3\b/);
    expect(part(b, 'kanban-board-card').className).toContain('bg-info');
    expect(part(b, 'kanban-board-card').className).not.toContain('bg-page');
  });

  it('itemRender gets the column; columnHeaderRender redraws the title; clicks still work', () => {
    const onItemClick = vi.fn();
    const { container, getByText } = render(
      <KanbanBoard
        columns={columns}
        defaultItems={items}
        onItemClick={onItemClick}
        itemRender={(item, { column }) => <b>{`${item.title} @ ${column.title}`}</b>}
        columnHeaderRender={(col, count) => <i>{`${col.title} (${count})`}</i>}
      />
    );
    expect(getByText('Office chairs @ To do')).toBeTruthy();
    expect(getByText('To do (2)')).toBeTruthy();
    expect(part(container, 'kanban-board-column-title')).toBeNull();
    const card = parts(container, 'kanban-board-card')[0];
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onItemClick).toHaveBeenCalledWith(items[0]);
  });
});

describe('Scheduler', () => {
  const resources = [
    { key: 'r1', title: 'Room A' },
    { key: 'r2', title: 'Room B' },
  ];
  const events = [{ key: 'e1', resource: 'r1', start: '2026-12-07T09:00', end: '2026-12-07T10:00', title: 'Weekly meeting' }];
  const base = { resources, events, date: '2026-12-07', now: false };

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <Scheduler
        {...base}
        id="sch"
        className="rounded-none"
        style={{ width: 800 }}
        classNames={{ toolbar: 'bg-page', resource: 'px-1', slot: 'bg-info/10', event: 'rounded-none' }}
        styles={{ title: { color: 'red' }, event: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'scheduler');
    expect(root.id).toBe('sch');
    expect(root.style.width).toBe('800px');
    expect(root.style.getPropertyValue('--sch-col')).toContain('200px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(part(container, 'scheduler-toolbar').className).toContain('bg-page');
    expect(part(container, 'scheduler-title').style.color).toBe('red');
    expect(parts(container, 'scheduler-resource')).toHaveLength(2);
    expect(part(container, 'scheduler-resource').className).not.toContain('px-3');
    expect(parts(container, 'scheduler-slot')).toHaveLength(36); // 2 rooms x 18 half hours
    expect(part(container, 'scheduler-slot').className).toContain('bg-info/10');
    const ev = part(container, 'scheduler-event');
    expect(ev.className).toContain('rounded-none');
    expect(ev.style.opacity).toBe('0.5');
    expect(part(container, 'scheduler-header')).toBeTruthy();
    expect(part(container, 'scheduler-body')).toBeTruthy();
  });

  it('takes presets; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ Scheduler: { toolbar: false, classNames: { resource: 'bg-page' } } }}>
        <Scheduler {...base} />
        <Scheduler {...base} toolbar classNames={{ resource: 'bg-info' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'scheduler');
    expect(part(a, 'scheduler-toolbar')).toBeNull();
    expect(part(a, 'scheduler-resource').className).toContain('bg-page');
    expect(part(b, 'scheduler-toolbar')).toBeTruthy();
    expect(part(b, 'scheduler-resource').className).toContain('bg-info');
  });

  it('resourceRender and slotClassName; slot clicks still book', () => {
    const onSlotClick = vi.fn();
    const slotClassName = vi.fn((s) => (s.start.endsWith('12:00') ? 'bg-warning/20' : ''));
    const { container, getByText } = render(
      <Scheduler {...base} onSlotClick={onSlotClick} resourceRender={(r) => <b>{`#${r.title}`}</b>} slotClassName={slotClassName} />
    );
    expect(getByText('#Room A')).toBeTruthy();
    expect(slotClassName.mock.calls[0][0]).toMatchObject({ resource: 'r1', view: 'day', disabled: false });
    const slots = parts(container, 'scheduler-slot');
    expect(slots.filter((s) => s.className.includes('bg-warning/20'))).toHaveLength(2);
    fireEvent.click(slots[0]);
    expect(onSlotClick).toHaveBeenCalledWith(expect.objectContaining({ resource: 'r1', start: '2026-12-07T08:00' }));
  });
});

describe('CommentThread', () => {
  const items = [
    { key: 'c1', author: 'Rina', content: 'Please check the price', time: '2026-12-01T09:00:00', replies: [{ key: 'c2', author: 'Budi', content: 'Done' }] },
    { key: 'a1', type: 'activity', author: 'Budi', content: 'approved this request', time: '2026-12-01T10:00:00' },
  ];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <CommentThread
        items={items}
        onSubmit={() => {}}
        id="ct"
        className="text-sm"
        classNames={{ comment: 'py-0', author: 'text-primary', body: 'mt-0', actions: 'text-info', avatar: 'ring-0' }}
        styles={{ editor: { marginTop: 4 }, root: { width: 400 } }}
      />
    );
    const root = part(container, 'comment-thread');
    expect(root.id).toBe('ct');
    expect(root.style.width).toBe('400px');
    expect(root.className).toContain('text-sm');
    const comments = parts(container, 'comment-thread-comment');
    expect(comments).toHaveLength(2); // the comment and its reply
    expect(comments[0].className).toContain('py-0');
    expect(comments[0].className).not.toContain('py-2');
    expect(part(container, 'comment-thread-author').className).toContain('text-primary');
    expect(part(container, 'comment-thread-body').className).not.toContain('mt-1');
    expect(part(container, 'comment-thread-actions').className).toContain('text-info');
    expect(part(container, 'comment-thread-avatar').className).toContain('ring-0');
    expect(part(container, 'comment-thread-avatar').className).not.toContain('ring-4');
    expect(part(container, 'comment-thread-editor').style.marginTop).toBe('4px');
    expect(part(container, 'comment-thread-activity')).toBeTruthy();
    expect(part(container, 'comment-thread-replies')).toBeTruthy();
    expect(part(container, 'comment-thread-filter')).toBeTruthy();
  });

  it('takes presets; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ CommentThread: { showFilter: false, classNames: { author: 'text-info' } } }}>
        <CommentThread items={items} />
        <CommentThread items={items} showFilter classNames={{ author: 'text-success' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'comment-thread');
    expect(part(a, 'comment-thread-filter')).toBeNull();
    expect(part(a, 'comment-thread-author').className).toContain('text-info');
    expect(part(b, 'comment-thread-filter')).toBeTruthy();
    expect(part(b, 'comment-thread-author').className).toContain('text-success');
    expect(part(b, 'comment-thread-author').className).not.toContain('text-info');
  });

  it('commentRender redraws a comment; Reply still works', () => {
    const { container, getByText } = render(<CommentThread items={items} onSubmit={() => {}} commentRender={(it, { depth }) => <span>{`${it.content} [${depth}]`}</span>} />);
    expect(getByText('Please check the price [0]')).toBeTruthy();
    expect(getByText('Done [1]')).toBeTruthy();
    expect(part(container, 'comment-thread-author')).toBeNull();
    fireEvent.click(part(container, 'comment-thread-actions'));
    expect(container.querySelectorAll('textarea')).toHaveLength(2);
  });
});

describe('ImportWizard', () => {
  const fields = [{ key: 'name', title: 'Name', required: true }];

  it('marks its parts, takes classNames / styles and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ ImportWizard: { classNames: { dropzone: 'min-h-20', footer: 'gap-1' } } }}>
        <ImportWizard fields={fields} id="iw" className="gap-2" style={{ width: 500 }} classNames={{ dropzone: 'bg-page', steps: 'mb-2' }} styles={{ body: { color: 'red' } }} />
      </ConfigProvider>
    );
    const root = part(container, 'import-wizard');
    expect(root.id).toBe('iw');
    expect(root.style.width).toBe('500px');
    expect(root.className).toContain('gap-2');
    expect(root.className).not.toContain('gap-5');
    const zone = part(container, 'import-wizard-dropzone');
    expect(zone.className).toContain('min-h-20');
    expect(zone.className).not.toContain('min-h-44');
    expect(zone.className).toContain('bg-page');
    expect(part(container, 'import-wizard-body').style.color).toBe('red');
    expect(part(container, 'import-wizard-footer').className).toContain('gap-1');
    expect(part(container, 'steps').className).toContain('mb-2');
  });
});

describe('ExtractReview', () => {
  const fields = [
    { key: 'vendor', label: 'Vendor', value: 'PT Alfa Jaya', confidence: 0.95, bbox: { x: 5, y: 5, w: 30, h: 4 } },
    { key: 'total', label: 'Total', value: 1200000, confidence: 0.5, type: 'number' },
  ];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <ExtractReview
        document={{ src: 'page.png' }}
        fields={fields}
        onSubmit={() => {}}
        id="er"
        className="gap-2"
        classNames={{ field: 'px-2', value: 'text-lg', box: 'rounded-none', footer: 'justify-start' }}
        styles={{ header: { color: 'red' }, box: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'extract-review');
    expect(root.id).toBe('er');
    expect(root.className).not.toContain('gap-4');
    const rows = parts(container, 'extract-review-field');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('px-2');
    expect(rows[0].className).not.toContain('px-4');
    expect(part(container, 'extract-review-value').className).toContain('text-lg');
    const box = part(container, 'extract-review-box');
    expect(box.className).toContain('rounded-none');
    expect(box.style.opacity).toBe('0.5');
    expect(box.style.left).toBe('5%');
    expect(part(container, 'extract-review-header').style.color).toBe('red');
    expect(part(container, 'extract-review-footer').className).toContain('justify-start');
    for (const p of ['preview', 'panel', 'body', 'label', 'actions']) expect(part(container, `extract-review-${p}`)).toBeTruthy();
  });

  it('takes presets and fieldRender; the buttons still decide', () => {
    const onChange = vi.fn();
    const { container, getByText, getByLabelText } = render(
      <ConfigProvider components={{ ExtractReview: { classNames: { field: 'bg-page' } } }}>
        <ExtractReview fields={fields} preview={<div />} onChange={onChange} fieldRender={(f, { level, value }) => <span>{`${f.label}=${value} (${level})`}</span>} />
      </ConfigProvider>
    );
    expect(part(container, 'extract-review-field').className).toContain('bg-page');
    expect(getByText('Vendor=PT Alfa Jaya (high)')).toBeTruthy();
    fireEvent.click(getByLabelText('Accept: Vendor'));
    expect(onChange).toHaveBeenCalledWith({ vendor: { status: 'accepted' } });
  });
});

describe('EditableGrid', () => {
  const rows = [
    { key: 1, item: 'Office chairs', qty: 4 },
    { key: 2, item: 'Printer toner', qty: 10 },
  ];
  const columns = [
    { key: 'item', title: 'Item' },
    { key: 'qty', title: 'Qty', type: 'number', summary: 'sum', onCell: (row) => ({ className: row.qty > 5 ? 'bg-warning/20' : undefined, 'data-qty': row.qty }) },
  ];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <EditableGrid
        columns={columns}
        defaultValue={rows}
        data-testid="eg"
        id="grid1"
        aria-label="Lines"
        className="rounded-none"
        classNames={{ 'header-cell': 'normal-case', cell: 'border-r-0', row: 'h-10', 'summary-cell': 'bg-surface', footer: 'px-0' }}
        styles={{ cell: { color: 'red' }, 'row-number': { width: 30 } }}
      />
    );
    const root = part(container, 'editable-grid');
    expect(root.dataset.testid).toBe('eg');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-md');
    expect(container.querySelector('[role="grid"]').id).toBe('grid1'); // id stays on the grid
    expect(part(container, 'editable-grid-header-cell')).toBeTruthy();
    expect(parts(container, 'editable-grid-header-cell')[1].className).toContain('normal-case');
    expect(parts(container, 'editable-grid-row')).toHaveLength(2);
    expect(part(container, 'editable-grid-row').className).toContain('h-10');
    const cells = parts(container, 'editable-grid-cell');
    expect(cells).toHaveLength(4);
    expect(cells[0].className).toContain('border-r-0');
    expect(cells[0].style.color).toBe('red');
    expect(part(container, 'editable-grid-row-number').style.width).toBe('30px');
    expect(parts(container, 'editable-grid-summary-cell')[1].className).toContain('bg-surface');
    expect(part(container, 'editable-grid-footer').className).not.toContain('px-2');
    for (const p of ['scroll', 'table', 'thead', 'header-row', 'tbody', 'summary', 'status']) expect(part(container, `editable-grid-${p}`)).toBeTruthy();
  });

  it('rowClassName and column onCell', () => {
    const { container } = render(<EditableGrid columns={columns} defaultValue={rows} rowClassName={(row, i) => (i === 1 ? 'bg-info/10' : '')} />);
    const trs = parts(container, 'editable-grid-row');
    expect(trs[1].className).toContain('bg-info/10');
    expect(trs[0].className).not.toContain('bg-info/10');
    const qty = parts(container, 'editable-grid-cell').filter((c) => c.dataset.qty);
    expect(qty[1].className).toContain('bg-warning/20');
    expect(qty[0].className).not.toContain('bg-warning/20');
  });

  it('takes presets; own props and Form-free readOnly win', () => {
    const { container } = render(
      <ConfigProvider components={{ EditableGrid: { readOnly: true, classNames: { cell: 'text-xs' } } }}>
        <EditableGrid columns={columns} defaultValue={rows} />
        <EditableGrid columns={columns} defaultValue={rows} readOnly={false} classNames={{ cell: 'text-lg' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'editable-grid');
    expect(a.querySelector('[role="grid"]').getAttribute('aria-readonly')).toBe('true');
    expect(part(a, 'editable-grid-cell').className).toContain('text-xs');
    expect(b.querySelector('[role="grid"]').getAttribute('aria-readonly')).toBeNull();
    expect(part(b, 'editable-grid-cell').className).toContain('text-lg');
    expect(part(b, 'editable-grid-cell').className).not.toContain('text-xs');
  });
});

describe('FilterBar', () => {
  const fields = [{ key: 'status', label: 'Status', type: 'select', options: [{ value: 'p', label: 'Pending' }] }];
  const value = [{ field: 'status', op: 'in', value: ['p'] }];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <FilterBar
        fields={fields}
        value={value}
        savedFilters={[]}
        id="fb"
        className="gap-1"
        classNames={{ chip: 'rounded-full', add: 'border-solid', search: 'sm:w-40', clear: 'text-danger' }}
        styles={{ actions: { color: 'red' } }}
      />
    );
    const root = part(container, 'filter-bar');
    expect(root.id).toBe('fb');
    expect(root.className).toContain('gap-1');
    expect(root.className).not.toContain('gap-2');
    const chip = part(container, 'filter-bar-chip');
    expect(chip.className).toContain('rounded-full');
    expect(chip.className).not.toContain('rounded-md');
    expect(chip.textContent).toContain('Pending');
    expect(part(container, 'filter-bar-add').className).toContain('border-solid');
    expect(part(container, 'filter-bar-add').className).not.toContain('border-dashed');
    expect(part(container, 'filter-bar-clear').className).toContain('text-danger');
    expect(part(container, 'filter-bar-actions').style.color).toBe('red');
    expect(part(container, 'filter-bar-saved')).toBeTruthy();
    expect(container.innerHTML).toContain('sm:w-40');
  });

  it('takes presets and chipRender; × still removes', () => {
    const onChange = vi.fn();
    const { container, getByText, getByLabelText } = render(
      <ConfigProvider components={{ FilterBar: { search: false, classNames: { chip: 'bg-page' } } }}>
        <FilterBar fields={fields} value={value} onChange={onChange} chipRender={(f, { field, text }) => <b>{`${field.label}: ${text}`}</b>} />
      </ConfigProvider>
    );
    expect(container.querySelector('input')).toBeNull(); // search: false from the preset
    expect(part(container, 'filter-bar-chip').className).toContain('bg-page');
    expect(getByText('Status: Pending')).toBeTruthy();
    fireEvent.click(getByLabelText('Remove filter Status: is Pending'));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});

describe('SmartFilter', () => {
  const fields = [{ key: 'status', label: 'Status', type: 'select', options: [{ value: 'Pending', label: 'Pending' }] }];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <SmartFilter fields={fields} examples={['status pending']} id="sf" className="max-w-md" classNames={{ field: 'h-12', example: 'rounded-md' }} styles={{ input: { color: 'red' } }} />
    );
    const root = part(container, 'smart-filter');
    expect(root.id).toBe('sf');
    expect(root.className).toContain('max-w-md');
    expect(part(container, 'smart-filter-field').className).toContain('h-12');
    expect(part(container, 'smart-filter-field').className).not.toContain('h-10');
    expect(part(container, 'smart-filter-input').style.color).toBe('red');
    expect(part(container, 'smart-filter-examples')).toBeTruthy();
    expect(part(container, 'smart-filter-example').className).toContain('rounded-md');
    expect(part(container, 'smart-filter-example').className).not.toContain('rounded-full');
  });

  it('takes presets (size, disabled) under its own props; chipRender', () => {
    const { container, getByText } = render(
      <ConfigProvider components={{ SmartFilter: { disabled: true, classNames: { chip: 'bg-page' } } }}>
        <SmartFilter fields={fields} />
        <SmartFilter fields={fields} disabled={false} defaultValue="status pending" chipRender={(f, { text }) => <b>{`chip: ${text}`}</b>} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'smart-filter');
    expect(part(a, 'smart-filter-input').disabled).toBe(true);
    expect(part(b, 'smart-filter-input').disabled).toBe(false);
    expect(part(b, 'smart-filter-chip').className).toContain('bg-page');
    expect(getByText(/chip: Status/)).toBeTruthy();
    for (const p of ['preview', 'sentence', 'mark', 'chips']) expect(part(b, `smart-filter-${p}`)).toBeTruthy();
  });
});

describe('SchemaForm', () => {
  const schema = {
    sections: [
      { title: 'Request', description: 'Main data', fields: [{ name: 'item', label: 'Item', type: 'text' }, { name: 'qty', label: 'Qty', type: 'number' }] },
    ],
  };

  it('marks its parts while editing and passes itemClassNames to the Form', () => {
    const { container } = render(
      <SchemaForm
        schema={schema}
        id="sf1"
        className="max-w-lg"
        classNames={{ section: 'p-2', title: 'text-sm', field: 'mb-1', actions: 'justify-end' }}
        styles={{ description: { color: 'red' } }}
        itemClassNames={{ label: 'text-info' }}
      />
    );
    const root = part(container, 'form');
    expect(root.id).toBe('sf1');
    expect(root.className).toContain('max-w-lg');
    expect(part(container, 'schema-form-section').className).toContain('p-2');
    expect(part(container, 'schema-form-section').className).not.toContain('p-0');
    expect(part(container, 'schema-form-title').className).toContain('text-sm');
    expect(part(container, 'schema-form-description').style.color).toBe('red');
    expect(part(container, 'schema-form-grid')).toBeTruthy();
    expect(part(container, 'form-item').className).toContain('mb-1');
    expect(part(container, 'form-item-label').className).toContain('text-info');
    expect(part(container, 'schema-form-actions').className).toContain('justify-end');
  });

  it('read-only parts and presets; own props win', () => {
    const { container } = render(
      <ConfigProvider components={{ SchemaForm: { readOnly: true, classNames: { label: 'text-xs' } } }}>
        <SchemaForm schema={schema} initialValues={{ item: 'Office chairs' }} />
        <SchemaForm schema={schema} readOnly={false} />
      </ConfigProvider>
    );
    const ro = part(container, 'schema-form');
    expect(parts(ro, 'schema-form-field')).toHaveLength(2);
    expect(part(ro, 'schema-form-label').className).toContain('text-xs');
    expect(part(ro, 'schema-form-value').textContent).toBe('Office chairs');
    expect(part(container, 'form')).toBeTruthy(); // the second one edits
  });
});

describe('DiffViewer', () => {
  it('text mode: lines, numbers, added / removed', () => {
    const { container } = render(
      <DiffViewer
        oldValue={'a\nb\nc'}
        newValue={'a\nB\nc'}
        id="dv"
        className="rounded-none"
        classNames={{ added: 'bg-success/30', removed: 'bg-danger/30', content: 'px-1', 'line-number': 'text-xs', header: 'py-1' }}
        styles={{ line: { height: 20 } }}
      />
    );
    const root = part(container, 'diff-viewer');
    expect(root.id).toBe('dv');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(parts(container, 'diff-viewer-line')).toHaveLength(3);
    expect(part(container, 'diff-viewer-line').style.height).toBe('20px');
    const added = part(container, 'diff-viewer-added');
    expect(added.textContent).toBe('B');
    expect(added.className).toContain('bg-success/30');
    expect(added.className).toContain('px-1');
    expect(added.className).not.toContain('px-2');
    expect(part(container, 'diff-viewer-removed').className).toContain('bg-danger/30');
    expect(parts(container, 'diff-viewer-content').length).toBeGreaterThan(0);
    expect(part(container, 'diff-viewer-line-number').className).toContain('text-xs');
    expect(part(container, 'diff-viewer-header').className).toContain('py-1');
  });

  it('record mode and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ DiffViewer: { hideUnchanged: true, classNames: { label: 'text-primary' } } }}>
        <DiffViewer oldValue={{ qty: 4, unit: 'Pcs' }} newValue={{ qty: 5, unit: 'Pcs' }} fields={[{ key: 'qty', label: 'Qty' }, { key: 'unit', label: 'Unit' }]} />
      </ConfigProvider>
    );
    expect(parts(container, 'diff-viewer-line')).toHaveLength(1);
    expect(part(container, 'diff-viewer-label').className).toContain('text-primary');
    expect(part(container, 'diff-viewer-removed').textContent).toContain('4');
    expect(part(container, 'diff-viewer-added').textContent).toContain('5');
    expect(part(container, 'diff-viewer-footer').textContent).toContain('1');
  });
});

describe('FlowDiagram', () => {
  const nodes = [
    { key: 'a', title: 'Submit', description: 'Requester' },
    { key: 'b', title: 'Approve', description: 'Manager' },
  ];
  const edges = [{ from: 'a', to: 'b', label: 'ok', count: 3 }];

  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <FlowDiagram
        nodes={nodes}
        edges={edges}
        id="fd"
        className="rounded-none"
        style={{ width: 500 }}
        classNames={{ card: 'rounded-full', caption: 'mt-0', label: 'text-xs', count: 'bg-page', controls: 'left-3' }}
        styles={{ node: { opacity: 0.9 } }}
      />
    );
    const root = part(container, 'flow-diagram');
    expect(root.id).toBe('fd');
    expect(root.style.width).toBe('500px');
    expect(root.style.height).toBe('360px');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(parts(container, 'flow-diagram-node')).toHaveLength(2);
    expect(part(container, 'flow-diagram-node').style.opacity).toBe('0.9');
    expect(part(container, 'flow-diagram-card').className).toContain('rounded-full');
    expect(part(container, 'flow-diagram-card').className).not.toContain('rounded-xl');
    expect(part(container, 'flow-diagram-caption').className).not.toContain('mt-2');
    expect(parts(container, 'flow-diagram-edge')).toHaveLength(1);
    expect(part(container, 'flow-diagram-label').getAttribute('class')).toContain('text-xs');
    expect(part(container, 'flow-diagram-count').className).toContain('bg-page');
    expect(part(container, 'flow-diagram-controls').className).toContain('left-3');
    expect(part(container, 'flow-diagram-canvas')).toBeTruthy();
  });

  it('takes presets and nodeRender; clicks still reach the step', () => {
    const onNodeClick = vi.fn();
    const { container, getByText } = render(
      <ConfigProvider components={{ FlowDiagram: { controls: false, height: 200 } }}>
        <FlowDiagram nodes={nodes} edges={edges} height={240} onNodeClick={onNodeClick} nodeRender={(n, { selected }) => <span>{`${n.title}${selected ? '*' : ''}!`}</span>} />
      </ConfigProvider>
    );
    expect(part(container, 'flow-diagram-controls')).toBeNull();
    expect(part(container, 'flow-diagram').style.height).toBe('240px');
    expect(getByText('Submit!')).toBeTruthy();
    fireEvent.keyDown(part(container, 'flow-diagram-card'), { key: 'Enter' });
    expect(onNodeClick).toHaveBeenCalledWith(nodes[0]);
  });
});

describe('PrintLayout', () => {
  it('marks its parts and takes classNames / styles', () => {
    const { container } = render(
      <PrintLayout
        company={{ name: 'PT Alfa Jaya' }}
        title="PURCHASE ORDER"
        meta={[{ label: 'Date', value: '7 Dec 2026' }]}
        signatures={[{ role: 'Approved by' }]}
        footer="Thank you"
        id="pl"
        className="gap-1"
        classNames={{ page: 'shadow-none', header: 'border-b', body: 'pt-2', signature: 'items-start' }}
        styles={{ footer: { color: 'red' } }}
      >
        Lines
      </PrintLayout>
    );
    const root = part(container, 'print-layout');
    expect(root.id).toBe('pl');
    expect(root.className).toContain('gap-1');
    expect(root.className).not.toContain('gap-3');
    const page = part(container, 'print-layout-page');
    expect(page.className).toContain('shadow-none');
    expect(page.className).not.toContain('shadow-md');
    expect(page.style.padding).toBe('14mm');
    expect(page.className).toContain('eui-light'); // the components on the paper keep the light look in dark mode
    expect(part(container, 'print-layout-header').className).not.toContain('border-b-2');
    expect(part(container, 'print-layout-body').className).toContain('pt-2');
    expect(part(container, 'print-layout-signature').className).toContain('items-start');
    expect(part(container, 'print-layout-footer').style.color).toBe('red');
    for (const p of ['toolbar', 'company', 'meta', 'signatures']) expect(part(container, `print-layout-${p}`)).toBeTruthy();
  });

  it('A3 landscape sheet', () => {
    const { container } = render(<PrintLayout size="A3" orientation="landscape">x</PrintLayout>);
    expect(part(container, 'print-layout-page').style.width).toBe('420mm');
    // the paper size is kept on the sheet and added only while it prints, so other sheets keep theirs
    expect(container.querySelector('style').textContent).not.toContain('@page');
    expect(part(container, 'print-layout-page').getAttribute('data-eui-print-page')).toContain('size: A3 landscape');
  });

  it('takes presets; PrintLayout.Table parts', () => {
    const { container } = render(
      <ConfigProvider components={{ PrintLayout: { toolbar: false, classNames: { page: 'ring-0' } }, 'PrintLayout.Table': { classNames: { cell: 'px-1' } } }}>
        <PrintLayout>
          <PrintLayout.Table columns={[{ key: 'item', title: 'Item' }, { key: 'qty', title: 'Qty', align: 'right' }]} data={[{ key: 1, item: 'Office chairs', qty: 4 }]} summary={[{ label: 'Total', value: 4 }]} classNames={{ 'header-cell': 'bg-white' }} />
        </PrintLayout>
      </ConfigProvider>
    );
    expect(part(container, 'print-layout-toolbar')).toBeNull();
    expect(part(container, 'print-layout-page').className).toContain('ring-0');
    expect(part(container, 'print-table')).toBeTruthy();
    expect(part(container, 'print-table-header-cell').className).toContain('bg-white');
    const cells = parts(container, 'print-table-cell');
    expect(cells[0].className).toContain('px-1');
    expect(cells[0].className).not.toContain('px-2');
    expect(cells[1].className).toContain('text-right');
    expect(part(container, 'print-table-row')).toBeTruthy();
    expect(part(container, 'print-table-summary')).toBeTruthy();
  });
});
