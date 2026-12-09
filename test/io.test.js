import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { IO_SITES, ioPlaceName } from "../src/io.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import {
  hasAir,
  isPlanetWorld,
  MOON_WORLDS,
  planetAbove,
  positionOn,
  surfaceDirection,
  surfaceFrame,
  theWorld,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;

/** The sky standing at `spot` on Io at `ms`. */
const skyOn = (spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn("io", spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame("io", spot.lat, spot.lon, ms),
    air: 0,
    world: "io",
  });
const jupiterIn = (sky) => sky.planets.find((p) => p.id === "Jupiter");

describe("standing on Io", () => {
  const ms = Date.parse("2026-12-07T12:00:00Z");

  it("is a moon of Jupiter, out among the planets, with no air", () => {
    expect(planetAbove("io")).toBe("jupiter");
    expect(isPlanetWorld("io")).toBe(true);
    expect(hasAir("io")).toBe(false);
    expect(theWorld("io")).toBe("Io");
    expect(MOON_WORLDS).toEqual([
      "phobos",
      "deimos",
      "io",
      "europa",
      "ganymede",
      "callisto",
      "mimas",
      "enceladus",
      "tethys",
      "dione",
      "rhea",
      "titan",
      "iapetus",
      "miranda",
      "ariel",
      "umbriel",
      "titania",
      "oberon",
      "triton",
      "charon",
    ]);
  });

  it("has Jupiter straight overhead at 0° N 0° E, nearly 20° across", () => {
    const jupiter = jupiterIn(skyOn({ lat: 0, lon: 0 }, ms));
    expect(jupiter.alt).toBeGreaterThan(89.5);
    expect(jupiter.angularRadius * 2 * R2D).toBeCloseTo(19, 0);
    // (Across its equator, as the notes have it.)
    expect(2 * Math.asin(71492 / (jupiter.dist * 149597870.7)) * R2D).toBeCloseTo(19.5, 0);
  });

  it("keeps Jupiter in the same place in the sky, while the stars wheel past", () => {
    const spot = { lat: 13, lon: 51 }; // (Loki)
    const a = jupiterIn(skyOn(spot, ms));
    const b = jupiterIn(skyOn(spot, ms + 12 * 3600000));
    expect(Math.abs(a.alt - b.alt)).toBeLessThan(1);
    expect(Math.abs(a.az - b.az)).toBeLessThan(1);
    expect(a.alt).toBeGreaterThan(30);
  });

  it("hides Jupiter from the far side, and has it on the horizon at the poles", () => {
    const far = jupiterIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
    const pole = jupiterIn(skyOn({ lat: 90, lon: 0 }, ms));
    expect(Math.abs(pole.alt)).toBeLessThan(1.5);
  });

  it("has its leading side at 90° W", () => {
    const { vel } = moonOffset("Io", ms);
    const ahead = surfaceDirection("io", 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.999);
  });

  it("has the Sun rise every 42 hours 28 minutes", () => {
    const first = riseSetOn("io", { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, { days: 2, stepHours: 0.1 });
    const next = riseSetOn("io", { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, {
      days: 2,
      stepHours: 0.1,
    });
    expect((next.rise - first.rise) / 3600000).toBeCloseTo(42.47, 0);
  });

  it("goes into Jupiter's shadow every time round, at noon under Jupiter, for over two hours", () => {
    const from = Date.parse("2026-12-07T00:00:00Z");
    const { eclipse } = moonEventsBetween("Io", from, from + 4 * 86400000, { seenFrom: fromTheMoon("Io") });
    expect(eclipse.length).toBeGreaterThanOrEqual(2);
    for (const e of eclipse) {
      const minutes = (e.end - e.start) / 60000;
      expect(minutes).toBeGreaterThan(120);
      expect(minutes).toBeLessThan(150);
      const mid = (e.start + e.end) / 2;
      const sky = skyOn({ lat: 0, lon: 0 }, mid);
      expect(sky.sun.visibleFraction).toBe(0);
      expect(sky.sun.alt).toBeGreaterThan(60); // (noon, near the equator)
      expect(skyOn({ lat: 0, lon: 0 }, e.start - 900000).sun.visibleFraction).toBe(1);
      expect(skyOn({ lat: 0, lon: 0 }, e.end + 900000).sun.visibleFraction).toBe(1);
    }
  });

  it("is lit at night by Jupiter, as dimly as a room lit by one lamp", () => {
    let best = { lux: 0 };
    for (let t = ms; t < ms + 44 * 3600000; t += 1800000) {
      const jupiter = planetFrom("jupiter", positionOn("io", 0, 0, t, 0.002), t);
      const lux = planetshineLux("jupiter", jupiter);
      if (lux > best.lux) best = { lux, phase: jupiter.phaseAngle };
    }
    expect(best.phase).toBeLessThan(15);
    expect(best.lux).toBeGreaterThan(30);
    expect(best.lux).toBeLessThan(150);
  });

  it("doesn't see itself, but sees the other big moons, behind Jupiter whenever they're over its disc", () => {
    for (let t = ms; t < ms + 4 * 86400000; t += 3 * 3600000) {
      const sky = skyOn({ lat: 0, lon: 0 }, t);
      const moons = moonsOf(sky, "Jupiter");
      const io = moons.find((m) => m.id === "Io");
      expect(io.underfoot).toBe(true);
      const jupiter = jupiterIn(sky);
      for (const m of moons) {
        if (m === io) continue;
        expect(m.inFront && m.behind).toBe(false);
        // (Only Amalthea and Thebe, closer in, can pass in front.)
        if (["Europa", "Ganymede", "Callisto"].includes(m.id)) expect(m.inFront).toBe(false);
        if (m.trueDir.angleTo(jupiter.trueDir) < jupiter.angularRadius - 0.01 && !m.inFront)
          expect(m.behind).toBe(true);
      }
    }
  });
});

describe("places on Io", () => {
  it("names a spot after the volcano or region it's at, in, or near", () => {
    expect(ioPlaceName(13, 51.2)).toBe("Loki Patera");
    expect(ioPlaceName(-18.7, 104.7)).toBe("Pele");
    expect(ioPlaceName(0.1, 0.1)).toBe("Under Jupiter");
    expect(ioPlaceName(-89.9, 30)).toBe("South pole");
    expect(ioPlaceName(-3.75, 90.9)).toBe("Boösaule Montes");
    expect(ioPlaceName(5, 160)).toBe("Colchis Regio");
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    const ids = new Set();
    for (const s of IO_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.io.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(ids.has(s.id), s.id).toBe(false);
      ids.add(s.id);
    }
    expect(PLACES.io.describe(IO_SITES.find((s) => s.id === "loki"))).toBe("Caldera");
    expect(PLACES.io.describe(IO_SITES.find((s) => s.id === "pele"))).toBe("Volcano");
  });
});
