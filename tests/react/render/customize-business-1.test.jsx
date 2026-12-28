// Customization contract for the purchasing / approval components: data-slot on every part,
// classNames / styles per part, className winning over a built-in class, rest props on the root,
// ConfigProvider `components` presets, and the new props (statusMap, stepRender, itemRender, colors,
// columns, summaryRender, rowRender).
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import AmountInWords from '@/components/AmountInWords/AmountInWords.tsx';
import ApprovalFlow from '@/components/ApprovalFlow/ApprovalFlow.tsx';
import ApprovalInbox from '@/components/ApprovalInbox/ApprovalInbox.tsx';
import ApprovalMatrix from '@/components/ApprovalMatrix/ApprovalMatrix.tsx';
import BudgetMeter from '@/components/BudgetMeter/BudgetMeter.tsx';
import DocumentHeader from '@/components/DocumentHeader/DocumentHeader.tsx';
import LineItems from '@/components/LineItems/LineItems.tsx';
import ReasonModal from '@/components/ReasonModal/ReasonModal.tsx';
import SlaBadge from '@/components/SlaBadge/SlaBadge.tsx';
import TaxSummary from '@/components/TaxSummary/TaxSummary.tsx';
import ThreeWayMatch from '@/components/ThreeWayMatch/ThreeWayMatch.tsx';
import VendorScorecard from '@/components/VendorScorecard/VendorScorecard.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('AmountInWords', () => {
  it('marks parts, merges classes, takes rest and presets', () => {
    const { container } = render(
      <ConfigProvider components={{ AmountInWords: { lang: 'id', className: 'text-xs', classNames: { text: 'not-italic' } } }}>
        <AmountInWords value={1500} id="w1" className="leading-none" classNames={{ label: 'font-bold' }} styles={{ text: { color: 'red' } }} />
        <AmountInWords value={2} lang="en" className="text-base" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'amount-in-words');
    expect(a.id).toBe('w1');
    expect(a.className).toContain('leading-none');
    expect(a.className).not.toContain('leading-relaxed');
    expect(a.className).toContain('text-xs'); // preset class
    expect(part(a, 'amount-in-words-label').className).toContain('font-bold');
    const text = part(a, 'amount-in-words-text');
    expect(text.className).toContain('not-italic');
    expect(text.className).not.toMatch(/(^| )italic/);
    expect(text.style.color).toBe('red');
    expect(text.textContent.toLowerCase()).toContain('seribu'); // preset lang
    expect(part(b, 'amount-in-words-text').textContent.toLowerCase()).toContain('two'); // own lang wins
    expect(b.className).toContain('text-base');
    expect(b.className).not.toContain('text-xs');
  });
});

describe('SlaBadge', () => {
  const deadline = Date.now() + 5 * 864e5;
  it('marks the parts of each variant', () => {
    const { container } = render(
      <>
        <SlaBadge deadline={deadline} data-testid="t" className="flex" classNames={{ tag: 'rounded-none', label: 'font-bold', icon: 'hidden' }} />
        <SlaBadge deadline={deadline} start={Date.now() - 864e5} variant="bar" classNames={{ track: 'h-3', bar: 'rounded-none', time: 'text-xs' }} styles={{ track: { opacity: 0.5 } }} />
      </>
    );
    const [tag, bar] = parts(container, 'sla-badge');
    expect(tag.dataset.testid).toBe('t');
    expect(tag.className).toContain('flex');
    expect(tag.className).not.toContain('inline-flex');
    expect(part(tag, 'tag').className).toContain('rounded-none');
    expect(part(tag, 'sla-badge-label').className).toContain('font-bold');
    expect(part(tag, 'sla-badge-icon').className).toContain('hidden');
    const track = part(bar, 'sla-badge-track');
    expect(track.className).toContain('h-3');
    expect(track.className).not.toContain('h-1.5');
    expect(track.style.opacity).toBe('0.5');
    expect(part(bar, 'sla-badge-bar').className).toContain('rounded-none');
    expect(part(bar, 'sla-badge-time')).toBeTruthy();
  });

  it('statusMap renames and recolors a tone; presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ SlaBadge: { variant: 'text', statusMap: { ok: { label: (d) => `Sisa ${d}`, color: '#7c3aed' } } } }}>
        <SlaBadge deadline={deadline} />
        <SlaBadge deadline={Date.now() - 864e5} statusMap={{ over: { label: 'Telat' } }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'sla-badge');
    expect(part(a, 'sla-badge-label').textContent).toMatch(/^Sisa /);
    expect(a.style.color).toBe('#7c3aed');
    expect(part(b, 'sla-badge-label').textContent).toBe('Telat'); // own statusMap replaces the preset one
  });
});

describe('ApprovalFlow', () => {
  const items = [
    { title: 'Supervisor', approver: { name: 'Andi', description: 'Gudang' }, status: 'approved', time: '10:00', comment: 'OK' },
    { title: 'Manager', approver: { name: 'Budi' } },
    { title: 'Director', approver: { name: 'Citra' } },
  ];

  it('marks steps and their parts', () => {
    const { container } = render(
      <ApprovalFlow
        items={items}
        id="f1"
        className="text-xs"
        classNames={{ step: 'pb-8', connector: 'bg-primary', title: 'normal-case', note: 'bg-surface', status: 'font-bold', name: 'text-primary', avatar: 'mt-1' }}
        styles={{ time: { color: 'red' } }}
      />
    );
    const root = part(container, 'approval-flow');
    expect(root.id).toBe('f1');
    expect(root.className).toContain('text-xs');
    expect(root.className).not.toContain('text-sm');
    const steps = parts(root, 'approval-flow-step');
    expect(steps).toHaveLength(3);
    expect(steps[0].className).toContain('pb-8');
    expect(steps[0].className).not.toContain('pb-5');
    expect(parts(root, 'approval-flow-connector')).toHaveLength(2);
    expect(part(root, 'approval-flow-connector').className).toContain('bg-primary');
    expect(part(root, 'approval-flow-connector').className).not.toContain('bg-success');
    expect(part(root, 'approval-flow-title').className).toContain('normal-case');
    expect(part(root, 'approval-flow-time').style.color).toBe('red');
    expect(part(root, 'approval-flow-note').className).toContain('bg-surface');
    expect(part(root, 'approval-flow-name').className).toContain('text-primary');
    expect(part(root, 'approval-flow-description')).toBeTruthy();
    expect(part(root, 'approval-flow-avatar').className).toContain('mt-1');
    expect(part(root, 'approval-flow-badge')).toBeTruthy();
    expect(part(root, 'tag').className).toContain('font-bold');
  });

  it('statusMap relabels statuses, adds new ones; stepRender redraws a step; presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ ApprovalFlow: { orientation: 'horizontal', statusMap: { pending: { label: 'Sedang ditinjau' } } } }}>
        <ApprovalFlow items={[{ title: 'A', approver: { name: 'Andi' }, status: 'escalated' }, ...items.slice(1)]} statusMap={{ escalated: { label: 'Dinaikkan', color: 'warning', done: true } }} />
        <ApprovalFlow
          orientation="vertical"
          items={items}
          stepRender={(step, info) => (
            <div data-testid={`s${info.index}`}>
              {step.approver.name}:{info.status}:{info.label}
              {info.last && ':last'}
            </div>
          )}
        />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'approval-flow');
    expect(a.className).toContain('flex'); // horizontal from the preset
    expect(a.textContent).toContain('Dinaikkan');
    expect(a.textContent).not.toContain('Sedang ditinjau'); // own statusMap replaces the preset one
    expect(part(a, 'approval-flow-connector').className).toContain('bg-success'); // done: true
    expect(screen.getByTestId('s0').textContent).toBe('Andi:approved:Approved');
    expect(screen.getByTestId('s1').textContent).toBe('Budi:pending:Sedang ditinjau'); // preset statusMap;
    expect(screen.getByTestId('s2').textContent).toBe('Citra:waiting:Not their turn yet:last');
    expect(parts(b, 'approval-flow-step')).toHaveLength(3);
    expect(parts(b, 'approval-flow-connector')).toHaveLength(2);
  });
});

describe('ApprovalInbox', () => {
  const items = [
    { key: '1', number: 'PR-0012', type: 'PR', title: 'Office chairs', requester: 'Andi', amount: 1500000 },
    { key: '2', number: 'PR-0013', type: 'PR', title: 'Printer toner', requester: 'Budi', amount: 250000 },
  ];

  it('its grid column may shrink below the toolbar width (no overflow on phones)', () => {
    const { container } = render(<ApprovalInbox items={items} />);
    expect(part(container, 'approval-inbox').className).toContain('grid-cols-1');
  });

  it('marks parts', () => {
    const { container } = render(
      <ApprovalInbox
        items={items}
        id="i1"
        className="gap-6"
        classNames={{ item: 'py-2', 'item-title': 'text-primary', 'item-meta': 'text-xs', actions: 'pr-0', action: 'rounded-none', toolbar: 'bg-surface', amount: 'font-bold', count: 'bg-primary' }}
        styles={{ list: { maxHeight: 100 } }}
      />
    );
    const root = part(container, 'approval-inbox');
    expect(root.id).toBe('i1');
    expect(root.className).toContain('gap-6');
    expect(root.className).not.toContain('gap-3');
    const rows = parts(root, 'approval-inbox-item');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('py-2');
    expect(part(root, 'approval-inbox-item-title').className).toContain('text-primary');
    expect(part(root, 'approval-inbox-item-meta').className).toContain('text-xs');
    expect(part(root, 'approval-inbox-item-meta').className).not.toContain('text-sm');
    expect(part(root, 'approval-inbox-actions').className).toContain('pr-0');
    expect(parts(root, 'approval-inbox-action')[0].className).toContain('rounded-none');
    expect(part(root, 'approval-inbox-toolbar').className).toContain('bg-surface');
    expect(part(root, 'approval-inbox-toolbar').className).not.toContain('bg-page ');
    expect(part(root, 'approval-inbox-amount').className).toContain('font-bold');
    expect(part(root, 'approval-inbox-list').style.maxHeight).toBe('100px');
    expect(part(root, 'approval-inbox-item-check')).toBeTruthy();
    expect(part(root, 'approval-inbox-item-body')).toBeTruthy();
    expect(part(root, 'approval-inbox-count').className).toContain('bg-primary');
  });

  it('itemRender redraws a row and keeps the actions; empty part; presets apply', async () => {
    const onApprove = vi.fn();
    const { container } = render(
      <ConfigProvider components={{ ApprovalInbox: { searchable: false, classNames: { empty: 'py-2' } } }}>
        <ApprovalInbox
          items={items}
          onApprove={onApprove}
          itemRender={(item, a) => (
            <div className="flex w-full">
              {a.checkbox}
              <span data-testid={`r${item.key}`}>
                {item.number} {a.amount} {a.selected ? 'sel' : ''}
              </span>
              <button type="button" onClick={a.approve}>
                ok {item.number}
              </button>
            </div>
          )}
        />
        <ApprovalInbox items={[]} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'approval-inbox');
    expect(a.querySelector('input[type="text"], input[type="search"]')).toBeNull(); // searchable: false from the preset
    expect(screen.getByTestId('r1').textContent).toContain('PR-0012');
    expect(screen.getByTestId('r1').textContent).toMatch(/1[.,]500[.,]000/);
    await userEvent.click(screen.getByText('ok PR-0013'));
    expect(onApprove).toHaveBeenCalledWith(['2']);
    expect(part(b, 'approval-inbox-empty').className).toContain('py-2');
    expect(part(b, 'approval-inbox-empty').className).not.toContain('py-10');
  });
});

describe('ApprovalMatrix', () => {
  const value = {
    rules: [
      {
        key: 'r',
        match: {},
        bands: [
          { key: 'b1', from: 0, to: 1000, steps: [{ key: 's1', title: 'Supervisor', approvers: [], mode: 'all' }] },
          { key: 'b2', from: 1000, to: null, steps: [{ key: 's2', title: 'Manager', approvers: [], mode: 'all' }] },
        ],
      },
    ],
  };
  it('marks rules, bands, steps; presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ ApprovalMatrix: { readOnly: true, classNames: { band: 'py-1' } } }}>
        <ApprovalMatrix value={value} data-testid="m" className="space-y-1" classNames={{ rule: 'rounded-none', header: 'bg-surface', step: 'border-primary' }} styles={{ range: { color: 'red' } }} />
        <ApprovalMatrix value={value} readOnly={false} classNames={{ band: 'py-6' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'approval-matrix');
    expect(a.dataset.testid).toBe('m');
    expect(a.getAttribute('role')).toBe('group');
    expect(a.className).toContain('space-y-1');
    expect(part(a, 'approval-matrix-rule').className).toContain('rounded-none');
    expect(part(a, 'approval-matrix-rule').className).not.toContain('rounded-lg');
    expect(part(a, 'approval-matrix-header').className).toContain('bg-surface');
    expect(parts(a, 'approval-matrix-band')).toHaveLength(2);
    expect(part(a, 'approval-matrix-band').className).toContain('py-1');
    expect(part(a, 'approval-matrix-range').style.color).toBe('red');
    expect(part(a, 'approval-matrix-step').className).toContain('border-primary');
    expect(part(a, 'approval-matrix-steps')).toBeTruthy();
    expect(part(a, 'approval-matrix-add-band')).toBeNull(); // read only from the preset
    expect(part(b, 'approval-matrix-add-band')).toBeTruthy(); // own readOnly wins
    expect(part(b, 'approval-matrix-band').className).toContain('py-6');
    expect(part(b, 'approval-matrix-band').className).not.toContain('py-1');
  });
});

describe('BudgetMeter', () => {
  it('marks parts, takes segment colors', () => {
    const { container } = render(
      <BudgetMeter
        budget={1000}
        actual={500}
        committed={200}
        request={500}
        title="CC-100"
        description="Gudang"
        id="b1"
        className="gap-1"
        colors={{ actual: 'success', request: '#f97316' }}
        classNames={{ bar: 'h-4', legend: 'grid-cols-1', title: 'text-lg' }}
        styles={{ alert: { color: 'purple' } }}
      />
    );
    const root = part(container, 'budget-meter');
    expect(root.id).toBe('b1');
    expect(root.className).toContain('gap-1');
    expect(root.className).not.toContain('gap-3');
    const bar = part(root, 'budget-meter-bar');
    expect(bar.className).toContain('h-4');
    expect(bar.className).not.toContain('h-3');
    expect(bar.getAttribute('role')).toBe('meter');
    const segs = parts(root, 'budget-meter-segment');
    expect(segs).toHaveLength(3);
    expect(segs[0].style.backgroundColor).toBe('var(--color-success)');
    expect(segs[0].className).not.toContain('bg-primary');
    expect(segs[1].className).toContain('bg-primary');
    expect(segs[1].className).toContain('border-l-2'); // a gap separates neighbouring segments
    expect(segs[2].style.backgroundColor).toBe('#f97316');
    expect(part(root, 'budget-meter-over')).toBeTruthy();
    expect(part(root, 'budget-meter-marker')).toBeTruthy();
    expect(part(root, 'budget-meter-alert').style.color).toBe('purple');
    expect(part(root, 'budget-meter-title').className).toContain('text-lg');
    expect(parts(root, 'budget-meter-legend-item')).toHaveLength(4);
    expect(parts(root, 'budget-meter-swatch')[0].style.backgroundColor).toBe('var(--color-success)');
    expect(parts(root, 'budget-meter-value')).toHaveLength(4);
    expect(part(root, 'budget-meter-total')).toBeTruthy();
  });

  it('List: parts and presets for both', () => {
    const { container } = render(
      <ConfigProvider components={{ BudgetMeter: { classNames: { bar: 'h-2' } }, 'BudgetMeter.List': { classNames: { card: 'p-2' } } }}>
        <BudgetMeter.List items={[{ key: 'a', title: 'A', budget: 10, actual: 1 }, { key: 'b', title: 'B', budget: 10, actual: 2 }]} showTotal classNames={{ grid: 'gap-1' }} />
      </ConfigProvider>
    );
    const root = part(container, 'budget-meter-list');
    expect(part(root, 'budget-meter-list-grid').className).toContain('gap-1');
    const cards = parts(root, 'budget-meter-list-card');
    expect(cards).toHaveLength(2);
    expect(cards[0].className).toContain('p-2');
    expect(cards[0].className).not.toContain('p-4');
    expect(part(root, 'budget-meter-list-total')).toBeTruthy();
    expect(part(cards[0], 'budget-meter-bar').className).toContain('h-2');
  });
});

describe('DocumentHeader', () => {
  it('marks parts; statusMap shows the status tag; presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ DocumentHeader: { statusMap: { draft: { label: 'Draf', color: 'default' } }, classNames: { number: 'text-2xl' } } }}>
        <DocumentHeader
          type="Purchase Order"
          number="PO-0451"
          title="Safety helmets"
          status="draft"
          meta={[{ label: 'Vendor', value: 'PT Alfa Jaya' }]}
          onBack={() => {}}
          breadcrumb="Home"
          id="h1"
          className="px-0"
          classNames={{ type: 'normal-case', status: 'rounded-none', 'meta-value': 'font-bold', actions: 'gap-4' }}
          styles={{ title: { color: 'red' } }}
          actions={[{ key: 'a', label: 'Submit', type: 'primary' }]}
        >
          Body
        </DocumentHeader>
        <DocumentHeader number="PO-1" status="draft" statusTag={{ label: 'Sendiri', color: 'success' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'document-header');
    expect(a.tagName).toBe('HEADER');
    expect(a.id).toBe('h1');
    expect(a.className).toContain('px-0');
    expect(a.className).not.toContain('px-4');
    expect(part(a, 'document-header-type').className).toContain('normal-case');
    expect(part(a, 'document-header-number').className).toContain('text-2xl');
    expect(part(a, 'document-header-title').style.color).toBe('red');
    expect(part(a, 'tag').textContent).toBe('Draf');
    expect(part(a, 'tag').className).toContain('rounded-none');
    expect(part(a, 'document-header-meta-value').className).toContain('font-bold');
    expect(part(a, 'document-header-meta-label')).toBeTruthy();
    expect(part(a, 'document-header-meta-item')).toBeTruthy();
    expect(part(a, 'document-header-actions').className).toContain('gap-4');
    expect(part(a, 'document-header-back')).toBeTruthy();
    expect(part(a, 'document-header-breadcrumb')).toBeTruthy();
    expect(part(a, 'document-header-body').textContent).toBe('Body');
    expect(part(b, 'tag').textContent).toBe('Sendiri'); // statusTag wins over statusMap
  });
});

describe('LineItems', () => {
  const lines = [
    { key: '1', item: 'Office chair', qty: 2, unit: 'Pcs', price: 1000, note: 'Hitam' },
    { key: '2', item: 'Printer toner', qty: 1, unit: 'Pcs', price: 500, note: '' },
  ];

  it('table: parts reach the table, extra columns, presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ LineItems: { taxRate: 0.11, classNames: { add: 'mt-4' } } }}>
        <LineItems
          defaultValue={lines}
          layout="table"
          units={['Pcs']}
          id="l1"
          className="max-w-xl"
          classNames={{ row: 'bg-page', cell: 'py-3', 'summary-row': 'italic', total: 'text-lg' }}
          columns={[{ dataIndex: 'note', title: 'Catatan' }]}
        />
      </ConfigProvider>
    );
    const root = part(container, 'line-items');
    expect(root.id).toBe('l1');
    expect(root.className).toContain('max-w-xl');
    expect(part(root, 'table-row').className).toContain('bg-page');
    expect(part(root, 'table-cell').className).toContain('py-3');
    expect(screen.getByText('Catatan')).toBeTruthy();
    expect(screen.getAllByDisplayValue('Hitam')).toHaveLength(1);
    const sumRows = parts(root, 'line-items-summary-row');
    expect(sumRows.length).toBe(2); // subtotal + tax (preset taxRate)
    expect(sumRows[0].className).toContain('italic');
    const total = part(root, 'line-items-total');
    expect(total.className).toContain('text-lg');
    expect(total.className).toContain('italic'); // takes the summary-row class too
    const add = screen.getByRole('button', { name: /Add item/ });
    expect(add.className).toContain('mt-4');
    expect(add.className).not.toContain('mt-2');
  });

  it('stacked + read only: row part, column render, summaryRender', () => {
    const { container } = render(
      <LineItems
        value={lines}
        readOnly
        layout="stacked"
        classNames={{ row: 'p-1', summary: 'mt-6' }}
        columns={[{ dataIndex: 'note', title: 'Catatan', render: (v) => <b data-testid="note">{v || '-'}</b> }]}
        summaryRender={(t, { lines: ls, money }) => (
          <span data-testid="sum">
            {ls.length} {money(t.total)}
          </span>
        )}
      />
    );
    const root = part(container, 'line-items');
    const rows = parts(root, 'line-items-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('p-1');
    expect(rows[0].className).not.toContain('p-3');
    expect(screen.getAllByTestId('note').map((n) => n.textContent)).toEqual(['Hitam', '-']);
    expect(screen.getByTestId('sum').textContent).toMatch(/^2 .*2[.,]500/);
    expect(part(root, 'line-items-summary').className).toContain('mt-6');
    expect(part(root, 'line-items-summary-row')).toBeNull(); // built-in rows replaced
  });
});

describe('TaxSummary', () => {
  it('marks rows and totals, rowRender, presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ TaxSummary: { ppnRate: 0.12, classNames: { row: 'py-0' } } }}>
        <TaxSummary subtotal={1000} pph="23" inWords id="t1" className="justify-start" classNames={{ box: 'max-w-none', total: 'text-primary', words: 'text-left' }} styles={{ label: { color: 'red' } }} />
        <TaxSummary subtotal={1000} ppnRate={0} rowRender={(row, info) => <span data-testid={`row-${row.type}`}>{info.label}={info.amount}</span>} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'tax-summary');
    expect(a.id).toBe('t1');
    expect(a.className).toContain('justify-start');
    expect(a.className).not.toContain('justify-end');
    expect(part(a, 'tax-summary-box').className).toContain('max-w-none');
    expect(part(a, 'tax-summary-box').className).not.toContain('max-w-sm');
    expect(part(a, 'tax-summary-row').className).toContain('py-0');
    expect(part(a, 'tax-summary-label').style.color).toBe('red');
    const totals = parts(a, 'tax-summary-total');
    expect(totals).toHaveLength(2); // total + payable
    expect(totals[0].className).toContain('text-primary');
    expect(totals[0].className).toContain('py-0'); // row class too
    expect(a.textContent).toContain('12%'); // preset ppnRate
    const words = part(a, 'amount-in-words');
    expect(words.className).toContain('text-left');
    expect(words.className).not.toContain('text-right');
    expect(screen.getByTestId('row-subtotal').textContent).toMatch(/^Subtotal=/);
    expect(b.textContent).not.toContain('VAT'); // own ppnRate 0 wins
  });
});

describe('ThreeWayMatch', () => {
  const lines = [
    { key: '1', item: 'Safety helmet', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 100 } },
    { key: '2', item: 'Printer toner', po: { qty: 5, price: 200 }, gr: { qty: 4 }, invoice: { qty: 5, price: 200 } },
  ];
  it('marks parts; presets apply; Badge takes rest and className', () => {
    const { container } = render(
      <ConfigProvider components={{ ThreeWayMatch: { view: 'compact', classNames: { row: 'bg-page' } } }}>
        <ThreeWayMatch lines={lines} title="PO-0451" id="w1" className="rounded-none" classNames={{ header: 'bg-surface', 'header-cell': 'uppercase', cell: 'py-1', status: 'rounded-md', item: 'w-60' }} styles={{ footer: { color: 'red' } }} />
        <ThreeWayMatch.Badge lines={lines} data-testid="badge" className="rounded-none" />
      </ConfigProvider>
    );
    const root = part(container, 'three-way-match');
    expect(root.id).toBe('w1');
    expect(root.className).toContain('rounded-none');
    expect(root.className).not.toContain('rounded-lg');
    expect(part(root, 'three-way-match-header').className).toContain('bg-surface');
    expect(part(root, 'three-way-match-title').textContent).toBe('PO-0451');
    expect(parts(root, 'three-way-match-header-cell')[0].className).toContain('uppercase');
    const rows = parts(root, 'three-way-match-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].className).toContain('bg-page');
    expect(rows[0].querySelectorAll('td').length).toBe(4); // compact from the preset
    expect(part(root, 'three-way-match-cell').className).toContain('py-1');
    expect(part(root, 'three-way-match-cell').className).not.toContain('py-2');
    const status = part(root, 'three-way-match-status');
    expect(status.className).toContain('rounded-md');
    expect(status.className).not.toContain('rounded-full');
    expect(part(root, 'three-way-match-item').className).toContain('w-60');
    expect(part(root, 'three-way-match-footer').style.color).toBe('red');
    expect(part(root, 'three-way-match-summary')).toBeTruthy();
    expect(part(root, 'three-way-match-counts')).toBeTruthy();
    const badge = screen.getByTestId('badge');
    expect(badge.dataset.slot).toBe('three-way-match-badge');
    expect(badge.className).toContain('rounded-none');
    expect(badge.className).not.toContain('rounded-full');
  });
});

describe('VendorScorecard', () => {
  const criteria = [
    { key: 'q', label: 'Quality', weight: 2 },
    { key: 'd', label: 'Delivery', weight: 1 },
  ];
  it('marks the card parts; presets apply', () => {
    const { container } = render(
      <ConfigProvider components={{ VendorScorecard: { classNames: { fill: 'bg-success' } } }}>
        <VendorScorecard
          vendor={{ name: 'CV Beta Mandiri', description: 'Toner', scores: { q: 4, d: 5 }, history: [70, 80] }}
          criteria={criteria}
          id="v1"
          className="p-2"
          classNames={{ name: 'text-lg', grade: 'rounded-full', criterion: 'gap-x-1' }}
          styles={{ bar: { height: 4 } }}
        />
      </ConfigProvider>
    );
    const root = part(container, 'vendor-scorecard');
    expect(root.id).toBe('v1');
    expect(root.className).toContain('p-2');
    expect(root.className).not.toMatch(/\bp-4\b/);
    expect(part(root, 'vendor-scorecard-name').className).toContain('text-lg');
    expect(part(root, 'vendor-scorecard-grade').className).toContain('rounded-full');
    expect(part(root, 'vendor-scorecard-grade').className).not.toContain('rounded-md');
    expect(parts(root, 'vendor-scorecard-criterion')).toHaveLength(2);
    expect(part(root, 'vendor-scorecard-criterion').className).toContain('gap-x-1');
    expect(part(root, 'vendor-scorecard-bar').style.height).toBe('4px');
    expect(part(root, 'vendor-scorecard-fill').className).toContain('bg-success');
    expect(part(root, 'vendor-scorecard-fill').className).not.toContain('bg-primary');
    for (const p of ['header', 'ring', 'description', 'trend', 'criteria', 'criterion-label', 'value', 'history']) expect(part(root, `vendor-scorecard-${p}`)).toBeTruthy();
  });

  it('keeps the plus sign of a fractional rise in the number locale (1,5 is not read as a number)', () => {
    const { container } = render(
      <ConfigProvider locale={{ global: { numberLocale: 'id-ID' } }}>
        <VendorScorecard vendor={{ name: 'CV Beta Mandiri', scores: { q: 4, d: 5 }, history: [70, 71.5] }} criteria={criteria} />
      </ConfigProvider>
    );
    expect(part(container, 'vendor-scorecard-trend').textContent).toContain('+1,5');
  });

  it('Compare: rows, cells, best; preset key VendorScorecard.Compare', () => {
    const { container } = render(
      <ConfigProvider components={{ 'VendorScorecard.Compare': { classNames: { cell: 'py-1' } } }}>
        <VendorScorecard.Compare
          vendors={[
            { key: 'a', name: 'PT Alfa Jaya', scores: { q: 4, d: 3 } },
            { key: 'b', name: 'CV Beta Mandiri', scores: { q: 3, d: 5 } },
          ]}
          criteria={criteria}
          data-testid="cmp"
          classNames={{ row: 'bg-page', best: 'bg-primary/10', 'header-cell': 'uppercase' }}
        />
      </ConfigProvider>
    );
    const root = part(container, 'vendor-scorecard-compare');
    expect(root.dataset.testid).toBe('cmp');
    expect(parts(root, 'vendor-scorecard-compare-row')).toHaveLength(2);
    // the scroll box holds the visually hidden "best" texts: without it they widened the page on phones
    expect(root.className.split(' ')).toContain('relative');
    expect(part(root, 'vendor-scorecard-compare-row').className).toContain('bg-page');
    expect(part(root, 'vendor-scorecard-compare-cell').className).toContain('py-1');
    expect(part(root, 'vendor-scorecard-compare-cell').className).not.toContain('py-2.5');
    expect(parts(root, 'vendor-scorecard-compare-best')).toHaveLength(2);
    expect(part(root, 'vendor-scorecard-compare-best').className).toContain('bg-primary/10');
    expect(part(root, 'vendor-scorecard-compare-best').className).not.toContain('bg-success/12');
    expect(part(root, 'vendor-scorecard-compare-header-cell').className).toContain('uppercase');
    expect(part(root, 'vendor-scorecard-compare-grade')).toBeTruthy();
  });
});

describe('ReasonModal', () => {
  it('passes dialog parts to the Modal and marks its own; presets apply', () => {
    render(
      <ConfigProvider components={{ ReasonModal: { okText: 'Tolak', classNames: { reasons: 'mb-1' } } }}>
        <ReasonModal
          open
          title="Tolak PR-0012?"
          description="Alasan"
          reasons={['Harga terlalu tinggi']}
          id="r1"
          className="rounded-none"
          classNames={{ header: 'border-b-0', body: 'px-2', description: 'text-base', reason: 'font-bold', label: 'text-xs', note: 'mt-2' }}
          styles={{ footer: { gap: 4 } }}
        />
      </ConfigProvider>
    );
    const panel = screen.getByRole('dialog');
    expect(panel.id).toBe('r1');
    expect(panel.className).toContain('rounded-none');
    expect(panel.className).not.toContain('rounded-lg');
    const b = document.body;
    expect(part(b, 'modal-header').className).toContain('border-b-0');
    expect(part(b, 'modal-body').className).toContain('px-2');
    expect(part(b, 'modal-footer').style.gap).toBe('4px');
    expect(part(b, 'reason-modal-description').className).toContain('text-base');
    expect(part(b, 'reason-modal-description').className).not.toContain('text-sm');
    expect(part(b, 'reason-modal-reasons').className).toContain('mb-1');
    expect(part(b, 'reason-modal-reasons').className).not.toContain('mb-4');
    expect(screen.getByRole('button', { name: 'Harga terlalu tinggi' }).className).toContain('font-bold');
    expect(part(b, 'reason-modal-label').className).toContain('text-xs');
    expect(part(b, 'reason-modal-reasons-label')).toBeTruthy();
    expect(part(b, 'textarea').className).toContain('mt-2');
    expect(screen.getByRole('button', { name: 'Tolak' })).toBeTruthy(); // okText from the preset
  });

  it('shows the error part when the reason is missing', async () => {
    render(<ReasonModal open title="X" classNames={{ error: 'text-xs' }} />);
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(part(document.body, 'reason-modal-error').className).toContain('text-xs');
  });
});
