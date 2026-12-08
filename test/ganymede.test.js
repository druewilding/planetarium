import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { GANYMEDE_SITES, ganymedePlaceName } from "../src/ganymede.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { hasAir, planetAbove, positionOn, surfaceDirection, surfaceFrame, theWorld } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;

/** The sky standing at `spot` on Ganymede at `ms`. */
const skyOn = (spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn("ganymede", spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame("ganymede", spot.lat, spot.lon, ms),
    air: 0,
    world: "ganymede",
  });
const jupiterIn = (sky) => sky.planets.find((p) => p.id === "Jupiter");

describe("standing on Ganymede", () => {
  const ms = Date.parse("2026-12-08T12:00:00Z");

  it("is a moon of Jupiter, with no air", () => {
    expect(planetAbove("ganymede")).toBe("jupiter");
    expect(hasAir("ganymede")).toBe(false);
    expect(theWorld("ganymede")).toBe("Ganymede");
  });

  it("has Jupiter straight overhead at 0° N 0° E, more than 7½° across, and hidden from the far side", () => {
    const over = jupiterIn(skyOn({ lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89.5);
    expect(over.angularRadius * 2 * R2D).toBeCloseTo(7.5, 0);
    // (Across its equator, as the notes have it.)
    expect(2 * Math.asin(71492 / (over.dist * 149597870.7)) * R2D).toBeCloseTo(7.7, 0);
    const far = jupiterIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("has its leading side at 90° W", () => {
    const { vel } = moonOffset("Ganymede", ms);
    const ahead = surfaceDirection("ganymede", 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.999);
  });

  it("has the Sun rise every 7 days 4 hours", () => {
    const opts = { days: 8, stepHours: 0.4 };
    const first = riseSetOn("ganymede", { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn("ganymede", { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000).toBeCloseTo(172, 0);
  });

  it("goes into Jupiter's shadow every time round, at noon under Jupiter, for 1½ to 3½ hours over Jupiter's year", () => {
    let shortest = Infinity;
    let longest = 0;
    for (const year of [2027, 2030]) {
      const from = Date.parse(`${year}-01-01T00:00:00Z`);
      const { eclipse } = moonEventsBetween("Ganymede", from, from + 30 * 86400000, {
        seenFrom: fromTheMoon("Ganymede"),
      });
      expect(eclipse.length).toBeGreaterThanOrEqual(4);
      for (const e of eclipse) {
        const minutes = (e.end - e.start) / 60000;
        shortest = Math.min(shortest, minutes);
        longest = Math.max(longest, minutes);
      }
      const e = eclipse[0];
      const sky = skyOn({ lat: 0, lon: 0 }, (e.start + e.end) / 2);
      expect(sky.sun.visibleFraction).toBe(0);
      expect(sky.sun.alt).toBeGreaterThan(60);
    }
    expect(shortest).toBeGreaterThan(75);
    expect(shortest).toBeLessThan(100);
    expect(longest).toBeGreaterThan(200);
    expect(longest).toBeLessThan(225);
  });

  it("is lit at night by Jupiter, about as brightly as late twilight at home", () => {
    let best = 0;
    for (let t = ms; t < ms + 7.2 * 86400000; t += 3600000)
      best = Math.max(
        best,
        planetshineLux("jupiter", planetFrom("jupiter", positionOn("ganymede", 0, 0, t, 0.002), t))
      );
    expect(best).toBeGreaterThan(6);
    expect(best).toBeLessThan(20);
  });

  it("sees Io and Europa cross in front of Jupiter, never further than 23° and 39° from it, and never Callisto", () => {
    const crossed = new Set();
    for (let t = ms; t < ms + 8 * 86400000; t += 1800000) {
      const sky = skyOn({ lat: 0, lon: 0 }, t);
      const jupiter = jupiterIn(sky);
      const moons = moonsOf(sky, "Jupiter");
      expect(moons.find((m) => m.id === "Ganymede").underfoot).toBe(true);
      for (const m of moons) if (m.inFront) crossed.add(m.id);
      const away = (id) => moons.find((m) => m.id === id).trueDir.angleTo(jupiter.trueDir) * R2D;
      expect(away("Io")).toBeLessThan(24);
      expect(away("Europa")).toBeLessThan(40);
    }
    expect(crossed.has("Io")).toBe(true);
    expect(crossed.has("Europa")).toBe(true);
    expect(crossed.has("Callisto")).toBe(false);
  });
});

describe("places on Ganymede", () => {
  it("names a spot after the crater, band or region it's in or near", () => {
    expect(ganymedePlaceName(11.14, -27.26)).toBe("Tros");
    expect(ganymedePlaceName(-38, -166.31)).toBe("Osiris");
    expect(ganymedePlaceName(45, -127)).toBe("Galileo Regio");
    expect(ganymedePlaceName(3.4, -160)).toBe("Uruk Sulcus");
    expect(ganymedePlaceName(14.1, -131.91)).toBe("Memphis Facula");
    expect(ganymedePlaceName(38.84, -13.86)).toBe("Enki Catena");
    expect(ganymedePlaceName(0.03, 0.03)).toBe("Under Jupiter");
    expect(ganymedePlaceName(0.5, 0.5)).toBe("Barnard Regio");
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    const ids = new Set();
    for (const s of GANYMEDE_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.ganymede.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(ids.has(s.id), s.id).toBe(false);
      ids.add(s.id);
    }
    expect(PLACES.ganymede.describe(GANYMEDE_SITES.find((s) => s.id === "uruk"))).toBe("Grooved band");
    expect(PLACES.ganymede.describe(GANYMEDE_SITES.find((s) => s.id === "enki"))).toBe("Crater chain");
  });
});
