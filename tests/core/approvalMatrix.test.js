import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendBand,
  bandsInOrder,
  matchApprovalMatrix,
  move,
  normalizeMatrix,
  resolveApprovalMatrix,
  sortBands,
  validateApprovalMatrix,
  validateBands,
} from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

const JT = 1_000_000;
const matrix = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'a', from: 0, to: 50 * JT, steps: [{ key: 's1', title: 'Supervisor' }] },
        {
          key: 'b',
          from: 50 * JT,
          to: 500 * JT,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari', { name: 'Hadi', description: 'Finance' }] },
          ],
        },
        {
          key: 'c',
          from: 500 * JT,
          to: null,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari', 'Hadi'], mode: 'any' },
            { key: 's3', title: 'Direktur', approvers: [{ name: 'Rina' }] },
          ],
        },
      ],
    },
    { key: 'pr-it', match: { type: 'PR', category: ['IT'] }, bands: [{ key: 'x', from: 0, to: null, steps: [{ title: 'IT Manager' }] }] },
    { key: 'any', match: {}, bands: [{ from: 0, to: null, steps: [{ title: 'Finance' }] }] },
  ],
};

describe('normalizeMatrix', () => {
  it('fills keys, arrays and defaults, and is stable for the same input', () => {
    const n = normalizeMatrix(matrix);
    assert.deepEqual(n.rules[0].match, { type: ['PR'] });
    assert.deepEqual(n.rules[0].bands[1].steps[1].approvers, [{ name: 'Sari' }, { name: 'Hadi', description: 'Finance' }]);
    assert.equal(n.rules[0].bands[1].steps[1].mode, 'all');
    assert.equal(n.rules[2].bands[0].key, 'any-b0');
    assert.deepEqual(normalizeMatrix(matrix), n);
    // JSON round trip keeps it the same
    assert.deepEqual(normalizeMatrix(JSON.parse(JSON.stringify(n))), n);
  });

  it('coerces numbers; the first band starts at 0 when from is missing', () => {
    const n = normalizeMatrix({ rules: [{ bands: [{ to: '100' }, { from: 'x' }] }] });
    assert.equal(n.rules[0].bands[0].from, 0);
    assert.equal(n.rules[0].bands[0].to, 100);
    assert.equal(n.rules[0].bands[1].from, null);
  });
});

describe('validateBands', () => {
  const step = [{ title: 'Supervisor' }];
  it('a clean chain has no issues', () => {
    assert.deepEqual(validateBands(matrix.rules[0].bands), []);
  });

  it('finds gaps, overlaps and bad ranges with the amounts affected', () => {
    const issues = validateBands([
      { key: 'a', from: 0, to: 50, steps: step },
      { key: 'b', from: 60, to: 100, steps: step },
      { key: 'c', from: 90, to: 80, steps: step },
      { key: 'd', from: 80, to: null, steps: step },
    ]);
    assert.deepEqual(
      issues.map((i) => [i.key, i.code, i.params]),
      [
        ['b', 'gap', { from: 50, to: 60 }],
        ['c', 'range', undefined],
        ['c', 'overlap', { from: 90, to: 100 }],
      ]
    );
  });

  it('warns about uncovered start / end and bands without steps; open limit only on the last band', () => {
    const issues = validateBands([
      { key: 'a', from: 10, to: null, steps: [] },
      { key: 'b', from: 20, to: 30, steps: [{ title: ' ' }] },
    ]);
    assert.deepEqual(
      issues.map((i) => [i.key, i.code, i.level]),
      [
        ['a', 'start', 'warning'],
        ['a', 'open-middle', 'error'],
        ['a', 'no-steps', 'warning'],
        ['b', 'end', 'warning'],
        ['b', 'step-empty', 'error'],
      ]
    );
  });
});

describe('validateApprovalMatrix', () => {
  it('adds rule-level issues with the rule key', () => {
    const issues = validateApprovalMatrix({ rules: [{ key: 'a', match: { type: 'PR' }, bands: [] }, { key: 'b', match: { type: ['PR'] }, bands: [{ from: 0, to: null, steps: [{ title: 'X' }] }] }] });
    assert.deepEqual(
      issues.map((i) => [i.ruleKey, i.code]),
      [
        ['a', 'no-bands'],
        ['b', 'duplicate'],
      ]
    );
  });
});

describe('matchApprovalMatrix / resolveApprovalMatrix', () => {
  it('band edges: up to and including `to`; the first band includes 0', () => {
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', amount: 0 }).band.key, 'a');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', amount: 50 * JT }).band.key, 'a');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', amount: 50 * JT + 1 }).band.key, 'b');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', amount: 9e12 }).band.key, 'c');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', amount: -1 }).band, null);
  });

  it('the most specific rule wins; rules without conditions catch the rest', () => {
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', category: 'IT', amount: 1 }).rule.key, 'pr-it');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PR', category: 'ATK', amount: 1 }).rule.key, 'pr');
    assert.equal(matchApprovalMatrix(matrix, { type: 'PO', amount: 1 }).rule.key, 'any');
    assert.equal(matchApprovalMatrix({ rules: [{ match: { type: 'PO' }, bands: [] }] }, { type: 'PR' }), null);
  });

  it('gives ApprovalFlow items: steps in order, parallel approvers one level each, "any one" as one level', () => {
    assert.deepEqual(resolveApprovalMatrix(matrix, { type: 'PR', amount: 10 * JT }), [{ key: 's1', title: 'Supervisor', approver: { name: 'Supervisor' }, step: 1, mode: 'all' }]);
    const mid = resolveApprovalMatrix(matrix, { type: 'PR', amount: 100 * JT });
    assert.deepEqual(
      mid.map((i) => [i.key, i.title, i.approver.name, i.step, i.parallel ?? false]),
      [
        ['s1', 'Supervisor', 'Supervisor', 1, false],
        ['s2-0', 'Manager', 'Sari', 2, true],
        ['s2-1', 'Manager', 'Hadi', 2, true],
      ]
    );
    assert.equal(mid[2].approver.description, 'Finance');
    const big = resolveApprovalMatrix(matrix, { type: 'PR', amount: 600 * JT }, { anyJoin: ' atau ' });
    assert.deepEqual(
      big.map((i) => [i.title, i.approver.name, i.mode]),
      [
        ['Supervisor', 'Supervisor', 'all'],
        ['Manager', 'Sari atau Hadi', 'any'],
        ['Direktur', 'Rina', 'all'],
      ]
    );
    assert.equal(big[1].candidates.length, 2);
    assert.deepEqual(resolveApprovalMatrix(matrix, { type: 'PR' }), []);
    assert.deepEqual(resolveApprovalMatrix(null, { type: 'PR', amount: 1 }), []);
  });
});

describe('editing helpers', () => {
  it('move clamps the target', () => {
    assert.deepEqual(move([1, 2, 3], 0, 2), [2, 3, 1]);
    assert.deepEqual(move([1, 2, 3], 2, 9), [1, 2, 3]);
    assert.deepEqual(move([1, 2, 3], 1, -1), [2, 1, 3]);
  });

  it('appendBand continues from the last limit and closes an open last band', () => {
    const one = appendBand([]);
    assert.equal(one[0].from, 0);
    assert.equal(one[0].to, null);
    const two = appendBand([{ key: 'a', from: 0, to: 50, steps: [] }]);
    assert.equal(two[1].from, 50);
    const closed = appendBand([{ key: 'a', from: 0, to: 50, steps: [] }, { key: 'b', from: 50, to: null, steps: [] }]);
    assert.equal(closed[1].to, 500);
    assert.equal(closed[2].from, 500);
    assert.deepEqual(validateBands(closed).filter((i) => i.level === 'error'), []);
  });
});

describe('bandsInOrder / sortBands', () => {
  it('tells when bands are out of amount order and sorts them by their lower limit', () => {
    const bands = [{ key: 'a', from: 50 }, { key: 'b', from: 0 }, { key: 'c', from: null }, { key: 'd', from: 50 }];
    assert.equal(bandsInOrder(bands), false);
    assert.equal(bandsInOrder([{ from: 0 }, { from: null }, { from: 10 }]), true);
    assert.deepEqual(sortBands(bands).map((b) => b.key), ['b', 'a', 'd', 'c']);
    assert.equal(bands[0].key, 'a'); // a new array
  });
});
