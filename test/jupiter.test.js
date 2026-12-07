import { describe, expect, it } from "vitest";

import { A, AU_KM, computeSky } from "../src/astro.js";
import { JUPITER_CORE_KM, JUPITER_EQUATOR_KM, JUPITER_POLAR_KM, JUPITER_RADIUS_KM } from "../src/constants.js";
import {
  centric,
  JUPITER_SITES,
  jupiterBand,
  jupiterDepthText,
  jupiterHeightNote,
  jupiterPlaceName,
  overJupiter,
} from "../src/jupiter.js";
import {
  airAbove,
  belowTops,
  glowAt,
  glowColour,
  inJupiterClouds,
  JUPITER_CLOUDS,
  JUPITER_DEPTH_KM,
  jupiterLight,
  pressureAt,
  temperatureAt,
} from "../src/jupiterair.js";
import { PLACES } from "../src/places.js";
import { moonOffset, moonsOf, sunLeftByMoons } from "../src/satellites.js";
import {
  carriedRound,
  equatorKm,
  globeRadiusKm,
  hasAir,
  isPlanetWorld,
  isWorld,
  jupiterSpin,
  latLonOf,
  nextHeight,
  placeUnder,
  positionOn,
  surfaceDirection,
  surfaceFrame,
  surfaceLift,
  WORLDS,
  worldTurn,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const TOP = JUPITER_CLOUDS.top;
const ms = Date.parse("2026-12-07T12:00:00Z");

/** The sky `km` above the core at `spot` on Jupiter, at `t`. */
const skyIn = (spot, t, km = TOP + 1) =>
  computeSky(t, HOME, {
    posAU: positionOn("jupiter", spot.lat, spot.lon, t, km),
    eqjToWorld: surfaceFrame("jupiter", spot.lat, spot.lon, t),
    air: 0,
    world: "jupiter",
  });

describe("Jupiter as a world", () => {
  it("is one you can go to, out among the planets, with air and clouds", () => {
    expect(isWorld("jupiter")).toBe(true);
    expect(isPlanetWorld("jupiter")).toBe(true);
    expect(hasAir("jupiter")).toBe(true);
    expect(WORLDS.jupiter.planet).toBe("Jupiter");
    expect(WORLDS.jupiter.moons).toEqual(expect.arrayContaining(["Io", "Europa", "Ganymede", "Callisto"]));
  });

  it("has its core 60,000 km below the clouds, whose top is its globe", () => {
    expect(globeRadiusKm("jupiter")).toBe(JUPITER_RADIUS_KM);
    expect(JUPITER_DEPTH_KM).toBe(JUPITER_RADIUS_KM - JUPITER_CORE_KM);
    expect(TOP).toBeCloseTo(59911, 0);
    expect(equatorKm("jupiter")).toBe(JUPITER_EQUATOR_KM);
  });

  it("is squashed: the clouds' top is 71,492 km out at the equator and 66,854 km at the poles", () => {
    const out = (lat) => {
      const p = positionOn("jupiter", lat, 20, ms, TOP);
      const c = WORLDS.jupiter.centre(ms);
      return Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * AU_KM;
    };
    expect(out(0)).toBeCloseTo(JUPITER_EQUATOR_KM, 0);
    expect(out(90)).toBeCloseTo(JUPITER_POLAR_KM, 0);
    // (And the mean, in between.)
    expect(out(35.3)).toBeGreaterThan(JUPITER_POLAR_KM);
    expect(out(35.3)).toBeLessThan(JUPITER_EQUATOR_KM);
    expect(surfaceLift("jupiter", surfaceDirection("jupiter", 0, 0, ms), ms)).toBeCloseTo(1581, 0);
    expect(surfaceLift("mars", surfaceDirection("mars", 0, 0, ms), ms)).toBe(0);
  });

  it("carries you round with it in its air, a fixed spot keeping its place below you", () => {
    expect(carriedRound("jupiter", TOP + 60)).toBe(true);
    expect(carriedRound("jupiter", 10)).toBe(true);
    expect(carriedRound("jupiter", TOP + 200)).toBe(false);
    expect(carriedRound("venus", WORLDS.venus.clouds.top + 20)).toBe(true);
    expect(carriedRound("mars", 1)).toBe(false);
    // (An hour on, a direction fixed to it turned by its turn points through the same place.)
    const hour = 3600000;
    for (const world of ["jupiter", "venus"]) {
      const turn = worldTurn(world, ms, ms + hour);
      for (const [lat, lon] of [
        [0, 0],
        [-20.1, 38.2],
        [60, -120],
      ]) {
        const d = surfaceDirection(world, lat, lon, ms);
        const v = { x: d.x, y: d.y, z: d.z };
        const e = turn.elements;
        const now = {
          x: e[0] * v.x + e[4] * v.y + e[8] * v.z,
          y: e[1] * v.x + e[5] * v.y + e[9] * v.z,
          z: e[2] * v.x + e[6] * v.y + e[10] * v.z,
        };
        const place = latLonOf(world, now, ms + hour);
        expect(place.lat).toBeCloseTo(lat, 6);
        expect(place.lon).toBeCloseTo(lon, 6);
      }
    }
  });

  it("turns its map with the Great Red Spot: at System II's rate, less the spot's drift", () => {
    const day = 86400000;
    const rate = jupiterSpin(ms + day) - jupiterSpin(ms);
    expect(rate).toBeCloseTo(870.27 - 15.4 / 365.25, 6);
    // (As System III, the IAU's, when Hubble took the map.)
    const then = Date.UTC(2025, 11, 11, 16);
    expect(jupiterSpin(then)).toBeCloseTo(A.RotationAxis(A.Body.Jupiter, new Date(then)).spin, 6);
    // Its pole is the IAU's.
    const pole = WORLDS.jupiter.axes(ms).z;
    const iau = A.RotationAxis(A.Body.Jupiter, new Date(ms)).north;
    expect(pole.x * iau.x + pole.y * iau.y + pole.z * iau.z).toBeCloseTo(1, 9);
  });

  it("steps down through the clouds to the core, a stop at a time, each with its note", () => {
    const { stops, arrive, highest } = WORLDS.jupiter.heights;
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    expect(stops[0]).toBe(1);
    expect(stops).toContain(arrive);
    let km = arrive;
    const down = [];
    while (km > 1) {
      km = nextHeight("jupiter", km, false);
      down.push(Math.round(belowTops(km)));
    }
    expect(down).toEqual([5, 40, 80, 150, 1000, 3000, 10000, 20000, 40000, TOP - 1]);
    for (const stop of stops) expect(jupiterHeightNote(stop)).toBeTruthy();
    expect(jupiterHeightNote(TOP - 150)).toMatch(/Galileo probe/);
    expect(jupiterHeightNote(1)).toMatch(/core/);
    // (The one in the top deck of cloud is in it: foggy, and said so on screen.)
    const deck = TOP - 5;
    expect(jupiterHeightNote(deck)).toMatch(/top deck/);
    expect(inJupiterClouds(deck)).toBe("in");
    expect(jupiterLight(deck).fog).toBeGreaterThan(0.5);
    expect(jupiterDepthText(deck)).toBe("5.0 km below the clouds");
    expect(jupiterDepthText(TOP + 60)).toBe("60 km above the clouds");
    expect(jupiterDepthText(1)).toBe("At the core");
    expect(nextHeight("jupiter", 1, false)).toBe(1);
    expect(nextHeight("jupiter", highest, true)).toBe(highest);
  });
});

describe("Jupiter's air", () => {
  it("is as the Galileo probe found it: −110 °C at the top, 150 °C and over 20 bar 150 km down", () => {
    expect(temperatureAt(TOP) - 273.15).toBeCloseTo(-108, 0);
    expect(pressureAt(TOP)).toBeCloseTo(1, 5);
    expect(temperatureAt(TOP - 150) - 273.15).toBeCloseTo(152, 0);
    expect(pressureAt(TOP - 150)).toBeGreaterThan(20);
    expect(pressureAt(TOP - 150)).toBeLessThan(30);
    // Thinner above, thicker and hotter all the way down.
    expect(pressureAt(TOP + 60)).toBeLessThan(0.1);
    let last = { t: 0, p: 0 };
    for (let d = 0; d <= JUPITER_DEPTH_KM; d += 500) {
      const t = temperatureAt(TOP - d);
      const p = pressureAt(TOP - d);
      expect(t).toBeGreaterThanOrEqual(last.t);
      expect(p).toBeGreaterThanOrEqual(last.p);
      last = { t, p };
    }
    expect(temperatureAt(0)).toBe(20000);
    // A million and a half times the pressure at home where the hydrogen turns metallic, 40 million at the core.
    expect(pressureAt(TOP - 10000)).toBeCloseTo(1.5e6, -4);
    expect(pressureAt(0)).toBeCloseTo(4e7, -5);
  });

  it("is clear above the clouds, foggy in them, and lets no sunlight through below them", () => {
    expect(airAbove(TOP + 60)).toBe(0);
    expect(jupiterLight(TOP + 60).fog).toBe(0);
    expect(jupiterLight(TOP - 40).fog).toBeGreaterThan(0.95);
    expect(Math.exp(-airAbove(TOP))).toBeGreaterThan(0.3); // (the Sun, dimmed, at the very top)
    expect(Math.exp(-airAbove(TOP - 150))).toBeLessThan(1e-8);
    expect(inJupiterClouds(TOP + 60)).toBe("above");
    expect(inJupiterClouds(TOP - 40)).toBe("in");
    expect(inJupiterClouds(TOP - 150)).toBe("below");
    // (The overcast fades out with depth.)
    expect(jupiterLight(TOP - 150).share).toBeLessThan(jupiterLight(TOP - 40).share);
    expect(jupiterLight(TOP - 2000).share).toBe(0);
  });

  it("glows red-hot a thousand km down, and white-hot further down", () => {
    expect(glowAt(TOP - 100)).toBe(0);
    expect(glowAt(TOP - 1000)).toBeGreaterThan(1000);
    expect(glowAt(10)).toBeGreaterThan(glowAt(TOP - 1000));
    const red = glowColour(1500);
    expect(red[0]).toBeGreaterThan(red[1]);
    expect(red[1]).toBeGreaterThan(red[2]);
    const blue = glowColour(20000);
    expect(blue[2]).toBeGreaterThan(blue[0]);
    const white = glowColour(6500);
    expect(Math.max(...white) / Math.min(...white)).toBeLessThan(1.3);
  });
});

describe("places on Jupiter", () => {
  it("names a spot after a storm or landing it's at or near, or else its band", () => {
    expect(jupiterPlaceName(-20.1, 38.2)).toBe("Great Red Spot");
    expect(jupiterPlaceName(-21, 50)).toBe("Near Great Red Spot");
    expect(jupiterPlaceName(6.5, -4.5)).toBe("Galileo probe");
    expect(jupiterPlaceName(0, 100)).toBe("Equatorial Zone");
    expect(jupiterPlaceName(centric(12), 0)).toBe("North Equatorial Belt");
    expect(jupiterPlaceName(centric(-13), -120)).toBe("South Equatorial Belt");
    expect(jupiterPlaceName(-70, 0)).toBe("South Polar Region");
    expect(jupiterPlaceName(89.9999, 0)).toBe("North pole");
    expect(jupiterBand(centric(23)).name).toBe("North Temperate Belt");
  });

  it("turns planetographic latitudes into planetocentric ones, nearer the equator", () => {
    expect(centric(0)).toBe(0);
    expect(centric(90)).toBeCloseTo(90, 6);
    expect(centric(22.7)).toBeCloseTo(20.1, 1); // (the Great Red Spot)
  });

  it("says “over the …” for its bands and big storms", () => {
    expect(overJupiter("Equatorial Zone")).toBe("the Equatorial Zone");
    expect(overJupiter("Great Red Spot")).toBe("the Great Red Spot");
    expect(overJupiter("Near Great Red Spot")).toBe("near the Great Red Spot");
    expect(overJupiter("Oval BA")).toBe("Oval BA");
    expect(overJupiter("North North Temperate Belts")).toBe("the North North Temperate Belts");
  });

  it("has a note and a kind its map can describe for every site, in range", () => {
    for (const s of JUPITER_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.jupiter.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
    expect(PLACES.jupiter.describe(JUPITER_SITES.find((s) => s.id === "galileo"))).toBe("Probe · 1995");
    expect(PLACES.jupiter.describe(JUPITER_SITES.find((s) => s.id === "grs"))).toBe("Storm");
  });
});

describe("Jupiter's moons, from Jupiter", () => {
  it("has Io wider than the full Moon from home, overhead, and Callisto a quarter as wide", () => {
    // (Over the place Io's straight above.)
    const io = moonOffset("Io", ms).pos;
    const c = WORLDS.jupiter.centre(ms);
    const under = placeUnder("jupiter", { x: c.x + io.x, y: c.y + io.y, z: c.z + io.z }, ms);
    const sky = skyIn(under, ms);
    const m = moonsOf(sky, "Jupiter").find((x) => x.id === "Io");
    expect(m.alt).toBeGreaterThan(89);
    expect(m.angularRadius * 2 * R2D).toBeGreaterThan(0.55);
    expect(m.angularRadius * 2 * R2D).toBeLessThan(0.65);
    const callisto = moonsOf(sky, "Jupiter").find((x) => x.id === "Callisto");
    expect(callisto.angularRadius * 2 * R2D).toBeCloseTo(0.15, 1);
  });

  it("puts out the Sun where Io's shadow falls on the clouds", () => {
    // Io's shadow crosses Jupiter from about 07:50 to 10:00 UTC on 8 December 2026 (seen
    // from the Earth, 41 minutes later: 08:29 to 10:43).
    const t = Date.parse("2026-12-08T08:55:00Z");
    const c = WORLDS.jupiter.centre(t);
    const e = A.HelioVector(A.Body.Earth, new Date(t));
    const sun = { x: -(e.x + c.x), y: -(e.y + c.y), z: -(e.z + c.z) };
    const away = (() => {
      const l = Math.hypot(sun.x, sun.y, sun.z);
      return { x: -sun.x / l, y: -sun.y / l, z: -sun.z / l };
    })();
    // Down the shadow from Io till it meets the clouds.
    const io = moonOffset("Io", t).pos;
    let p = io;
    for (let k = 0; k < 400000; k += 100) {
      p = { x: io.x + (away.x * k) / AU_KM, y: io.y + (away.y * k) / AU_KM, z: io.z + (away.z * k) / AU_KM };
      if (Math.hypot(p.x, p.y, p.z) * AU_KM < JUPITER_RADIUS_KM) break;
    }
    const spot = placeUnder("jupiter", { x: c.x + p.x, y: c.y + p.y, z: c.z + p.z }, t);
    expect(sunLeftByMoons(skyIn(spot, t), "Jupiter")).toBe(0);
    // A few thousand km away, the Sun's out.
    expect(sunLeftByMoons(skyIn({ lat: spot.lat + 5, lon: spot.lon }, t), "Jupiter")).toBe(1);
  });
});
