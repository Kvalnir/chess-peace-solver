import test from "node:test";
import assert from "node:assert/strict";
import { coastLoops, coastPath, shorePath } from "../src/art/coast.js";

const water = (...keys) => new Set(keys);

// Twice the area a loop encloses: positive for an outer coast, negative for a lake
const signedArea = (loop) =>
  loop.reduce((sum, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length];
    return sum + x * ny - nx * y;
  }, 0) / 2;

test("an open board is one island with four corners", () => {
  const loops = coastLoops(5, 4, water());
  assert.equal(loops.length, 1);
  assert.equal(loops[0].length, 4);
  assert.equal(signedArea(loops[0]), 20);
});

test("a blocked square inside the board is a lake with its own coast", () => {
  const loops = coastLoops(5, 5, water("2,2"));
  assert.deepEqual(loops.map(signedArea).sort((a, b) => a - b), [-1, 25]);
});

test("islands that touch at a corner keep separate coasts", () => {
  const loops = coastLoops(2, 2, water("0,1", "1,0"));
  assert.deepEqual(loops.map(signedArea), [1, 1]);
});

test("a board with no open squares has no coast", () => {
  const all = water("0,0", "0,1", "1,0", "1,1");
  assert.deepEqual(coastLoops(2, 2, all), []);
  assert.equal(coastPath(2, 2, all, 100), "");
});

test("on any board the coasts enclose exactly the open squares", () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) {
    const [rows, cols] = [4 + Math.floor(random() * 3), 4 + Math.floor(random() * 3)];
    const blocked = new Set();
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (random() < (i % 10) / 10) blocked.add(`${r},${c}`);
    const loops = coastLoops(rows, cols, blocked);
    const area = loops.reduce((sum, loop) => sum + signedArea(loop), 0);
    assert.equal(area, rows * cols - blocked.size, [...blocked].join(" "));
    // Corners only: every one has to turn
    for (const loop of loops)
      loop.forEach(([x, y], j) => {
        const [a, b] = [loop.at(j - 1), loop[(j + 1) % loop.length]];
        assert.ok((a[0] === x) !== (b[0] === x) && (a[1] === y) !== (b[1] === y));
      });
  }
});

test("paths are closed and hold only finite numbers", () => {
  const coast = coastPath(6, 6, water("0,0", "3,3"), 57.3, 12.5, 80);
  assert.equal(coast.match(/Z/g).length, 2);
  for (const d of [coast, shorePath(390, 844, 500, false, 6), shorePath(1440, 900, 980, true, 9)]) {
    assert.match(d, /^M.*Z$/);
    assert.doesNotMatch(d, /NaN|Infinity|undefined/);
  }
});
