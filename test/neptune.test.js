import { describe, expect, it } from "vitest";

import { A, AU_KM, computeSky } from "../src/astro.js";
import { NEPTUNE_CORE_KM, NEPTUNE_EQUATOR_KM, NEPTUNE_POLAR_KM, NEPTUNE_RADIUS_KM } from "../src/constants.js";
import {
  centric,
  NEPTUNE_SITES,
  neptuneBand,
  neptuneDepthText,
  neptuneHeightNote,
  neptunePlaceName,
  overNeptune,
} from "../src/neptune.js";
import {
  NEPTUNE_CLOUDS,
  NEPTUNE_DEPTH_KM,
  neptuneGlowAt,
  neptuneLight,
  neptunePressureAt,
  neptuneTemperatureAt,
} from "../src/neptuneair.js";
import { PLACES } from "../src/places.js";
import { moonOffset, moonsOf, moonTowards } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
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
const TOP = NEPTUNE_CLOUDS.top;
const ms = Date.parse("2026-12-08T12:00:00Z");
const down = NEPTUNE_CLOUDS.belowTops;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

/** The sky `km` above the core at `spot` on Neptune, at `t`. */
const skyIn = (spot, t, km = TOP + 100) =>
  computeSky(t, HOME, {
    posAU: positionOn("neptune", spot.lat, spot.lon, t, km),
    eqjToWorld: surfaceFrame("neptune", spot.lat, spot.lon, t),
    air: 0,
    world: "neptune",
  });

describe("Neptune as a world", () => {
  it("is one you can go to, out among the planets, with air, clouds and Triton, but no rings drawn", () => {
    expect(isWorld("neptune")).toBe(true);
    expect(isPlanetWorld("neptune")).toBe(true);
    expect(hasAir("neptune")).toBe(true);
    expect(WORLDS.neptune.planet).toBe("Neptune");
    expect(WORLDS.neptune.rings).toBeUndefined();
    expect(WORLDS.neptune.moons).toEqual(["Triton"]);
    expect(GIANTS).toContain("neptune");
  });

  it("has its core nearly 20,000 km below the clouds, whose top is its globe, squashed by 1.7%", () => {
    expect(globeRadiusKm("neptune")).toBe(NEPTUNE_RADIUS_KM);
    expect(NEPTUNE_DEPTH_KM).toBe(NEPTUNE_RADIUS_KM - NEPTUNE_CORE_KM);
    expect(TOP).toBeCloseTo(19622, 0);
    expect(equatorKm("neptune")).toBe(NEPTUNE_EQUATOR_KM);
    const out = (lat) => {
      const p = positionOn("neptune", lat, 20, ms, TOP);
      const c = WORLDS.neptune.centre(ms);
      return Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * AU_KM;
    };
    expect(out(0)).toBeCloseTo(NEPTUNE_EQUATOR_KM, 0);
    expect(out(90)).toBeCloseTo(NEPTUNE_POLAR_KM, 0);
    expect(1 - NEPTUNE_POLAR_KM / NEPTUNE_EQUATOR_KM).toBeCloseTo(0.0171, 4);
  });

  it("turns as the Earth does, about the IAU's pole, once in 15 hours 58 minutes, tipped 28°", () => {
    const spin = 0.66526 * 86400000;
    const a = WORLDS.neptune.axes(ms);
    const b = WORLDS.neptune.axes(ms + spin).x;
    expect(dot(a.x, b)).toBeCloseTo(1, 4);
    const iau = A.RotationAxis(A.Body.Neptune, new Date(ms)).north;
    expect(dot(a.z, iau)).toBeCloseTo(1, 9);
    // (An hour on, 0° E has turned anticlockwise, seen from over the north pole.)
    expect(dot(cross(a.x, WORLDS.neptune.axes(ms + 3600000).x), a.z)).toBeGreaterThan(0);
    // (Its pole, from its orbit's: Neptune's orbit is tipped under 2° to the ecliptic.)
    const orbitPole = { x: 0, y: -0.397777, z: 0.917482 }; // (the ecliptic's, near enough)
    expect(Math.acos(dot(a.z, orbitPole)) * R2D).toBeCloseTo(28.3, -0.5);
  });

  it("carries you round with it in its air", () => {
    expect(carriedRound("neptune", TOP + 100)).toBe(true);
    expect(carriedRound("neptune", TOP + 400)).toBe(false);
  });

  it("steps down through the clouds to the core, a stop at a time, each with its note", () => {
    const { stops, arrive, highest } = WORLDS.neptune.heights;
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    expect(stops[0]).toBe(1);
    expect(stops).toContain(arrive);
    let km = arrive;
    const steps = [];
    while (km > 1) {
      km = nextHeight("neptune", km, false);
      steps.push(Math.round(down(km)));
    }
    expect(steps).toEqual([5, 50, 150, 300, 2000, 5000, 10000, 15000, TOP - 1]);
    for (const stop of stops) expect(neptuneHeightNote(stop)).toBeTruthy();
    expect(neptuneHeightNote(TOP + 100)).toMatch(/methane/);
    expect(neptuneHeightNote(TOP - 50)).toMatch(/hydrogen sulphide/);
    expect(neptuneHeightNote(TOP - 5000)).toMatch(/ices/);
    expect(neptuneHeightNote(1)).toMatch(/core/);
    expect(neptuneHeightNote(TOP + 200000)).toMatch(/Triton/);
    expect(neptuneDepthText(TOP + 100)).toBe("100 km above the clouds");
    expect(neptuneDepthText(TOP - 50)).toBe("50 km below the clouds");
    expect(neptuneDepthText(1)).toBe("At the core");
    expect(nextHeight("neptune", highest, true)).toBe(highest);
    // (Out past Triton.)
    expect(highest).toBeGreaterThan(400000);
  });
});

describe("Neptune's air", () => {
  it("is as cold as Uranus's at the clouds, its notes' numbers as its model has them", () => {
    expect(neptunePressureAt(TOP)).toBeCloseTo(1, 5);
    expect(neptuneTemperatureAt(TOP) - 273.15).toBeCloseTo(-201, 0);
    const at = (d) => ({ c: neptuneTemperatureAt(TOP - d) - 273.15, bar: neptunePressureAt(TOP - d) });
    // (What the notes say, as round numbers.)
    expect(at(5).c).toBeCloseTo(-196, 0);
    expect(at(5).bar).toBeCloseTo(1.25, 1);
    expect(at(50).c).toBeCloseTo(-150, -1);
    expect(at(50).bar).toBeCloseTo(6, 0);
    expect(at(150).c).toBeCloseTo(-65, -1);
    expect(at(150).bar).toBeCloseTo(40, -1);
    expect(at(300).c).toBeCloseTo(45, -1);
    expect(at(300).bar).toBeCloseTo(185, -1);
    expect(at(2000).c).toBeCloseTo(1200, -2);
    expect(at(2000).bar).toBeCloseTo(2e4, -3);
    expect(at(5000).c).toBeCloseTo(2500, -2);
    expect(at(5000).bar).toBeCloseTo(2e5, -4);
    expect(at(10000).c).toBeCloseTo(4000, -2);
    expect(at(15000).c).toBeCloseTo(5000, -2);
    expect(at(NEPTUNE_DEPTH_KM - 1).c).toBeCloseTo(5400, -2);
    // (Thicker and hotter all the way down.)
    let last = { t: 0, p: 0 };
    for (let d = 0; d <= NEPTUNE_DEPTH_KM; d += 500) {
      const t = neptuneTemperatureAt(TOP - d);
      const p = neptunePressureAt(TOP - d);
      expect(t).toBeGreaterThanOrEqual(last.t);
      expect(p).toBeGreaterThanOrEqual(last.p);
      last = { t, p };
    }
    expect(neptunePressureAt(0)).toBeCloseTo(8e6, -5);
  });

  it("is clear above the clouds, foggy in them, dark below them, glows deep down, and bluer the deeper you go", () => {
    expect(NEPTUNE_CLOUDS.above(TOP + 100)).toBe(0);
    expect(neptuneLight(TOP - 50).fog).toBeGreaterThan(0.95);
    expect(Math.exp(-NEPTUNE_CLOUDS.above(TOP - 150))).toBeLessThan(1e-6);
    expect(NEPTUNE_CLOUDS.where(TOP + 100)).toBe("above");
    expect(NEPTUNE_CLOUDS.where(TOP - 50)).toBe("in");
    expect(NEPTUNE_CLOUDS.where(TOP - 1000)).toBe("below");
    expect(neptuneGlowAt(TOP - 500)).toBe(0);
    expect(neptuneGlowAt(TOP - 3000)).toBeGreaterThan(1000);
    const tint = (d) => neptuneLight(TOP - d).tint;
    expect(tint(0)[2]).toBeGreaterThan(tint(0)[0]);
    expect(tint(300)[0] / tint(300)[2]).toBeLessThan(tint(0)[0] / tint(0)[2]);
  });
});

describe("places on Neptune", () => {
  it("names a spot after the pole it’s at or near, or else its region", () => {
    expect(neptunePlaceName(89.9999, 0)).toBe("North pole");
    expect(neptunePlaceName(-89.9999, 0)).toBe("South pole");
    expect(neptunePlaceName(0, 100)).toBe("Equatorial Region");
    expect(neptunePlaceName(-80, 100)).toBe("South Polar Region");
    expect(neptunePlaceName(40, 100)).toBe("Northern Mid-latitudes");
    expect(neptuneBand(centric(65)).name).toBe("North Polar Region");
    expect(centric(90)).toBeCloseTo(90, 6);
    expect(centric(45)).toBeCloseTo(44.0, 1);
  });

  it("says “over the …” for its regions and storms", () => {
    expect(overNeptune("Equatorial Region")).toBe("the Equatorial Region");
    expect(overNeptune("Southern Mid-latitudes")).toBe("the Southern Mid-latitudes");
    expect(overNeptune("Great Dark Spot")).toBe("the Great Dark Spot");
    expect(overNeptune("Wizard’s Eye")).toBe("the Wizard’s Eye");
    expect(overNeptune("Near Scooter")).toBe("near the Scooter");
    expect(overNeptune("Near North pole")).toBe("near the North pole");
    expect(overNeptune("6.50°N 4.50°W")).toBe("6.50°N 4.50°W");
  });

  it("has a note and a kind its map can describe for every site, in range", () => {
    for (const s of NEPTUNE_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.neptune.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
    expect(PLACES.neptune.describe(NEPTUNE_SITES.find((s) => s.id === "gds"))).toBe("Storm track · 1989");
    expect(PLACES.neptune.describe(NEPTUNE_SITES.find((s) => s.id === "nds"))).toBe("Storm track · 2018");
    expect(PLACES.neptune.describe(NEPTUNE_SITES.find((s) => s.id === "scooter"))).toBe("Cloud track · 1989");
  });
});

describe("the sky from Neptune's clouds", () => {
  it("has Neptune underfoot, a Sun a thirtieth as wide as from home, and Triton overhead, nearly as wide as the full Moon", () => {
    const triton = moonOffset("Triton", ms).pos;
    const c = WORLDS.neptune.centre(ms);
    const under = placeUnder("neptune", { x: c.x + triton.x, y: c.y + triton.y, z: c.z + triton.z }, ms);
    const sky = skyIn(under, ms);
    expect(sky.planets.find((p) => p.id === "Neptune").underfoot).toBe(true);
    // (From home it's about 32 minutes of arc across.)
    expect(sky.sun.angularRadius * 2 * R2D * 60).toBeCloseTo(32 / 29.9, 1);
    const m = moonsOf(sky, "Neptune").find((x) => x.id === "Triton");
    expect(m.alt).toBeGreaterThan(89);
    expect(m.angularRadius * 2 * R2D).toBeCloseTo(0.47, 1);
  });

  it("has the Sun rise in the east, and in 2026 never set near the south pole or rise near the north", () => {
    const opts = { days: 1.5, stepHours: 0.1 };
    const equator = { lat: 0, lon: 0 };
    const { rise, set } = riseSetOn("neptune", equator, towardsFrom("Sun"), ms, opts);
    const az = (t) => skyIn(equator, t).sun.az;
    expect(Math.sin(az(rise + 600000) / R2D)).toBeGreaterThan(0);
    expect(Math.sin(az(set - 600000) / R2D)).toBeLessThan(0);
    expect(riseSetOn("neptune", { lat: -75, lon: 0 }, towardsFrom("Sun"), ms, opts).always).toBe("up");
    expect(riseSetOn("neptune", { lat: 75, lon: 0 }, towardsFrom("Sun"), ms, opts).always).toBe("down");
    expect(riseSetOn("neptune", { lat: 60, lon: 0 }, towardsFrom("Sun"), ms, opts).always).toBeFalsy();
  });

  it("has Triton rise about every 14 and a half hours, going round backwards", () => {
    const opts = { days: 3.5, stepHours: 0.1 };
    const spot = { lat: 0, lon: 0 };
    const first = riseSetOn("neptune", spot, moonTowards("Triton"), ms, opts).rise;
    const next = riseSetOn("neptune", spot, moonTowards("Triton"), first + 3600000, opts).rise;
    expect((next - first) / 3600000).toBeCloseTo(14.5, 0);
  });
});
