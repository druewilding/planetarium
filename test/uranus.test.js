import { describe, expect, it } from "vitest";

import { A, AU_KM, computeSky } from "../src/astro.js";
import { URANUS_CORE_KM, URANUS_EQUATOR_KM, URANUS_POLAR_KM, URANUS_RADIUS_KM } from "../src/constants.js";
import { PLACES } from "../src/places.js";
import { moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import {
  centric,
  overUranus,
  URANUS_SITES,
  uranusBand,
  uranusDepthText,
  uranusHeightNote,
  uranusPlaceName,
} from "../src/uranus.js";
import {
  URANUS_CLOUDS,
  URANUS_DEPTH_KM,
  uranusGlowAt,
  uranusLight,
  uranusPressureAt,
  uranusTemperatureAt,
} from "../src/uranusair.js";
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
const TOP = URANUS_CLOUDS.top;
const ms = Date.parse("2026-12-08T12:00:00Z");
const down = URANUS_CLOUDS.belowTops;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

/** The sky `km` above the core at `spot` on Uranus, at `t`. */
const skyIn = (spot, t, km = TOP + 100) =>
  computeSky(t, HOME, {
    posAU: positionOn("uranus", spot.lat, spot.lon, t, km),
    eqjToWorld: surfaceFrame("uranus", spot.lat, spot.lon, t),
    air: 0,
    world: "uranus",
  });

describe("Uranus as a world", () => {
  it("is one you can go to, out among the planets, with air, clouds and moons, but no rings drawn", () => {
    expect(isWorld("uranus")).toBe(true);
    expect(isPlanetWorld("uranus")).toBe(true);
    expect(hasAir("uranus")).toBe(true);
    expect(WORLDS.uranus.planet).toBe("Uranus");
    expect(WORLDS.uranus.rings).toBeUndefined();
    expect(WORLDS.uranus.moons).toEqual(["Miranda", "Ariel", "Umbriel", "Titania", "Oberon"]);
    expect(GIANTS).toContain("uranus");
  });

  it("has its core 20,000 km below the clouds, whose top is its globe, squashed by 2%", () => {
    expect(globeRadiusKm("uranus")).toBe(URANUS_RADIUS_KM);
    expect(URANUS_DEPTH_KM).toBe(URANUS_RADIUS_KM - URANUS_CORE_KM);
    expect(TOP).toBeCloseTo(20362, 0);
    expect(equatorKm("uranus")).toBe(URANUS_EQUATOR_KM);
    const out = (lat) => {
      const p = positionOn("uranus", lat, 20, ms, TOP);
      const c = WORLDS.uranus.centre(ms);
      return Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * AU_KM;
    };
    expect(out(0)).toBeCloseTo(URANUS_EQUATOR_KM, 0);
    expect(out(90)).toBeCloseTo(URANUS_POLAR_KM, 0);
    expect(URANUS_EQUATOR_KM / URANUS_POLAR_KM).toBeCloseTo(1.023, 3);
  });

  it("turns backwards about the IAU's pole, once in 17 hours 14 minutes, lying on its side", () => {
    const spin = 0.71833 * 86400000;
    const a = WORLDS.uranus.axes(ms);
    const b = WORLDS.uranus.axes(ms + spin).x;
    expect(dot(a.x, b)).toBeCloseTo(1, 4);
    const iau = A.RotationAxis(A.Body.Uranus, new Date(ms)).north;
    expect(dot(a.z, iau)).toBeCloseTo(1, 9);
    // (An hour on, 0° E has turned clockwise, seen from over the north pole.)
    expect(dot(cross(a.x, WORLDS.uranus.axes(ms + 3600000).x), a.z)).toBeLessThan(0);
    // (Its pole lies nearly in the plane of its orbit: the IAU's north pole, on the north side,
    // 82° from the ecliptic's; the one it turns about anticlockwise, 98°.)
    const orbitPole = { x: 0, y: -0.397777, z: 0.917482 }; // (the ecliptic's, near enough)
    expect(Math.acos(dot(a.z, orbitPole)) * R2D).toBeCloseTo(82.2, 0);
  });

  it("carries you round with it in its air", () => {
    expect(carriedRound("uranus", TOP + 100)).toBe(true);
    expect(carriedRound("uranus", TOP + 400)).toBe(false);
  });

  it("steps down through the clouds to the core, a stop at a time, each with its note", () => {
    const { stops, arrive, highest } = WORLDS.uranus.heights;
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    expect(stops[0]).toBe(1);
    expect(stops).toContain(arrive);
    let km = arrive;
    const steps = [];
    while (km > 1) {
      km = nextHeight("uranus", km, false);
      steps.push(Math.round(down(km)));
    }
    expect(steps).toEqual([5, 60, 180, 350, 2000, 5000, 10000, 16000, TOP - 1]);
    for (const stop of stops) expect(uranusHeightNote(stop)).toBeTruthy();
    expect(uranusHeightNote(TOP + 100)).toMatch(/methane/);
    expect(uranusHeightNote(TOP - 60)).toMatch(/hydrogen sulphide/);
    expect(uranusHeightNote(TOP - 5000)).toMatch(/ices/);
    expect(uranusHeightNote(1)).toMatch(/core/);
    expect(uranusDepthText(TOP + 100)).toBe("100 km above the clouds");
    expect(uranusDepthText(TOP - 60)).toBe("60 km below the clouds");
    expect(uranusDepthText(1)).toBe("At the core");
    expect(nextHeight("uranus", highest, true)).toBe(highest);
  });
});

describe("Uranus's air", () => {
  it("is the coldest of the giants', its notes' numbers as its model has them", () => {
    expect(uranusPressureAt(TOP)).toBeCloseTo(1, 5);
    expect(uranusTemperatureAt(TOP) - 273.15).toBeCloseTo(-197, 0);
    const at = (d) => ({ c: uranusTemperatureAt(TOP - d) - 273.15, bar: uranusPressureAt(TOP - d) });
    expect(at(60).c).toBeCloseTo(-155, -1);
    expect(at(60).bar).toBeCloseTo(4.5, 0);
    expect(at(180).c).toBeCloseTo(-70, -1);
    expect(at(180).bar).toBeCloseTo(30, -1);
    expect(at(350).c).toBeCloseTo(35, -1);
    expect(at(350).bar).toBeCloseTo(135, -1);
    expect(at(2000).bar).toBeCloseTo(1.5e4, -3);
    expect(at(5000).bar).toBeCloseTo(1.5e5, -4);
    // (Thicker and hotter all the way down.)
    let last = { t: 0, p: 0 };
    for (let d = 0; d <= URANUS_DEPTH_KM; d += 500) {
      const t = uranusTemperatureAt(TOP - d);
      const p = uranusPressureAt(TOP - d);
      expect(t).toBeGreaterThanOrEqual(last.t);
      expect(p).toBeGreaterThanOrEqual(last.p);
      last = { t, p };
    }
    expect(uranusPressureAt(0)).toBeCloseTo(8e6, -5);
  });

  it("is clear above the clouds, foggy in them, dark below them, glows deep down, and bluer the deeper you go", () => {
    expect(URANUS_CLOUDS.above(TOP + 100)).toBe(0);
    expect(uranusLight(TOP - 60).fog).toBeGreaterThan(0.95);
    expect(Math.exp(-URANUS_CLOUDS.above(TOP - 200))).toBeLessThan(1e-8);
    expect(URANUS_CLOUDS.where(TOP + 100)).toBe("above");
    expect(URANUS_CLOUDS.where(TOP - 60)).toBe("in");
    expect(URANUS_CLOUDS.where(TOP - 1000)).toBe("below");
    expect(uranusGlowAt(TOP - 600)).toBe(0);
    expect(uranusGlowAt(TOP - 3000)).toBeGreaterThan(1000);
    const tint = (d) => uranusLight(TOP - d).tint;
    expect(tint(0)[2]).toBeGreaterThan(tint(0)[0]);
    expect(tint(400)[0] / tint(400)[2]).toBeLessThan(tint(0)[0] / tint(0)[2]);
  });
});

describe("places on Uranus", () => {
  it("names a spot after the pole, the cap or the jet stream it's at or near, or else its region", () => {
    expect(uranusPlaceName(89.9999, 0)).toBe("North pole");
    expect(uranusPlaceName(80, 40)).toBe("Polar cap");
    expect(uranusPlaceName(62, 40)).toBe("Polar cap");
    expect(uranusPlaceName(centric(60), 60)).toBe("Northern jet stream");
    expect(uranusPlaceName(centric(60), -100)).toBe("Northern jet stream");
    expect(uranusPlaceName(56, 0)).toBe("Northern Mid-latitudes");
    expect(uranusPlaceName(0, 100)).toBe("Equatorial Region");
    expect(uranusPlaceName(-70, 0)).toBe("South Polar Region");
    expect(uranusPlaceName(30, 0)).toBe("Northern Mid-latitudes");
    expect(uranusPlaceName(50, 0)).toBe("Northern Mid-latitudes");
    expect(uranusBand(centric(65)).name).toBe("North Polar Region");
    expect(centric(90)).toBeCloseTo(90, 6);
    expect(centric(45)).toBeCloseTo(43.7, 1);
  });

  it("says “over the …” for its regions and the cap, but not Berg", () => {
    expect(overUranus("Equatorial Region")).toBe("the Equatorial Region");
    expect(overUranus("Northern Mid-latitudes")).toBe("the Northern Mid-latitudes");
    expect(overUranus("Polar cap")).toBe("the Polar cap");
    expect(overUranus("Near North pole")).toBe("near the North pole");
    expect(overUranus("Dark Spot of 2006")).toBe("the Dark Spot of 2006");
    expect(overUranus("Berg")).toBe("Berg");
  });

  it("has a note and a kind its map can describe for every site, in range", () => {
    for (const s of URANUS_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.uranus.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
    expect(PLACES.uranus.describe(URANUS_SITES.find((s) => s.id === "cap"))).toBe("Haze");
    expect(PLACES.uranus.describe(URANUS_SITES.find((s) => s.id === "darkspot"))).toBe("Storm track · 2006");
    expect(PLACES.uranus.describe(URANUS_SITES.find((s) => s.id === "jet"))).toBe("Jet stream");
    expect(PLACES.uranus.describe(URANUS_SITES.find((s) => s.id === "berg"))).toBe("Cloud track · 2005");
  });
});

describe("the sky from Uranus's clouds", () => {
  it("has Uranus underfoot, a Sun a nineteenth as wide as from home, and Ariel overhead, three quarters as wide as the full Moon", () => {
    const ariel = moonOffset("Ariel", ms).pos;
    const c = WORLDS.uranus.centre(ms);
    const under = placeUnder("uranus", { x: c.x + ariel.x, y: c.y + ariel.y, z: c.z + ariel.z }, ms);
    const sky = skyIn(under, ms);
    expect(sky.planets.find((p) => p.id === "Uranus").underfoot).toBe(true);
    expect(sky.sun.angularRadius * 2 * R2D * 60).toBeCloseTo(1.64, 1);
    const m = moonsOf(sky, "Uranus").find((x) => x.id === "Ariel");
    expect(m.alt).toBeGreaterThan(89);
    expect(m.angularRadius * 2 * R2D).toBeCloseTo(0.4, 1);
  });

  it("has the Sun rise in the west, and in 2026 never set over the north or rise over the south", () => {
    const opts = { days: 1.5, stepHours: 0.1 };
    const equator = { lat: 0, lon: 0 };
    const { rise, set } = riseSetOn("uranus", equator, towardsFrom("Sun"), ms, opts);
    const az = (t) => skyIn(equator, t).sun.az;
    expect(Math.sin(az(rise + 600000) / R2D)).toBeLessThan(0);
    expect(Math.sin(az(set - 600000) / R2D)).toBeGreaterThan(0);
    expect(riseSetOn("uranus", { lat: 40, lon: 0 }, towardsFrom("Sun"), ms, opts).always).toBe("up");
    expect(riseSetOn("uranus", { lat: -40, lon: 0 }, towardsFrom("Sun"), ms, opts).always).toBe("down");
  });
});
