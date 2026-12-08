import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { CALLISTO_SITES, callistoPlaceName } from "../src/callisto.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { hasAir, planetAbove, positionOn, surfaceDirection, surfaceFrame, theWorld } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const DAY = 86400000;

/** The sky standing at `spot` on Callisto at `ms`. */
const skyOn = (spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn("callisto", spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame("callisto", spot.lat, spot.lon, ms),
    air: 0,
    world: "callisto",
  });
const jupiterIn = (sky) => sky.planets.find((p) => p.id === "Jupiter");
const eclipsesIn = (year) => {
  const from = Date.parse(`${year}-01-01T00:00:00Z`);
  return moonEventsBetween("Callisto", from, from + 365 * DAY, { seenFrom: fromTheMoon("Callisto") }).eclipse;
};

describe("standing on Callisto", () => {
  const ms = Date.parse("2026-12-08T12:00:00Z");

  it("is a moon of Jupiter, with no air", () => {
    expect(planetAbove("callisto")).toBe("jupiter");
    expect(hasAir("callisto")).toBe(false);
    expect(theWorld("callisto")).toBe("Callisto");
  });

  it("has Jupiter straight overhead at 0° N 0° E, more than 4° across, and hidden from the far side", () => {
    const over = jupiterIn(skyOn({ lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89.5);
    expect(over.angularRadius * 2 * R2D).toBeCloseTo(4.25, 1);
    // (Across its equator, as the notes have it.)
    expect(2 * Math.asin(71492 / (over.dist * 149597870.7)) * R2D).toBeCloseTo(4.4, 0);
    const far = jupiterIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("has its leading side at 90° W", () => {
    const { vel } = moonOffset("Callisto", ms);
    const ahead = surfaceDirection("callisto", 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.999);
  });

  it("has the Sun rise every 16 days 18 hours", () => {
    const opts = { days: 18, stepHours: 1 };
    const first = riseSetOn("callisto", { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn("callisto", { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000 / 24).toBeCloseTo(16.75, 1);
  });

  it("goes into Jupiter's shadow every time round for three years, for up to nearly five hours, then misses it", () => {
    const now = eclipsesIn(2026);
    expect(now.length).toBeGreaterThanOrEqual(21);
    const longest = Math.max(...now.map((e) => (e.end - e.start) / 60000));
    expect(longest).toBeGreaterThan(270);
    expect(longest).toBeLessThan(300);
    const e = now[0];
    const sky = skyOn({ lat: 0, lon: 0 }, (e.start + e.end) / 2);
    expect(sky.sun.visibleFraction).toBe(0);
    expect(sky.sun.alt).toBeGreaterThan(60);
    expect(eclipsesIn(2029)).toHaveLength(0);
    expect(eclipsesIn(2030)).toHaveLength(0);
  });

  it("is lit at night by Jupiter, about as brightly as twilight at home as the first stars come out", () => {
    let best = 0;
    for (let t = ms; t < ms + 17 * DAY; t += 3 * 3600000)
      best = Math.max(
        best,
        planetshineLux("jupiter", planetFrom("jupiter", positionOn("callisto", 0, 0, t, 0.002), t))
      );
    expect(best).toBeGreaterThan(2);
    expect(best).toBeLessThan(6);
  });

  it("sees Io, Europa and Ganymede cross in front of Jupiter, never further than 13°, 21° and 35° from it", () => {
    const crossed = new Set();
    const furthest = { Io: 0, Europa: 0, Ganymede: 0 };
    for (let t = ms; t < ms + 14 * DAY; t += 1800000) {
      const sky = skyOn({ lat: 0, lon: 0 }, t);
      const jupiter = jupiterIn(sky);
      const moons = moonsOf(sky, "Jupiter");
      expect(moons.find((m) => m.id === "Callisto").underfoot).toBe(true);
      for (const m of moons) {
        if (m.inFront) crossed.add(m.id);
        if (m.id in furthest) furthest[m.id] = Math.max(furthest[m.id], m.trueDir.angleTo(jupiter.trueDir) * R2D);
      }
    }
    expect([...crossed]).toEqual(expect.arrayContaining(["Io", "Europa", "Ganymede"]));
    expect(furthest.Io).toBeCloseTo(13, -0.5);
    expect(furthest.Europa).toBeCloseTo(21, -0.5);
    expect(furthest.Ganymede).toBeCloseTo(35, -0.5);
  });
});

describe("places on Callisto", () => {
  it("names a spot after the impact scar or crater it's in or near", () => {
    expect(callistoPlaceName(14.7, -56)).toBe("Valhalla");
    expect(callistoPlaceName(32.2, -139.9)).toBe("Asgard");
    expect(callistoPlaceName(42.7, -134.5)).toBe("Burr");
    expect(callistoPlaceName(-3.5, 2)).toBe("Har");
    expect(callistoPlaceName(68.5, -54.2)).toBe("Gipul Catena");
    expect(callistoPlaceName(68.5, -40)).toBe("Near Gipul Catena");
    expect(callistoPlaceName(0.01, 0.01)).toBe("Under Jupiter");
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    const ids = new Set();
    for (const s of CALLISTO_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.callisto.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(ids.has(s.id), s.id).toBe(false);
      ids.add(s.id);
    }
    expect(PLACES.callisto.describe(CALLISTO_SITES.find((s) => s.id === "valhalla"))).toBe("Impact rings");
  });
});
