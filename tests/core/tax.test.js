import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { totals } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';
import { computeTax, normalizePph, ratioLabel, roundAmount } from '@klaveriuzent/essential-ui-core/TaxSummary/tax.js';

const pick = (r) => ({ subtotal: r.subtotal, discount: r.discount, net: r.net, dpp: r.dpp, ppn: r.ppn, total: r.total, pph: r.pph, payable: r.payable });

describe('roundAmount', () => {
  it('round, floor, ceil without float noise', () => {
    assert.equal(roundAmount(100000 * 0.11, 'ceil'), 11000);
    assert.equal(roundAmount(100000 * 0.11, 'floor'), 11000);
    assert.equal(roundAmount(10.5), 11);
    assert.equal(roundAmount(-10.5), -11);
    assert.equal(roundAmount(10.4, 'ceil'), 11);
    assert.equal(roundAmount(10.6, 'floor'), 10);
    assert.equal(roundAmount(1.005, 'round', 2), 1.01);
    assert.equal(Object.is(roundAmount(-0.2), 0), true);
    assert.equal(roundAmount(undefined), 0);
  });
});

describe('computeTax', () => {
  it('PPN 11% exclusive on a subtotal', () => {
    assert.deepEqual(pick(computeTax(1_000_000)), { subtotal: 1_000_000, discount: 0, net: 1_000_000, dpp: 1_000_000, ppn: 110_000, total: 1_110_000, pph: 0, payable: 1_110_000 });
  });

  it('zero and no PPN', () => {
    assert.deepEqual(pick(computeTax(0)), { subtotal: 0, discount: 0, net: 0, dpp: 0, ppn: 0, total: 0, pph: 0, payable: 0 });
    const r = computeTax(500_000, { ppnRate: 0 });
    assert.equal(r.total, 500_000);
    assert.deepEqual(r.rows.map((x) => x.type), ['subtotal', 'total']);
  });

  it('lines: amount, or qty x price like LineItems', () => {
    const r = computeTax([{ qty: 10, price: 185_000 }, { amount: 150_000 }, { qty: null, price: 5 }]);
    assert.equal(r.subtotal, 2_000_000);
    assert.equal(r.ppn, 220_000);
  });

  it('matches LineItems totals() for the same options', () => {
    const rows = [{ qty: 3, price: 333_333 }, { qty: 7, price: 12_345 }];
    for (const opt of [{ taxRate: 0.11 }, { taxRate: 0.11, discount: 0.05, discountType: 'percent' }, { taxRate: 0.11, discount: 12_345 }]) {
      const a = totals(rows, opt);
      const b = computeTax(rows, { ppnRate: opt.taxRate, discount: opt.discount, discountType: opt.discountType });
      assert.deepEqual({ subtotal: b.subtotal, discount: b.discount, tax: b.ppn, total: b.total }, a);
    }
  });

  it('discount before tax, amount and percent, capped at the subtotal', () => {
    assert.deepEqual(pick(computeTax(1_000_000, { discount: 100_000 })), { subtotal: 1_000_000, discount: 100_000, net: 900_000, dpp: 900_000, ppn: 99_000, total: 999_000, pph: 0, payable: 999_000 });
    const p = computeTax(1_000_000, { discount: 0.1, discountType: 'percent' });
    assert.equal(p.discount, 100_000);
    assert.equal(p.rows.find((x) => x.type === 'discount').rate, 0.1);
    assert.equal(computeTax(50_000, { discount: 80_000 }).total, 0);
  });

  it('prices inclusive of PPN', () => {
    assert.deepEqual(pick(computeTax(1_110_000, { inclusive: true })), { subtotal: 1_110_000, discount: 0, net: 1_000_000, dpp: 1_000_000, ppn: 110_000, total: 1_110_000, pph: 0, payable: 1_110_000 });
    const r = computeTax(1_000_000, { inclusive: true });
    assert.equal(r.net, 900_901);
    assert.equal(r.ppn, 99_099);
    assert.equal(r.total, 1_000_000);
    assert.deepEqual(r.rows.map((x) => x.type), ['subtotal', 'net', 'ppn', 'total']);
  });

  it('inclusive with discount', () => {
    const r = computeTax(1_221_000, { inclusive: true, discount: 111_000 });
    assert.equal(r.net, 1_000_000);
    assert.equal(r.ppn, 110_000);
    assert.equal(r.total, 1_110_000);
  });

  it('DPP other value: 12% on 11/12 of the price', () => {
    const r = computeTax(1_000_000, { ppnRate: 0.12, dpp: { ratio: 11 / 12 } });
    assert.equal(r.dpp, 916_667);
    assert.equal(r.ppn, 110_000);
    assert.equal(r.total, 1_110_000);
    const row = r.rows.find((x) => x.type === 'dpp');
    assert.equal(row.label, '11/12');
    assert.equal(computeTax(1_000_000, { ppnRate: 0.12, dpp: 11 / 12 }).ppn, 110_000);
    assert.equal(computeTax(1_000_000, { ppnRate: 0.12, dpp: { ratio: 11 / 12, label: 'DPP nilai lain' } }).rows.find((x) => x.type === 'dpp').label, 'DPP nilai lain');
  });

  it('DPP other value, inclusive', () => {
    const r = computeTax(1_110_000, { ppnRate: 0.12, dpp: { ratio: 11 / 12 }, inclusive: true });
    assert.equal(r.net, 1_000_000);
    assert.equal(r.ppn, 110_000);
    assert.equal(r.dpp, 916_667);
  });

  it('PPh 23 deducted from the payable amount, base without PPN', () => {
    const r = computeTax(10_000_000, { pph: '23' });
    assert.equal(r.ppn, 1_100_000);
    assert.equal(r.total, 11_100_000);
    assert.equal(r.pph, 200_000);
    assert.equal(r.payable, 10_900_000);
    assert.deepEqual(r.rows.map((x) => x.type), ['subtotal', 'ppn', 'total', 'pph', 'payable']);
    assert.equal(r.rows.find((x) => x.type === 'total').strong, false);
    assert.equal(r.rows.find((x) => x.type === 'payable').strong, true);
    assert.equal(r.pphLines[0].label, 'PPh 23');
  });

  it('PPh 4(2), custom rate, a list, base dpp', () => {
    assert.equal(computeTax(20_000_000, { ppnRate: 0, pph: '4(2)' }).pph, 2_000_000);
    assert.equal(computeTax(20_000_000, { pph: { type: '4(2)', rate: 0.0175 } }).pph, 350_000);
    const list = computeTax(1_000_000, { pph: [0.02, { label: 'Lainnya', rate: 0.01 }] });
    assert.equal(list.pph, 30_000);
    assert.equal(list.payable, 1_080_000);
    const dppBase = computeTax(1_200_000, { ppnRate: 0.12, dpp: 11 / 12, pph: { rate: 0.02, base: 'dpp' } });
    assert.equal(dppBase.pph, 22_000);
  });

  it('unknown PPh type without a rate is skipped and reported, not thrown', () => {
    const r = computeTax(1_000_000, { pph: [{ type: 'xx' }, '23'] });
    assert.deepEqual(r.invalidPph, ['xx']);
    assert.equal(r.pph, 20_000);
    assert.deepEqual(r.rows.filter((x) => x.type === 'pph').map((x) => x.label), ['PPh 23']);
    assert.throws(() => normalizePph({ type: 'xx' }), TypeError); // normalizePph alone keeps the error
    assert.deepEqual(computeTax(1).invalidPph, []);
  });

  it('flags a discount limited to the subtotal and keeps the options in the result', () => {
    const r = computeTax(50_000, { discount: 80_000 });
    assert.equal(r.discountClamped, true);
    assert.equal(r.rows.find((x) => x.type === 'discount').clamped, true);
    assert.equal(computeTax(50_000, { discount: 50_000 }).discountClamped, false);
    assert.equal(computeTax(50_000, { discount: 1.5, discountType: 'percent' }).discountClamped, true);
    assert.equal(computeTax(50_000, { discount: -10 }).discountClamped, false);
    const inc = computeTax(1_110_000, { inclusive: true, rounding: 'floor', precision: 2 });
    assert.equal(inc.inclusive, true);
    assert.equal(inc.rounding, 'floor');
    assert.equal(inc.precision, 2);
  });

  it('PPh on inclusive prices uses the price without PPN', () => {
    const r = computeTax(11_100_000, { inclusive: true, pph: '23' });
    assert.equal(r.net, 10_000_000);
    assert.equal(r.pph, 200_000);
    assert.equal(r.payable, 10_900_000);
  });

  it('rounding modes', () => {
    assert.equal(computeTax(12_345, { rounding: 'floor' }).ppn, 1357);
    assert.equal(computeTax(12_345, { rounding: 'ceil' }).ppn, 1358);
    assert.equal(computeTax(12_345).ppn, 1358);
    assert.equal(computeTax(12_345, { precision: 2 }).ppn, 1357.95);
    assert.equal(computeTax(99, { pph: 0.02, rounding: 'floor' }).pph, 1);
  });

  it('showDpp forces the DPP row', () => {
    assert.ok(computeTax(100, { showDpp: true }).rows.some((x) => x.type === 'dpp'));
    assert.ok(!computeTax(100).rows.some((x) => x.type === 'dpp'));
  });
});

describe('helpers', () => {
  it('normalizePph', () => {
    assert.deepEqual(normalizePph(undefined), []);
    assert.deepEqual(normalizePph(0.02), [{ key: 'pph-0', label: undefined, rate: 0.02, base: 'net' }]);
    assert.equal(normalizePph({ type: '23', rate: 0.04 })[0].rate, 0.04);
  });
  it('ratioLabel', () => {
    assert.equal(ratioLabel(11 / 12), '11/12');
    assert.equal(ratioLabel(1), '1');
    assert.equal(ratioLabel(Math.PI), null);
  });
});

describe('computeTax input safety', () => {
  it('a negative discount is ignored instead of raising the total', () => {
    const plain = computeTax(1000000);
    const neg = computeTax(1000000, { discount: -200000 });
    assert.deepEqual(pick(neg), pick(plain));
    assert.equal(neg.rows.some((r) => r.type === 'discount'), false);
    assert.equal(computeTax(1000000, { discount: -0.1, discountType: 'percent' }).discount, 0);
  });

  it('numeric text counts as a number', () => {
    assert.deepEqual(pick(computeTax('1000000', { discount: '100000' })), pick(computeTax(1000000, { discount: 100000 })));
    assert.equal(computeTax([{ amount: '500000' }, { qty: '2', price: '250000' }]).subtotal, 1000000);
    assert.equal(computeTax([{ qty: '12.5', price: 2 }], { ppnRate: 0 }).total, 25);
  });

  it('NaN, Infinity and non-numeric text count as 0', () => {
    assert.equal(computeTax(NaN).total, 0);
    assert.equal(computeTax(Infinity).total, 0);
    assert.equal(computeTax('abc').total, 0);
    assert.equal(computeTax(1000, { discount: Infinity }).discount, 0);
    assert.equal(computeTax([{ amount: 'x', qty: 2, price: 5 }], { ppnRate: 0 }).total, 10);
  });
});
