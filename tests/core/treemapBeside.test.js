// The arrow keys of a Treemap: to the tile beside it on the screen, and every tile can be reached.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { treemapBeside, treemapLayout } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';

const DIRS = ['left', 'right', 'up', 'down'];

describe('treemapBeside', () => {
  it('moves by position and stops at the edge', () => {
    const tiles = treemapLayout([{ name: 'A', value: 50 }, { name: 'B', value: 25 }, { name: 'C', value: 25 }], 400, 200);
    const [a, b, c] = ['A', 'B', 'C'].map((n) => tiles.find((t) => t.name === n));
    assert.ok(b.x > a.x && c.x > a.x, 'A fills the left half');
    assert.equal(treemapBeside(tiles, b, 'left'), a);
    assert.equal(treemapBeside(tiles, a, 'left'), null);
    assert.ok([b, c].includes(treemapBeside(tiles, a, 'right')));
  });

  it('reaches every tile from the first, with and without groups', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 300; run++) {
      const nodes = Array.from({ length: 2 + Math.floor(rnd() * 8) }, (_, i) =>
        rnd() < 0.5
          ? { name: `n${i}`, value: 1 + rnd() * 99 }
          : { name: `n${i}`, children: Array.from({ length: 1 + Math.floor(rnd() * 6) }, (__, k) => ({ name: `k${k}`, value: 1 + rnd() * 40 })) }
      );
      const tiles = treemapLayout(nodes, 300 + rnd() * 700, 200 + rnd() * 300, { gap: 2, header: 22 });
      const leaves = tiles.filter((t) => t.leaf);
      const seen = new Set([leaves[0]]);
      for (const t of seen) for (const d of DIRS) {
        const to = treemapBeside(tiles, t, d);
        if (to) seen.add(to);
      }
      assert.equal(seen.size, leaves.length, `run ${run}`);
    }
  });
});
