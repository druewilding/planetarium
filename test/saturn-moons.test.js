import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { DIONE_SITES, dionePlaceName } from "../src/dione.js";
import { ENCELADUS_SITES, enceladusPlaceName } from "../src/enceladus.js";
import { IAPETUS_SITES, iapetusPlaceName } from "../src/iapetus.js";
import { MIMAS_SITES, mimasPlaceName } from "../src/mimas.js";
import { PLACES } from "../src/places.js";
import { planetFrom, planetshineLux } from "../src/planetshine.js";
import { RHEA_SITES, rheaPlaceName } from "../src/rhea.js";
import { ringProfile } from "../src/rings.js";
import { fromTheMoon, moonEventsBetween, moonOffset, moonsOf, setRingsOf } from "../src/satellites.js";
import { riseSetOn, towardsFrom } from "../src/sites.js";
import { TETHYS_SITES, tethysPlaceName } from "../src/tethys.js";
import { TITAN_SITES, titanPlaceName } from "../src/titan.js";
import { hasAir, planetAbove, positionOn, surfaceDirection, surfaceFrame, theWorld } from "../src/worlds.js";

const HOME = { lat: 55.68, lon: 12.56, name: "Copenhagen", tz: "Europe/Copenhagen" };
const R2D = 180 / Math.PI;
const DAY = 86400000;
const ms = Date.parse("2026-12-08T12:00:00Z");

/** The sky standing at `spot` on `world` at `at`. */
const skyOn = (world, spot, at) =>
  computeSky(at, HOME, {
    posAU: positionOn(world, spot.lat, spot.lon, at, 0.002),
    eqjToWorld: surfaceFrame(world, spot.lat, spot.lon, at),
    air: 0,
    world,
  });
const saturnIn = (sky) => sky.planets.find((p) => p.id === "Saturn");

// Each of Saturn's seven big moons: Saturn's width overhead (degrees, across its equator), a day there
// (hours, sunrise to sunrise), and how brightly a full Saturn lights its night (lux).
const MOONS = {
  mimas: { id: "Mimas", across: 38, dayHours: 22.6, shine: [55, 80] },
  enceladus: { id: "Enceladus", across: 29, dayHours: 32.9, shine: [35, 50] },
  tethys: { id: "Tethys", across: 23, dayHours: 45.3, shine: [22, 34] },
  dione: { id: "Dione", across: 18, dayHours: 65.7, shine: [13, 21] },
  rhea: { id: "Rhea", across: 13, dayHours: 108.5, shine: [7, 11] },
  titan: { id: "Titan", across: 5.6, dayHours: 383.3, shine: [1, 2] },
  iapetus: { id: "Iapetus", across: 1.94, dayHours: 1918, shine: [0.15, 0.3] },
};

describe.each(Object.entries(MOONS))("standing on %s", (world, m) => {
  it("is a moon of Saturn", () => {
    expect(planetAbove(world)).toBe("saturn");
    expect(hasAir(world)).toBe(world === "titan");
    expect(theWorld(world)).toBe(m.id);
  });

  it("has Saturn straight overhead at 0° N 0° E, and hidden from the far side", () => {
    const over = saturnIn(skyOn(world, { lat: 0, lon: 0 }, ms));
    expect(over.alt).toBeGreaterThan(89);
    // (Its disc's radius is its mean one: across its equator it's 3½% wider.)
    const across = over.angularRadius * 2 * R2D * (60268 / 58232);
    expect(Math.abs(across / m.across - 1)).toBeLessThan(0.03);
    const far = saturnIn(skyOn(world, { lat: 0, lon: 180 }, ms));
    expect(far.alt + far.angularRadius * R2D).toBeLessThan(0);
  });

  it("has its leading side at 90° W", () => {
    const { vel } = moonOffset(m.id, ms);
    const ahead = surfaceDirection(world, 0, -90, ms);
    const v = Math.hypot(vel.x, vel.y, vel.z);
    expect((ahead.x * vel.x + ahead.y * vel.y + ahead.z * vel.z) / v).toBeGreaterThan(0.99);
  });

  it("has the Sun rise once a day there", () => {
    const opts = { days: (m.dayHours / 24) * 1.1, stepHours: m.dayHours / 200 };
    const first = riseSetOn(world, { lat: 0, lon: 90 }, towardsFrom("Sun"), ms, opts);
    const next = riseSetOn(world, { lat: 0, lon: 90 }, towardsFrom("Sun"), first.rise + 60000, opts);
    expect((next.rise - first.rise) / 3600000 / m.dayHours).toBeCloseTo(1, 2);
  });

  it("is lit at night by a full Saturn as its card says", () => {
    let full = 0;
    for (let k = 0; k < 100; k++) {
      const at = ms + (k / 100) * m.dayHours * 3600000;
      full = Math.max(full, planetshineLux("saturn", planetFrom("saturn", positionOn(world, 0, 0, at), at)));
    }
    expect(full).toBeGreaterThan(m.shine[0]);
    expect(full).toBeLessThan(m.shine[1]);
  });

  it("has a map, and a dot under Saturn", () => {
    expect(PLACES[world].map).toBe(`textures/${world}.jpg`);
    expect(PLACES[world].sites.find((s) => s.id === "subsaturn")).toMatchObject({ lat: 0, lon: 0 });
  });
});

describe("eclipses on Saturn's moons", () => {
  /** The longest time the Sun is behind Saturn (hours), over a few times round from `from`. */
  const longest = (id, from, days) => {
    const { eclipse } = moonEventsBetween(id, from, from + days * DAY, { seenFrom: fromTheMoon(id) });
    return eclipse.length ? Math.max(...eclipse.map((e) => (e.end - e.start) / 3600000)) : 0;
  };

  it("come round the equinoxes, longer further out, as the cards say", () => {
    const at = Date.parse("2025-05-01T00:00:00Z"); // (Saturn's equinox)
    const hours = { Mimas: 2.25, Enceladus: 2.6, Tethys: 2.9, Dione: 3.2, Rhea: 3.8, Titan: 5.7 };
    for (const [id, h] of Object.entries(hours)) expect(longest(id, at, 17)).toBeCloseTo(h, 0);
  });

  it("stop as the seasons turn: Rhea's by 2027, Mimas's by 2030", () => {
    expect(longest("Rhea", Date.parse("2027-06-01T00:00:00Z"), 10)).toBe(0);
    expect(longest("Mimas", Date.parse("2030-06-01T00:00:00Z"), 3)).toBe(0);
    expect(longest("Mimas", Date.parse("2037-06-01T00:00:00Z"), 3)).toBeGreaterThan(1.5);
  });

  it("put the Sun behind Saturn at noon under it", () => {
    const { eclipse } = moonEventsBetween(
      "Dione",
      Date.parse("2025-05-01T00:00:00Z"),
      Date.parse("2025-05-05T00:00:00Z"),
      {
        seenFrom: fromTheMoon("Dione"),
      }
    );
    const e = eclipse[0];
    const sky = skyOn("dione", { lat: 0, lon: 0 }, (e.start + e.end) / 2);
    expect(sky.sun.visibleFraction).toBe(0);
    expect(sky.sun.alt).toBeGreaterThan(60);
  });

  it("reach Iapetus only a few times round, every 14 or 15 years, for up to ten hours", () => {
    const { eclipse } = moonEventsBetween(
      "Iapetus",
      Date.parse("2019-01-01T00:00:00Z"),
      Date.parse("2040-01-01T00:00:00Z"),
      {
        seenFrom: fromTheMoon("Iapetus"),
      }
    );
    const years = [...new Set(eclipse.map((e) => new Date(e.start).getUTCFullYear()))];
    expect(years).toEqual([2022, 2036]);
    const hours = Math.max(...eclipse.map((e) => (e.end - e.start) / 3600000));
    expect(hours).toBeGreaterThan(9);
    expect(hours).toBeLessThan(11);
  }, 30_000);
});

describe("the rings' shadow on Saturn's moons", () => {
  setRingsOf("Saturn", ringProfile(JSON.parse(readFileSync("data/saturn-rings.json", "utf8"))));
  const ringEvents = (id, from, until) =>
    moonEventsBetween(id, Date.parse(from), Date.parse(until), { seenFrom: fromTheMoon(id) }).rings;
  const hours = (e) => (e.end - e.start) / 3600000;

  it("reaches Mimas again and again near Saturn's equinox, for up to two hours", () => {
    const events = ringEvents("Mimas", "2025-10-01T00:00:00Z", "2025-10-11T00:00:00Z");
    expect(events.length).toBeGreaterThan(10);
    expect(Math.max(...events.map(hours))).toBeGreaterThan(1);
    expect(Math.max(...events.map(hours))).toBeLessThan(2.2);
    // (Beside Saturn's shadow, never in it: seen from Tethys, Mimas is dimmed by the rings.)
    const e = events[0];
    const at = (e.start + e.end) / 2;
    const mimas = moonsOf(skyOn("tethys", { lat: 0, lon: 0 }, at), "Saturn").find((m) => m.id === "Mimas");
    expect(mimas.ringLight).toBeLessThan(0.5);
    expect(mimas.light / mimas.ringLight).toBeGreaterThan(0.5);
  });

  it("reaches Titan only twice, in April 2025", () => {
    const events = ringEvents("Titan", "2025-01-01T00:00:00Z", "2026-01-01T00:00:00Z");
    expect(events.map((e) => new Date(e.start).toISOString().slice(0, 7))).toEqual(["2025-04", "2025-04"]);
    expect(Math.max(...events.map(hours))).toBeLessThan(3.5);
  }, 30_000);

  it("never reaches Enceladus or Dione, whose orbits lie flat in the rings' plane", () => {
    for (const id of ["Enceladus", "Dione"])
      expect(ringEvents(id, "2025-03-01T00:00:00Z", "2025-07-01T00:00:00Z")).toEqual([]);
  }, 30_000);

  it("is gone by midsummer", () => {
    expect(ringEvents("Mimas", "2030-06-01T00:00:00Z", "2030-06-11T00:00:00Z")).toEqual([]);
  });
});

describe("places on Saturn's moons", () => {
  it("are named from the IAU's gazetteer, in east longitudes", () => {
    expect(mimasPlaceName(-1.4, -111.8)).toBe("Herschel");
    expect(enceladusPlaceName(-86.9, 129.5)).toBe("Baghdad Sulcus");
    expect(tethysPlaceName(32.8, -128.9)).toBe("Odysseus");
    expect(dionePlaceName(-57, -145)).toBe("Evander");
    expect(rheaPlaceName(-14.1, -112.1)).toBe("Inktomi");
    expect(titanPlaceName(-10.57, 167.67)).toBe("Huygens");
    expect(titanPlaceName(68, 50)).toBe("Kraken Mare");
    expect(iapetusPlaceName(-28, -92)).toBe("Cassini Regio");
  });

  it("have notes, and ids that don't repeat", () => {
    for (const sites of [
      MIMAS_SITES,
      ENCELADUS_SITES,
      TETHYS_SITES,
      DIONE_SITES,
      RHEA_SITES,
      TITAN_SITES,
      IAPETUS_SITES,
    ]) {
      expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length);
      for (const s of sites) {
        expect(s.note.length).toBeGreaterThan(40);
        expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
      }
    }
  });

  it("put the dark side of Iapetus on the side it leads with", () => {
    const dark = IAPETUS_SITES.find((s) => s.id === "cassini");
    expect(dark.lon).toBeCloseTo(-90, -1);
  });
});
