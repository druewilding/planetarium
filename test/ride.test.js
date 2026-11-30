import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { AU_KM } from "../src/astro.js";
import { EARTH_RADIUS_KM } from "../src/constants.js";
import { approachPoint, approachShare, arrivalView, rideFrame } from "../src/ride.js";
import { craftAt, orbitsFrom } from "../src/spacecraft.js";

// As CelesTrak sent it on 28 November 2026.
const ISS = orbitsFrom(`ISS (ZARYA)
1 25544U 98067A   26332.04031741  .00004674  00000+0  90938-4 0  9999
2 25544  51.6312 209.2135 0007395  72.8625 287.3173 15.49639368597158
`).iss;
const NOON = Date.parse("2026-11-28T12:00:00Z");

/** The frame's rows: J2000 directions of the view's right, up and back. */
const rows = (m) => {
  const e = m.elements; // (column-major)
  return [0, 1, 2].map((r) => new Vector3(e[r], e[r + 4], e[r + 8]));
};
const vec = (v) => new Vector3(v.x, v.y, v.z);

describe("riding round the Earth", () => {
  const at = craftAt(ISS, NOON);
  const [right, up, back] = rows(rideFrame(at, false));

  it("turns J2000 into a proper frame (no mirror image)", () => {
    for (const v of [right, up, back]) expect(v.length()).toBeCloseTo(1, 9);
    expect(right.dot(up)).toBeCloseTo(0, 9);
    expect(up.dot(back)).toBeCloseTo(0, 9);
    expect(right.clone().cross(up).dot(back)).toBeCloseTo(1, 9);
  });

  it("has the Earth straight below, and the way it's flying straight ahead, level", () => {
    expect(up.angleTo(vec(at.pos))).toBeLessThan(1e-9);
    const ahead = back.clone().negate();
    // (Its orbit is almost round: it's flying almost level anyway.)
    expect(ahead.angleTo(vec(at.vel))).toBeLessThan(0.01);
    expect(ahead.dot(up)).toBeCloseTo(0, 9);
  });

  it("turns with the orbit: a quarter of the way round, up is a quarter turn on", () => {
    const later = craftAt(ISS, NOON + (92.9 / 4) * 60000);
    const [, up2] = rows(rideFrame(later, false));
    expect((up.angleTo(up2) * 180) / Math.PI).toBeCloseTo(90, 0);
    // (And now up is where ahead was.)
    expect(up2.angleTo(back.clone().negate())).toBeLessThan(0.02);
  });
});

describe("floating out at L2", () => {
  const at = { pos: { x: -0.004, y: 0.008, z: 0.003 }, vel: { x: 0.3, y: 0.1, z: -0.2 } };
  const [right, up, back] = rows(rideFrame(at, true));

  it("has the Earth below, and the sky's north ahead", () => {
    expect(up.angleTo(vec(at.pos))).toBeLessThan(1e-9);
    const ahead = back.clone().negate();
    expect(ahead.dot(up)).toBeCloseTo(0, 9);
    expect(ahead.z).toBeGreaterThan(0.9);
    expect(right.clone().cross(up).dot(back)).toBeCloseTo(1, 9);
  });

  it("doesn't care how it's moving", () => {
    const still = rows(rideFrame({ ...at, vel: { x: 0, y: 0, z: 0 } }, true));
    expect(still[2].angleTo(back)).toBeLessThan(1e-9);
  });
});

describe("arriving", () => {
  it("looks ahead with the Earth's edge across the middle of the view", () => {
    // 420 km up, the horizon is about 20° below level.
    expect(arrivalView(420, false).alt).toBeCloseTo(-20.5, 0);
    expect(arrivalView(420, false).az).toBe(0);
  });

  it("looks down at the Earth from L2", () => {
    expect(arrivalView(1.5e6, true).alt).toBe(-90);
  });
});

describe("on the way there", () => {
  const R = EARTH_RADIUS_KM;
  const from = { x: 0, y: 0, z: R + 20000 };
  const to = { x: R + 420, y: 0, z: 0 };

  it("starts where you are and ends at the spacecraft", () => {
    expect(vec(approachPoint(from, to, 0)).distanceTo(vec(from))).toBeLessThan(1e-6);
    expect(vec(approachPoint(from, to, 1)).distanceTo(vec(to))).toBeLessThan(1e-6);
  });

  it("goes round the Earth, never through it, even from the far side", () => {
    const opposite = { x: 0, y: 0, z: -(R + 420) };
    for (const target of [to, opposite]) {
      for (let k = 0; k <= 1; k += 0.05) expect(vec(approachPoint(from, target, k)).length()).toBeGreaterThan(R + 400);
    }
    // (Halfway round, a quarter turn from either end.)
    const mid = vec(approachPoint(from, opposite, 0.5));
    expect((mid.angleTo(vec(from)) * 180) / Math.PI).toBeCloseTo(90, 5);
  });

  it("goes out to L2 evenly in powers of ten", () => {
    const l2 = { x: 1.5e6, y: 0, z: 0 };
    const near = { x: 7000, y: 0, z: 0 };
    const mid = vec(approachPoint(near, l2, 0.5)).length();
    expect(mid).toBeCloseTo(Math.sqrt(7000 * 1.5e6), 3);
    // (In AU too: any units.)
    const au = (v) => ({ x: v.x / AU_KM, y: v.y / AU_KM, z: v.z / AU_KM });
    expect(vec(approachPoint(au(near), au(l2), 0.5)).length() * AU_KM).toBeCloseTo(mid, 3);
  });
});

describe("approachShare", () => {
  const R = EARTH_RADIUS_KM;
  const iss = { x: R + 420, y: 0, z: 0 };

  it("takes the whole flight halfway round the Earth, or out to L2", () => {
    expect(approachShare({ x: -(R + 420), y: 0, z: 1 }, iss)).toBeCloseTo(1, 3);
    expect(approachShare({ x: R + 20000, y: 0, z: 0 }, { x: 1.5e6, y: 0, z: 0 })).toBeGreaterThan(0.85);
  });

  it("is quick for a short hop along the orbit, or once you're almost there", () => {
    const near = { x: (R + 420) * Math.cos(0.2), y: (R + 420) * Math.sin(0.2), z: 0 };
    expect(approachShare(near, iss)).toBe(0.35);
    expect(approachShare({ x: R + 430, y: 1, z: 0 }, iss)).toBe(0.35);
  });

  it("takes long enough to turn the view round to the ride's", () => {
    expect(approachShare(iss, iss, Math.PI)).toBe(1);
    expect(approachShare(iss, iss, Math.PI / 2)).toBeCloseTo(0.5, 6);
    expect(approachShare(iss, iss, 0.1)).toBe(0.35);
  });

  it("grows with the way round", () => {
    const at = (a) => ({ x: (R + 420) * Math.cos(a), y: (R + 420) * Math.sin(a), z: 0 });
    expect(approachShare(at(2), iss)).toBeGreaterThan(approachShare(at(1.5), iss));
    expect(approachShare(at(2), iss)).toBeCloseTo(2 / Math.PI, 3);
  });
});
