import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildSlots,
  busySlots,
  clipRange,
  conflictsOf,
  dayKey,
  formatTime,
  eventsIn,
  firstFreeSlot,
  maxColumns,
  mergeBusy,
  moveCell,
  normalizeEvents,
  overlapColumns,
  share,
  slotRange,
  startOfWeek,
  stepDate,
  toDate,
  toLocalISO,
  visibleDays,
} from '@klaveriuzent/essential-ui-core/Scheduler/schedulerUtils.js';

const t = (s) => toDate(s);

describe('scheduler dates', () => {
  it('parses days, local date-times and Dates', () => {
    assert.equal(toLocalISO(t('2026-12-04T09:30')), '2026-12-04T09:30');
    assert.equal(toLocalISO(t('2026-12-04 14:05:00')), '2026-12-04T14:05');
    assert.equal(toLocalISO(t('2026-12-04')), '2026-12-04T00:00');
    assert.equal(toLocalISO(t(new Date(2026, 11, 4, 8))), '2026-12-04T08:00');
    assert.equal(t('not a date'), null);
    assert.equal(t(null), null);
  });

  it('finds the week and the visible days', () => {
    // 4 December 2026 is a Friday
    assert.equal(dayKey(startOfWeek(t('2026-12-04'), 1)), '2026-11-30');
    assert.equal(dayKey(startOfWeek(t('2026-12-04'), 0)), '2026-11-29');
    assert.deepEqual(visibleDays('2026-12-04', 'day').map(dayKey), ['2026-12-04']);
    assert.deepEqual(visibleDays('2026-12-04', 'week', { weekDays: 5 }).map(dayKey), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    assert.equal(dayKey(stepDate('2026-12-04', 'day', 1)), '2026-12-05');
    assert.equal(dayKey(stepDate('2026-12-04', 'week', -1)), '2026-11-27');
    assert.equal(dayKey(stepDate('2026-12-31', 'day', 1)), '2027-01-01');
    assert.equal(dayKey(stepDate('2026-12-31', 'day', 0, t('2026-12-04T10:00'))), '2026-12-04');
  });
});

describe('scheduler slots', () => {
  it('builds slots of a working day', () => {
    const s = buildSlots(8, 17, 30);
    assert.equal(s.length, 18);
    assert.equal(s[0].label, '08:00');
    assert.equal(s[1].label, '08:30');
    assert.equal(s[1].hourStart, false);
    assert.equal(s.at(-1).label, '16:30');
    assert.equal(buildSlots(7, 9, 15).length, 8);
    assert.equal(buildSlots(22, 24, 60).at(-1).label, '23:00');
  });

  it('turns slot indexes into a range, in either order', () => {
    const day = t('2026-12-04');
    const [s, e] = slotRange(day, 3, 1, 8, 30);
    assert.equal(toLocalISO(s), '2026-12-04T08:30');
    assert.equal(toLocalISO(e), '2026-12-04T10:00');
  });
});

describe('scheduler clipping', () => {
  const from = t('2026-12-04T08:00');
  const to = t('2026-12-04T17:00');

  it('clips to the window and flags the cut ends', () => {
    const c = clipRange(t('2026-12-03T20:00'), t('2026-12-04T09:00'), from, to);
    assert.equal(toLocalISO(c.start), '2026-12-04T08:00');
    assert.equal(c.clippedStart, true);
    assert.equal(c.clippedEnd, false);
    const d = clipRange(t('2026-12-04T16:00'), t('2026-12-04T19:00'), from, to);
    assert.equal(toLocalISO(d.end), '2026-12-04T17:00');
    assert.equal(d.clippedEnd, true);
  });

  it('drops events outside the window, including ones that only touch it', () => {
    assert.equal(clipRange(t('2026-12-04T06:00'), t('2026-12-04T08:00'), from, to), null);
    assert.equal(clipRange(t('2026-12-04T17:00'), t('2026-12-04T18:00'), from, to), null);
    assert.equal(clipRange(t('2026-12-05T09:00'), t('2026-12-05T10:00'), from, to), null);
    assert.ok(clipRange(t('2026-12-04T10:00'), t('2026-12-04T10:00'), from, to)); // zero length inside
  });

  it('normalizes events and picks one resource', () => {
    const list = normalizeEvents([
      {
        key: 1,
        resource: 'a',
        start: '2026-12-04T11:00',
        end: '2026-12-04T10:00',
        title: 'swapped',
      },
      {
        key: 2,
        resource: 'a',
        start: 'bad',
        end: '2026-12-04T10:00',
        title: 'dropped',
      },
      {
        key: 3,
        resource: 'b',
        start: '2026-12-04T09:00',
        end: '2026-12-04T10:00',
        title: 'other',
      },
      {
        key: 4,
        resource: 'a',
        start: '2026-12-04T08:30',
        end: '2026-12-04T09:00',
        title: 'first',
      },
    ]);
    assert.equal(list.length, 3);
    const a = eventsIn(list, 'a', from, to);
    assert.deepEqual(
      a.map((p) => p.event.title),
      ['first', 'swapped'],
    );
    assert.equal(toLocalISO(a[1].start), '2026-12-04T10:00');
    assert.equal(share(t('2026-12-04T12:30'), from, 540), 0.5);
  });
});

describe('scheduler overlap', () => {
  const ev = (s, e, id) => ({
    id,
    start: t(`2026-12-04T${s}`),
    end: t(`2026-12-04T${e}`),
  });

  it('puts overlapping events side by side, per cluster', () => {
    const laid = overlapColumns([ev('09:00', '11:00', 'a'), ev('10:00', '12:00', 'b'), ev('10:30', '11:30', 'c'), ev('13:00', '14:00', 'd')]);
    const by = Object.fromEntries(laid.map((x) => [x.id, x]));
    assert.equal(by.a.col, 0);
    assert.equal(by.b.col, 1);
    assert.equal(by.c.col, 2);
    assert.equal(by.a.cols, 3);
    assert.equal(by.d.col, 0);
    assert.equal(by.d.cols, 1);
    assert.equal(maxColumns(laid), 3);
  });

  it('reuses a freed column and does not count touching events as overlap', () => {
    const laid = overlapColumns([ev('09:00', '10:00', 'a'), ev('09:30', '11:00', 'b'), ev('10:00', '10:30', 'c'), ev('11:00', '12:00', 'd')]);
    const by = Object.fromEntries(laid.map((x) => [x.id, x]));
    assert.equal(by.c.col, 0); // a ended at 10:00
    assert.equal(by.a.cols, 2);
    assert.equal(by.d.cols, 1); // starts when b ends: a new cluster
    assert.equal(maxColumns([]), 1);
  });
});

describe('scheduler free time', () => {
  const day = t('2026-12-04');
  const slots = buildSlots(8, 12, 30); // 08:00 .. 11:30
  const parts = [
    { start: t('2026-12-04T08:00'), end: t('2026-12-04T09:00') },
    { start: t('2026-12-04T08:30'), end: t('2026-12-04T09:15') },
  ];

  it('marks busy slots and merges busy stretches', () => {
    assert.deepEqual([...busySlots(parts, slots, day, 30)].sort(), [0, 1, 2]);
    const merged = mergeBusy(parts);
    assert.equal(merged.length, 1);
    assert.equal(toLocalISO(merged[0].end), '2026-12-04T09:15');
  });

  it('finds the first free slot, after a moment when given', () => {
    assert.equal(firstFreeSlot(parts, slots, day, 30), 3);
    assert.equal(firstFreeSlot(parts, slots, day, 30, t('2026-12-04T10:10')), 4);
    assert.equal(firstFreeSlot(parts, slots, day, 30, t('2026-12-04T12:00')), -1);
  });

  it('moves a keyboard cursor inside the grid', () => {
    assert.deepEqual(moveCell([0, 0], 'ArrowLeft', 3, 5), [0, 0]);
    assert.deepEqual(moveCell([0, 4], 'ArrowRight', 3, 5), [0, 4]);
    assert.deepEqual(moveCell([1, 2], 'ArrowDown', 3, 5), [2, 2]);
    assert.deepEqual(moveCell([1, 2], 'End', 3, 5), [1, 4]);
    assert.deepEqual(moveCell([1, 2], 'Home', 3, 5, true), [0, 0]);
    assert.equal(moveCell([1, 2], 'a', 3, 5), null);
  });
});

describe('formatTime', () => {
  it('writes the clock time in the habit of the language, 24-hour', () => {
    const d = new Date(2026, 11, 7, 9, 0);
    assert.equal(formatTime(d, 'id-ID'), '09.00');
    assert.equal(formatTime(d, 'en-US'), '09:00');
    assert.equal(formatTime(new Date(2026, 11, 7, 0, 30), 'id-ID'), '00.30');
  });
  it('falls back for an unknown language', () => {
    assert.match(formatTime(new Date(2026, 11, 7, 14, 5), 'not a lang!'), /^14\D05$/);
  });
});

describe('conflictsOf', () => {
  const ev = (title, resource, s, e, status) => ({ title, resource, status, _s: new Date(`2026-12-07T${s}`), _e: new Date(`2026-12-07T${e}`) });
  it('pairs overlapping bookings of one resource', () => {
    const a = ev('A', 'r1', '09:00', '10:00');
    const b = ev('B', 'r1', '09:30', '11:00');
    const c = ev('C', 'r1', '11:00', '12:00'); // only touches B
    const d = ev('D', 'r2', '09:00', '10:00'); // other resource
    const m = conflictsOf([a, b, c, d]);
    assert.deepEqual(m.get(a), [b]);
    assert.deepEqual(m.get(b), [a]);
    assert.equal(m.has(c), false);
    assert.equal(m.has(d), false);
  });
  it('ignores cancelled bookings and zero-length markers', () => {
    const a = ev('A', 'r1', '09:00', '10:00');
    const x = ev('X', 'r1', '09:00', '10:00', 'cancelled');
    const z = ev('Z', 'r1', '09:30', '09:30');
    assert.equal(conflictsOf([a, x, z]).size, 0);
    assert.equal(conflictsOf([]).size, 0);
  });
});
