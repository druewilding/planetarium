import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { MARS_SITES, marsPlaceName, marsSiteAt } from "../src/mars.js";
import { PLACES } from "../src/places.js";
import { moonsOf, moonTowards, sunLeftByMoons } from "../src/satellites.js";
import { ATMOSPHERES, skyRadiance, transmittance } from "../src/scene/atmosphere.js";
import { riseSetOn } from "../src/sites.js";
import { positionOn, surfaceFrame } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const CURIOSITY = { lat: -4.5895, lon: 137.4417 };
const PERSEVERANCE = { lat: 18.4447, lon: 77.4508 };

/** The sky standing at `spot` on Mars at `ms`. */
const skyOnMars = (spot, ms) =>
  computeSky(ms, HOME, {
    posAU: positionOn("mars", spot.lat, spot.lon, ms, 0.002),
    eqjToWorld: surfaceFrame("mars", spot.lat, spot.lon, ms),
    air: 0,
    world: "mars",
  });

describe("places on Mars", () => {
  it("names a spot after the place it's at, near or in", () => {
    expect(marsPlaceName(-4.5895, 137.4417)).toBe("Curiosity");
    expect(marsPlaceName(18.65, -133.8)).toBe("Olympus Mons");
    expect(marsPlaceName(-5.08, 137.85)).toBe("Aeolis Mons"); // (the mountain, not Gale crater round it)
    expect(marsPlaceName(-5.37, 137.6)).toBe("Aeolis Mons");
    expect(marsPlaceName(-6.2, 136.9)).toBe("Gale");
    expect(marsPlaceName(-42.4, 70.5)).toBe("In the Hellas Basin");
    expect(marsPlaceName(-13.9, -59.2)).toBe("Near Valles Marineris");
    expect(marsPlaceName(40.75, -9.46)).toBe("Face on Mars");
    expect(marsPlaceName(22.6, -16.5)).toBe("Near Mawrth Vallis");
    expect(marsPlaceName(-70, 100)).toBe("70.00°S 100.00°E");
    expect(marsSiteAt(89.99, 0).site.id).toBe("north");
  });

  it("puts Airy-0 at 0° longitude, which it sets", () => {
    expect(MARS_SITES.find((s) => s.id === "airy0").lon).toBe(0);
  });

  it("has a note for every site, a kind its map can describe, and a place in range", () => {
    for (const s of MARS_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.mars.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
    }
    expect(PLACES.mars.describe(MARS_SITES.find((s) => s.id === "face"))).toBe("Hill");
  });
});

describe("Phobos and Deimos, seen from Mars", () => {
  const ms = Date.parse("2026-12-03T12:00:00Z");

  it("sees Phobos rise in the west and set in the east, about four hours later, twice a day", () => {
    const rs = riseSetOn("mars", CURIOSITY, moonTowards("Phobos"), ms, { days: 1, stepHours: 0.25 });
    const hoursUp = (rs.set - rs.rise) / 3600000;
    expect(hoursUp).toBeGreaterThan(3.8);
    expect(hoursUp).toBeLessThan(4.6);
    const at = (t) => moonsOf(skyOnMars(CURIOSITY, t), "Mars").find((m) => m.id === "Phobos");
    expect(Math.abs(at(rs.rise + 60000).az - 270)).toBeLessThan(25);
    expect(Math.abs(at(rs.set - 60000).az - 90)).toBeLessThan(25);
    // (And it's back about 11 hours after it rose.)
    const next = riseSetOn("mars", CURIOSITY, moonTowards("Phobos"), rs.set + 60000, { days: 1, stepHours: 0.25 });
    expect((next.rise - rs.rise) / 3600000).toBeCloseTo(11.1, 0);
  });

  it("sees Deimos creep the other way, up for two and a half days at a time", () => {
    const rs = riseSetOn("mars", CURIOSITY, moonTowards("Deimos"), ms, { days: 6, stepHours: 1 });
    const daysUp = (rs.set - rs.rise) / 86400000;
    expect(daysUp).toBeGreaterThan(2.2);
    expect(daysUp).toBeLessThan(3);
    const at = (t) => moonsOf(skyOnMars(CURIOSITY, t), "Mars").find((m) => m.id === "Deimos");
    expect(Math.abs(at(rs.rise + 3600000).az - 90)).toBeLessThan(25);
  });

  it("sees Phobos a third as wide as the full Moon from home, overhead, and as bright as a half Moon", () => {
    const rs = riseSetOn("mars", CURIOSITY, moonTowards("Phobos"), ms, { days: 1, stepHours: 0.25 });
    const phobos = moonsOf(skyOnMars(CURIOSITY, rs.highest.ms), "Mars").find((m) => m.id === "Phobos");
    expect(phobos.alt).toBeGreaterThan(75);
    const arcmin = phobos.angularRadius * 2 * (180 / Math.PI) * 60;
    expect(arcmin).toBeGreaterThan(10);
    expect(arcmin).toBeLessThan(14);
    // (Lit nearly full in the middle of the night, unless it's in Mars's shadow.)
    if (phobos.light > 0.5) expect(phobos.mag).toBeLessThan(-7);
  });

  it("has Phobos hide behind Mars below the horizon, and never rise far from the equator", () => {
    const rs = riseSetOn("mars", CURIOSITY, moonTowards("Phobos"), ms, { days: 1, stepHours: 0.25 });
    expect(moonsOf(skyOnMars(CURIOSITY, rs.rise - 600000), "Mars")[0].behind).toBe(true);
    expect(moonsOf(skyOnMars(CURIOSITY, rs.rise + 600000), "Mars")[0].behind).toBe(false);
    const polar = riseSetOn("mars", { lat: 75, lon: 0 }, moonTowards("Phobos"), ms, { days: 1, stepHours: 0.25 });
    expect(polar.always).toBe("down");
  });

  it("crosses the Sun as Perseverance filmed it, on 2 April 2022, hiding about a quarter of it", () => {
    let least = 1;
    let when = null;
    const from = Date.parse("2022-04-02T10:50:00Z");
    for (let t = from; t < from + 10 * 60000; t += 5000) {
      const left = sunLeftByMoons(skyOnMars(PERSEVERANCE, t), "Mars");
      if (left < least) [least, when] = [left, t];
    }
    expect(least).toBeGreaterThan(0.6);
    expect(least).toBeLessThan(0.85);
    // (Over in well under a minute.)
    expect(sunLeftByMoons(skyOnMars(PERSEVERANCE, when - 40000), "Mars")).toBe(1);
    expect(sunLeftByMoons(skyOnMars(PERSEVERANCE, when + 40000), "Mars")).toBe(1);
  });
});

describe("the sky on Mars", () => {
  const air = ATMOSPHERES.mars;
  const dir = (alt, az) => {
    const a = (alt * Math.PI) / 180;
    const z = (az * Math.PI) / 180;
    return { x: Math.cos(a) * Math.sin(z), y: Math.sin(a), z: -Math.cos(a) * Math.cos(z) };
  };
  const sunlight = 127000 / 1.52 ** 2;
  const sky = (sunAlt, alt, az) => skyRadiance(air, dir(alt, az), [{ dir: dir(sunAlt, 270), e: sunlight }], 24, 8);

  it("is butterscotch away from the Sun", () => {
    for (const sunAlt of [60, 20]) {
      const [r, g, b] = sky(sunAlt, 20, 90);
      expect(g / r).toBeGreaterThan(0.6);
      expect(g / r).toBeLessThan(0.9);
      expect(b / r).toBeLessThan(0.6);
    }
  });

  it("is blue round the Sun, and round it as it sets", () => {
    for (const sunAlt of [60, 2]) {
      const [r, , b] = sky(sunAlt, sunAlt + 3, 270);
      expect(b / r).toBeGreaterThan(1.3);
    }
  });

  it("fits in the sky texture's half floats even round the Sun, at Mars's closest to it", () => {
    const closest = 127000 / 1.381 ** 2;
    let peak = 0;
    for (const sunAlt of [2, 10, 20, 30, 45, 60, 90]) {
      for (const d of [0, 0.5, 2]) {
        const rgb = skyRadiance(air, dir(sunAlt + d, 270), [{ dir: dir(sunAlt, 270), e: closest }], 24, 8);
        peak = Math.max(peak, ...rgb);
      }
    }
    expect(peak).toBeGreaterThan(65504); // (which is why it's stored scaled down)
    expect(peak * air.store).toBeLessThan(65504 / 2);
  });

  it("dims the Sun by its dust, but hardly reddens it, as the Earth's air does", () => {
    const t = transmittance(air, dir(30, 0));
    expect(t[1]).toBeGreaterThan(0.25);
    expect(t[1]).toBeLessThan(0.5);
    expect(t[2] / t[0]).toBeGreaterThan(0.95);
  });
});
