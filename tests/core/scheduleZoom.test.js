import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SCHEDULE_ZOOM_LEVELS,
  canStepZoom,
  clampZoom,
  fitZoom,
  scheduleMonthLabel,
  scheduleZoomDetail,
  stepZoom,
  zoomLevels,
  zoomScrollLeft,
  zoomedColumnWidth,
} from '@klaveriuzent/essential-ui-core/Chart/scheduleZoom.js';

describe('schedule zoom', () => {
  it('sorts the levels and drops bad ones', () => {
    assert.deepEqual(zoomLevels(), [...SCHEDULE_ZOOM_LEVELS]);
    assert.deepEqual(zoomLevels([2, 0.5, 1, 1, -1, NaN, 0]), [0.5, 1, 2]);
    assert.deepEqual(zoomLevels([]), [...SCHEDULE_ZOOM_LEVELS]);
    assert.deepEqual(zoomLevels([0, -2]), [1]);
  });

  it('steps through the levels, also from a zoom between them', () => {
    assert.equal(stepZoom(1, 1), 1.25);
    assert.equal(stepZoom(1, -1), 0.75);
    assert.equal(stepZoom(0.83, 1), 1);
    assert.equal(stepZoom(0.83, -1), 0.75);
    // at the ends it stays
    assert.equal(stepZoom(2, 1), 2);
    assert.equal(stepZoom(0.5, -1), 0.5);
    assert.equal(canStepZoom(2, 1), false);
    assert.equal(canStepZoom(2, -1), true);
    assert.equal(canStepZoom(0.5, -1), false);
    assert.equal(stepZoom(1, 1, [1, 3]), 3);
  });

  it('keeps a zoom within the levels', () => {
    assert.equal(clampZoom(5), 2);
    assert.equal(clampZoom(0.1), 0.5);
    assert.equal(clampZoom(0.8), 0.8);
    assert.equal(clampZoom(NaN), 1);
    assert.equal(clampZoom(-1, [2, 4]), 2);
  });

  it('gives whole-pixel column widths', () => {
    assert.equal(zoomedColumnWidth(56, 1), 56);
    assert.equal(zoomedColumnWidth(56, 0.75), 42);
    assert.equal(zoomedColumnWidth(56, 1.25), 70);
    assert.equal(zoomedColumnWidth(5, 0.01), 1);
  });

  it('finds the zoom that fills a box', () => {
    // 20 weeks of 56px in 840px: 75%
    assert.equal(fitZoom(840, 20, 56), 0.75);
    assert.equal(fitZoom(1000, 20, 56), 0.89); // rounded down to a whole percent
    assert.equal(fitZoom(100000, 20, 56), 2); // no more than the largest level
    assert.equal(fitZoom(10, 20, 56), 0.5);
    assert.equal(fitZoom(0, 20, 56), 1);
  });

  it('keeps the spot under the pointer in place', () => {
    // fixed columns 400px; the pointer 200px into the timeline view, which starts 300px into the timeline
    const left = zoomScrollLeft({ scrollLeft: 300, pointer: 600, lead: 400, before: 50, after: 100 });
    // the spot was 500px into the timeline (10 columns), now 1000px; it stays 200px into the view
    assert.equal(left, 800);
    assert.equal(left + 200, ((300 + 200) / 50) * 100);
    // a pointer over the fixed columns holds the first visible period
    assert.equal(zoomScrollLeft({ scrollLeft: 300, pointer: 100, lead: 400, before: 50, after: 25 }), 150);
    // never before the start
    assert.equal(zoomScrollLeft({ scrollLeft: 0, pointer: 450, lead: 400, before: 100, after: 50 }), 0);
    assert.equal(zoomScrollLeft({ scrollLeft: 30, pointer: 450, lead: 400, before: 0, after: 50 }), 30);
  });

  it('says how much text a column has room for', () => {
    assert.deepEqual(scheduleZoomDetail(56, 3), { dates: 'range', values: true });
    assert.deepEqual(scheduleZoomDetail(28, 3), { dates: 'day', values: false });
    assert.deepEqual(scheduleZoomDetail(28, 0), { dates: 'day', values: true });
    assert.deepEqual(scheduleZoomDetail(12, 0), { dates: 'none', values: false });
    assert.equal(scheduleMonthLabel(4 * 56), 'long');
    assert.equal(scheduleMonthLabel(56), 'short');
    assert.equal(scheduleMonthLabel(28), 'narrow');
    assert.equal(scheduleMonthLabel(20), 'none');
  });
});
