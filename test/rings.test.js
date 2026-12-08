import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { AU_KM } from "../src/astro.js";
import { sunOverhead } from "../src/places.js";
import {
  RING_PARTS,
  RING_SYSTEMS,
  ringCrossing,
  ringLook,
  ringPartAt,
  ringProfile,
  RINGS_INNER_KM,
  RINGS_OUTER_KM,
  ringSums,
  ringTau,
  sunThroughRings,
  URANUS_RINGS,
  uranusRingProfile,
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
      return 1 - (sums[j * 4] - sums[i * 4]) / (j - i);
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

describe("Uranus's rings", () => {
  const uranus = uranusRingProfile();
  /** How much light gets straight through, on average, from r0 to r1 km out. */
  const through = (r0, r1) => {
    let sum = 0;
    let n = 0;
    for (let r = r0; r < r1; r += 0.05, n++) sum += Math.exp(-ringTau(uranus, r));
    return sum / n;
  };

  test("run from the zeta ring's dust out past the epsilon ring, a km a step", () => {
    expect(uranus.planet).toBe("Uranus");
    expect(uranus.stepKm).toBe(1);
    expect(uranus.fromKm).toBeLessThan(37850);
    expect(uranus.fromKm + uranus.tau.length * uranus.stepKm).toBeGreaterThan(51149 + 29);
  });

  test("let through, on average across each ring, what a ring that thick would", () => {
    for (const r of URANUS_RINGS.filter((x) => x.width > 2)) {
      const lo = Math.floor(r.km - r.width / 2) - 1;
      const hi = Math.ceil(r.km + r.width / 2) + 1;
      // (Spread over the whole steps it touches: as much light taken out as by the ring itself.)
      const blocked = (1 - through(lo, hi)) * (hi - lo);
      expect(blocked / ((1 - Math.exp(-r.tau)) * r.width)).toBeCloseTo(1, 1);
    }
    // (And clear between them.)
    expect(ringTau(uranus, 46500)).toBe(0);
    expect(ringTau(uranus, 50600)).toBe(0);
  });

  test("are named, and coloured as dark as charcoal", () => {
    expect(ringPartAt(51149, "Uranus").name).toBe("Epsilon ring");
    expect(ringPartAt(44718, "Uranus").name).toBe("Alpha ring");
    expect(ringPartAt(46500, "Uranus")).toBeNull();
    const look = ringLook(51149, "Uranus");
    expect(Math.max(...look)).toBeLessThan(0.06);
    expect(ringPartAt(100000, "Saturn")?.name).toBe("B ring");
  });

  test("colour every stretch that stops any light, the eta ring's dust too", () => {
    // (Each step's colour is what's at its middle: see ringSums.)
    uranus.tau.forEach((tau, i) => {
      if (tau > 1e-4) expect(Math.max(...ringLook(uranus.fromKm + i + 0.5, "Uranus"))).toBeGreaterThan(0.02);
    });
    expect(ringPartAt(47200, "Uranus").phrase).toBe("the eta ring’s dust");
  });

  test("are named in running text as the rest of the app has them", () => {
    expect(ringPartAt(41837, "Uranus").phrase).toBe("ring 6");
    expect(ringPartAt(51149, "Uranus").phrase).toBe("the epsilon ring");
    expect(ringPartAt(100000, "Saturn").phrase).toBe("the B ring");
  });

  test("leave the clear gaps exactly clear in the shader's sums, however far out", () => {
    // (The sums are of the light stopped: flat across a gap, so nothing to round.)
    const sums = ringSums(uranus);
    const at = (km) => sums[Math.round(km - uranus.fromKm) * 4];
    expect(at(50700) - at(50500)).toBe(0);
    expect(at(46900) - at(46000)).toBe(0);
    expect(sums.at(-4)).toBeLessThan(100);
  });

  test("hardly ever shade Uranus's moons, unlike Saturn's", () => {
    expect(RING_SYSTEMS.Saturn.shadowOnMoons).toBe(true);
    expect(RING_SYSTEMS.Uranus.shadowOnMoons).toBe(false);
  });

  test("cast their shadow only where the way to the Sun crosses them", () => {
    // (The Sun 20° above their plane: from above the epsilon ring, the way to it heads away
    // from them; from below, it crosses them at the epsilon ring.)
    const sun = { x: 0, y: Math.cos(0.349), z: Math.sin(0.349) };
    expect(ringCrossing(uranus, { x: 51149, y: 0, z: 1000 }, sun)).toBeNull();
    const below = { x: 51149, y: (-1000 * sun.y) / sun.z, z: -1000 };
    const c = ringCrossing(uranus, below, sun);
    expect(c.rKm).toBeCloseTo(51149, 0);
    expect(c.through).toBeLessThan(0.1);
    expect(sunThroughRings(uranus, { x: 46500, y: 0, z: -1000 }, { x: 0, y: 0, z: 1 })).toBe(1);
  });
});
