import { describe, expect, it } from "vitest";

import { A, computeSky } from "../src/astro.js";
import { CHARON_FACTS, CHARON_SITES, charonPlaceName } from "../src/charon.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, fromThePlanet, moonEventsBetween, moonOffset } from "../src/satellites.js";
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
const HOURS = 153.29; // (6 days 9 hours)
const ms = Date.parse("2026-12-08T12:00:00Z");
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

/** The sky standing at `spot` on Charon at `at`. */
const skyOn = (spot, at) =>
  computeSky(at, HOME, {
    posAU: positionOn("charon", spot.lat, spot.lon, at, 0.002),
    eqjToWorld: surfaceFrame("charon", spot.lat, spot.lon, at),
    air: 0,
    world: "charon",
  });
const plutoIn = (sky) => sky.planets.find((p) => p.id === "Pluto");

describe("standing on Charon", () => {
  it("is a moon of Pluto, with no air, drawn as a globe in Pluto's sky", () => {
    expect(MOON_WORLDS).toContain("charon");
    expect(planetAbove("charon")).toBe("pluto");
    expect(hasAir("charon")).toBe(false);
    expect(theWorld("charon")).toBe("Charon");
    expect(WORLDS.charon.globeInSky).toBe(true);
    expect(WORLDS.charon.radiusKm * 2).toBeCloseTo(CHARON_FACTS.size[0], -1);
  });

  it("has Pluto straight overhead at 0° N 0° E, 7° across, still, and hidden from the far side", () => {
    for (let k = 0; k < 8; k++) {
      const over = plutoIn(skyOn({ lat: 0, lon: 0 }, ms + (k / 8) * HOURS * 3600000));
      // (Where Pluto's middle really is, not where it and Charon go round: see setCentreShift.)
      expect(over.alt).toBeGreaterThan(89.9);
      const across = 2 * Math.asin(1188.3 / (over.dist * AU_KM)) * R2D;
      expect(across).toBeCloseTo(7.2, 1);
      expect(Math.round(across / 0.52)).toBe(14);
    }
    const far = plutoIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("shares Pluto's north pole, and leads with its side at 90° W", () => {
    expect(dot(WORLDS.charon.axes(ms).z, WORLDS.pluto.axes(ms).z)).toBeGreaterThan(0.9999);
    const { vel } = moonOffset("Charon", ms);
    const ahead = surfaceDirection("charon", 0, -90, ms);
    expect(dot(ahead, vel) / Math.hypot(vel.x, vel.y, vel.z)).toBeGreaterThan(0.99);
  });

  it("is lit by a Pluto between a quarter and three quarters lit, at most half as brightly as the full Moon at home", () => {
    let most = 0;
    let least = 1;
    let fullest = 0;
    for (let k = 0; k < 100; k++) {
      const at = ms + (k / 100) * HOURS * 3600000;
      const p = planetFrom("pluto", WORLDS.charon.centre(at), at);
      most = Math.max(most, planetshineLux("pluto", p));
      const lit = (1 + Math.cos(p.phaseAngle / R2D)) / 2;
      least = Math.min(least, lit);
      fullest = Math.max(fullest, lit);
    }
    // (The full Moon lights the ground at home with about a fifth to a third of a lux.)
    expect(most).toBeGreaterThan(0.08);
    expect(most).toBeLessThan(0.16);
    expect(least).toBeCloseTo(0.25, 1);
    expect(fullest).toBeCloseTo(0.75, 1);
  });

  it("never has Pluto cover the Sun in 2026, but does from 2104 to 2113, for up to three hours", () => {
    const seen = (from, until) => moonEventsBetween("Charon", from, until, { seenFrom: fromTheMoon("Charon") }).eclipse;
    expect(seen(ms, ms + 30 * DAY)).toEqual([]);
    const at = Date.parse("2108-06-01T00:00:00Z");
    const eclipse = seen(at, at + 14 * DAY);
    expect(eclipse.length).toBeGreaterThan(0);
    const hours = Math.max(...eclipse.map((e) => (e.end - e.start) / 3600000));
    expect(hours).toBeGreaterThan(2.7);
    expect(hours).toBeLessThan(3.1);
    expect(seen(Date.parse("2103-01-01T00:00:00Z"), Date.parse("2103-03-01T00:00:00Z"))).toEqual([]);
    expect(seen(Date.parse("2114-01-01T00:00:00Z"), Date.parse("2114-03-01T00:00:00Z"))).toEqual([]);
  });
});

describe("Charon from Pluto", () => {
  it("goes into Pluto's shadow when it does there, not hours later, when its light reaches the Earth", () => {
    const at = Date.parse("2108-06-01T00:00:00Z");
    const there = moonEventsBetween("Charon", at, at + 14 * DAY, { seenFrom: fromThePlanet("Pluto") }).eclipse;
    const fromEarth = moonEventsBetween("Charon", at, at + 14 * DAY).eclipse;
    expect(there.length).toBeGreaterThan(0);
    const lag = (fromEarth[0].start - there[0].start) / 3600000;
    // (Pluto's near its furthest then, about 49 times as far out as the Earth: light takes
    // nearly seven hours to reach home.)
    const au = A.GeoVector(A.Body.Pluto, A.MakeTime(new Date(there[0].start)), false).Length();
    expect(lag).toBeCloseTo((au * AU_KM) / 299792.458 / 3600, 1);
    expect(lag).toBeGreaterThan(6.5);
  });
});

describe("places on Charon", () => {
  it("are named from the IAU's gazetteer, in east longitudes", () => {
    expect(charonPlaceName(27.8, 80.4)).toBe("Near Argo Chasma"); // (a long canyon: along it)
    expect(charonPlaceName(3.6, 30.8)).toBe("Kubrick Mons");
    expect(charonPlaceName(58.5, 40.6)).toBe("Dorothy");
    expect(charonPlaceName(80, 150)).toBe("Neverland Regio");
    expect(charonPlaceName(-15, 15)).toBe("Vulcan Planitia");
    expect(charonPlaceName(0, 0)).toBe("Under Pluto");
    expect(charonPlaceName(-50, 180)).toBe("50.00°S 180.00°E");
    expect(PLACES.charon.describe(CHARON_SITES.find((s) => s.id === "argo"))).toBe("Rift valley");
  });

  it("has a map, a dot under Pluto, and its named places where New Horizons saw them", () => {
    expect(PLACES.charon.map).toBe("textures/charon.jpg");
    expect(CHARON_SITES.find((s) => s.id === "subpluto")).toMatchObject({ lat: 0, lon: 0 });
    expect(new Set(CHARON_SITES.map((s) => s.id)).size).toBe(CHARON_SITES.length);
    for (const s of CHARON_SITES) {
      expect(s.note.length).toBeGreaterThan(40);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      if (s.kind !== "point") expect(s.lat).toBeGreaterThan(-30);
      expect(PLACES.charon.describe(s)).not.toBeUndefined();
    }
  });
});
