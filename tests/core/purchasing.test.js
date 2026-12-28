import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAmount, formatPercent } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { computeBudget, sumBudgets } from '@klaveriuzent/essential-ui-core/BudgetMeter/budgetUtils.js';
import { judge, matchDocument, matchLine } from '@klaveriuzent/essential-ui-core/ThreeWayMatch/matchUtils.js';
import { isAvailable, splitActions } from '@klaveriuzent/essential-ui-core/DocumentHeader/headerUtils.js';
import { countTabs, filterInbox, isUrgent, selectionState, toggleAll } from '@klaveriuzent/essential-ui-core/ApprovalInbox/inboxUtils.js';
import { gradeBandsText, gradeOf, rankVendors, scoredCount, trendOf, weightShares, weightedScore } from '@klaveriuzent/essential-ui-core/VendorScorecard/scoreUtils.js';
import { cssString, fitScale, pageCss, printCss, sheetSize, sheetsPageCss } from '@klaveriuzent/essential-ui-core/PrintLayout/printUtils.js';

describe('amount formatting', () => {
  it('formats numbers and currencies', () => {
    assert.equal(formatAmount(12450000, { numberLocale: 'id-ID' }), '12.450.000');
    assert.match(formatAmount(12450000, { numberLocale: 'id-ID', currency: 'IDR' }), /^Rp\s?12\.450\.000$/);
    assert.equal(formatAmount(null), '');
    assert.equal(formatPercent(0.4567, 'en-US'), '46%');
    assert.equal(formatPercent(0.045, 'en-US'), '4.5%');
  });

  it('never rounds up to 100% before the whole is reached', () => {
    assert.equal(formatPercent(0.996, 'en-US'), '99.6%');
    assert.equal(formatPercent(0.99999, 'en-US'), '99.9%');
    assert.equal(formatPercent(0.99, 'en-US'), '99%');
    assert.equal(formatPercent(1, 'en-US'), '100%');
    assert.equal(formatPercent(1.004, 'en-US'), '100%');
  });
});

describe('budget', () => {
  it('splits a budget into segments and remaining', () => {
    const b = computeBudget({ budget: 1000, actual: 400, committed: 200, request: 100 });
    assert.equal(b.used, 700);
    assert.equal(b.remaining, 300);
    assert.equal(b.state, 'ok');
    assert.deepEqual(b.segments.map((s) => [s.key, s.start, s.width]), [['actual', 0, 40], ['committed', 40, 20], ['request', 60, 10]]);
    assert.equal(b.budgetAt, 100);
  });

  it('warns near the limit and scales past the budget when over', () => {
    assert.equal(computeBudget({ budget: 1000, actual: 900 }).state, 'warning');
    const over = computeBudget({ budget: 1000, actual: 800, request: 450 });
    assert.equal(over.state, 'over');
    assert.equal(over.over, 250);
    assert.equal(over.remaining, -250);
    assert.equal(over.budgetAt, 80);
    assert.equal(over.segments[2].width, 36);
  });

  it('sums several cost centers', () => {
    assert.deepEqual(sumBudgets([{ budget: 10, actual: 2 }, { budget: 5, committed: 1, request: 1 }]), { budget: 15, actual: 2, committed: 1, request: 1 });
  });
});

describe('three-way match', () => {
  const line = (gr, invoice) => ({ key: 'a', item: 'x', po: { qty: 10, price: 100 }, gr, invoice });

  it('judges a difference against a tolerance', () => {
    assert.equal(judge(0, 100), 'ok');
    assert.equal(judge(2, 100, { percent: 2 }), 'tolerance');
    assert.equal(judge(3, 100, { percent: 2 }), 'mismatch');
    assert.equal(judge(500, 100000, { percent: 0, absolute: 1000 }), 'tolerance');
  });

  it('matches a line received and billed as ordered', () => {
    const r = matchLine(line({ qty: 10 }, { qty: 10, price: 100 }));
    assert.equal(r.status, 'match');
    assert.equal(r.variance, 0);
    assert.deepEqual(r.amounts, { po: 1000, gr: 1000, invoice: 1000 });
  });

  it('flags billing more than received and price differences', () => {
    assert.equal(matchLine(line({ qty: 8 }, { qty: 10, price: 100 })).status, 'mismatch');
    const r = matchLine(line({ qty: 10 }, { qty: 10, price: 101 }), { pricePercent: 2 });
    assert.equal(r.status, 'tolerance');
    assert.equal(r.marks.invoicePrice, 'tolerance');
    assert.equal(r.variance, 10);
  });

  it('treats a partial receipt billed as received as a match', () => {
    const r = matchLine(line({ qty: 6 }, { qty: 6, price: 100 }));
    assert.equal(r.status, 'match');
    assert.equal(r.partial, true);
  });

  it('reports missing documents and accepted variances', () => {
    assert.equal(matchLine(line(null, null)).status, 'missing-gr');
    assert.equal(matchLine(line({ qty: 10 }, null)).status, 'missing-invoice');
    assert.equal(matchLine({ ...line({ qty: 10 }, { qty: 12, price: 100 }), accepted: true }).status, 'accepted');
  });

  it('sums a document and takes its worst status', () => {
    const doc = matchDocument(
      [
        { key: 'a', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 100 } },
        { key: 'b', po: { qty: 5, price: 200 }, gr: { qty: 5 }, invoice: { qty: 5, price: 210 } },
      ],
      {},
      []
    );
    assert.equal(doc.status, 'mismatch');
    assert.deepEqual(doc.totals, { po: 2000, gr: 2000, invoice: 2050, variance: 50 });
    assert.equal(doc.counts.match, 1);
    const accepted = matchDocument(doc.lines.map((l) => l.line), {}, ['b']);
    assert.equal(accepted.status, 'accepted');
  });
});

describe('document header actions', () => {
  const actions = [
    { key: 'approve', type: 'primary', statuses: ['pending'] },
    { key: 'reject', danger: true, statuses: ['pending'] },
    { key: 'revise', statuses: ['pending'] },
    { key: 'print' },
    { key: 'cancel', can: () => false },
    { key: 'history', overflow: true },
  ];

  it('checks status and permission', () => {
    assert.equal(isAvailable(actions[0], 'approved'), false);
    assert.equal(isAvailable(actions[3], 'approved'), true);
    assert.equal(isAvailable(actions[4], 'pending'), false);
  });

  it('splits buttons and menu', () => {
    const keys = (r) => [r.buttons.map((a) => a.key), r.menu.map((a) => a.key)];
    assert.deepEqual(keys(splitActions(actions, { status: 'pending', max: 3 })), [['reject', 'revise', 'approve'], ['print', 'history']]);
    assert.deepEqual(keys(splitActions(actions, { status: 'pending', narrow: true })), [['approve'], ['revise', 'print', 'history', 'reject']]);
    assert.deepEqual(keys(splitActions(actions, { status: 'approved' })), [['print'], ['history']]);
  });

  it('keeps the primary button in one spot and danger items at the bottom of the menu', () => {
    const keys = (r) => [r.buttons.map((a) => a.key), r.menu.map((a) => a.key)];
    const list = [{ key: 'del', danger: true, overflow: true }, { key: 'a' }, { key: 'go', type: 'primary' }, { key: 'b' }, { key: 'log', overflow: true }];
    assert.deepEqual(keys(splitActions(list, { max: 3 })), [['a', 'b', 'go'], ['log', 'del']]);
    const reordered = [list[2], list[3], list[1], list[0], list[4]];
    assert.deepEqual(keys(splitActions(reordered, { max: 3 }))[0].at(-1), 'go');
  });
});

describe('approval inbox', () => {
  const now = new Date('2026-12-04T08:00:00Z').getTime();
  const items = [
    { key: '1', number: 'PR-1', title: 'Laptop', deadline: '2026-12-10T00:00:00Z' },
    { key: '2', number: 'PO-2', title: 'Helm', deadline: '2026-12-04T20:00:00Z' },
    { key: '3', number: 'PR-3', title: 'Kertas', delegatedFrom: 'Budi' },
    { key: '4', number: 'PO-4', title: 'Solar', urgent: true },
  ];

  it('finds urgent items and counts tabs', () => {
    assert.equal(isUrgent(items[1], now), true);
    assert.equal(isUrgent(items[0], now), false);
    assert.deepEqual(countTabs(items, now), { all: 4, urgent: 2, delegated: 1 });
  });

  it('filters, searches and sorts by deadline', () => {
    assert.deepEqual(filterInbox(items, { now }).map((i) => i.key), ['2', '1', '4', '3']);
    assert.deepEqual(filterInbox(items, { tab: 'urgent', now }).map((i) => i.key), ['2', '4']);
    assert.deepEqual(filterInbox(items, { query: 'helm', now }).map((i) => i.key), ['2']);
  });

  it('handles select all', () => {
    assert.equal(selectionState([], ['a', 'b']), 'none');
    assert.equal(selectionState(['a'], ['a', 'b']), 'some');
    assert.deepEqual(toggleAll(['a'], ['a', 'b']).sort(), ['a', 'b']);
    assert.deepEqual(toggleAll(['a', 'b', 'x'], ['a', 'b']), ['x']);
  });
});

describe('vendor scorecard', () => {
  const criteria = [
    { key: 'quality', weight: 40 },
    { key: 'delivery', weight: 30 },
    { key: 'price', weight: 30 },
  ];

  it('computes a weighted score and grade', () => {
    assert.equal(weightedScore({ quality: 5, delivery: 5, price: 5 }, criteria), 100);
    assert.equal(weightedScore({ quality: 4, delivery: 3, price: 5 }, criteria), 80);
    // a missing criterion is left out with its weight
    assert.equal(weightedScore({ quality: 4 }, criteria), 80);
    assert.equal(weightedScore({}, criteria), null);
    assert.equal(gradeOf(86), 'A');
    assert.equal(gradeOf(60), 'C');
    assert.equal(gradeOf(null), null);
    assert.deepEqual(weightShares([{ weight: 3 }, { weight: 1 }]), [75, 25]);
  });

  it('ranks vendors and marks the best per criterion', () => {
    const rows = rankVendors(
      [
        { key: 'a', scores: { quality: 3, delivery: 3, price: 5 } },
        { key: 'b', scores: { quality: 5, delivery: 4, price: 3 } },
        { key: 'c', scores: { quality: 5, delivery: 4, price: 3 } },
      ],
      criteria
    );
    assert.deepEqual(rows.map((r) => [r.key, r.rank]), [['b', 1], ['c', 1], ['a', 3]]);
    assert.equal(rows[0].best.quality, true);
    assert.equal(rows[2].best.price, true);
    assert.equal(rows[2].best.quality, false);
  });

  it('counts scored criteria, marks ties and can leave incomplete vendors unranked', () => {
    assert.deepEqual(scoredCount({ quality: 4, price: null }, criteria), { scored: 1, total: 3 });
    const vendors = [
      { key: 'part', scores: { quality: 5 } },
      { key: 'x', scores: { quality: 4, delivery: 4, price: 4 } },
      { key: 'y', scores: { quality: 4, delivery: 4, price: 4 } },
    ];
    const all = rankVendors(vendors, criteria);
    assert.deepEqual(all.map((r) => [r.key, r.rank, r.tied, r.scored]), [['part', 1, false, 1], ['x', 2, true, 3], ['y', 2, true, 3]]);
    const strict = rankVendors(vendors, criteria, { rankIncomplete: false });
    assert.deepEqual(strict.map((r) => [r.key, r.rank]), [['x', 1], ['y', 1], ['part', null]]);
  });

  it('marks nobody best when every vendor has the same value', () => {
    const rows = rankVendors([{ scores: { quality: 4, delivery: 3 } }, { scores: { quality: 4, delivery: 5 } }], criteria);
    assert.equal(rows.some((r) => r.best.quality), false);
    assert.equal(rows.find((r) => r.scores.delivery === 5).best.delivery, true);
  });

  it('writes the grade bands as text', () => {
    assert.equal(gradeBandsText(), 'A ≥ 85, B ≥ 70, C ≥ 55, D < 55');
    assert.equal(gradeBandsText([[0, 'Kurang'], [80, 'Baik']]), 'Baik ≥ 80, Kurang < 80');
    assert.equal(gradeBandsText([[50, 'Lulus']]), 'Lulus ≥ 50');
  });

  it('reads the latest trend', () => {
    assert.deepEqual(trendOf([{ score: 70 }, { score: 76.5 }]), { value: 76.5, delta: 6.5 });
    assert.deepEqual(trendOf([80]), { value: 80, delta: null });
  });
});

describe('print css', () => {
  it('escapes CSS strings', () => {
    assert.equal(cssString('Hal "1"'), '"Hal \\"1\\""');
  });

  it('builds page rules with page numbers in the chosen words', () => {
    const css = printCss({ size: 'A4', orientation: 'portrait', pageText: (p, n) => ['Halaman ', p, ' dari ', n], footerNote: 'PO-001' });
    assert.match(css, /@page \{ size: A4 portrait; margin: 14mm;/);
    assert.match(css, /content: "Halaman " counter\(page\) " dari " counter\(pages\);/);
    assert.match(css, /@bottom-left \{ content: "PO-001";/);
    assert.match(css, /\.eui-print-hide \{ display: none !important; \}/);
    // the printed copy lives directly under <body>; everything else is removed while printing
    assert.match(css, /html\.eui-print-mode body > \*:not\(\.eui-print-portal\) \{ display: none !important; \}/);
    assert.match(css, /^\.eui-print-portal \{ display: none; \}/);
  });

  it('knows sheet sizes on screen', () => {
    assert.deepEqual(sheetSize('A4'), [210, 297]);
    assert.deepEqual(sheetSize('A4', 'landscape'), [297, 210]);
    assert.deepEqual(sheetSize('A5'), [148, 210]);
    assert.deepEqual(sheetSize('A3', 'landscape'), [420, 297]);
    assert.match(printCss({ size: 'A3', orientation: 'landscape' }), /size: A3 landscape/);
  });

  it('leaves @page out of the shared rules on request, prints table feet once and keeps page borders', () => {
    const css = printCss({ page: false });
    assert.doesNotMatch(css, /@page/);
    assert.match(css, /\.eui-print tfoot \{ display: table-row-group; \}/);
    assert.match(css, /\.eui-print-keep-with-previous \{ break-before: avoid; \}/);
    assert.doesNotMatch(css, /border: 0/);
    assert.match(css, /box-shadow: none !important; zoom: 1 !important;/);
  });

  it('builds @page rules for the sheets being printed: one plain, or one named page per sheet', () => {
    const a4 = pageCss();
    const a5 = pageCss({ size: 'A5', orientation: 'landscape', margin: '10mm' });
    assert.match(pageCss({}, 'x'), /^@page x \{ size: A4 portrait; margin: 14mm;/);
    assert.equal(sheetsPageCss([]), '');
    const one = sheetsPageCss([a5], ['eui-sheet-1']);
    assert.match(one, /@page \{ size: A5 landscape; margin: 10mm;/);
    assert.doesNotMatch(one, /eui-sheet-1/);
    const two = sheetsPageCss([a4, a5], ['s1', 's2']);
    assert.match(two, /@page s1 \{ size: A4 portrait;/);
    assert.match(two, /@page s2 \{ size: A5 landscape;/);
    // a sheet without its own rule gets the A4 default
    assert.match(sheetsPageCss([''], ['s1']), /@page \{ size: A4 portrait;/);
  });

  it('scales a sheet down to fit a narrow box', () => {
    assert.equal(fitScale(1000, 210), 1);
    assert.equal(fitScale(0, 210), 1);
    assert.ok(Math.abs(fitScale(397, 210) - 0.5) < 0.01);
  });
});
