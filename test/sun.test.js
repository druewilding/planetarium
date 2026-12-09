import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { A, AU_KM, computeSky } from "../src/astro.js";
import { SUN_RADIUS_KM } from "../src/constants.js";
import { PLACES } from "../src/places.js";
import {
  overSun,
  PARKER_KM,
  SUN_STOPS,
  sunBand,
  sunHeightNote,
  sunHeightText,
  sunPlaceName,
  sunSiteAt,
} from "../src/sun.js";
import {
  enlargesAnything,
  isPlanetWorld,
  isWorld,
  latLonOf,
  nextHeight,
  positionOn,
  surfaceFrame,
  theWorld,
  WORLDS,
} from "../src/worlds.js";

const T = Date.parse("2026-12-09T09:00:00Z");

describe("the Sun as a world", () => {
  it("is one you can go to, out among the planets", () => {
    expect(isWorld("sun")).toBe(true);
    expect(isPlanetWorld("sun")).toBe(true);
    expect(theWorld("sun")).toBe("the Sun");
    expect(WORLDS.sun.radiusKm).toBe(SUN_RADIUS_KM);
    expect(WORLDS.sun.airless).toBe(true);
    // (Enlarge has nothing to do over it: the switch is hidden, and nothing's enlarged.)
    expect(enlargesAnything("sun")).toBe(false);
  });

  it("has its middle where the Earth's going round it is from", () => {
    const c = WORLDS.sun.centre(T);
    const e = A.HelioVector(A.Body.Earth, A.MakeTime(new Date(T)));
    expect(c.x).toBeCloseTo(-e.x, 12);
    expect(c.y).toBeCloseTo(-e.y, 12);
    expect(c.z).toBeCloseTo(-e.z, 12);
  });

  it("turns as the IAU has it: its north pole at RA 286.13°, dec 63.87°, tipped 7.25° to the planets' plane", () => {
    const { z } = WORLDS.sun.axes(T);
    const ra = (Math.atan2(z.y, z.x) * 180) / Math.PI + 360;
    const dec = (Math.asin(z.z) * 180) / Math.PI;
    expect(ra).toBeCloseTo(286.13, 1);
    expect(dec).toBeCloseTo(63.87, 1);
    // (The ecliptic's north pole: RA 270°, dec 66.56°.)
    const e = 23.439 * (Math.PI / 180);
    const pole = { x: 0, y: -Math.sin(e), z: Math.cos(e) };
    const tilt = (Math.acos(pole.x * z.x + pole.y * z.y + pole.z * z.z) * 180) / Math.PI;
    expect(tilt).toBeCloseTo(7.25, 1);
    // (Once round in 25.4 days, as at the sunspots' latitudes: a place on it comes back.)
    const dir = (ms) => positionOn("sun", 10, 40, ms, 0);
    const a = dir(T);
    const b = dir(T + 25.38 * 86400000);
    const c = WORLDS.sun.centre(T);
    const c2 = WORLDS.sun.centre(T + 25.38 * 86400000);
    const u = (p, o) => {
      const v = { x: p.x - o.x, y: p.y - o.y, z: p.z - o.z };
      const l = Math.hypot(v.x, v.y, v.z);
      return { x: v.x / l, y: v.y / l, z: v.z / l };
    };
    const [p, q] = [u(a, c), u(b, c2)];
    expect(p.x * q.x + p.y * q.y + p.z * q.z).toBeGreaterThan(0.999);
  });

  it("has no ground: you're always up over it, from just above its surface to 120 AU out", () => {
    const h = WORLDS.sun.heights;
    expect(h.lowest).toBe(400);
    expect(h.arrive).toBe(PARKER_KM);
    expect(h.highest / AU_KM).toBeCloseTo(120, 0);
    expect(h.lowest).toBeLessThan(h.arrive);
    expect(h.arrive).toBeLessThan(h.glideEnd);
    expect(h.glideEnd).toBeLessThan(h.highest);
    // (A flight there comes in over its north pole.)
    expect(h.over).toEqual({ lat: 90, lon: 0 });
  });

  it("steps through its stops with the height buttons, never below the lowest or past the highest", () => {
    const lowest = WORLDS.sun.heights.lowest;
    let km = PARKER_KM;
    const down = [];
    for (let i = 0; i < 8; i++) down.push((km = nextHeight("sun", km, false, lowest)));
    expect(down).toEqual([700000, 100000, 20000, 2000, 400, 400, 400, 400]);
    km = PARKER_KM;
    const up = [];
    for (let i = 0; i < 6; i++) up.push((km = nextHeight("sun", km, true, lowest)));
    expect(up).toEqual([58e6, AU_KM, 5.2 * AU_KM, 30 * AU_KM, 120 * AU_KM, 120 * AU_KM]);
  });

  it("says what's at each stop", () => {
    expect(SUN_STOPS).toEqual([...SUN_STOPS].sort((a, b) => a - b));
    for (const km of SUN_STOPS) expect(sunHeightNote(km).length).toBeGreaterThan(40);
    expect(sunHeightNote(400)).toMatch(/photosphere/);
    expect(sunHeightNote(PARKER_KM)).toMatch(/Parker Solar Probe/);
    expect(sunHeightNote(AU_KM)).toMatch(/as the Earth is/);
    expect(sunHeightNote(120 * AU_KM)).toMatch(/Voyager 1/);
    // (Between two, the nearer, evenly in scale.)
    expect(sunHeightNote(3e6)).toBe(sunHeightNote(PARKER_KM));
  });

  it("puts how high you are in words", () => {
    expect(sunHeightText(400)).toBe("400 km up");
    expect(sunHeightText(700000)).toBe("700,000 km up");
    expect(sunHeightText(PARKER_KM)).toBe("6.1 million km up");
    expect(sunHeightText(58e6)).toBe("58 million km up");
    expect(sunHeightText(AU_KM)).toBe("1.0 AU up");
    expect(sunHeightText(120 * AU_KM)).toBe("120 AU up");
  });
});

describe("sun.js", () => {
  it("loads on its own: it needs nothing that needs worlds.js, which needs it", () => {
    const src = readFileSync(new URL("../src/sun.js", import.meta.url), "utf8");
    const from = [...src.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]);
    expect(from).toEqual(["./constants.js"]);
  });
});

describe("places on the Sun", () => {
  it("names its poles, within a degree, and its belts", () => {
    expect(sunPlaceName(89.99, 0)).toBe("North pole");
    expect(sunPlaceName(-89.5, 120)).toBe("South pole");
    expect(sunPlaceName(70, 0)).toBe("North polar region");
    expect(sunPlaceName(45, 0)).toBe("Northern mid-latitudes");
    expect(sunPlaceName(16, 0)).toBe("Northern sunspot belt");
    expect(sunPlaceName(0, 0)).toBe("Equator");
    expect(sunPlaceName(-16, 0)).toBe("Southern sunspot belt");
    expect(sunBand(-75).name).toBe("South polar region");
    expect(sunSiteAt(89.5, 0).site.note).toMatch(/anticlockwise/);
    expect(sunSiteAt(88)).toBe(null);
    expect(overSun("North pole")).toBe("the North pole");
    expect(overSun("Equator")).toBe("the Equator");
  });

  it("has a map, with no night side, and the Earth overhead marked", () => {
    expect(PLACES.sun.map).toBe("textures/sun.svg");
    expect(PLACES.sun.allDay).toBe(true);
    const e = PLACES.sun.overhead[0].at(T);
    // (The Earth is never more than 7.25° from the Sun's equator.)
    expect(Math.abs(e.lat)).toBeLessThan(7.3);
    // (Straight out from there is the Earth.)
    const p = positionOn("sun", e.lat, e.lon, T, 0);
    const c = WORLDS.sun.centre(T);
    const out = { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z };
    const l = Math.hypot(out.x, out.y, out.z);
    const back = latLonOf("sun", { x: -c.x, y: -c.y, z: -c.z }, T);
    expect(back.lat).toBeCloseTo(e.lat, 6);
    expect((-c.x * out.x - c.y * out.y - c.z * out.z) / (l * Math.hypot(c.x, c.y, c.z))).toBeCloseTo(1, 9);
  });
});

describe("the sky from over the Sun", () => {
  it("has the Sun underfoot, and the planets as far from you as they are from it", () => {
    const km = AU_KM;
    const spot = { lat: 89.99, lon: 0 };
    const sky = computeSky(
      T,
      { lat: 55.68, lon: 12.56 },
      {
        posAU: positionOn("sun", spot.lat, spot.lon, T, km),
        eqjToWorld: surfaceFrame("sun", spot.lat, spot.lon, T),
        air: 0,
        world: "sun",
      }
    );
    expect(sky.sun.underfoot).toBe(true);
    expect(sky.sun.dist).toBeCloseTo((km + SUN_RADIUS_KM) / AU_KM, 2);
    // (Straight down.)
    expect(sky.sun.alt).toBeCloseTo(-90, 0);
    // (1 AU up over the pole: the Earth, 1 AU out along the planets' plane, is about √2 AU away.)
    expect(sky.earth.dist).toBeGreaterThan(1.3);
    expect(sky.earth.dist).toBeLessThan(1.5);
    expect(sky.planets.every((p) => !p.underfoot)).toBe(true);
  });
});
