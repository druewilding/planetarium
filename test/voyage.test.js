import { describe, expect, it } from "vitest";

import { A, AU_KM } from "../src/astro.js";
import { glide } from "../src/voyage.js";
import { positionOn, WORLDS } from "../src/worlds.js";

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

  it("changes over to the other world halfway, without a jump", () => {
    const before = glide(trip, 0.5 - 1e-6, MS);
    const after = glide(trip, 0.5 + 1e-6, MS);
    expect(before.world).toBe("earth");
    expect(after.world).toBe("moon");
    expect(km(before.pos, after.pos)).toBeLessThan(10);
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
