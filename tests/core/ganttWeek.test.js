import assert from 'node:assert/strict';
import { it } from 'node:test';
import { dayNumber, weekNumber } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';

it('weekNumber: ISO weeks, also around the new year', () => {
  const week = (d) => weekNumber(dayNumber(d));
  assert.equal(week('2026-01-01'), 1);
  assert.equal(week('2026-01-05'), 2);
  assert.equal(week('2026-12-31'), 53);
  assert.equal(week('2027-01-03'), 53);
  assert.equal(week('2027-01-04'), 1);
  assert.equal(week('2024-12-30'), 1);
});
