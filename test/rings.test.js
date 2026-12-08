import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { AU_KM } from "../src/astro.js";
import { sunOverhead } from "../src/places.js";
import {
  RING_PARTS,
  ringCrossing,
  ringLook,
  ringPartAt,
  ringProfile,
  RINGS_INNER_KM,
  RINGS_OUTER_KM,
  ringSums,
  ringTau,
  sunThroughRings,
} from "../src/rings.js";
import { positionOn, surfaceDirection, WORLDS } from "../src/worlds.js";

const profile = ringProfile(JSON.parse(readFileSync("data/saturn-rings.json", "utf8")));
/** The most and least τ between two radii (km). */
const range = (from, to) => {
  const t = [];
  for (let r = from; r < to; r += 10) t.push(ringTau(profile, r));
  return { most: Math.max(...t), least: Math.min(...t), mean: t.reduce((a, b) => a + b, 0) / t.length };
};

describe("the rings' profile", () => {
  test("runs from inside the C ring to past the F ring, every 10 km", () => {
    expect(profile.fromKm).toBeLessThan(RINGS_INNER_KM);
    expect(profile.stepKm).toBe(10);
    expect(profile.fromKm + profile.tau.length * profile.stepKm).toBeGreaterThan(RINGS_OUTER_KM);
  });

  test("is as Cassini found it: the B ring opaque, the C ring and Cassini Division thin, the A ring between", () => {
    expect(range(95000, 117000).most).toBe(5); // (too thick to measure: opaque)
    expect(range(76000, 90000).mean).toBeGreaterThan(0.03);
    expect(range(76000, 90000).mean).toBeLessThan(0.5);
    expect(range(118500, 121500).mean).toBeLessThan(0.3);
    expect(range(123000, 133000).mean).toBeGreaterThan(0.4);
    expect(range(123000, 133000).mean).toBeLessThan(1.5);
  });

  test("has the Encke gap clear, and the F ring a narrow strand outside the A ring", () => {
    expect(range(133500, 133650).most).toBeLessThan(0.02);
    expect(ringTau(profile, 138500)).toBeLessThan(0.01);
    expect(ringTau(profile, 140221)).toBeGreaterThan(0.3);
    expect(ringTau(profile, 140400)).toBeLessThan(0.01);
    expect(ringTau(profile, 50000)).toBe(0);
    expect(ringTau(profile, 200000)).toBe(0);
  });
});

describe("what's where in the rings", () => {
  test("names each part, and nothing beyond them", () => {
    expect(ringPartAt(80000).name).toBe("C ring");
    expect(ringPartAt(100000).name).toBe("B ring");
    expect(ringPartAt(120000).name).toBe("Cassini Division");
    expect(ringPartAt(130000).name).toBe("A ring");
    expect(ringPartAt(140221).name).toBe("F ring");
    expect(ringPartAt(70000)).toBeNull();
    expect(ringPartAt(138500)).toBeNull();
    for (const p of RING_PARTS) expect(p.note, p.id).toBeTruthy();
  });

  test("has the B ring brighter than the C ring, blending at their edge", () => {
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    expect(lum(ringLook(100000))).toBeGreaterThan(2 * lum(ringLook(80000)));
    const edge = lum(ringLook(91980));
    expect(edge).toBeGreaterThan(lum(ringLook(80000)));
    expect(edge).toBeLessThan(lum(ringLook(100000)));
  });

  test("keeps running sums, so any stretch can be averaged from its ends", () => {
    const sums = ringSums(profile);
    const n = profile.tau.length;
    expect(sums.length).toBe((n + 1) * 4);
    expect(sums.slice(0, 4)).toEqual(new Float32Array(4));
    // (Through the B ring, hardly anything; through the Encke gap, nearly everything.)
    const clear = (from, to) => {
      const i = Math.round((from - profile.fromKm) / profile.stepKm);
      const j = Math.round((to - profile.fromKm) / profile.stepKm);
      return (sums[j * 4] - sums[i * 4]) / (j - i);
    };
    expect(clear(100000, 110000)).toBeLessThan(0.1);
    expect(clear(133500, 133650)).toBeGreaterThan(0.98);
  });
});

describe("the rings' shadow", () => {
  const pole = { x: 0, y: 0, z: 1 };

  test("dims the Sun by e^−τ/μ, on the far side of them from it, as much as its slant through them", () => {
    // (Above them, the Sun below them, 10° under their plane, the line crossing them 100,000 km out.)
    const toSun = { x: Math.cos(0.1745), y: 0, z: -Math.sin(0.1745) };
    const p = { x: 100000 - (30000 / Math.sin(0.1745)) * Math.cos(0.1745), y: 0, z: 30000 };
    const crossing = ringCrossing(profile, p, toSun, pole);
    expect(crossing.rKm).toBeCloseTo(100000, 0);
    expect(crossing.through).toBeCloseTo(Math.exp(-ringTau(profile, 100000) / Math.sin(0.1745)), 9);
    // (On the Sun's side of them, nothing.)
    expect(ringCrossing(profile, { ...p, z: -30000 }, toSun, pole)).toBeNull();
    expect(sunThroughRings(profile, { ...p, z: -30000 }, toSun, pole)).toBe(1);
    // (Nor with the Sun edge-on to them, nor before the profile's in.)
    expect(sunThroughRings(profile, p, { x: 1, y: 0, z: 0 }, pole)).toBe(1);
    expect(sunThroughRings(null, p, toSun, pole)).toBe(1);
  });

  test("falls north of Saturn's equator in December 2026, the Sun being south of the rings: there, at noon, the B ring hides it", () => {
    const ms = Date.parse("2026-12-08T10:00:00Z");
    const noon = sunOverhead("saturn", ms);
    expect(noon.lat).toBeLessThan(-8);
    const c = WORLDS.saturn.centre(ms);
    const toSun = surfaceDirection("saturn", noon.lat, noon.lon, ms);
    const pole = WORLDS.saturn.axes(ms).z;
    const at = (lat) => {
      const p = positionOn("saturn", lat, noon.lon, ms, WORLDS.saturn.clouds.top + 100);
      return ringCrossing(
        profile,
        { x: (p.x - c.x) * AU_KM, y: (p.y - c.y) * AU_KM, z: (p.z - c.z) * AU_KM },
        toSun,
        pole
      );
    };
    expect(ringPartAt(at(7).rKm).name).toBe("B ring");
    expect(at(7).through).toBeLessThan(0.001);
    expect(ringPartAt(at(9).rKm).name).toBe("Cassini Division");
    expect(at(9).through).toBeGreaterThan(0.05);
    // (South of the equator, and far north of it, the Sun's clear of them.)
    expect(at(-20)).toBeNull();
    expect(at(30)).toBeNull();
  });
});
