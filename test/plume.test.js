import { describe, expect, it } from "vitest";

import { ENCELADUS_RADIUS_KM } from "../src/constants.js";
import {
  broadDensity,
  fromStripe,
  jetsDensity,
  phase,
  PLUME,
  plumeDensity,
  plumeStrength,
  TIGER_STRIPES,
} from "../src/plume.js";
import { moonOffset } from "../src/satellites.js";

const R = ENCELADUS_RADIUS_KM;
const D2R = Math.PI / 180;
/** A point `h` km over `foot` (seen from below the south pole, in its radii). */
const over = (foot, h) => {
  const r = 1 + h / R;
  const z = -Math.sqrt(Math.max(0, 1 - foot[0] ** 2 - foot[1] ** 2));
  return [foot[0] * r, foot[1] * r, z * r];
};
/** How much there is straight through it, `h` km up, along x (km), as I/F looking towards the Sun 20° off. */
const across = (h, density = plumeDensity) => {
  let sum = 0;
  for (let x = -600; x <= 600; x += 0.25) sum += density([x / R, 0, -(1 + h / R)]) * 0.25;
  return sum;
};

describe("Enceladus's jets", () => {
  it("come from the four tiger stripes, side by side, about 35 km apart", () => {
    expect(TIGER_STRIPES.map((s) => s.id).sort()).toEqual(["alexandria", "baghdad", "cairo", "damascus"]);
    const order = ["alexandria", "cairo", "baghdad", "damascus"].map((id) => TIGER_STRIPES.find((s) => s.id === id));
    for (let i = 1; i < order.length; i++) {
      // (How far apart, square to the way they run.)
      const apart = Math.abs(fromStripe(order[i - 1], order[i].centre).across);
      expect(apart).toBeGreaterThan(25);
      expect(apart).toBeLessThan(45);
    }
    // (All within 15° of the south pole.)
    for (const s of TIGER_STRIPES) expect(Math.hypot(...s.centre)).toBeLessThan(Math.sin(15 * D2R));
  });

  it("are thickest over the stripes, and fade with height, out to hundreds of km", () => {
    const baghdad = TIGER_STRIPES.find((s) => s.id === "baghdad");
    const between = [
      0.5 * (baghdad.centre[0] + TIGER_STRIPES[1].centre[0]),
      0.5 * (baghdad.centre[1] + TIGER_STRIPES[1].centre[1]),
    ];
    expect(jetsDensity(over(baghdad.centre, 5))).toBeGreaterThan(5 * jetsDensity(over(between, 5)));
    const columns = [5, 50, 100, 200, 400].map((h) => across(h));
    for (let i = 1; i < columns.length; i++) expect(columns[i]).toBeLessThan(columns[i - 1]);
    expect(columns[0]).toBeGreaterThan(0.01);
    expect(columns[0]).toBeLessThan(0.1);
    expect(columns[4]).toBeGreaterThan(1e-5);
    // (High up, it's all the broad plume: the jets have blurred together.)
    expect(across(300, jetsDensity)).toBe(0);
    expect(across(300, broadDensity)).toBeGreaterThan(0);
  });

  it("are only over the south", () => {
    expect(plumeDensity([0, 0, 1 + 20 / R])).toBe(0);
    expect(plumeDensity([1 + 20 / R, 0, 0])).toBe(0);
    expect(plumeDensity([0, 0, -(1 - 1 / R)])).toBe(0); // (under the ground)
    expect(plumeDensity([0, 0, -(1 + (PLUME.topKm + 10) / R)])).toBe(0);
  });

  it("send the light on forwards: bright looking towards the Sun, all but gone with it behind you", () => {
    expect(phase(20 * D2R)).toBeCloseTo(1, 6);
    expect(phase(5 * D2R)).toBeGreaterThan(3);
    expect(phase(90 * D2R)).toBeLessThan(0.05);
    expect(phase(170 * D2R)).toBeLessThan(0.01);
  });

  it("are about three times as strong furthest from Saturn as nearest", () => {
    const start = Date.parse("2026-12-08T00:00:00Z");
    let far = { r: 0 };
    let near = { r: Infinity };
    for (let ms = start; ms < start + 1.4 * 86400000; ms += 600000) {
      const r = moonOffset("Enceladus", ms).pos.length();
      if (r > far.r) far = { r, ms };
      if (r < near.r) near = { r, ms };
    }
    expect(plumeStrength(far.ms)).toBeGreaterThan(1.4);
    expect(plumeStrength(near.ms)).toBeLessThan(0.6);
    for (let ms = start; ms < start + 86400000; ms += 3600000) {
      expect(plumeStrength(ms)).toBeGreaterThanOrEqual(0.5);
      expect(plumeStrength(ms)).toBeLessThanOrEqual(1.5);
    }
  });
});
