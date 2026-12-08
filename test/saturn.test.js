import { describe, expect, it } from "vitest";

import { A, AU_KM, computeSky } from "../src/astro.js";
import { SATURN_CORE_KM, SATURN_EQUATOR_KM, SATURN_POLAR_KM, SATURN_RADIUS_KM } from "../src/constants.js";
import { PLACES } from "../src/places.js";
import { moonOffset, moonsOf } from "../src/satellites.js";
import {
  centric,
  overSaturn,
  SATURN_SITES,
  saturnBand,
  saturnDepthText,
  saturnHeightNote,
  saturnPlaceName,
} from "../src/saturn.js";
import {
  SATURN_CLOUDS,
  SATURN_DEPTH_KM,
  saturnGlowAt,
  saturnLight,
  saturnPressureAt,
  saturnTemperatureAt,
} from "../src/saturnair.js";
import {
  carriedRound,
  equatorKm,
  GIANTS,
  globeRadiusKm,
  hasAir,
  isPlanetWorld,
  isWorld,
  nextHeight,
  placeUnder,
  positionOn,
  surfaceFrame,
  WORLDS,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const TOP = SATURN_CLOUDS.top;
const ms = Date.parse("2026-12-08T12:00:00Z");
const down = SATURN_CLOUDS.belowTops;

/** The sky `km` above the core at `spot` on Saturn, at `t`. */
const skyIn = (spot, t, km = TOP + 100) =>
  computeSky(t, HOME, {
    posAU: positionOn("saturn", spot.lat, spot.lon, t, km),
    eqjToWorld: surfaceFrame("saturn", spot.lat, spot.lon, t),
    air: 0,
    world: "saturn",
  });

describe("Saturn as a world", () => {
  it("is one you can go to, out among the planets, with air, clouds, rings and moons", () => {
    expect(isWorld("saturn")).toBe(true);
    expect(isPlanetWorld("saturn")).toBe(true);
    expect(hasAir("saturn")).toBe(true);
    expect(WORLDS.saturn.planet).toBe("Saturn");
    expect(WORLDS.saturn.rings).toBe(true);
    expect(WORLDS.saturn.moons).toEqual(expect.arrayContaining(["Titan", "Enceladus", "Iapetus"]));
    expect(GIANTS).toEqual(["jupiter", "saturn", "uranus", "neptune"]);
  });

  it("has its core 46,000 km below the clouds, whose top is its globe, squashed by a tenth", () => {
    expect(globeRadiusKm("saturn")).toBe(SATURN_RADIUS_KM);
    expect(SATURN_DEPTH_KM).toBe(SATURN_RADIUS_KM - SATURN_CORE_KM);
    expect(TOP).toBeCloseTo(46232, 0);
    expect(equatorKm("saturn")).toBe(SATURN_EQUATOR_KM);
    const out = (lat) => {
      const p = positionOn("saturn", lat, 20, ms, TOP);
      const c = WORLDS.saturn.centre(ms);
      return Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * AU_KM;
    };
    expect(out(0)).toBeCloseTo(SATURN_EQUATOR_KM, 0);
    expect(out(90)).toBeCloseTo(SATURN_POLAR_KM, 0);
    expect(SATURN_EQUATOR_KM / SATURN_POLAR_KM).toBeCloseTo(1.11, 2);
  });

  it("turns as the IAU's System III has it, once in 10 hours 39 minutes, about its own pole", () => {
    const spin = 0.4440092 * 86400000;
    const a = WORLDS.saturn.axes(ms).x;
    const b = WORLDS.saturn.axes(ms + spin).x;
    expect(a.x * b.x + a.y * b.y + a.z * b.z).toBeCloseTo(1, 6);
    const pole = WORLDS.saturn.axes(ms).z;
    const iau = A.RotationAxis(A.Body.Saturn, new Date(ms)).north;
    expect(pole.x * iau.x + pole.y * iau.y + pole.z * iau.z).toBeCloseTo(1, 9);
  });

  it("carries you round with it in its air, which reaches higher than Jupiter's", () => {
    expect(carriedRound("saturn", TOP + 100)).toBe(true);
    expect(carriedRound("saturn", TOP + 250)).toBe(true);
    expect(carriedRound("saturn", TOP + 400)).toBe(false);
  });

  it("steps down through the clouds to the core, a stop at a time, each with its note", () => {
    const { stops, arrive, highest } = WORLDS.saturn.heights;
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    expect(stops[0]).toBe(1);
    expect(stops).toContain(arrive);
    let km = arrive;
    const steps = [];
    while (km > 1) {
      km = nextHeight("saturn", km, false);
      steps.push(Math.round(down(km)));
    }
    expect(steps).toEqual([10, 95, 205, 400, 2000, 8000, 25000, 38000, TOP - 1]);
    for (const stop of stops) expect(saturnHeightNote(stop)).toBeTruthy();
    expect(saturnHeightNote(TOP + 100)).toMatch(/rings arching/);
    expect(saturnHeightNote(TOP - 10)).toMatch(/ammonia/);
    expect(saturnHeightNote(TOP - 25000)).toMatch(/helium/);
    expect(saturnHeightNote(1)).toMatch(/core/);
    expect(saturnDepthText(TOP + 100)).toBe("100 km above the clouds");
    expect(saturnDepthText(TOP - 205)).toBe("205 km below the clouds");
    expect(saturnDepthText(1)).toBe("At the core");
    expect(nextHeight("saturn", highest, true)).toBe(highest);
  });
});

describe("Saturn's air", () => {
  it("is colder than Jupiter's, its clouds deeper: water clouds at about 10 °C and 14 times the pressure at home", () => {
    expect(saturnPressureAt(TOP)).toBeCloseTo(1, 5);
    expect(saturnTemperatureAt(TOP) - 273.15).toBeCloseTo(-139, 0);
    expect(saturnTemperatureAt(TOP - 205) - 273.15).toBeGreaterThan(5);
    expect(saturnTemperatureAt(TOP - 205) - 273.15).toBeLessThan(20);
    expect(saturnPressureAt(TOP - 205)).toBeGreaterThan(10);
    expect(saturnPressureAt(TOP - 205)).toBeLessThan(20);
    // (Thicker and hotter all the way down: two million bars where the hydrogen turns metallic.)
    let last = { t: 0, p: 0 };
    for (let d = 0; d <= SATURN_DEPTH_KM; d += 500) {
      const t = saturnTemperatureAt(TOP - d);
      const p = saturnPressureAt(TOP - d);
      expect(t).toBeGreaterThanOrEqual(last.t);
      expect(p).toBeGreaterThanOrEqual(last.p);
      last = { t, p };
    }
    expect(saturnPressureAt(TOP - 25000)).toBeCloseTo(2e6, -5);
    expect(saturnTemperatureAt(0)).toBe(12000);
  });

  it("is clear above the clouds, foggy in them, dark below them, and glows deep down", () => {
    expect(SATURN_CLOUDS.above(TOP + 100)).toBe(0);
    expect(saturnLight(TOP - 100).fog).toBeGreaterThan(0.95);
    expect(Math.exp(-SATURN_CLOUDS.above(TOP - 400))).toBeLessThan(1e-8);
    expect(SATURN_CLOUDS.where(TOP + 100)).toBe("above");
    expect(SATURN_CLOUDS.where(TOP - 95)).toBe("in");
    expect(SATURN_CLOUDS.where(TOP - 400)).toBe("below");
    expect(saturnGlowAt(TOP - 400)).toBe(0);
    expect(saturnGlowAt(TOP - 2000)).toBeGreaterThan(1000);
  });
});

describe("places on Saturn", () => {
  it("names a spot after the pole, the hexagon or Cassini's plunge it's at or near, or else its band", () => {
    expect(saturnPlaceName(89.9999, 0)).toBe("North pole");
    expect(saturnPlaceName(85, 40)).toBe("Hexagon");
    expect(saturnPlaceName(9.4, -53)).toBe("Cassini");
    expect(saturnPlaceName(0, 100)).toBe("Equatorial Zone");
    expect(saturnPlaceName(-70, 0)).toBe("South Polar Region");
    expect(saturnBand(centric(20)).name).toBe("North Equatorial Belt");
    expect(centric(90)).toBeCloseTo(90, 6);
    expect(centric(40)).toBeLessThan(35);
  });

  it("says “over the …” for its bands and the hexagon", () => {
    expect(overSaturn("Equatorial Zone")).toBe("the Equatorial Zone");
    expect(overSaturn("Hexagon")).toBe("the Hexagon");
    expect(overSaturn("Near Hexagon")).toBe("near the Hexagon");
    expect(overSaturn("Great White Spot of 2010")).toBe("the Great White Spot of 2010");
    expect(overSaturn("Storm Alley")).toBe("Storm Alley");
  });

  it("has a note and a kind its map can describe for every site, in range", () => {
    for (const s of SATURN_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.saturn.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
    expect(PLACES.saturn.describe(SATURN_SITES.find((s) => s.id === "cassini"))).toBe("Spacecraft · 2017");
    expect(PLACES.saturn.describe(SATURN_SITES.find((s) => s.id === "gws"))).toBe("Storm track · 2010");
    expect(PLACES.saturn.describe(SATURN_SITES.find((s) => s.id === "hexagon"))).toBe("Storm");
  });
});

describe("the sky from Saturn's clouds", () => {
  it("has Saturn underfoot, a Sun a tenth as wide as from home, and Titan half as wide as the full Moon, overhead", () => {
    const titan = moonOffset("Titan", ms).pos;
    const c = WORLDS.saturn.centre(ms);
    const under = placeUnder("saturn", { x: c.x + titan.x, y: c.y + titan.y, z: c.z + titan.z }, ms);
    const sky = skyIn(under, ms);
    expect(sky.planets.find((p) => p.id === "Saturn").underfoot).toBe(true);
    expect(sky.sun.angularRadius * 2 * R2D * 60).toBeCloseTo(3.4, 1);
    const m = moonsOf(sky, "Saturn").find((x) => x.id === "Titan");
    expect(m.alt).toBeGreaterThan(89);
    expect(m.angularRadius * 2 * R2D).toBeCloseTo(0.25, 1);
  });
});
