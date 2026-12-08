import { Vector3 } from "three";
import { describe, expect, test } from "vitest";

import { hides, nearRing } from "../src/scene/moonorbits.js";

const D2R = Math.PI / 180;

describe("what hides an orbit close by", () => {
  const ball = { centre: new Vector3(0, 0, -10), radius: 1 };

  test("a ball hides a point behind it, not one in front of it or off to the side", () => {
    expect(hides(ball, new Vector3(0, 0, -20))).toBe(true);
    expect(hides(ball, new Vector3(0, 0, -5))).toBe(false);
    expect(hides(ball, new Vector3(5, 0, -20))).toBe(false);
  });

  test("nor anything behind you", () => {
    expect(hides(ball, new Vector3(0, 0, 20))).toBe(false);
  });

  test("a squashed ball hides less over its poles", () => {
    const squashed = { ...ball, pole: new Vector3(0, 1, 0), flattening: 0.2 };
    const overPole = new Vector3(0, 0.9 * 2, -20); // (just inside the round ball's edge, seen from you)
    expect(hides(ball, overPole)).toBe(true);
    expect(hides(squashed, overPole)).toBe(false);
    const overEquator = new Vector3(0.9 * 2, 0, -20);
    expect(hides(squashed, overEquator)).toBe(true);
  });
});

describe("an orbit seen from close by", () => {
  /** A circle of radius `r` round the origin, in the x–z plane, seen from `you`. */
  const circle = (r, you) => (E) => new Vector3(r * Math.cos(E) - you.x, -you.y, r * Math.sin(E) - you.z);
  const run = (point, hidden = () => false) => {
    const pos = new Float32Array(4096 * 3);
    const alpha = new Float32Array(4096);
    const n = nearRing(point, hidden, pos, alpha);
    const dirs = Array.from({ length: n }, (_, i) => new Vector3().fromArray(pos, i * 3));
    return { n, dirs, alpha: Array.from(alpha.subarray(0, n)) };
  };

  test("seen from far off, needs no more than its first points", () => {
    const { n } = run(circle(1, new Vector3(0, 0, 1000)));
    expect(n).toBe(128);
  });

  test("passing close by you, is split finer there, so no piece is long on the sky", () => {
    // (You're just above it, a thousandth of its size away: as from just over Callisto.)
    const { n, dirs } = run(circle(1, new Vector3(1, 0.001, 0)));
    expect(n).toBeGreaterThan(128);
    let longest = 0;
    for (let i = 0; i < n; i++) longest = Math.max(longest, dirs[i].angleTo(dirs[(i + 1) % n]));
    expect(longest / D2R).toBeLessThan(1.5);
  });

  test("is left out where a ball hides it, with a sharp edge", () => {
    const you = new Vector3(0, 0.2, 3);
    const planet = { centre: new Vector3(0, -0.2, -3), radius: 0.5 };
    const { alpha, dirs } = run(circle(1, you), (p) => hides(planet, p));
    expect(alpha.filter((a) => a === 0).length).toBeGreaterThan(0);
    expect(alpha.filter((a) => a === 1).length).toBeGreaterThan(alpha.length / 2);
    // Where it goes behind, the last point in view and the first hidden one are close together.
    for (let i = 0; i < alpha.length; i++) {
      const j = (i + 1) % alpha.length;
      if (alpha[i] !== alpha[j]) expect(dirs[i].angleTo(dirs[j]) / D2R).toBeLessThan(0.1);
    }
  });
});
