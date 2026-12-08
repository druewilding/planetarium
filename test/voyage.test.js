import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { A, AU_KM } from "../src/astro.js";
import { craftAt, orbitsFrom, pathOrbit } from "../src/spacecraft.js";
import {
  changeOverRadii,
  enlargedOnArrival,
  glide,
  GLIDE_SECONDS,
  glideEndKm,
  GLOBE_WITHIN,
  leavingRate,
} from "../src/voyage.js";
import { placeUnder, positionOn, WORLDS } from "../src/worlds.js";

const MS = Date.parse("2026-11-28T20:00:00Z");
const trip = {
  from: { world: "earth", lat: 59.91, lon: 10.75 },
  to: { world: "moon", lat: 0, lon: 0 },
  km: 20000,
  toKm: 5000,
};
const unitFrom = (c, p) => {
  const v = { x: p.x - c.x, y: p.y - c.y, z: p.z - c.z };
  const r = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / r, y: v.y / r, z: v.z / r };
};
const dotOf = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const km = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * AU_KM;

describe("glide", () => {
  it("starts high over where you left, and ends high over where you're going", () => {
    const start = glide(trip, 0, MS);
    expect(start.world).toBe("earth");
    expect(start.km).toBeCloseTo(20000, 3);
    expect(km(start.pos, positionOn("earth", 59.91, 10.75, MS, 20000))).toBeLessThan(0.01);
    const end = glide(trip, 1, MS);
    expect(end.world).toBe("moon");
    expect(end.km).toBeCloseTo(5000, 3);
    expect(km(end.pos, positionOn("moon", 0, 0, MS, 5000))).toBeLessThan(0.01);
  });

  it("changes over to the other world soon after halfway, without a jump", () => {
    let t = 0.5;
    while (glide(trip, t, MS).world === "earth") t += 1e-4;
    expect(t).toBeLessThan(0.55);
    const before = glide(trip, t - 1e-4, MS);
    const after = glide(trip, t, MS);
    expect(before.world).toBe("earth");
    expect(after.world).toBe("moon");
    expect(km(before.pos, after.pos)).toBeLessThan(1000);
  });

  it("never goes through the Earth or the Moon, even leaving from the far side", () => {
    // Under the Moon, and the opposite way round: leaving away from it.
    const away = { ...trip, from: { world: "earth", lat: -20, lon: -170 } };
    for (const t of [trip, away]) {
      for (let i = 0; i <= 100; i++) {
        const p = glide(t, i / 100, MS);
        expect(km(p.pos, WORLDS.earth.centre(MS))).toBeGreaterThan(6371);
        expect(km(p.pos, WORLDS.moon.centre(MS))).toBeGreaterThan(1737.4);
      }
    }
  });

  it("comes straight in, and turns round the world only close to it, to land on its far side", () => {
    const earth = WORLDS.earth.centre(MS);
    // Home to either side of the Earth, whichever faces away.
    const farSide = { world: "earth", lat: 0, lon: 0 };
    const trips = [
      { from: trip.to, to: farSide, km: 5000, toKm: 20000 },
      { from: trip.to, to: { world: "earth", lat: -20, lon: -170 }, km: 5000, toKm: 20000 },
    ];
    for (const t of trips) {
      const mid = glide(t, 0.5, MS).pos;
      const line = unitFrom(earth, mid);
      for (let i = 50; i <= 100; i++) {
        const p = glide(t, i / 100, MS);
        const r = km(p.pos, earth);
        const off = Math.acos(Math.min(1, dotOf(unitFrom(earth, p.pos), line))) * (180 / Math.PI);
        if (r > 3 * (6371 + 20000) * 1.01) expect(off, `at ${Math.round(r)} km`).toBeLessThan(0.01);
      }
      expect(km(glide(t, 1, MS).pos, positionOn("earth", t.to.lat, t.to.lon, MS, 20000))).toBeLessThan(0.01);
    }
  });

  it("comes straight in from Mercury too, turning only near the Earth", () => {
    const home = {
      from: { world: "mercury", lat: 0, lon: 0 },
      to: { world: "earth", lat: -60, lon: 100 },
      km: 5000,
      toKm: 20000,
    };
    const earth = WORLDS.earth.centre(MS);
    const line = unitFrom(earth, glide(home, 0.5, MS).pos);
    for (let i = 50; i <= 100; i++) {
      const p = glide(home, i / 100, MS);
      const r = km(p.pos, earth);
      const off = Math.acos(Math.min(1, dotOf(unitFrom(earth, p.pos), line))) * (180 / Math.PI);
      if (r > 3 * (6371 + 20000) * 1.01) expect(off).toBeLessThan(0.01);
      expect(r).toBeGreaterThan(6371);
    }
  });

  it("can start already going, as fast as the climb up to it ended, and still ends where it should", () => {
    const climbRate = 0.5; // powers of ten a second
    const going = { ...trip, lead: (climbRate * GLIDE_SECONDS) / leavingRate(trip, MS) };
    const dt = 1e-4;
    const rate = Math.log10(glide(going, dt / GLIDE_SECONDS, MS).km / glide(going, 0, MS).km) / dt;
    expect(rate).toBeCloseTo(climbRate, 2);
    expect(km(glide(going, 0.5, MS).pos, glide(trip, 0.5, MS).pos)).toBeLessThan(1);
    expect(km(glide(going, 1, MS).pos, positionOn("moon", 0, 0, MS, 5000))).toBeLessThan(0.01);
    // (Without it, it starts from a standstill.)
    expect(glide(trip, dt / GLIDE_SECONDS, MS).km - 20000).toBeLessThan(0.01);
  });

  it("never heads away from the Moon first, setting off from high over the Earth on its side", () => {
    const moon = WORLDS.moon.centre(MS);
    // Under the Moon, and off to one side of it.
    const under = placeUnder("earth", moon, MS);
    for (const spot of [under, { lat: under.lat - 40, lon: under.lon + 30 }]) {
      for (const high of [150000, 250000]) {
        const t = { ...trip, from: { world: "earth", lat: spot.lat, lon: spot.lon }, km: high };
        let last = Infinity;
        for (let i = 0; i <= 200; i++) {
          const r = km(glide(t, i / 200, MS).pos, moon);
          expect(r, `${high} km, at ${i / 200}`).toBeLessThan(last + 1);
          last = r;
        }
        expect(km(glide(t, 1, MS).pos, positionOn("moon", 0, 0, MS, 5000))).toBeLessThan(0.01);
        // (And it changes over to the Moon nearer it than where it set off.)
        const change = changeOverRadii(t, MS) * 1737.4;
        expect(change).toBeLessThan(km(glide(t, 0, MS).pos, moon));
        expect(change).toBeGreaterThan(5000 + 1737.4);
      }
    }
  });

  it("works the other way round, home from the Moon", () => {
    const home = { from: trip.to, to: trip.from, km: 5000, toKm: 20000 };
    expect(glide(home, 0, MS).world).toBe("moon");
    const end = glide(home, 1, MS);
    expect(end.world).toBe("earth");
    expect(end.km).toBeCloseTo(20000, 3);
  });
});

describe("glide between the planets", () => {
  // Mercury beyond the Sun, as seen from the Earth: the straight way passes right by it.
  const BEYOND = Date.parse("2027-01-01T12:00:00Z");
  const there = {
    from: { world: "earth", lat: 55.68, lon: 12.57 },
    to: { world: "mercury", lat: 0, lon: 0 },
    km: 20000,
    toKm: 5000,
  };

  it("swings round the Sun, never nearer it than 0.2 AU", () => {
    const e = A.HelioVector(A.Body.Earth, new Date(BEYOND));
    const sun = { x: -e.x, y: -e.y, z: -e.z };
    for (const t of [there, { from: there.to, to: there.from, km: 5000, toKm: 20000 }]) {
      let nearest = Infinity;
      for (let i = 0; i <= 400; i++) nearest = Math.min(nearest, km(glide(t, i / 400, BEYOND).pos, sun) / AU_KM);
      expect(nearest).toBeGreaterThan(0.2);
    }
  });

  it("changes over to the other planet only once its globe would show, and it's a light in the sky till then", () => {
    for (const [t, dest, radius] of [
      [there, "mercury", 2439.7],
      [{ from: there.to, to: there.from, km: 5000, toKm: 20000 }, "earth", 6371],
    ]) {
      let changed = null;
      for (let i = 0; i <= 1000; i++) {
        const p = glide(t, i / 1000, BEYOND);
        if (p.world === dest && changed === null) changed = i / 1000;
        if (changed !== null) expect(p.world).toBe(dest);
        const c = WORLDS[p.world].centre(BEYOND);
        expect(p.km).toBeCloseTo(km(p.pos, c) - WORLDS[p.world].radiusKm, 0);
      }
      expect(changed).toBeGreaterThan(0.55);
      expect(km(glide(t, changed, BEYOND).pos, WORLDS[dest].centre(BEYOND))).toBeLessThan(20 * radius);
    }
  });

  it("still ends high over where you're going", () => {
    const end = glide(there, 1, BEYOND);
    expect(end.world).toBe("mercury");
    expect(km(end.pos, positionOn("mercury", 0, 0, BEYOND, 5000))).toBeLessThan(0.01);
  });

  it("leaves the trip to the Moon as it was, with the Sun far off: halfway, halfway between them", () => {
    const c = WORLDS.moon.centre(MS);
    expect(km(glide(trip, 0.5, MS).pos, { x: c.x / 2, y: c.y / 2, z: c.z / 2 })).toBeLessThan(1);
  });
});

describe("glide between a planet and its moons", () => {
  const ms = Date.parse("2026-12-07T20:00:00Z");
  /** From `km` over the middle of Phobos's side facing Mars to `toKm` over the place on Mars below it, or back. */
  const between = (from, to) => {
    const start = positionOn(from, 0, 0, ms, WORLDS[from].heights.leave);
    const under = placeUnder(to, start, ms);
    return {
      from: { world: from, lat: 0, lon: 0 },
      to: { world: to, lat: under.lat, lon: under.lon },
      km: WORLDS[from].heights.leave,
      toKm: WORLDS[to].heights.glideEnd,
    };
  };
  const fromMars = (pos) => km(pos, WORLDS.mars.centre(ms));

  it("comes straight down to Mars from Phobos, never diving below where it ends and bouncing back up", () => {
    const t = between("phobos", "mars");
    let last = Infinity;
    for (let s = 0; s <= 1.0001; s += 0.01) {
      const r = fromMars(glide(t, s, ms).pos);
      expect(r).toBeLessThan(last + 1);
      expect(r).toBeGreaterThan(WORLDS.mars.radiusKm + t.toKm - 1);
      last = r;
    }
    expect(glide(t, 1, ms).world).toBe("mars");
  });

  it("goes round Mars between Phobos and Deimos, never through it, wherever they are", () => {
    const from = Date.parse("2026-01-01T00:00:00Z");
    for (let t = from; t < from + 30 * 3600000; t += 15 * 60000) {
      const trip = {
        from: { world: "phobos", lat: 0, lon: 180 },
        to: { world: "deimos", lat: 0, lon: 0 },
        km: WORLDS.phobos.heights.rise, // (from up above it: from anywhere over it, the same)
        toKm: WORLDS.deimos.heights.glideEnd,
      };
      // (Finely: crossing Mars takes only a sliver of the glide.)
      for (let s = 0; s <= 1.0001; s += 0.004) {
        const r = km(glide(trip, s, t).pos, WORLDS.mars.centre(t));
        expect(r, `${new Date(t).toISOString()} at ${s.toFixed(2)}`).toBeGreaterThan(WORLDS.mars.radiusKm);
      }
    }
  });

  it("goes straight out to Phobos from Mars", () => {
    const t = between("mars", "phobos");
    let last = 0;
    for (let s = 0; s <= 1.0001; s += 0.01) {
      const r = fromMars(glide(t, s, ms).pos);
      expect(r).toBeGreaterThan(last - 1);
      last = r;
    }
    expect(glide(t, 1, ms).world).toBe("phobos");
    expect(glide(t, 1, ms).km).toBeCloseTo(WORLDS.phobos.heights.glideEnd, 0);
  });
});

describe("enlargedOnArrival", () => {
  it("is as big as far-off bodies are drawn where the glide starts, and its true size where it ends", () => {
    expect(enlargedOnArrival(1e6, 3.4, 4)).toBeCloseTo(3.4, 6);
    expect(enlargedOnArrival(4, 3.4, 4)).toBe(1);
    expect(enlargedOnArrival(60, 3.4, 4, 60)).toBeCloseTo(3.4, 6); // (from the Moon to the Earth)
    expect(enlargedOnArrival(500, 1, 4)).toBe(1); // (bodies drawn at their true size)
  });

  it("always grows as you come in, whatever the zoom: between the planets, at least half as fast as it truly does", () => {
    for (const scale of [1.1, 1.5, 2.3, 3.4, 4]) {
      let last = 0;
      for (let radii = 1e5; radii >= 3; radii *= 0.99) {
        const shown = Math.asin(1 / radii) * enlargedOnArrival(radii, scale, 3);
        if (last) expect(Math.log(shown / last) / -Math.log(0.99), `${scale}× at ${radii}`).toBeGreaterThan(0.49);
        last = shown;
      }
    }
  });

  it("always grows on the short way from the Moon to the Earth too, if more slowly", () => {
    // (From 56 Earth radii, the Moon at its nearest, to 20,000 km up.)
    const start = 56;
    const end = (6371 + 20000) / 6371;
    for (const scale of [1.5, 3.4, 4]) {
      let last = 0;
      for (let radii = start; radii >= end; radii *= 0.99) {
        const shown = Math.asin(1 / radii) * enlargedOnArrival(radii, scale, end, start);
        if (last) expect(shown, `${scale}× at ${radii}`).toBeGreaterThan(last);
        last = shown;
      }
    }
  });
});

describe("changeOverRadii", () => {
  it("is GLOBE_WITHIN between the planets", () => {
    const toMercury = { from: { world: "earth", lat: 0, lon: 0 }, to: { world: "mercury", lat: 0, lon: 0 } };
    expect(changeOverRadii(toMercury, MS)).toBe(GLOBE_WITHIN);
  });

  it("is where the glide changes over, between the Earth and the Moon", () => {
    const change = changeOverRadii(trip, MS);
    let t = 0;
    while (glide(trip, t, MS).world === "earth") t += 1e-4;
    const moonCentre = WORLDS.moon.centre(MS);
    expect(km(glide(trip, t, MS).pos, moonCentre) / 1737.4).toBeCloseTo(change, 0);
  });
});

describe("straight to a spacecraft", () => {
  const jwst = pathOrbit(JSON.parse(readFileSync(new URL("../data/jwst.json", import.meta.url), "utf8")));
  const webb = craftAt(jwst, MS).pos;
  const iss = orbitsFrom(`ISS (ZARYA)
1 25544U 98067A   26332.04031741  .00004674  00000+0  90938-4 0  9999
2 25544  51.6312 209.2135 0007395  72.8625 287.3173 15.49639368597158
`).iss;
  const toCraft = (from, pos) => ({ from, to: { world: "earth", lat: 0, lon: 0, pos }, km: 150 });
  const EARTH = { x: 0, y: 0, z: 0 };

  it("flies from the Moon straight out to the Webb telescope, not by way of the Earth", () => {
    const t = toCraft({ world: "moon", lat: 0, lon: 0 }, webb);
    const end = glide(t, 1, MS);
    expect(end.world).toBe("earth");
    expect(km(end.pos, webb)).toBeLessThan(0.01);
    // (The Moon is 380,000 km from the Earth, Webb 1.5 million: the old way went within 190,000.)
    let nearest = Infinity;
    for (let i = 0; i <= 200; i++) nearest = Math.min(nearest, km(glide(t, i / 200, MS).pos, EARTH));
    expect(nearest).toBeGreaterThan(300000);
  });

  it("flies from Mercury to it, changing over to the Earth only at the end", () => {
    const t = toCraft({ world: "mercury", lat: 0, lon: 0 }, webb);
    expect(glide(t, 0.9, MS).world).toBe("mercury");
    const end = glide(t, 1, MS);
    expect(end.world).toBe("earth");
    expect(km(end.pos, webb)).toBeLessThan(0.01);
    expect(changeOverRadii(t, MS) * WORLDS.earth.radiusKm).toBeGreaterThan(km(webb, EARTH));
  });

  it("goes to where the ISS was as it set off, round the Earth and never through it", () => {
    for (const set of [MS, MS + 45 * 60000]) {
      const t = toCraft({ world: "moon", lat: 0, lon: 0 }, craftAt(iss, set).pos);
      // (However fast time runs on the way: the end stays put.)
      for (const ms of [set, set + 3 * 3600000]) {
        expect(km(glide(t, 1, ms).pos, craftAt(iss, set).pos)).toBeLessThan(0.01);
        for (let i = 0; i <= 200; i++) expect(km(glide(t, i / 200, ms).pos, EARTH)).toBeGreaterThan(6600);
      }
    }
  });
});

describe("from a moon to its own planet", () => {
  const ms = Date.parse("2026-12-08T17:15:00Z");
  /** The glide from high over the middle of the moon's side facing its planet, down to its planet. */
  const tripFrom = (moon) => {
    const planet = WORLDS[moon].orbits.toLowerCase();
    const km = WORLDS[moon].heights.leave;
    const start = positionOn(moon, 0, 0, ms, km);
    const under = placeUnder(planet, start, ms);
    const toKm = glideEndKm(
      moon,
      planet,
      Math.hypot(...["x", "y", "z"].map((k) => start[k] - WORLDS[planet].centre(ms)[k])) * AU_KM
    );
    return { from: { world: moon, lat: 0, lon: 0 }, to: { world: planet, lat: under.lat, lon: under.lon }, km, toKm };
  };

  it("heads straight in, never back through the moon you left (Miranda, Mimas, Enceladus, Tethys)", () => {
    for (const moon of ["miranda", "mimas", "enceladus", "tethys", "ariel", "titan"]) {
      const trip = tripFrom(moon);
      const planet = trip.to.world;
      let last = Infinity;
      for (let t = 0; t <= 1; t += 0.01) {
        const { pos } = glide(trip, t, ms);
        // (Never nearer the moon than where you set off, and always nearer the planet.)
        expect(km(pos, WORLDS[moon].centre(ms))).toBeGreaterThan(WORLDS[moon].radiusKm + trip.km * 0.99);
        const out = km(pos, WORLDS[planet].centre(ms));
        expect(out).toBeLessThanOrEqual(last + 1);
        last = out;
      }
    }
  });

  it("ends a third as high as each world's glideEnd, from Phobos too, and from anywhere else", () => {
    expect(glideEndKm("phobos", "mars", 9378)).toBeCloseTo(WORLDS.mars.heights.glideEnd / 3, 6);
    expect(glideEndKm("earth", "moon", 384400)).toBeCloseTo(1000, 6);
    // (Over a world you hover above, a third as high over where you stop.)
    const { glideEnd, arrive } = WORLDS.uranus.heights;
    expect(glideEndKm("earth", "uranus", 3e9)).toBeCloseTo(arrive + (glideEnd - arrive) / 3, 6);
    // (From Miranda, that's nearer Uranus than Miranda is: as from anywhere else. From a moon
    // nearer in than that, it would end 70% of the way out to you.)
    expect(glideEndKm("miranda", "uranus", 129848)).toBeCloseTo(arrive + (glideEnd - arrive) / 3, 6);
    expect(glideEndKm("miranda", "uranus", 60000)).toBeCloseTo(0.7 * 60000 - WORLDS.uranus.radiusKm, 6);
  });
});
