import assert from "node:assert/strict";
import test from "node:test";
import { chapterFrame } from "../lib/chapterOptics.mjs";

const at = (quad, [u, v]) =>
  quad[0].map(
    (x, axis) => x + u * (quad[1][axis] - x) + v * (quad[3][axis] - x),
  );

for (const [name, from, to, timing] of [
  [
    "archive",
    [
      [0.448, 0.253],
      [0.88, 0.073],
    ],
    [
      [0.765, 0.624],
      [0.957, 0.536],
    ],
    [0.37, 0.49, 0.61],
  ],
  [
    "funding",
    [
      [0.783, 0.838],
      [0.984, 0.728],
    ],
    [
      [0.542, 0.535],
      [0.704, 0.298],
    ],
    [0.432, 0.51, 0.588],
  ],
]) {
  test(name + " holds both rails together throughout the wipe", () => {
    for (const [w, h] of [
      [390, 844],
      [1440, 900],
      [3840, 2160],
    ]) {
      const r0 = { x: w * 0.21, y: -h * 0.06, w: w * 0.84, h: h * 0.84 };
      const r1 = { x: w * 0.25, y: h * 0.13, w: w * 0.92, h: h * 0.8 };
      for (const p of timing) {
        const frame = chapterFrame(name, p, r0, r1, w, h);
        for (let i = 0; i < 2; i++) {
          const a = at(frame.source, from[i]);
          const b = at(frame.destination, to[i]);
          assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7);
          if (i === 0)
            assert.ok(
              Math.hypot(a[0] - frame.mask.edge[0], a[1] - frame.mask.edge[1]) <
                1e-7,
            );
        }
      }
      const first = chapterFrame(name, 0, r0, r1, w, h);
      const last = chapterFrame(name, 1, r0, r1, w, h);
      assert.equal(first.mask.progress, 0);
      assert.equal(first.mask.sourceOpacity, 1);
      assert.equal(last.mask.progress, 1);
      assert.equal(last.mask.sourceOpacity, 0);
      assert.ok(
        Math.hypot(
          ...at(last.destination, [0, 0]).map((d, i) => d - [r1.x, r1.y][i]),
        ) < 1e-7,
      );
    }
  });
}
