import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { closedPath, labelPlacement, nearestSpoke, radarDash, radarLayout, radarRadius, radarRuns, ringPath, spokeAngle, spokePoint } from '@klaveriuzent/essential-ui-core/Chart/chartRadar.js';

const near = (a, b) => Math.abs(a - b) < 1e-6;

describe('chartRadar', () => {
  it('spokes start at the top and go clockwise', () => {
    assert.equal(spokeAngle(0, 4), 0);
    const [x0, y0] = spokePoint(100, 100, 50, spokeAngle(0, 4));
    assert.ok(near(x0, 100) && near(y0, 50));
    const [x1, y1] = spokePoint(100, 100, 50, spokeAngle(1, 4));
    assert.ok(near(x1, 150) && near(y1, 100));
    assert.equal(spokeAngle(0, 0), 0);
  });

  it('values from the axis minimum at the center to the maximum at the radius, clamped', () => {
    const axis = { min: 0, max: 10 };
    assert.equal(radarRadius(5, axis, 100), 50);
    assert.equal(radarRadius(15, axis, 100), 100);
    assert.equal(radarRadius(-3, axis, 100), 0);
    assert.equal(radarRadius(4, { min: 4, max: 4 }, 100), 0);
  });

  it('closedPath: straight edges or a smooth curve through every point, always closed', () => {
    const square = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    assert.equal(closedPath(square), 'M0,0L10,0L10,10L0,10Z');
    const smooth = closedPath(square, true);
    assert.match(smooth, /^M0,0C/);
    assert.equal((smooth.match(/C/g) ?? []).length, 4);
    assert.ok(smooth.endsWith('0,0Z'));
    assert.equal(closedPath([]), '');
    assert.equal(closedPath([[1, 2], [3, 4]], true), 'M1,2L3,4Z');
  });

  it('rings: a polygon through the spokes or a circle', () => {
    assert.equal(ringPath(0, 0, 10, 4), closedPath([spokePoint(0, 0, 10, 0), spokePoint(0, 0, 10, Math.PI / 2), spokePoint(0, 0, 10, Math.PI), spokePoint(0, 0, 10, Math.PI * 1.5)]));
    assert.match(ringPath(50, 50, 10, 6, 'circle'), /^M50,40A10,10 0 1 1 50,60A/);
    assert.match(ringPath(50, 50, 10, 2), /A/);
  });

  it('layout leaves room for the labels; labels anchor away from the center', () => {
    const l = radarLayout(400, 300, ['Price', 'Quality']);
    assert.equal(l.cx, 200);
    assert.equal(l.cy, 150);
    assert.ok(l.radius > 0 && l.radius <= 150 - 26);
    assert.equal(radarLayout(10, 10, ['A']).radius, 0);
    assert.ok(radarLayout(400, 300, ['x'.repeat(100)]).labelWidth <= 128);
    assert.equal(labelPlacement(0, 0, 10, 0).anchor, 'middle');
    assert.equal(labelPlacement(0, 0, 10, Math.PI / 2).anchor, 'start');
    assert.equal(labelPlacement(0, 0, 10, Math.PI * 1.5).anchor, 'end');
  });

  it('nearestSpoke: by angle around the center', () => {
    assert.equal(nearestSpoke(100, 10, 100, 100, 5), 0);
    assert.equal(nearestSpoke(190, 100, 100, 100, 4), 1);
    assert.equal(nearestSpoke(100, 190, 100, 100, 4), 2);
    assert.equal(nearestSpoke(10, 100, 100, 100, 4), 3);
    assert.equal(nearestSpoke(99, 11, 100, 100, 4), 0);
    assert.equal(nearestSpoke(101, 101, 100, 100, 4), null);
  });
  it('radarRuns: runs of spokes with values (wrapping round); all values make one closed run', () => {
    assert.deepEqual(radarRuns([1, 2, 3]), { runs: [[0, 1, 2]], closed: true });
    assert.deepEqual(radarRuns([1, null, 3, 4]), { runs: [[2, 3, 0]], closed: false });
    assert.deepEqual(radarRuns([1, null, 3, null]), { runs: [[2], [0]], closed: false });
    assert.deepEqual(radarRuns([null, null]), { runs: [], closed: false });
    assert.equal(radarDash(0), undefined);
    assert.equal(radarDash(1), '6 3');
  });

  it('radarLayout: on a narrow box labels are cut, the circle keeps most of its size', () => {
    const l = radarLayout(330, 360, ['Ketepatan pengiriman barang']);
    assert.ok(l.radius >= 80, String(l.radius));
    assert.ok(l.labelWidth < 128);
  });
});
