import { describe, expect, test } from "vitest";

import { discFade } from "../src/scene/planets.js";

describe("discFade", () => {
  const pxPerRad = 1000;

  test("is a point while it's under a pixel or so across, and a disc from a few pixels", () => {
    expect(discFade(1 / pxPerRad, pxPerRad)).toBe(0);
    expect(discFade(3 / pxPerRad, pxPerRad)).toBe(1);
  });

  test("turns from one into the other smoothly, as it grows", () => {
    let last = 0;
    for (let px = 1; px <= 3; px += 0.05) {
      const f = discFade(px / pxPerRad, pxPerRad);
      expect(f).toBeGreaterThanOrEqual(last);
      expect(f - last).toBeLessThan(0.1);
      last = f;
    }
  });
});
