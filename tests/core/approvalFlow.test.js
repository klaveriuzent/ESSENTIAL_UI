import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { currentStepIndex, formatApprovalTime, groupApprovalSteps, isDateValue } from '@klaveriuzent/essential-ui-core/ApprovalFlow/approvalFlow.js';
import { resolveApprovalMatrix } from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

const statuses = (groups) => groups.map((g) => g.members.map((m) => m.status));

describe('groupApprovalSteps', () => {
  it('fills missing statuses like before for a plain chain', () => {
    const g = groupApprovalSteps([{ status: 'approved' }, {}, {}]);
    assert.deepEqual(statuses(g), [['approved'], ['pending'], ['waiting']]);
    assert.equal(currentStepIndex(g), 1);
    assert.deepEqual(groupApprovalSteps(null), []);
    assert.equal(currentStepIndex([]), -1);
  });

  it('stops the levels after a rejection, keeps waiting after a revision', () => {
    assert.deepEqual(statuses(groupApprovalSteps([{ status: 'rejected' }, {}, { status: 'waiting' }])), [['rejected'], ['stopped'], ['waiting']]);
    assert.deepEqual(statuses(groupApprovalSteps([{ status: 'revision' }, {}])), [['revision'], ['waiting']]);
  });

  it('groups parallel levels of the same step; all of them wait together', () => {
    const items = [
      { step: 1, status: 'approved' },
      { step: 2, parallel: true, mode: 'all' },
      { step: 2, parallel: true, mode: 'all' },
      { step: 3 },
    ];
    const g = groupApprovalSteps(items);
    assert.equal(g.length, 3);
    assert.equal(g[1].parallel, true);
    assert.equal(g[1].mode, 'all');
    assert.equal(g[1].first, 1);
    assert.deepEqual(statuses(g), [['approved'], ['pending', 'pending'], ['waiting']]);
    assert.equal(g[1].status, 'pending');
    assert.equal(currentStepIndex(g), 1);
    // one approves: the other still pending, the step too
    const g2 = groupApprovalSteps([items[0], { ...items[1], status: 'approved' }, items[2], items[3]]);
    assert.deepEqual(statuses(g2), [['approved'], ['approved', 'pending'], ['waiting']]);
    assert.equal(g2[1].status, 'pending');
    // one rejects: the rest of the step and later steps are stopped
    const g3 = groupApprovalSteps([items[0], { ...items[1], status: 'rejected' }, items[2], items[3]]);
    assert.deepEqual(statuses(g3), [['approved'], ['rejected', 'stopped'], ['stopped']]);
    assert.equal(g3[1].status, 'rejected');
    assert.equal(currentStepIndex(g3), -1);
  });

  it("an 'any' step is done after one approval", () => {
    const g = groupApprovalSteps([
      { step: 1, parallel: true, mode: 'any', status: 'approved' },
      { step: 1, parallel: true, mode: 'any' },
      { step: 2 },
    ]);
    assert.deepEqual(statuses(g), [['approved', 'skipped'], ['pending']]);
    assert.equal(g[0].status, 'approved');
  });

  it('shows resolveApprovalMatrix output as is', () => {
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
                { key: 's1', title: 'Supervisor', mode: 'all', approvers: [{ name: 'A' }] },
                { key: 's2', title: 'Manager', mode: 'all', approvers: [{ name: 'B' }, { name: 'C' }] },
                { key: 's3', title: 'Finance', mode: 'any', approvers: [{ name: 'D' }, { name: 'E' }] },
              ],
            },
          ],
        },
      ],
    };
    const items = resolveApprovalMatrix(matrix, { amount: 10 });
    const g = groupApprovalSteps(items);
    assert.equal(g.length, 3);
    assert.equal(g[1].parallel, true);
    assert.equal(g[1].mode, 'all');
    assert.equal(g[2].parallel, false);
    assert.equal(g[2].mode, 'any');
    assert.equal(g[0].mode, undefined);
    assert.deepEqual(statuses(g), [['pending'], ['waiting', 'waiting'], ['waiting']]);
  });
});

describe('formatApprovalTime', () => {
  it('formats a Date or ISO string; the year only when it differs', () => {
    const now = new Date(2026, 10, 20);
    const a = formatApprovalTime('2026-11-11T09:12', 'en', now);
    assert.equal(a.dateTime, '2026-11-11T09:12');
    assert.match(a.text, /Nov/);
    assert.match(a.text, /11/);
    assert.doesNotMatch(a.text, /2026/);
    assert.match(formatApprovalTime(new Date(2025, 0, 2, 8, 0), 'en', now).text, /2025/);
    const d = formatApprovalTime('2026-11-11', 'id', now);
    assert.equal(d.dateTime, '2026-11-11');
    assert.doesNotMatch(d.text, /\d{2}[.:]\d{2}/);
  });

  it('leaves other values alone', () => {
    assert.equal(formatApprovalTime('11 Nov 09:12'), null);
    assert.equal(formatApprovalTime(new Date('x')), null);
    assert.equal(formatApprovalTime(undefined), null);
    assert.equal(isDateValue(5), false);
    assert.equal(isDateValue('2026-11-11T09:12:00Z'), true);
  });
});
