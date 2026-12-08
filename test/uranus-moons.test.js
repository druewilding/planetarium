import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { fromTheMoon, moonEventsBetween, moonOffset } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { URANUS_MOON_SITES, uranusMoonPlaceName } from "../src/uranusmoons.js";
import {
  hasAir,
  MOON_WORLDS,
  planetAbove,
  positionOn,
  surfaceDirection,
  surfaceFrame,
  theWorld,
  WORLDS,
} from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const AU_KM = 149597870.7;
const DAY = 86400000;
const ms = Date.parse("2026-12-08T12:00:00Z");
const EQUINOX = Date.parse("2050-01-15T00:00:00Z"); // (about when the Sun next crosses Uranus's equator)

/** The sky standing at `spot` on `world` at `at`. */
const skyOn = (world, spot, at) =>
  computeSky(at, HOME, {
    posAU: positionOn(world, spot.lat, spot.lon, at, 0.002),
    eqjToWorld: surfaceFrame(world, spot.lat, spot.lon, at),
    air: 0,
    world,
  });
const uranusIn = (sky) => sky.planets.find((p) => p.id === "Uranus");

// Each of Uranus's five big moons: Uranus's width overhead (degrees, across its equator), how
// long it takes to turn (hours), how brightly a full Uranus lights its night around 2050, and
// how long Uranus covers the Sun then (hours), as the cards say.
const MOONS = {
  miranda: { id: "Miranda", across: 22.7, dayHours: 33.92, shine: [6, 8.5], eclipse: 2 },
  ariel: { id: "Ariel", across: 15.5, dayHours: 60.49, shine: [2.8, 4], eclipse: 2.5 },
  umbriel: { id: "Umbriel", across: 11, dayHours: 99.46, shine: [1.4, 2], eclipse: 3 },
  titania: { id: "Titania", across: 6.7, dayHours: 208.94, shine: [0.5, 0.75], eclipse: 3.9 },
  oberon: { id: "Oberon", across: 5, dayHours: 323.12, shine: [0.28, 0.42], eclipse: 4.5 },
};

describe.each(Object.entries(MOONS))("standing on %s", (world, m) => {
  it("is a moon of Uranus, with no air", () => {
    expect(MOON_WORLDS).toContain(world);
    expect(planetAbove(world)).toBe("uranus");
    expect(hasAir(world)).toBe(false);
    expect(theWorld(world)).toBe(m.id);
  });

  it("has Uranus straight overhead at 0° N 0° E, and hidden from the far side", () => {
    const over = uranusIn(skyOn(world, { lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89);
    const across = 2 * Math.asin(25559 / (over.dist * AU_KM)) * R2D;
    expect(Math.abs(across / m.across - 1)).toBeLessThan(0.03);
    const far = uranusIn(skyOn(world, { lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("turns backwards, as Uranus does: its north pole is Uranus's, and its leading side at 90° E", () => {
    const pole = WORLDS[world].axes(ms).z;
    const uranus = WORLDS.uranus.axes(ms).z;
    expect(pole.x * uranus.x + pole.y * uranus.y + pole.z * uranus.z).toBeGreaterThan(0.99);
    const { vel } = moonOffset(m.id, ms);
    const ahead = surfaceDirection(world, 0, 90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.99);
  });

  it("has the Sun circle over the north in 2026, never setting there, and never rising in the south", () => {
    for (let k = 0; k < 24; k++) {
      const at = ms + (k / 24) * m.dayHours * 3600000;
      expect(skyOn(world, { lat: 45, lon: 90 }, at).sun.alt).toBeGreaterThan(0);
      expect(skyOn(world, { lat: -45, lon: 90 }, at).sun.alt).toBeLessThan(0);
    }
  });

  it("has the Sun rise once each time round on the equator", () => {
    const opts = { days: (m.dayHours / 24) * 1.1, stepHours: m.dayHours / 200 };
    const first = riseSetOn(world, { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn(world, { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000 / m.dayHours).toBeCloseTo(1, 2);
  });

  it("is lit by a Uranus about half lit in 2026, and by a full one around 2050, as its card says", () => {
    const shine = (from) => {
      let least = Infinity;
      let most = 0;
      for (let k = 0; k < 100; k++) {
        const at = from + (k / 100) * m.dayHours * 3600000;
        const p = planetFrom("uranus", positionOn(world, 0, 0, at), at);
        expect(from === ms ? Math.abs(p.phaseAngle - 90) : 0).toBeLessThan(20);
        const lux = planetshineLux("uranus", p);
        least = Math.min(least, lux);
        most = Math.max(most, lux);
      }
      return { least, most };
    };
    const full = shine(EQUINOX).most;
    expect(shine(ms).most).toBeLessThan(full * 0.45);
    expect(full).toBeGreaterThan(m.shine[0]);
    expect(full).toBeLessThan(m.shine[1]);
  });

  it("has Uranus cover the Sun around 2050, for as long as its card says", () => {
    const { eclipse } = moonEventsBetween(m.id, EQUINOX, EQUINOX + (m.dayHours / 24) * 1.2 * DAY, {
      seenFrom: fromTheMoon(m.id),
    });
    expect(eclipse.length).toBeGreaterThan(0);
    const hours = Math.max(...eclipse.map((e) => (e.end - e.start) / 3600000));
    expect(Math.abs(hours / m.eclipse - 1)).toBeLessThan(0.1);
  });

  it("has a map, a dot under Uranus, and its named places all in the south, as Voyager 2 saw them", () => {
    expect(PLACES[world].map).toBe(`textures/${world}.jpg`);
    const sites = URANUS_MOON_SITES[world];
    expect(sites.find((s) => s.id === "suburanus")).toMatchObject({ lat: 0, lon: 0 });
    expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length);
    for (const s of sites) {
      expect(s.note.length).toBeGreaterThan(40);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      if (s.kind !== "point") expect(s.lat).toBeLessThan(0);
    }
  });
});

describe("eclipses on Uranus's moons", () => {
  it("never come in 2026, with the Sun far to the north", () => {
    const { eclipse } = moonEventsBetween("Miranda", ms, ms + 30 * DAY, { seenFrom: fromTheMoon("Miranda") });
    expect(eclipse).toEqual([]);
  });

  it("start on Miranda in 2047, a year before Ariel's", () => {
    const seen = (id, from, until) =>
      moonEventsBetween(id, Date.parse(from), Date.parse(until), { seenFrom: fromTheMoon(id) }).eclipse.length;
    expect(seen("Miranda", "2047-03-01T00:00:00Z", "2047-03-08T00:00:00Z")).toBeGreaterThan(0);
    expect(seen("Ariel", "2048-05-01T00:00:00Z", "2048-05-15T00:00:00Z")).toBe(0);
  });
});

describe("places on Uranus's moons", () => {
  it("are named from the IAU's gazetteer, in east longitudes", () => {
    expect(uranusMoonPlaceName("miranda")(-29.1, 73.7)).toBe("Arden Corona");
    expect(uranusMoonPlaceName("miranda")(-44, -7.4)).toBe("Alonso");
    expect(uranusMoonPlaceName("ariel")(-68.7, -80.3)).toBe("Yangoor");
    expect(uranusMoonPlaceName("umbriel")(-7.9, -86.4)).toBe("Wunda");
    expect(uranusMoonPlaceName("titania")(-15.8, -72.9)).toBe("Gertrude");
    expect(uranusMoonPlaceName("oberon")(-46.1, 44.4)).toBe("Hamlet");
  });

  it("say Uranus is as wide from each as the card does, and give the next equinox as around 2050", () => {
    for (const [world, m] of Object.entries(MOONS)) {
      const note = URANUS_MOON_SITES[world].find((s) => s.id === "suburanus").note;
      // (The card's "Across the sky": its width over the full Moon's, 0.52°, rounded.)
      const times = Math.round(m.across / 0.52);
      expect(note).toMatch(new RegExp(`(nearly )?(${times}|ten) times`));
      for (const s of URANUS_MOON_SITES[world]) expect(s.note).not.toMatch(/2049/);
    }
  });

  it("put Wunda on the side Umbriel trails with, and Arden on the side Miranda leads with", () => {
    const at = (world, id) => URANUS_MOON_SITES[world].find((s) => s.id === id);
    expect(at("umbriel", "wunda").lon).toBeCloseTo(-90, -1);
    expect(Math.abs(at("miranda", "arden").lon - 90)).toBeLessThan(45);
  });
});
