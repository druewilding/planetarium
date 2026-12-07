import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { DEIMOS_SITES, deimosPlaceName, PHOBOS_SITES, phobosPlaceName } from "../src/marsmoons.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { isPlanetWorld, planetAbove, positionOn, surfaceDirection, surfaceFrame, theWorld } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;

/** The sky standing at `spot` on `world` (Phobos or Deimos) at `ms`. */
const skyOn = (world, spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn(world, spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame(world, spot.lat, spot.lon, ms),
    air: 0,
    world,
  });
const marsIn = (sky) => sky.planets.find((p) => p.id === "Mars");

describe("standing on Phobos and Deimos", () => {
  const ms = Date.parse("2026-12-07T12:00:00Z");

  it("are moons of Mars, out among the planets", () => {
    expect(planetAbove("phobos")).toBe("mars");
    expect(planetAbove("deimos")).toBe("mars");
    expect(planetAbove("mars")).toBe(null);
    expect(isPlanetWorld("phobos")).toBe(true);
    expect(theWorld("phobos")).toBe("Phobos");
    expect(theWorld("moon")).toBe("the Moon");
  });

  it("has Mars straight overhead at 0° N 0° E: 42° across from Phobos, 17° from Deimos", () => {
    const fromPhobos = marsIn(skyOn("phobos", { lat: 0, lon: 0 }, ms));
    expect(fromPhobos.alt).toBeGreaterThan(89.5);
    expect(fromPhobos.angularRadius * 2 * R2D).toBeCloseTo(42.4, 0);
    const fromDeimos = marsIn(skyOn("deimos", { lat: 0, lon: 0 }, ms));
    expect(fromDeimos.alt).toBeGreaterThan(89.5);
    expect(fromDeimos.angularRadius * 2 * R2D).toBeCloseTo(16.6, 0);
  });

  it("keeps Mars in the same place in the sky, while the stars wheel past", () => {
    const spot = { lat: 1, lon: -49 }; // (Stickney)
    const a = marsIn(skyOn("phobos", spot, ms));
    const b = marsIn(skyOn("phobos", spot, ms + 3 * 3600000));
    expect(Math.abs(a.alt - b.alt)).toBeLessThan(0.5);
    expect(Math.abs(a.az - b.az)).toBeLessThan(0.5);
    expect(a.alt).toBeCloseTo(41, 0); // (as Stickney's note says)
    expect(a.az).toBeCloseTo(90, -1);
  });

  it("hides Mars from the far side", () => {
    const mars = marsIn(skyOn("phobos", { lat: 0, lon: 180 }, ms));
    expect(mars.alt + mars.angularRadius * R2D).toBeLessThan(0);
  });

  it("has its leading side at 90° W, and turns once each time it goes round", () => {
    const { vel } = moonOffset("Phobos", ms);
    const ahead = surfaceDirection("phobos", 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.999);
  });

  it("has the Sun rise every 7 hours 39 minutes on Phobos, and every 30 hours on Deimos", () => {
    const rises = (world, days, step) => {
      const first = riseSetOn(world, { lat: 0, lon: 0 }, towardsFrom("Sun"), ms, { days, stepHours: step });
      const next = riseSetOn(world, { lat: 0, lon: 0 }, towardsFrom("Sun"), first.rise + 60000, {
        days,
        stepHours: step,
      });
      return (next.rise - first.rise) / 3600000;
    };
    expect(rises("phobos", 1, 0.04)).toBeCloseTo(7.66, 1);
    expect(rises("deimos", 3, 0.15)).toBeCloseTo(30.35, 0);
  });

  it("goes into Mars's shadow at noon under Mars, for under an hour, as the Sun goes behind it", () => {
    const from = Date.parse("2026-12-07T00:00:00Z");
    const { eclipse } = moonEventsBetween("Phobos", from, from + 86400000, { seenFrom: fromTheMoon("Phobos") });
    expect(eclipse.length).toBeGreaterThanOrEqual(2); // (three times a day)
    for (const e of eclipse) {
      const minutes = (e.end - e.start) / 60000;
      expect(minutes).toBeGreaterThan(30);
      expect(minutes).toBeLessThan(60);
      const mid = (e.start + e.end) / 2;
      const sky = skyOn("phobos", { lat: 0, lon: 0 }, mid);
      expect(sky.sun.visibleFraction).toBe(0);
      expect(sky.sun.alt).toBeGreaterThan(60); // (noon, near the equator)
      // (And a few minutes either side, it's out.)
      expect(skyOn("phobos", { lat: 0, lon: 0 }, e.start - 300000).sun.visibleFraction).toBe(1);
      expect(skyOn("phobos", { lat: 0, lon: 0 }, e.end + 300000).sun.visibleFraction).toBe(1);
    }
  });

  it("is lit at night by Mars, as brightly as a dull day at home", () => {
    // Midnight under Mars: Mars full overhead (the Sun as far below as it goes).
    let best = { lux: 0 };
    for (let t = ms; t < ms + 8 * 3600000; t += 600000) {
      const pos = positionOn("phobos", 0, 0, t, 0.002);
      const mars = planetFrom("mars", pos, t);
      const lux = planetshineLux("mars", mars);
      if (lux > best.lux) best = { lux, phase: mars.phaseAngle };
    }
    expect(best.phase).toBeLessThan(30);
    expect(best.lux).toBeGreaterThan(800);
    expect(best.lux).toBeLessThan(2000);
  });

  it("doesn't see the moon it's standing on, but sees the other one, never in front of Mars from Phobos", () => {
    for (let t = ms; t < ms + 24 * 3600000; t += 1800000) {
      const sky = skyOn("phobos", { lat: 0, lon: 0 }, t);
      const [phobos, deimos] = moonsOf(sky, "Mars");
      expect(phobos.underfoot).toBe(true);
      expect(phobos.behind).toBe(true);
      expect(deimos.inFront).toBe(false);
      // (Behind it whenever it's over Mars's disc, as seen from here.)
      const mars = marsIn(sky);
      if (deimos.trueDir.angleTo(mars.trueDir) < mars.angularRadius - 0.01) expect(deimos.behind).toBe(true);
    }
  });

  it("sees Phobos cross in front of Mars from Deimos, now and then", () => {
    let crossings = 0;
    for (let t = ms; t < ms + 3 * 86400000; t += 600000) {
      const sky = skyOn("deimos", { lat: 0, lon: 0 }, t);
      const phobos = moonsOf(sky, "Mars").find((m) => m.id === "Phobos");
      if (phobos.inFront) crossings++;
      expect(phobos.inFront && phobos.behind).toBe(false);
    }
    expect(crossings).toBeGreaterThan(0);
  });
});

describe("places on Phobos and Deimos", () => {
  it("names a spot after the crater it's in, or near, on so small a world", () => {
    expect(phobosPlaceName(1, -49)).toBe("Stickney");
    expect(phobosPlaceName(-11, -54)).toBe("Limtoc"); // (inside Stickney, and smaller)
    expect(phobosPlaceName(0.3, 0.3)).toBe("Under Mars");
    expect(phobosPlaceName(-5, 8)).toBe("5.00°S 8.00°E"); // (Stickney’s 11 km off: not near it)
    expect(phobosPlaceName(1, -82)).toBe("Near Stickney");
    expect(deimosPlaceName(22, -3.5)).toBe("Voltaire");
    expect(deimosPlaceName(-89.5, 30)).toBe("South pole");
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    for (const [world, sites] of [
      ["phobos", PHOBOS_SITES],
      ["deimos", DEIMOS_SITES],
    ]) {
      for (const s of sites) {
        expect(s.note, s.id).toBeTruthy();
        expect(PLACES[world].describe(s), s.id).not.toBeUndefined();
        expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
        expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      }
    }
    expect(PLACES.phobos.describe(PHOBOS_SITES.find((s) => s.id === "kepler"))).toBe("Ridge");
  });
});
