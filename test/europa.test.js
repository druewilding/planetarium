import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { EUROPA_SITES, europaPlaceName } from "../src/europa.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { hasAir, planetAbove, positionOn, surfaceDirection, surfaceFrame, theWorld } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;

/** The sky standing at `spot` on Europa at `ms`. */
const skyOn = (spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn("europa", spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame("europa", spot.lat, spot.lon, ms),
    air: 0,
    world: "europa",
  });
const jupiterIn = (sky) => sky.planets.find((p) => p.id === "Jupiter");

describe("standing on Europa", () => {
  const ms = Date.parse("2026-12-07T12:00:00Z");

  it("is a moon of Jupiter, with no air", () => {
    expect(planetAbove("europa")).toBe("jupiter");
    expect(hasAir("europa")).toBe(false);
    expect(theWorld("europa")).toBe("Europa");
  });

  it("has Jupiter straight overhead at 0° N 0° E, 12° across, and hidden from the far side", () => {
    const over = jupiterIn(skyOn({ lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89.5);
    expect(over.angularRadius * 2 * R2D).toBeCloseTo(12, 0);
    // (Across its equator, as the notes have it.)
    expect(2 * Math.asin(71492 / (over.dist * 149597870.7)) * R2D).toBeCloseTo(12.2, 0);
    const far = jupiterIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("has its leading side at 90° W", () => {
    const { vel } = moonOffset("Europa", ms);
    const ahead = surfaceDirection("europa", 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.999);
  });

  it("has the Sun rise every 3 days 13 hours", () => {
    const opts = { days: 4, stepHours: 0.2 };
    const first = riseSetOn("europa", { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn("europa", { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000).toBeCloseTo(85.3, 0);
  });

  it("goes into Jupiter's shadow every time round, at noon under Jupiter, for nearly three hours", () => {
    const from = Date.parse("2026-12-07T00:00:00Z");
    const { eclipse } = moonEventsBetween("Europa", from, from + 8 * 86400000, { seenFrom: fromTheMoon("Europa") });
    expect(eclipse.length).toBeGreaterThanOrEqual(2);
    for (const e of eclipse) {
      const minutes = (e.end - e.start) / 60000;
      expect(minutes).toBeGreaterThan(150);
      expect(minutes).toBeLessThan(180);
      const sky = skyOn({ lat: 0, lon: 0 }, (e.start + e.end) / 2);
      expect(sky.sun.visibleFraction).toBe(0);
      expect(sky.sun.alt).toBeGreaterThan(60);
    }
  });

  it("is lit at night by Jupiter, about as brightly as twilight at home", () => {
    let best = 0;
    for (let t = ms; t < ms + 86 * 3600000; t += 1800000)
      best = Math.max(best, planetshineLux("jupiter", planetFrom("jupiter", positionOn("europa", 0, 0, t, 0.002), t)));
    expect(best).toBeGreaterThan(10);
    expect(best).toBeLessThan(60);
  });

  it("sees Io cross in front of Jupiter now and then, and never Ganymede or Callisto", () => {
    let crossings = 0;
    for (let t = ms; t < ms + 4 * 86400000; t += 1800000) {
      const moons = moonsOf(skyOn({ lat: 0, lon: 0 }, t), "Jupiter");
      expect(moons.find((m) => m.id === "Europa").underfoot).toBe(true);
      if (moons.find((m) => m.id === "Io").inFront) crossings++;
      for (const id of ["Ganymede", "Callisto"]) expect(moons.find((m) => m.id === id).inFront).toBe(false);
    }
    expect(crossings).toBeGreaterThan(0);
  });
});

describe("places on Europa", () => {
  it("names a spot after the crater, chaos or region it's in or near", () => {
    expect(europaPlaceName(-25.2, 88.6)).toBe("Pwyll");
    expect(europaPlaceName(9.7, 87.3)).toBe("Conamara Chaos");
    expect(europaPlaceName(-46.7, 178.8)).toBe("Thera Macula");
    expect(europaPlaceName(33.6, -146.6)).toBe("Tyre");
    expect(europaPlaceName(-10, -70)).toBe("Tara Regio");
    expect(europaPlaceName(0.1, 0.1)).toBe("Under Jupiter");
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    const ids = new Set();
    for (const s of EUROPA_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.europa.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(ids.has(s.id), s.id).toBe(false);
      ids.add(s.id);
    }
    expect(PLACES.europa.describe(EUROPA_SITES.find((s) => s.id === "conamara"))).toBe("Chaos");
  });
});
