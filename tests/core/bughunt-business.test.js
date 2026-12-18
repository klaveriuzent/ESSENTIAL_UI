// Edge cases of business helpers that depend on the time zone.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { slotRange, toLocalISO } from '@klaveriuzent/essential-ui-core/Scheduler/schedulerUtils.js';

/** Runs fn with process.env.TZ set to zone (node re-reads TZ when it changes). */
function inZone(zone, fn) {
  const before = process.env.TZ;
  process.env.TZ = zone;
  try {
    return fn();
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
}

describe('scheduler slots across a daylight saving change', () => {
  it('maps a slot to its wall-clock time on the day clocks go forward', () => {
    inZone('America/New_York', () => {
      const day = new Date(2026, 2, 8); // clocks jump from 02:00 to 03:00
      if (day.getTimezoneOffset() === new Date(2026, 2, 9).getTimezoneOffset()) return; // zone data missing
      const [s, e] = slotRange(day, 6, 7, 0, 30); // the 03:00 and 03:30 slots
      assert.equal(toLocalISO(s), '2026-03-08T03:00');
      assert.equal(toLocalISO(e), '2026-03-08T04:00');
      const [s2] = slotRange(day, 16, 16, 8, 30); // 16:00
      assert.equal(toLocalISO(s2), '2026-03-08T16:00');
    });
  });
});
