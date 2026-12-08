import { describe, expect, it } from "vitest";

import { giantAir, glowColour } from "../src/giantair.js";

describe("a giant planet's air", () => {
  const air = giantAir({
    depthKm: 1000,
    decks: [{ from: 0, to: 20, depth: 4, name: "ice" }],
    rayleighPerBar: 0.1,
    temperature: [
      [0, 100],
      [100, 200],
      [1000, 3000],
    ],
    scaleKm: 30,
    shallowKm: 100,
    deepPressure: [[1000, 1e5]],
    share: [
      [0, 0.8],
      [200, 1e-6],
    ],
    tint: [[0, [1, 0.9, 0.8]]],
    opaque: [200, 500],
    airTop: [50, 100],
  });

  it("measures depths down from the clouds' top, the core's `depthKm` below it", () => {
    expect(air.belowTops(1000)).toBe(0);
    expect(air.belowTops(1050)).toBe(-50);
    expect(air.clouds.top).toBe(1000);
    expect(air.clouds.base).toBe(980);
  });

  it("thins above the clouds by e every `scaleKm`, and below them climbs with the temperature, then as deep down", () => {
    expect(air.pressureAt(1030)).toBeCloseTo(Math.exp(-1), 9);
    expect(air.pressureAt(1000 - 100)).toBeCloseTo(2 ** 3.5, 6);
    expect(air.pressureAt(0)).toBeCloseTo(1e5, 0);
    expect(air.temperatureAt(1000 - 50)).toBe(150);
  });

  it("is foggy in its deck, and says where you are", () => {
    expect(air.where(1010)).toBe("above");
    expect(air.where(990)).toBe("in");
    expect(air.where(900)).toBe("below");
    expect(air.light(990).fog).toBeGreaterThan(0.5);
    expect(air.light(1010).fog).toBe(0);
  });
});

describe("the glow of hot air", () => {
  it("is red when it's merely hot, and blue-white when it's very hot", () => {
    const red = glowColour(1500);
    expect(red[0]).toBeGreaterThan(red[2]);
    const blue = glowColour(20000);
    expect(blue[2]).toBeGreaterThan(blue[0]);
  });
});
