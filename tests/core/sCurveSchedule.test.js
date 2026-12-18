import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { baselineCumulative, criticalContractLevel, deviationLevel, milestoneReach, scheduleEarnedValue, scheduleXlsxSheet, setProgressAt, shiftScheduleDate, updateScheduleItem, letterCode, romanNumeral, scheduleCode, scheduleForecast, scheduleLayout, scheduleSheet } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import { colIndex, readXlsx, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// weeks start on Saturday 2025-01-11, like a schedule that starts on the contract date
const items = [
  {
    name: 'Pekerjaan persiapan',
    children: [
      { name: 'Pembersihan site', weight: 4, start: '2025-01-11', end: '2025-01-24' }, // weeks 1-2
      { name: 'Direksi keet', weight: 6, start: '2025-01-18', end: '2025-01-31' }, // weeks 2-3
    ],
  },
  {
    name: 'Pekerjaan struktur',
    children: [
      {
        name: 'Beton',
        children: [{ name: 'Kolom', weight: 60, start: '2025-01-25', end: '2025-02-21' }], // weeks 3-6, week 5 is a holiday
      },
    ],
  },
  { name: 'Lain-lain', weight: 30, plan: [null, null, 10, 10, null, 10] },
];
const holidays = [{ start: '2025-02-08', end: '2025-02-14', label: 'Libur' }];

describe('scheduleLayout', () => {
  const layout = scheduleLayout(items, { holidays, actual: [2, 5, 20] });

  it('makes weekly periods from the first start, with holidays', () => {
    assert.equal(layout.periods.length, 6);
    assert.deepEqual(layout.periods.map((p) => p.start), ['2025-01-11', '2025-01-18', '2025-01-25', '2025-02-01', '2025-02-08', '2025-02-15']);
    assert.equal(layout.periods[0].end, '2025-01-17');
    assert.equal(layout.periods[4].holiday, 'Libur');
    assert.equal(layout.periods[3].holiday, null);
    assert.equal(layout.periods[4].month, '2025-02');
  });

  it('numbers items by level and sums headings', () => {
    assert.deepEqual(layout.rows.map((r) => `${r.code} ${r.name} ${r.weight}`), [
      'I Pekerjaan persiapan 10',
      'A Pembersihan site 4',
      'B Direksi keet 6',
      'II Pekerjaan struktur 60',
      'A Beton 60',
      '1 Kolom 60',
      'III Lain-lain 30',
    ]);
    assert.equal(layout.totalWeight, 100);
  });

  it('spreads weight evenly over working periods, or takes its own plan', () => {
    const row = (name) => layout.rows.find((r) => r.name === name);
    assert.deepEqual(row('Pembersihan site').cells, [2, 2, null, null, null, null]);
    assert.deepEqual(row('Kolom').cells, [null, null, 20, 20, null, 20]);
    assert.equal(row('Kolom').duration, 3);
    assert.deepEqual(row('Lain-lain').cells, [null, null, 10, 10, null, 10]);
    // a group sums its items per period
    assert.deepEqual(row('Pekerjaan persiapan').cells, [2, 5, 3, null, null, null]);
    assert.deepEqual(row('Beton').cells, row('Kolom').cells);
  });

  it('adds up plan and actual, with the deviation', () => {
    assert.deepEqual(layout.planPerPeriod, [2, 5, 33, 30, 0, 30]);
    assert.deepEqual(layout.planCumulative, [2, 7, 40, 70, 70, 100]);
    assert.deepEqual(layout.actualCumulative, [2, 7, 27, null, null, null]);
    assert.deepEqual(layout.deviation, [0, 0, -13, null, null, null]);
  });

  it('weights from values, months, and an empty plan', () => {
    const l = scheduleLayout(
      [
        { name: 'A', value: 300, start: '2025-01-20', end: '2025-02-10' },
        { name: 'B', value: 100, start: '2025-03-01' },
      ],
      { step: 'month' }
    );
    assert.deepEqual(l.periods.map((p) => p.start), ['2025-01-01', '2025-02-01', '2025-03-01']);
    assert.equal(l.totalValue, 400);
    close(l.rows[0].weight, 75);
    close(l.rows[0].cells[0], 37.5);
    close(l.planCumulative[2], 100);
    assert.deepEqual(scheduleLayout([]).periods, []);
  });

  it('writes spreadsheet rows', () => {
    const t = { no: 'No', name: 'Uraian', weight: 'Bobot', value: 'Nilai', duration: 'Durasi', period: (n) => `M${n}`, planPerPeriod: 'Rencana', planCumulative: 'Kumulatif rencana', actualPerPeriod: 'Realisasi', actualCumulative: 'Kumulatif realisasi', deviation: 'Deviasi' };
    const rows = scheduleSheet(layout, t);
    assert.equal(rows[0][4], 'M1 (2025-01-11 – 2025-01-17)');
    assert.deepEqual(rows[2].slice(0, 6), ['A', '  Pembersihan site', 4, 2, 2, 2]);
    assert.deepEqual(rows.at(-1).slice(0, 8), [null, 'Deviasi', null, null, 0, 0, -13, null]);
    assert.equal(rows.length, 1 + 7 + 5);
  });
});

describe('codes', () => {
  it('roman, letters, numbers', () => {
    assert.equal(romanNumeral(14), 'XIV');
    assert.equal(letterCode(27), 'AA');
    assert.deepEqual([0, 1, 2, 3].map((d) => scheduleCode(d, 2)), ['II', 'B', '2', 'b']);
  });
});

describe('scheduleLayout with item progress', () => {
  // 4 weeks from Monday 2027-01-04; A runs weeks 1-2 (40), B weeks 2-4 (60)
  const items = [
    { name: 'A', weight: 40, start: '2027-01-04', end: '2027-01-17', progress: [25, 100] },
    { name: 'G', children: [{ name: 'B', weight: 60, start: '2027-01-11', end: '2027-01-31', progress: [0, 10] }] },
  ];
  const l = scheduleLayout(items);

  it('turns progress into the weight done per period', () => {
    assert.equal(l.itemProgress, true);
    assert.equal(l.reported, 2);
    assert.deepEqual(l.rows[0].actualCells, [10, 30, null, null]);
    close(l.rows[2].actualCells[1], 6);
    assert.deepEqual(l.actualPerPeriod.slice(2), [null, null]);
    close(l.actualPerPeriod[0], 10);
    close(l.actualPerPeriod[1], 36);
    close(l.actualCumulative[1], 46);
    // plan by week 2: A 40 + B 20 = 60
    close(l.planCumulative[1], 60);
    close(l.deviation[1], -14);
  });

  it('gives each row its progress and planned progress, groups by weight', () => {
    assert.equal(l.rows[0].progress, 100);
    assert.equal(l.rows[0].planProgress, 100);
    close(l.rows[2].progress, 10);
    close(l.rows[2].planProgress, 100 / 3);
    close(l.rows[1].progress, 10); // the group holds only B
  });

  it('total actual still wins over the items', () => {
    const own = scheduleLayout(items, { actual: [5] });
    assert.equal(own.reported, 1);
    assert.deepEqual(own.actualPerPeriod, [5, null, null, null]);
  });

  it('a progress list that stops keeps its last number', () => {
    const k = scheduleLayout([
      { name: 'A', weight: 50, start: '2027-01-04', end: '2027-01-10', progress: [100] },
      { name: 'B', weight: 50, start: '2027-01-11', end: '2027-01-24', progress: [0, 20, 40] },
    ]);
    assert.equal(k.reported, 3);
    assert.deepEqual(k.rows[0].actualCells, [50, null, null]);
    close(k.actualCumulative[2], 70);
  });
});

describe('deviationLevel and scheduleForecast', () => {
  it('rates a deviation by the critical-contract rule or own limits', () => {
    assert.equal(deviationLevel(-11, 50), 'critical');
    assert.equal(deviationLevel(-6, 50), 'warning');
    assert.equal(deviationLevel(-4, 50), 'ok');
    assert.equal(deviationLevel(-6, 80), 'critical');
    assert.equal(deviationLevel(-3, 80), 'warning');
    assert.equal(deviationLevel(5, 80), 'ok');
    assert.equal(deviationLevel(null, 80), null);
    assert.equal(deviationLevel(-3, 50, { warning: 2, critical: 8 }), 'warning');
    assert.equal(deviationLevel(-9, 50, { critical: 8 }), 'critical');
    assert.equal(deviationLevel(-9, 50, () => 'ok'), 'ok');
    assert.equal(criticalContractLevel(-10, 70), 'warning');
  });

  // 10 weeks of 10% each
  const even = [{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-03-14' }];

  it('half the pace takes twice as long', () => {
    const f = scheduleForecast(scheduleLayout(even, { actual: [5, 5, 5, 5] }));
    close(f.earned, 2);
    close(f.spi, 0.5);
    assert.equal(f.plannedFinish, 10);
    close(f.finish, 4 + 8 / 0.5);
    close(f.delay, 10);
    assert.equal(f.plannedFinishDate, '2027-03-14');
    assert.equal(f.finishDate, '2027-05-23'); // 10 weeks past the table
    assert.deepEqual(f.values.slice(0, 3), [null, null, null]);
    close(f.values[3], 20);
    close(f.values[4], 25);
    close(f.values[9], 50);
  });

  it('ahead finishes early; nothing done gives no forecast', () => {
    const f = scheduleForecast(scheduleLayout(even, { actual: [20, 20] }));
    close(f.spi, 2);
    close(f.finish, 2 + 6 / 2);
    assert.equal(f.finishDate, '2027-02-07');
    assert.equal(scheduleForecast(scheduleLayout(even, { actual: [0, 0] })), null);
    assert.equal(scheduleForecast(scheduleLayout(even)), null);
    const done = scheduleForecast(scheduleLayout(even, { actual: [50, 50] }));
    assert.equal(done.finish, 2);
  });
});

describe('baselineCumulative and milestoneReach', () => {
  const now = scheduleLayout([{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-31' }], { actual: [10, 20] });

  it('lays an earlier plan over the same periods', () => {
    const items = [{ name: 'A', weight: 100, start: '2027-01-04', end: '2027-01-17' }];
    assert.deepEqual(baselineCumulative(now, items), [50, 100, 100, 100]);
    assert.deepEqual(baselineCumulative(now, [40, 30, null, 30]), [40, 70, 70, 100]);
    assert.deepEqual(baselineCumulative(now, []), []);
  });

  it('finds when the plan and the actual reach a value', () => {
    const r = milestoneReach(now, 30);
    close(r.plan, 1.2); // 25 after week 1, 50 after week 2
    assert.equal(r.actual, 1 + 1);
    assert.equal(milestoneReach(now, 50).actual, null);
  });
});

describe('scheduleEarnedValue', () => {
  const items = [
    { name: 'A', value: 600, start: '2027-01-04', end: '2027-01-17' },
    { name: 'B', value: 400, start: '2027-01-18', end: '2027-01-31' },
  ];

  it('gives the planned and earned value, spi, cpi and the estimate', () => {
    const l = scheduleLayout(items, { actual: [20, 20] }); // plan 30 + 30 = 60%, done 40%
    const ev = scheduleEarnedValue(l, { actualCost: [250, 250] });
    assert.equal(ev.budget, 1000);
    close(ev.planned, 600);
    close(ev.earned, 400);
    assert.equal(ev.cost, 500);
    close(ev.spi, 400 / 600);
    close(ev.cpi, 0.8);
    close(ev.estimate, 1250);
    close(ev.variance, -250);
  });

  it('own budget; no cost gives no cpi; no report gives nothing', () => {
    const l = scheduleLayout(items, { actual: [30] });
    const ev = scheduleEarnedValue(l, { budget: 2000 });
    close(ev.earned, 600);
    assert.equal(ev.cpi, null);
    assert.equal(ev.estimate, null);
    assert.equal(scheduleEarnedValue(scheduleLayout(items)), null);
    assert.equal(scheduleEarnedValue(scheduleLayout([{ name: 'X', weight: 100, start: '2027-01-04' }], { actual: [5] })), null);
  });
});

describe('scheduleXlsxSheet', () => {
  const texts = {
    no: 'No', name: 'Item', weight: 'Weight', value: 'Value', duration: 'Dur', period: (n) => `W${n}`,
    planPerPeriod: 'Plan', planCumulative: 'Plan cum', actualPerPeriod: 'Actual', actualCumulative: 'Actual cum', deviation: 'Dev',
  };
  const items = [
    { name: 'G', children: [{ name: 'A', weight: 40, start: '2027-01-04', end: '2027-01-17', progress: [25, 100] }] },
    { name: 'B', weight: 60, start: '2027-01-11', end: '2027-01-31', progress: [0, 10] },
  ];
  const layout = scheduleLayout(items, { holidays: [{ start: '2027-01-25', end: '2027-01-31', label: 'Off' }] });

  it('lays out title, header, items with actual rows, and formula rows', async () => {
    const sheet = scheduleXlsxSheet(layout, { ...texts, title: 'Depot', subtitle: 'Week 2', precision: 2, baseline: [30, 60, 90, 100], baselineCumulative: 'Before', levels: [null, 'critical'], notes: ['Behind'] });
    const cell = (r, c) => sheet.rows[r - 1][c];
    assert.equal(cell(1, 0).value, 'Depot');
    assert.deepEqual(sheet.rows[3].slice(0, 6).map((c) => c.value), ['No', 'Item', 'Weight', 'Dur', 'Progress (%)', '2027-01']);
    assert.equal(cell(5, 8).value, 'Off'); // the holiday in the date row
    assert.equal(cell(6, 5).value, 1);
    // G (row 7), A (8) + its actual row (9), B (10) + actual (11)
    assert.deepEqual([7, 8, 9, 10, 11].map((r) => cell(r, 1).value), ['G', 'A', 'Actual', 'B', 'Actual']);
    assert.equal(cell(7, 2).formula, 'C8');
    assert.equal(cell(7, 2).style.bold, true);
    assert.equal(cell(8, 5).value, 20);
    assert.equal(cell(8, 5).style.fill, '#DBEAFE');
    assert.equal(cell(9, 5).value, 10);
    assert.equal(cell(9, 5).style.fill, '#FFE4D1');
    assert.equal(cell(10, 8).style.fill, '#FEF3C7');
    // foot: plan per period, plan cum, before, actual, actual cum, deviation
    assert.equal(cell(12, 0).value, 'Plan');
    assert.equal(cell(12, 6).formula, 'SUM(G8,G10)');
    assert.equal(cell(13, 6).formula, 'F13+G12');
    assert.equal(cell(14, 5).value, 30);
    assert.equal(cell(15, 5).formula, 'SUM(F9,F11)');
    assert.equal(cell(16, 6).formula, 'F16+G15');
    assert.equal(cell(17, 6).formula, 'G16-G13');
    assert.equal(cell(17, 6).style.fill, '#FFE3E3');
    assert.equal(cell(17, 7).value, undefined); // not reported
    assert.equal(cell(19, 0).value, 'Behind');
    assert.ok(sheet.merges.includes('A4:A6'));
    assert.ok(sheet.merges.includes('F4:I4'));
    assert.deepEqual(sheet.freeze, { rows: 6, cols: 5 });
    assert.equal(sheet.page.paper, 'A3');
    // it is a valid workbook whose cached values read back
    const back = await readXlsx(await writeXlsx([sheet]));
    assert.equal(back.rows[12][6], layout.planCumulative[1]);
    close(back.rows[16][6], layout.deviation[1]);
  });
});

/**
 * The value of every formula cell of a sheet from scheduleXlsxSheet, by a small evaluator of what it writes:
 * cell and range references, SUM, SUMIF(range, "<>", range), + and -.
 */
function evaluate(sheet) {
  const memo = new Map();
  const at = (ref) => {
    const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(ref);
    return [Number(m[2]) - 1, colIndex(m[1])];
  };
  const raw = (r, c) => sheet.rows[r]?.[c];
  const blank = (r, c) => {
    const x = raw(r, c);
    return x === null || x === undefined || (typeof x === 'object' && !x.formula && (x.value === null || x.value === undefined || x.value === ''));
  };
  const value = (r, c) => {
    const key = `${r},${c}`;
    if (memo.has(key)) return memo.get(key);
    const x = raw(r, c);
    let v = 0;
    if (x && typeof x === 'object' && x.formula) v = expr(x.formula);
    else if (typeof (x?.value ?? x) === 'number') v = x?.value ?? x;
    memo.set(key, v);
    return v;
  };
  const cellsOf = (ref) => {
    const [a, b = a] = ref.split(':');
    const [r1, c1] = at(a);
    const [r2, c2] = at(b);
    const out = [];
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push([r, c]);
    return out;
  };
  const args = (s) => {
    const out = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') depth--;
      else if (s[i] === ',' && !depth) {
        out.push(s.slice(start, i));
        start = i + 1;
      }
    }
    return [...out, s.slice(start)];
  };
  // terms joined by + and - outside parentheses
  function expr(f) {
    let total = 0;
    let sign = 1;
    let depth = 0;
    let start = 0;
    const term = (t) => {
      const fn = /^(SUM|SUMIF)\((.*)\)$/.exec(t);
      if (!fn) return cellsOf(t).reduce((s, [r, c]) => s + value(r, c), 0);
      const a = args(fn[2]);
      if (fn[1] === 'SUM') return a.reduce((s, x) => s + expr(x), 0);
      assert.equal(a[1], '"<>"');
      const crit = cellsOf(a[0]);
      return cellsOf(a[2]).reduce((s, [r, c], k) => s + (blank(...crit[k]) ? 0 : value(r, c)), 0);
    };
    for (let i = 0; i <= f.length; i++) {
      const ch = f[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if ((ch === '+' || ch === '-' || ch === undefined) && !depth) {
        total += sign * term(f.slice(start, i));
        sign = ch === '-' ? -1 : 1;
        start = i + 1;
      }
    }
    return total;
  }
  return value;
}

describe('scheduleXlsxSheet formulas', () => {
  const texts = {
    no: 'No', name: 'Item', weight: 'Weight', value: 'Value', duration: 'Dur', period: (n) => `W${n}`,
    planPerPeriod: 'Plan', planCumulative: 'Plan cum', actualPerPeriod: 'Actual', actualCumulative: 'Actual cum', deviation: 'Dev',
  };
  /** 2,000 leaves in 200 headings (one nested), spread over 20 weeks. */
  const big = (progress) =>
    Array.from({ length: 200 }, (_, g) => ({
      name: `Group ${g + 1}`,
      children: Array.from({ length: 10 }, (_, k) => {
        const leaf = { name: `Item ${g}.${k}`, weight: 0.05, start: `2027-01-${String(4 + ((g + k) % 3) * 7).padStart(2, '0')}`, end: '2027-03-21', ...(progress ? { progress: [10, 30, 50] } : {}) };
        return k === 9 ? { name: 'Sub', children: [leaf] } : leaf;
      }),
    }));
  const formulas = (sheet) => sheet.rows.flatMap((row, r) => row.flatMap((c, i) => (c?.formula ? [{ r, i, f: c.formula, v: c.value }] : [])));

  for (const progress of [false, true]) {
    it(`stays under the formula length limit with 2,000 items${progress ? ' and their actual rows' : ''}`, () => {
      const layout = scheduleLayout(big(progress));
      assert.equal(layout.rows.filter((r) => !r.group).length, 2000);
      const sheet = scheduleXlsxSheet(layout, texts);
      const all = formulas(sheet);
      assert.ok(all.length > 400);
      for (const { f } of all) assert.ok(f.length < 8192, `${f.length} characters`);
      // the sums give the same numbers as the cached values
      const value = evaluate(sheet);
      for (const { r, i, v } of all) if (typeof v === 'number') close(value(r, i), v, 1e-6);
      const pp = sheet.rows.findIndex((row) => row[0]?.value === 'Plan');
      assert.match(sheet.rows[pp][5].formula, progress ? /^SUMIF\(\$C\$7:\$C\$\d+,"<>",F7:F\d+\)$/ : /^SUM\(F8:F\d+\)$/);
      if (progress) assert.match(sheet.rows[pp + 2][5].formula, /^SUM\(F7:F\d+\)-F\d+$/);
    });
  }

  it('merges neighbouring rows into ranges and keeps small sums readable', () => {
    const items = [
      { name: 'G', children: [{ name: 'A', weight: 30, start: '2027-01-04' }, { name: 'B', weight: 30, start: '2027-01-04' }, { name: 'S', children: [{ name: 'C', weight: 10, start: '2027-01-11' }] }, { name: 'D', weight: 30, start: '2027-01-11' }] },
    ];
    const sheet = scheduleXlsxSheet(scheduleLayout(items), texts);
    // G (7), A (8), B (9), S (10), C (11), D (12): G sums its direct items, S once
    assert.equal(sheet.rows[6][2].formula, 'SUM(C8:C10,C12)');
    assert.equal(sheet.rows[9][2].formula, 'C11');
    // per period: the heading rows are blank there, so the leaves make one range
    assert.equal(sheet.rows[12][5].formula, 'SUM(F8:F12)');
    const value = evaluate(sheet);
    for (const { r, i, v } of formulas(sheet)) close(value(r, i), v);
  });
});

describe('editing helpers', () => {
  const items = [
    { name: 'G', children: [{ name: 'A', weight: 40 }, { key: 'b', name: 'B', weight: 60 }] },
    { name: 'C', weight: 0 },
  ];

  it('updateScheduleItem changes one item by its position or key, keeping the rest', () => {
    const a = updateScheduleItem(items, '1.1', (x) => ({ ...x, weight: 45 }));
    assert.equal(a[0].children[0].weight, 45);
    assert.equal(a[0].children[1], items[0].children[1]);
    assert.equal(a[1], items[1]);
    assert.notEqual(a[0], items[0]);
    const b = updateScheduleItem(items, 'b', (x) => ({ ...x, name: 'B2' }));
    assert.equal(b[0].children[1].name, 'B2');
    const none = updateScheduleItem(items, '9', (x) => x);
    assert.equal(none[0], items[0]);
  });

  it('setProgressAt fills the gap with the last number and clamps', () => {
    assert.deepEqual(setProgressAt([10, null], 3, 50), [10, 10, 10, 50]);
    assert.deepEqual(setProgressAt(undefined, 1, 120), [0, 100]);
    assert.deepEqual(setProgressAt([10, 20, 30], 1, 25), [10, 25, 30]);
    assert.deepEqual(setProgressAt([10, 20, 30], 1, null), [10]);
  });

  it('shiftScheduleDate moves by weeks or months', () => {
    assert.equal(shiftScheduleDate('2027-01-09', 2), '2027-01-23');
    assert.equal(shiftScheduleDate('2027-01-09', -1), '2027-01-02');
    assert.equal(shiftScheduleDate('2027-01-31', 1, 'month'), '2027-02-28');
    assert.equal(shiftScheduleDate('2027-03-15', -3, 'month'), '2026-12-15');
  });
});
