import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { TRITON_FACTS, TRITON_SITES, tritonPlaceName } from "../src/triton.js";
import {
  hasAir,
  MOON_WORLDS,
  planetAbove,
  positionOn,
  surfaceDirection,
  surfaceFrame,
  theWorld,
  WORLDS,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const AU_KM = 149597870.7;
const DAY = 86400000;
const HOURS = 141.04; // (5 days 21 hours)
const ms = Date.parse("2026-12-08T12:00:00Z");
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

/** The sky standing at `spot` on Triton at `at`. */
const skyOn = (spot, at) =>
  computeSky(at, HOME, {
    posAU: positionOn("triton", spot.lat, spot.lon, at, 0.002),
    eqjToWorld: surfaceFrame("triton", spot.lat, spot.lon, at),
    air: 0,
    world: "triton",
  });
const neptuneIn = (sky) => sky.planets.find((p) => p.id === "Neptune");

describe("standing on Triton", () => {
  it("is a moon of Neptune, with no air to speak of", () => {
    expect(MOON_WORLDS).toContain("triton");
    expect(planetAbove("triton")).toBe("neptune");
    expect(hasAir("triton")).toBe(false);
    expect(theWorld("triton")).toBe("Triton");
    expect(WORLDS.triton.radiusKm * 2).toBeCloseTo(TRITON_FACTS.size[0], -1);
  });

  it("has Neptune straight overhead at 0° N 0° E, 8° across, and hidden from the far side", () => {
    const over = neptuneIn(skyOn({ lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89);
    const across = 2 * Math.asin(24764 / (over.dist * AU_KM)) * R2D;
    expect(across).toBeCloseTo(8, 0);
    expect(Math.round(across / 0.52)).toBe(15);
    const far = neptuneIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("turns backwards: its north pole is the IAU's, on Neptune's north side, and its leading side at 90° E", () => {
    const pole = WORLDS.triton.axes(ms).z;
    // (The IAU's pole for Triton, which swings round Neptune's as its orbit turns.)
    const T = (ms - Date.UTC(2000, 0, 1, 12)) / DAY / 36525;
    const n7 = (177.85 + 52.316 * T) / R2D;
    const ra = (299.36 - 32.35 * Math.sin(n7) - 6.28 * Math.sin(2 * n7) - 2.08 * Math.sin(3 * n7)) / R2D;
    const dec = (41.17 + 22.55 * Math.cos(n7) + 2.1 * Math.cos(2 * n7) + 0.55 * Math.cos(3 * n7)) / R2D;
    const iau = { x: Math.cos(dec) * Math.cos(ra), y: Math.cos(dec) * Math.sin(ra), z: Math.sin(dec) };
    expect(Math.acos(dot(pole, iau)) * R2D).toBeLessThan(1);
    expect(dot(pole, WORLDS.neptune.axes(ms).z)).toBeGreaterThan(0.9);
    const { vel } = moonOffset("Triton", ms);
    const ahead = surfaceDirection("triton", 0, 90, ms);
    expect(dot(ahead, vel) / Math.hypot(vel.x, vel.y, vel.z)).toBeGreaterThan(0.99);
  });

  it("has the Sun 29° south in 2026, never setting over the far south, never rising over the far north", () => {
    for (let k = 0; k < 24; k++) {
      const at = ms + (k / 24) * HOURS * 3600000;
      expect(skyOn({ lat: -70, lon: 90 }, at).sun.alt).toBeGreaterThan(0);
      expect(skyOn({ lat: 70, lon: 90 }, at).sun.alt).toBeLessThan(0);
    }
    // (At noon at 29° S, the Sun's nearly straight overhead; at 29° N, it's 58° from it.)
    const highest = (lat) =>
      Math.max(
        ...Array.from({ length: 96 }, (_, k) => skyOn({ lat, lon: 0 }, ms + (k / 96) * HOURS * 3600000).sun.alt)
      );
    expect(highest(-29)).toBeGreaterThan(87);
    expect(highest(29)).toBeCloseTo(32, -1);
  });

  it("has the Sun rise in the west, once each time round, near the equator", () => {
    const opts = { days: (HOURS / 24) * 1.1, stepHours: HOURS / 200 };
    const spot = { lat: 0, lon: 90 };
    const first = riseSetOn("triton", spot, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn("triton", spot, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000 / HOURS).toBeCloseTo(1, 2);
    expect(Math.sin(skyOn(spot, first.rise + 3600000).sun.az / R2D)).toBeLessThan(0);
  });

  it("is lit by a Neptune that swells to nearly full at midnight, about as brightly as the full Moon at home", () => {
    let most = 0;
    let least = 1;
    for (let k = 0; k < 100; k++) {
      const at = ms + (k / 100) * HOURS * 3600000;
      const p = planetFrom("neptune", positionOn("triton", 0, 0, at), at);
      most = Math.max(most, planetshineLux("neptune", p));
      least = Math.min(least, (1 + Math.cos(p.phaseAngle / R2D)) / 2);
    }
    // (The full Moon lights the ground at home with about a fifth to a third of a lux.)
    expect(most).toBeGreaterThan(0.1);
    expect(most).toBeLessThan(0.5);
    expect(least).toBeGreaterThan(0.02);
    expect(least).toBeLessThan(0.15);
  });

  it("never has Neptune cover the Sun in 2026, but does from 2044 to 2049, for up to three hours", () => {
    const seen = (from, until) => moonEventsBetween("Triton", from, until, { seenFrom: fromTheMoon("Triton") }).eclipse;
    expect(seen(ms, ms + 30 * DAY)).toEqual([]);
    const at = Date.parse("2046-06-01T00:00:00Z");
    const eclipse = seen(at, at + 7 * DAY);
    expect(eclipse.length).toBeGreaterThan(0);
    const hours = Math.max(...eclipse.map((e) => (e.end - e.start) / 3600000));
    expect(hours).toBeGreaterThan(2.5);
    expect(hours).toBeLessThan(3.3);
    expect(seen(Date.parse("2043-06-01T00:00:00Z"), Date.parse("2043-07-01T00:00:00Z"))).toEqual([]);
  });
});

describe("places on Triton", () => {
  it("are named from the IAU's gazetteer, in east longitudes", () => {
    expect(tritonPlaceName(-57, 35)).toBe("Hili");
    expect(tritonPlaceName(-18.5, 63.5)).toBe("Mazomba");
    expect(tritonPlaceName(18, -25)).toBe("Bubembe Regio");
    expect(tritonPlaceName(-45, 10)).toBe("Uhlanga Regio");
    // (The cap reaches the pole, though its dot is at 37° S.)
    for (const [lat, lon] of [
      [-70, 0],
      [-80, 40],
      [-89, 0],
      [-75, 180],
      [-20, -120],
    ])
      expect(tritonPlaceName(lat, lon)).toBe("Uhlanga Regio");
    expect(tritonPlaceName(-10, 0)).toBe("10.00°S 0.00°E");
    expect(tritonPlaceName(-27.5, 63)).toBe("Akupara Maculae");
    expect(tritonPlaceName(-0.5, 0.5)).toBe("0.50°S 0.50°E");
    expect(tritonPlaceName(28, 24)).toBe("Ruach Planitia");
    expect(PLACES.triton.describe(TRITON_SITES.find((s) => s.id === "hili"))).toBe("Geyser");
  });

  it("has a map, a dot under Neptune, and its named places where Voyager 2 saw them", () => {
    expect(PLACES.triton.map).toBe("textures/triton.jpg");
    expect(TRITON_SITES.find((s) => s.id === "subneptune")).toMatchObject({ lat: 0, lon: 0 });
    expect(new Set(TRITON_SITES.map((s) => s.id)).size).toBe(TRITON_SITES.length);
    for (const s of TRITON_SITES) {
      expect(s.note.length).toBeGreaterThan(40);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      if (s.kind !== "point") expect(s.lat).toBeLessThan(45);
      expect(PLACES.triton.describe(s)).not.toBeUndefined();
    }
  });
});
