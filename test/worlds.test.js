import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { altAz, horizonFrame } from "../src/astro.js";
import { surfaceDirection as earthSurface } from "../src/space.js";
import {
  alongGreatCircle,
  latLonOf,
  moonAxes,
  placeUnder,
  positionOn,
  surfaceDirection,
  surfaceFrame,
  WORLDS,
} from "../src/worlds.js";

const MS = Date.parse("2026-11-28T20:00:00Z");
const angle = (a, b) => new Vector3(a.x, a.y, a.z).angleTo(new Vector3(b.x, b.y, b.z)) * (180 / Math.PI);

describe("surfaceDirection and latLonOf", () => {
  it("agrees with space.js on the Earth", () => {
    const a = surfaceDirection("earth", 59.91, 10.75, MS);
    const b = earthSurface(59.91, 10.75, MS);
    expect(angle(a, b)).toBeLessThan(1e-9);
  });

  it("goes there and back, on both worlds", () => {
    for (const world of ["earth", "moon"]) {
      for (const [lat, lon] of [
        [0, 0],
        [43.3, -11.4],
        [-89, 120],
      ]) {
        const back = latLonOf(world, surfaceDirection(world, lat, lon, MS), MS);
        expect(back.lat).toBeCloseTo(lat, 6);
        expect(back.lon).toBeCloseTo(lon, 6);
      }
    }
  });
});

describe("the Moon's axes", () => {
  it("are at right angles, with z its north pole", () => {
    const { x, y, z } = moonAxes(MS);
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    expect(dot(x, y)).toBeCloseTo(0, 9);
    expect(dot(y, z)).toBeCloseTo(0, 9);
    expect(dot(x, x)).toBeCloseTo(1, 9);
    // Its pole is within a few degrees of the ecliptic's (RA 18h, Dec 66.6°).
    const pole = { x: 0, y: -Math.sin((23.44 * Math.PI) / 180), z: Math.cos((23.44 * Math.PI) / 180) };
    expect(angle(z, pole)).toBeLessThan(7);
  });

  it("keep its near side facing the Earth, give or take its wobble", () => {
    // Over a month, the place with the Earth overhead stays within the libration's
    // reach of 0° N 0° E (about 8° east–west and 7° north–south).
    for (let d = 0; d < 30; d += 3) {
      const ms = MS + d * 86400000;
      const under = placeUnder("moon", { x: 0, y: 0, z: 0 }, ms);
      expect(Math.abs(under.lat)).toBeLessThan(7.5);
      expect(Math.abs(under.lon)).toBeLessThan(8.5);
    }
  });
});

describe("surfaceFrame", () => {
  it("matches astronomy-engine's horizon on the Earth", () => {
    const loc = { lat: 69.65, lon: 18.96 };
    const ours = surfaceFrame("earth", loc.lat, loc.lon, MS);
    const theirs = horizonFrame(MS, loc);
    for (const v of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0.3, -0.5, 0.8).normalize()]) {
      const a = v.clone().applyMatrix4(ours);
      const b = v.clone().applyMatrix4(theirs);
      expect(a.angleTo(b) * (180 / Math.PI)).toBeLessThan(0.01);
    }
  });

  it("puts the Moon's north pole due north, and its middle straight up at 0° N 0° E", () => {
    const frame = surfaceFrame("moon", 20, 30, MS);
    const pole = new Vector3().copy(moonAxes(MS).z).applyMatrix4(frame);
    const { az } = altAz(pole);
    expect(Math.cos((az * Math.PI) / 180)).toBeCloseTo(1, 9);
    const up = new Vector3().copy(surfaceDirection("moon", 0, 0, MS)).applyMatrix4(surfaceFrame("moon", 0, 0, MS));
    expect(up.y).toBeCloseTo(1, 9);
  });
});

describe("positionOn", () => {
  it("is the Moon's centre plus its radius, out through the place", () => {
    const c = WORLDS.moon.centre(MS);
    const p = positionOn("moon", 0, 0, MS);
    const km = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * 149597870.7;
    expect(km).toBeCloseTo(1737.4, 3);
    // And the Moon's about 360,000 to 410,000 km from the Earth.
    const d = Math.hypot(c.x, c.y, c.z) * 149597870.7;
    expect(d).toBeGreaterThan(356000);
    expect(d).toBeLessThan(407000);
  });
});

describe("alongGreatCircle", () => {
  it("goes the short way, through the pole if that's shortest", () => {
    const mid = alongGreatCircle({ lat: 80, lon: 0 }, { lat: 80, lon: 180 }, 0.5);
    expect(mid.lat).toBeCloseTo(90, 5);
    const end = alongGreatCircle({ lat: 10, lon: 170 }, { lat: 10, lon: -170 }, 1);
    expect(end.lon).toBeCloseTo(-170, 6);
    const half = alongGreatCircle({ lat: 0, lon: 170 }, { lat: 0, lon: -170 }, 0.5);
    expect(Math.abs(half.lon)).toBeCloseTo(180, 5);
  });
});
