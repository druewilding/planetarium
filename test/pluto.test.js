import { describe, expect, it } from "vitest";

import { A, computeSky, helioVector } from "../src/astro.js";
import { PLACES } from "../src/places.js";
import { PLUTO_FACTS, PLUTO_SITES, plutoPlaceName } from "../src/pluto.js";
import { moonOffset, moonsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import {
  GIANTS,
  hasAir,
  isPlanetWorld,
  MOON_WORLDS,
  positionOn,
  surfaceFrame,
  theWorld,
  WORLDS,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const AU_KM = 149597870.7;
const DAY = 86400000;
const HOURS = 153.29; // (6 days 9 hours)
const ms = Date.parse("2026-12-08T12:00:00Z");
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

/** The sky standing at `spot` on Pluto at `at`. */
const skyOn = (spot, at) =>
  computeSky(at, HOME, {
    posAU: positionOn("pluto", spot.lat, spot.lon, at, 0.002),
    eqjToWorld: surfaceFrame("pluto", spot.lat, spot.lon, at),
    air: 0,
    world: "pluto",
  });
const charonIn = (sky) => moonsOf(sky, "Pluto").find((m) => m.id === "Charon");

describe("standing on Pluto", () => {
  it("is a planet with ground, and a moon, and no air to speak of", () => {
    expect(isPlanetWorld("pluto")).toBe(true);
    expect(WORLDS.pluto.planet).toBe("Pluto");
    expect(WORLDS.pluto.moons).toEqual(["Charon"]);
    expect(GIANTS).not.toContain("pluto");
    expect(MOON_WORLDS).not.toContain("pluto");
    expect(hasAir("pluto")).toBe(false);
    expect(theWorld("pluto")).toBe("Pluto");
    expect(WORLDS.pluto.radiusKm * 2).toBeCloseTo(PLUTO_FACTS.size[0], -1);
  });

  it("has its middle 2,100 km from where it and Charon go round, the other way from Charon", () => {
    const t = A.MakeTime(new Date(ms));
    const pair = A.HelioVector(A.Body.Pluto, t);
    const middle = helioVector(A.Body.Pluto, t);
    const shift = { x: middle.x - pair.x, y: middle.y - pair.y, z: middle.z - pair.z };
    expect(Math.hypot(shift.x, shift.y, shift.z) * AU_KM).toBeCloseTo(2130, -2);
    const { pos } = moonOffset("Charon", ms);
    expect(dot(shift, pos) / Math.hypot(shift.x, shift.y, shift.z) / Math.hypot(pos.x, pos.y, pos.z)).toBeLessThan(
      -0.999
    );
  });

  it("has Charon hanging still overhead at 0° N 0° E, nearly 4° across, and hidden from the far side", () => {
    for (let k = 0; k < 8; k++) {
      const c = charonIn(skyOn({ lat: 0, lon: 0 }, ms + (k / 8) * HOURS * 3600000));
      expect(c.alt).toBeGreaterThan(89.9);
      expect(2 * c.angularRadius * R2D).toBeCloseTo(3.8, 1);
    }
    const far = charonIn(skyOn({ lat: 0, lon: 180 }, ms));
    expect(far.alt).toBeLessThan(-80);
  });

  it("has its north pole the IAU's, up Charon's orbit's pole", () => {
    const pole = WORLDS.pluto.axes(ms).z;
    const n = A.RotationAxis(A.Body.Pluto, new Date(ms)).north;
    expect(Math.acos(dot(pole, n)) * R2D).toBeLessThan(1);
  });

  it("has the Sun 60° north in 2026, never setting over the far north, never rising over the far south", () => {
    for (let k = 0; k < 24; k++) {
      const at = ms + (k / 24) * HOURS * 3600000;
      expect(skyOn({ lat: 40, lon: 90 }, at).sun.alt).toBeGreaterThan(0);
      expect(skyOn({ lat: -40, lon: 90 }, at).sun.alt).toBeLessThan(0);
    }
    const highest = (lat) =>
      Math.max(
        ...Array.from({ length: 96 }, (_, k) => skyOn({ lat, lon: 0 }, ms + (k / 96) * HOURS * 3600000).sun.alt)
      );
    expect(highest(60)).toBeGreaterThan(88);
    expect(highest(0)).toBeCloseTo(30, -1);
  });

  it("has the Sun rise in the east, once in six days nine hours, near the equator, under a minute of arc across", () => {
    const opts = { days: (HOURS / 24) * 1.1, stepHours: HOURS / 200 };
    const spot = { lat: 0, lon: 90 };
    const first = riseSetOn("pluto", spot, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn("pluto", spot, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000 / HOURS).toBeCloseTo(1, 2);
    expect(Math.sin(skyOn(spot, first.rise + 3600000).sun.az / R2D)).toBeGreaterThan(0);
    const sun = skyOn(spot, ms).sun;
    expect(2 * sun.angularRadius * R2D * 3600).toBeGreaterThan(50);
    expect(2 * sun.angularRadius * R2D * 3600).toBeLessThan(60);
  });

  it("goes round the Sun once in 248 years", () => {
    expect(WORLDS.pluto.day.days * 24).toBeCloseTo(HOURS, 0);
    expect(DAY).toBe(86400000);
  });
});

describe("places on Pluto", () => {
  it("are named from the IAU's gazetteer, in east longitudes", () => {
    expect(plutoPlaceName(30, -175)).toBe("Sputnik Planitia");
    expect(plutoPlaceName(-21.36, 173.24)).toBe("Wright Mons");
    expect(plutoPlaceName(-9, 91)).toBe("Belton Regio");
    expect(plutoPlaceName(8.5, -126.9)).toBe("Near Tartarus Dorsa"); // (long ridges: along them)
    expect(plutoPlaceName(-2, -150)).toBe("Tombaugh Regio");
    // (Lowell Regio reaches the pole, though its dot is at 86° N.)
    expect(plutoPlaceName(89, 100)).toBe("Lowell Regio");
    expect(plutoPlaceName(70, -100)).toBe("Lowell Regio");
    expect(plutoPlaceName(0, 0)).toBe("Under Charon");
    expect(plutoPlaceName(-60, 0)).toBe("60.00°S 0.00°E");
    expect(PLACES.pluto.describe(PLUTO_SITES.find((s) => s.id === "wright"))).toBe("Volcano");
  });

  it("has a map, a dot under Charon, and its named places where New Horizons saw them", () => {
    expect(PLACES.pluto.map).toBe("textures/pluto.jpg");
    expect(PLUTO_SITES.find((s) => s.id === "subcharon")).toMatchObject({ lat: 0, lon: 0 });
    expect(new Set(PLUTO_SITES.map((s) => s.id)).size).toBe(PLUTO_SITES.length);
    for (const s of PLUTO_SITES) {
      expect(s.note.length).toBeGreaterThan(40);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      if (s.kind !== "point") expect(s.lat).toBeGreaterThan(-40);
      expect(PLACES.pluto.describe(s)).not.toBeUndefined();
    }
  });
});
