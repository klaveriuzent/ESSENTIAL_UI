import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { joinReason, reasonProblem } from '@klaveriuzent/essential-ui-core/ReasonModal/reason.js';

describe('joinReason', () => {
  it('joins picked reasons and the trimmed note', () => {
    assert.equal(joinReason(['Harga terlalu tinggi'], '  Minta penawaran kedua '), 'Harga terlalu tinggi. Minta penawaran kedua');
    assert.equal(joinReason([], '   '), '');
  });
});

describe('reasonProblem', () => {
  it('needs a reason or a note when required', () => {
    assert.equal(reasonProblem({ picked: [], note: '  ' }), 'required');
    assert.equal(reasonProblem({ required: false, picked: [], note: '' }), null);
    assert.equal(reasonProblem({ picked: ['A'], note: '' }), null);
  });
  it('checks minLength on a typed note only', () => {
    assert.equal(reasonProblem({ picked: [], note: ' abc ', minLength: 10 }), 'short');
    assert.equal(reasonProblem({ picked: ['A'], note: 'abc', minLength: 10 }), 'short');
    assert.equal(reasonProblem({ picked: ['A'], note: '', minLength: 10 }), null);
    assert.equal(reasonProblem({ required: false, picked: [], note: '', minLength: 10 }), null);
    assert.equal(reasonProblem({ picked: [], note: '0123456789', minLength: 10 }), null);
    assert.equal(reasonProblem({ picked: [], note: 'ab', minLength: -3 }), null);
  });
});
