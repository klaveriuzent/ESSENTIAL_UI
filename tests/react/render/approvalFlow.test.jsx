// ApprovalFlow: parallel steps, current step, full notes, times, delegation and the empty state.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';
import { resolveApprovalMatrix } from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import ApprovalFlow from '@/components/ApprovalFlow/ApprovalFlow.tsx';

const parts = (root, name) => [...root.querySelectorAll(`[data-slot="${name}"]`)];
const steps = (root) => parts(root, 'approval-flow-step');

const matrix = {
  rules: [
    {
      key: 'r',
      match: {},
      bands: [
        {
          key: 'b',
          from: 0,
          to: null,
          steps: [
            { key: 's1', title: 'Supervisor', mode: 'all', approvers: [{ name: 'Andi' }] },
            { key: 's2', title: 'Manager', mode: 'all', approvers: [{ name: 'Budi' }, { name: 'Citra' }] },
            { key: 's3', title: 'Finance', mode: 'any', approvers: [{ name: 'Dewi' }, { name: 'Eka' }] },
          ],
        },
      ],
    },
  ],
};

describe('ApprovalFlow', () => {
  for (const orientation of ['vertical', 'horizontal']) {
    it(`${orientation}: shows resolveApprovalMatrix output as steps, parallel approvers in one step`, () => {
      const items = resolveApprovalMatrix(matrix, { amount: 5 }).map((it) => (it.step === 1 ? { ...it, status: 'approved' } : it));
      const { container } = render(
        <ConfigProvider locale={idID}>
          <ApprovalFlow items={items} orientation={orientation} />
        </ConfigProvider>
      );
      const li = steps(container);
      expect(li).toHaveLength(3);
      expect(parts(li[1], 'approval-flow-member')).toHaveLength(2);
      expect(li[1].textContent).toContain('Semua harus setuju');
      expect(li[2].textContent).toContain('Cukup salah satu');
      expect(li[1].textContent.match(/Menunggu persetujuan/g)).toHaveLength(2);
      // no line between the parallel approvers: one per step except the last
      expect(parts(container, 'approval-flow-connector')).toHaveLength(2);
      // exactly one current step, with its position for screen readers and a visible number
      expect(container.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
      expect(li[1].getAttribute('aria-current')).toBe('step');
      expect(li[1].textContent).toContain('Langkah 2 dari 3');
      expect(parts(li[1], 'approval-flow-position')[0].textContent).toMatch(/^2\. /);
      expect(li[2].textContent).toContain('Belum giliran');
    });
  }

  it('no current step once all is decided; levels after a rejection are stopped', () => {
    const { container } = render(
      <ApprovalFlow
        items={[
          { title: 'A', approver: { name: 'Andi' }, status: 'rejected', comment: 'A very long reason that must stay readable in full on a narrow screen without hover.' },
          { title: 'B', approver: { name: 'Budi' } },
        ]}
        orientation="horizontal"
      />
    );
    expect(container.querySelector('[aria-current]')).toBeNull();
    expect(steps(container)[1].textContent).toContain('Stopped');
    const note = parts(container, 'approval-flow-note')[0];
    expect(note.className).not.toContain('line-clamp');
    expect(note.getAttribute('title')).toBeNull();
    // horizontal turns vertical below sm
    expect(parts(container, 'approval-flow')[0].className).toContain('flex-col');
  });

  it('formats date values, shows waiting time and delegation', () => {
    const since = new Date(Date.now() - 3 * 864e5 - 2 * 36e5);
    const { container } = render(
      <ConfigProvider locale={idID}>
        <ApprovalFlow
          items={[
            { title: 'A', approver: { name: 'Sari Dewi', onBehalfOf: 'Budi Santoso' }, status: 'approved', time: '2020-11-11T09:12' },
            { title: 'B', approver: { name: 'Andi' }, waitingSince: since },
            { title: 'C', approver: { name: 'Citra' }, time: '11 Nov 09:12', status: 'approved' },
          ]}
        />
      </ConfigProvider>
    );
    const [t1, t3] = parts(container, 'approval-flow-time');
    expect(t1.tagName).toBe('TIME');
    expect(t1.getAttribute('datetime')).toBe('2020-11-11T09:12');
    expect(t1.textContent).toContain('2020');
    expect(t3.tagName).toBe('SPAN');
    expect(t3.textContent).toBe('11 Nov 09:12');
    expect(parts(container, 'approval-flow-waiting')[0].textContent).toBe('menunggu 3 hari 2 jam');
    expect(parts(container, 'approval-flow-name')[0].textContent).toBe('Sari Dewi a.n. Budi Santoso');
  });

  it('shows an empty state, or the own one', () => {
    const { container, rerender } = render(<ApprovalFlow items={[]} id="af" />);
    expect(container.querySelector('#af').textContent).toContain('No approval flow for this document yet');
    expect(container.querySelector('ol')).toBeNull();
    rerender(<ApprovalFlow empty={<span>Kosong</span>} />);
    expect(container.textContent).toBe('Kosong');
  });

  it('stepRender gets the step number and count; still one current step', () => {
    const { container } = render(
      <ApprovalFlow
        items={[{ title: 'A', approver: { name: 'Andi' }, status: 'approved' }, { title: 'B', approver: { name: 'Budi' } }]}
        stepRender={(step, info) => <div data-testid="s">{`${info.stepNumber}/${info.stepCount}:${info.current}`}</div>}
      />
    );
    expect([...container.querySelectorAll('[data-testid="s"]')].map((n) => n.textContent)).toEqual(['1/2:false', '2/2:true']);
    expect(steps(container)[1].getAttribute('aria-current')).toBe('step');
  });
});
