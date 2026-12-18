import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayBucket, formatCountdown, formatDuration, groupByDay, relativeTime } from '@klaveriuzent/essential-ui-core/time.js';

const now = new Date(2026, 11, 3, 10, 0, 0);
const ago = (ms) => new Date(now.getTime() - ms);

describe('relativeTime', () => {
  it('reads recent and far times', () => {
    assert.equal(relativeTime(ago(10e3), now), 'now');
    assert.equal(relativeTime(ago(5 * 6e4), now), '5 minutes ago');
    assert.equal(relativeTime(ago(2 * 36e5), now), '2 hours ago');
    assert.equal(relativeTime(ago(864e5), now), 'yesterday');
    assert.equal(relativeTime(new Date(now.getTime() + 3 * 864e5), now), 'in 3 days');
  });
  it('speaks other languages', () => {
    assert.equal(relativeTime(ago(2 * 36e5), now, 'id'), '2 jam yang lalu');
  });
});

describe('day groups', () => {
  it('buckets by calendar day', () => {
    assert.equal(dayBucket(new Date(2026, 11, 3, 0, 5), now), 'today');
    assert.equal(dayBucket(new Date(2026, 11, 2, 23, 59), now), 'yesterday');
    assert.equal(dayBucket('2026-11-29', now), 'week');
    assert.equal(dayBucket('2026-11-01', now), 'older');
  });
  it('groups items in time order and drops empty groups', () => {
    const items = [{ k: 1, time: '2026-11-01' }, { k: 2, time: now }, { k: 3, time: ago(30 * 6e4) }];
    const groups = groupByDay(items, 'time', now);
    assert.deepEqual(groups.map((g) => [g.bucket, g.items.map((i) => i.k)]), [['today', [2, 3]], ['older', [1]]]);
  });
});

describe('formatDuration', () => {
  it('shows the two largest units', () => {
    assert.equal(formatDuration(2 * 864e5 + 3 * 36e5 + 5 * 6e4), '2d 3h');
    assert.equal(formatDuration(2 * 36e5 + 15 * 6e4 + 9e3), '2h 15m');
    assert.equal(formatDuration(15 * 6e4 + 30e3), '15m');
    assert.equal(formatDuration(45e3), '45s');
    assert.equal(formatDuration(0), '0s');
    assert.equal(formatDuration(3 * 36e5), '3h');
  });
  it('uses the absolute size and custom letters', () => {
    assert.equal(formatDuration(-(36e5 + 6e4)), '1h 1m');
    assert.equal(formatDuration(2 * 36e5, { h: 'j' }), '2j');
  });
});

describe('formatCountdown', () => {
  const t = 864e5 + 2 * 36e5 + 3 * 6e4 + 4e3 + 56;
  it('fills the tokens', () => {
    assert.equal(formatCountdown(t), '26:03:04');
    assert.equal(formatCountdown(t, 'D [days] HH:mm'), '1 days 02:03');
    assert.equal(formatCountdown(t, 'mm:ss.SSS'), '1563:04.056');
  });
  it('stops at zero', () => {
    assert.equal(formatCountdown(-500), '00:00:00');
  });
});

describe('formatCountdown milliseconds', () => {
  it('SSS is the milliseconds part, three digits', () => {
    assert.equal(formatCountdown(5500, 'SSS'), '500');
    assert.equal(formatCountdown(5007, 'ss.SSS'), '05.007');
    assert.equal(formatCountdown(5040, 'SS'), '04');
  });
});
