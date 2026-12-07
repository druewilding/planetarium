import { describe, expect, it } from "vitest";

import { screenAngle } from "../src/ui/sensor.js";

describe("screenAngle", () => {
  it("counts from upright on an iPad, where Safari counts screen.orientation from landscape", () => {
    // (An iPad held upright: Safari calls that a quarter turn from its landscape.)
    expect(screenAngle({ orientation: 0, screen: { orientation: { angle: 90 } } })).toBe(0);
    expect(screenAngle({ orientation: 90, screen: { orientation: { angle: 0 } } })).toBe(90);
  });

  it("falls back to screen.orientation where window.orientation has gone", () => {
    expect(screenAngle({ screen: { orientation: { angle: 270 } } })).toBe(270);
    expect(screenAngle({ screen: {} })).toBe(0);
  });
});
