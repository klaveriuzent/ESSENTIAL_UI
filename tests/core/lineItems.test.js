import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { amountOf, isBlankLine, lineIssues, newLineKey, totals } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';
import { roundAmount } from '@klaveriuzent/essential-ui-core/TaxSummary/tax.js';

describe('LineItems totals', () => {
  const rows = [
    { qty: 10, price: 185000 },
    { qty: 2, price: 1250000 },
    { qty: null, price: 50000 },
  ];

  it('amount = qty x price, missing values count as 0', () => {
    assert.equal(amountOf(rows[0]), 1850000);
    assert.equal(amountOf(rows[2]), 0);
  });

  it('subtotal, PPN 11% and total', () => {
    assert.deepEqual(totals(rows, { taxRate: 0.11 }), { subtotal: 4350000, discount: 0, tax: 478500, total: 4828500 });
  });

  it('discount (amount or percent) is taken off before tax', () => {
    assert.deepEqual(totals(rows, { taxRate: 0.11, discount: 350000 }), { subtotal: 4350000, discount: 350000, tax: 440000, total: 4440000 });
    assert.equal(totals(rows, { discount: 0.1, discountType: 'percent' }).discount, 435000);
    // never more than the subtotal
    assert.equal(totals(rows, { discount: 9e9 }).total, 0);
  });

  it('rounds to the precision', () => {
    // 3 x 0.33 = 0.99; tax 0.1089 -> 0.11; total 1.10
    assert.equal(totals([{ qty: 3, price: 0.33 }], { taxRate: 0.11, precision: 2 }).total, 1.1);
  });

  it('new keys are unique', () => {
    assert.notEqual(newLineKey(), newLineKey());
  });

  it('a negative discount never raises the total', () => {
    assert.deepEqual(totals(rows, { taxRate: 0.11, discount: -1000000 }), totals(rows, { taxRate: 0.11 }));
    assert.equal(totals(rows, { discount: -0.5, discountType: 'percent' }).discount, 0);
    assert.equal(totals(rows, { discount: '-500' }).total, 4350000);
  });

  it('numeric text counts as a number; NaN, Infinity and other text count as 0', () => {
    assert.equal(amountOf({ qty: '5', price: '12.5' }, 1), 62.5);
    assert.equal(amountOf({ qty: ' 2 ', price: 1000 }), 2000);
    assert.equal(totals([{ qty: '2', price: '1000' }], { discount: '500', taxRate: 0.11 }).total, 1665);
    assert.equal(amountOf({ qty: NaN, price: 10 }), 0);
    assert.equal(amountOf({ qty: Infinity, price: 10 }), 0);
    assert.equal(amountOf({ qty: 'abc', price: 10 }), 0);
    assert.equal(amountOf({ qty: '', price: 10 }), 0);
    assert.equal(amountOf({ qty: '0x10', price: 1 }), 0);
    assert.equal(amountOf({ qty: '1e3', price: 1 }), 0);
    assert.equal(totals(rows, { discount: NaN }).discount, 0);
  });
});

describe('amountOf rounding', () => {
  it('rounds like roundAmount: half away from zero, float noise removed', () => {
    assert.equal(amountOf({ qty: 1.005, price: 1 }, 2), 1.01);
    assert.equal(roundAmount(1.005, 'round', 2), 1.01);
    assert.equal(amountOf({ qty: -1, price: 2.5 }), -3);
    assert.equal(amountOf({ qty: 1, price: 2.5 }), 3);
  });
});

describe('LineItems checks', () => {
  it('isBlankLine: no item, unit or price (qty alone does not count)', () => {
    assert.equal(isBlankLine({}), true);
    assert.equal(isBlankLine({ qty: 1 }), true);
    assert.equal(isBlankLine({ item: '  ', price: null }), true);
    assert.equal(isBlankLine(null), true);
    assert.equal(isBlankLine({ item: 'Map' }), false);
    assert.equal(isBlankLine({ price: 0 }), false);
  });

  it('lineIssues: a filled-in qty must be above 0, a price not below 0; empty fields pass', () => {
    assert.deepEqual(lineIssues({}), {});
    assert.deepEqual(lineIssues({ qty: null, price: '' }), {});
    assert.deepEqual(lineIssues({ qty: 0, price: -1 }), { qty: 'qtyPositive', price: 'priceNegative' });
    assert.deepEqual(lineIssues({ qty: '-2', price: 0 }), { qty: 'qtyPositive' });
    assert.deepEqual(lineIssues({ qty: 0.5, price: 10 }), {});
  });
});
