import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  dateBlocked,
  dayLabel,
  formatDate,
  formatMonth,
  formatOrder,
  isPreset,
  monthFormat,
  monthGrid,
  orderRange,
  parseDate,
  parseISO,
  parseMonth,
  presetRange,
  readTypedDate,
  startOfWeek,
  toISO,
  weekOrder,
} from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';

const today = new Date(2026, 11, 3); // Thursday 3 Dec 2026

describe('presetRange', () => {
  it('computes the built-in ranges', () => {
    assert.deepEqual(presetRange('today', today), ['2026-12-03', '2026-12-03']);
    assert.deepEqual(presetRange('yesterday', today), ['2026-12-02', '2026-12-02']);
    assert.deepEqual(presetRange('last7Days', today), ['2026-11-27', '2026-12-03']);
    assert.deepEqual(presetRange('last30Days', today), ['2026-11-04', '2026-12-03']);
    assert.deepEqual(presetRange('thisWeek', today), ['2026-11-30', '2026-12-06']);
    assert.deepEqual(presetRange('lastWeek', today), ['2026-11-23', '2026-11-29']);
    assert.deepEqual(presetRange('thisMonth', today), ['2026-12-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastMonth', today), ['2026-11-01', '2026-11-30']);
    assert.deepEqual(presetRange('thisQuarter', today), ['2026-10-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastQuarter', today), ['2026-07-01', '2026-09-30']);
    assert.deepEqual(presetRange('thisYear', today), ['2026-01-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastYear', today), ['2025-01-01', '2025-12-31']);
  });
  it('crosses a year at the start of January', () => {
    const jan = new Date(2027, 0, 10);
    assert.deepEqual(presetRange('lastMonth', jan), ['2026-12-01', '2026-12-31']);
    assert.deepEqual(presetRange('lastQuarter', jan), ['2026-10-01', '2026-12-31']);
  });
  it('accepts own presets and orders them', () => {
    assert.deepEqual(presetRange({ label: 'X', value: ['2026-12-09', '2026-12-01'] }, today), ['2026-12-01', '2026-12-09']);
    assert.deepEqual(presetRange({ label: 'Next 3 days', value: (t) => [t, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 3)] }, today), ['2026-12-03', '2026-12-06']);
    assert.equal(presetRange('nope', today), null);
  });
  it('tells the active preset', () => {
    assert.equal(isPreset(['2026-12-01', '2026-12-31'], 'thisMonth', today), true);
    assert.equal(isPreset(['2026-12-01', '2026-12-30'], 'thisMonth', today), false);
    assert.equal(isPreset(null, 'thisMonth', today), false);
  });
});

describe('date helpers', () => {
  it('parses and orders', () => {
    assert.equal(parseISO('2026-02-31'), null);
    assert.equal(toISO(parseISO('2026-02-28')), '2026-02-28');
    assert.deepEqual(orderRange('2026-12-09', '2026-12-01'), ['2026-12-01', '2026-12-09']);
  });
  it('builds a 6-week grid from Sunday', () => {
    const grid = monthGrid(today);
    assert.equal(grid.length, 42);
    assert.equal(toISO(grid[0]), '2026-11-29');
  });
});

describe('parseISO small years', () => {
  it('keeps years below 100 as they are', () => {
    assert.equal(parseISO('0050-01-01').getFullYear(), 50);
    assert.equal(toISO(parseISO('0099-12-31')), '0099-12-31');
    assert.equal(parseISO('0050-02-30'), null);
  });
});

const MSG = {
  invalid: (t, s) => (s ? `bad ${t} -> ${s}` : `bad ${t}`),
  minDate: (d) => `min ${d}`,
  maxDate: (d) => `max ${d}`,
  unavailable: (d) => `off ${d}`,
};

describe('typed dates', () => {
  it('reads loose day-first text and ISO', () => {
    for (const t of ['25/12/2026', '25-12-26', '25.12.2026', '25 12 2026', '2026-12-25', '25122026', '251226', ' 25/12/2026 ']) {
      assert.equal(parseDate(t, 'DD/MM/YYYY').iso, '2026-12-25', t);
    }
    assert.equal(parseDate('25/12/2026').iso, '2026-12-25'); // ISO display format: still day first
    assert.equal(parseDate('12/25/2026', 'MM/DD/YYYY').iso, '2026-12-25');
    assert.equal(parseDate('20261225', 'YYYY-MM-DD').iso, '2026-12-25');
  });
  it('suggests the last day for a day past the month end, and refuses other text', () => {
    assert.deepEqual(parseDate('31/02/2026', 'DD/MM/YYYY'), { iso: null, suggestion: '2026-02-28' });
    assert.deepEqual(parseDate('30/02/2028', 'DD/MM/YYYY'), { iso: null, suggestion: '2028-02-29' });
    for (const t of ['', 'abc', '13/13/2026', '1/2', '00/01/2026', '1/1/123']) assert.equal(parseDate(t, 'DD/MM/YYYY').iso, null, t);
  });
  it('formats values in a display format', () => {
    assert.equal(formatDate('2026-03-05', 'DD/MM/YYYY'), '05/03/2026');
    assert.equal(formatDate('2026-03-05', 'D.M.YYYY'), '5.3.2026');
    assert.equal(formatDate('2026-03-05'), '2026-03-05');
    assert.equal(formatDate('nope', 'DD/MM/YYYY'), 'nope');
    assert.equal(formatOrder('DD/MM/YYYY'), 'dmy');
    assert.equal(formatOrder('MM/DD/YYYY'), 'mdy');
    assert.equal(formatOrder('YYYY-MM-DD'), 'ymd');
  });
  it('checks limits and reasons', () => {
    const rules = { min: '2026-01-01', max: '2026-12-31', disabledDate: (d) => (d === '2026-08-17' ? 'Holiday' : d === '2026-08-18') };
    assert.equal(dateBlocked('2025-12-31', rules, MSG, 'DD/MM/YYYY'), 'min 01/01/2026');
    assert.equal(dateBlocked('2027-01-01', rules, MSG, 'DD/MM/YYYY'), 'max 31/12/2026');
    assert.equal(dateBlocked('2026-08-17', rules, MSG), 'Holiday');
    assert.equal(dateBlocked('2026-08-18', rules, MSG, 'DD/MM/YYYY'), 'off 18/08/2026');
    assert.equal(dateBlocked('2026-08-19', rules, MSG), null);
    assert.deepEqual(readTypedDate('31/02/2026', 'DD/MM/YYYY', rules, MSG), { iso: null, error: 'bad 31/02/2026 -> 28/02/2026' });
    assert.deepEqual(readTypedDate('19/08/2026', 'DD/MM/YYYY', rules, MSG), { iso: '2026-08-19', error: null });
  });
  it('reads and shows months', () => {
    assert.equal(monthFormat('DD/MM/YYYY'), 'MM/YYYY');
    assert.equal(monthFormat('YYYY-MM-DD'), 'YYYY-MM');
    assert.equal(formatMonth('2026-03', 'MM/YYYY'), '03/2026');
    assert.equal(parseMonth('3/2026').iso, '2026-03');
    assert.equal(parseMonth('2026-03').iso, '2026-03');
    assert.equal(parseMonth('13/2026').iso, null);
  });
});

describe('weeks and labels', () => {
  it('starts the grid and the week presets on the week start', () => {
    assert.equal(toISO(monthGrid(today, 1)[0]), '2026-11-30');
    assert.equal(toISO(startOfWeek(today, 0)), '2026-11-29');
    assert.deepEqual(presetRange('thisWeek', today, 0), ['2026-11-29', '2026-12-05']);
    assert.deepEqual(presetRange('lastWeek', today, 0), ['2026-11-22', '2026-11-28']);
    assert.deepEqual(weekOrder(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], 1), ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
    assert.equal(presetRange('toString', today), null);
  });
  it('names a day in full', () => {
    const texts = {
      weekdaysLong: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
      monthsLong: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
      todayMark: 'hari ini',
      selectedMark: 'terpilih',
    };
    assert.equal(dayLabel(today, texts), 'Kamis, 3 Desember 2026');
    assert.equal(dayLabel(today, texts, { today: true, selected: true }), 'Kamis, 3 Desember 2026, hari ini, terpilih');
  });
});
