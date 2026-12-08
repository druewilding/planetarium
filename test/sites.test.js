import { describe, expect, it } from "vitest";

import { A, R2D } from "../src/astro.js";
import { distanceOn, formatLatLon, pathOn, placeNameFrom, riseSetOn, siteAt, towardsFrom } from "../src/sites.js";
import { MS, PERIHELION } from "./fixtures/mercury.js";

const R = 1000; // a small world, 1,000 km in radius
const SITES = [
  { id: "lander", name: "Lander", kind: "landing", lat: 10, lon: 10 },
  { id: "crater", name: "Big crater", kind: "crater", lat: 0, lon: 0, km: 100 },
  { id: "basin", name: "Old Basin", kind: "basin", lat: -30, lon: 40, km: 800 },
  { id: "plain", name: "Flat Plains", kind: "plain", lat: 50, lon: -60, km: 1200 },
  { id: "cliff", name: "Long Cliff", kind: "scarp", lat: -50, lon: -40, km: 400 },
  { id: "pole", name: "North pole", kind: "point", lat: 90, lon: 0 },
];

describe("distanceOn", () => {
  it("measures round the world: a quarter of the way round is a quarter of its circumference", () => {
    expect(distanceOn(R, { lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo((Math.PI / 2) * R, 6);
    expect(distanceOn(R, { lat: 90, lon: 0 }, { lat: -90, lon: 0 })).toBeCloseTo(Math.PI * R, 6);
  });
});

describe("siteAt and placeNameFrom", () => {
  it("names a spot after a landing or point it's right at, a crater it's in, or one nearby", () => {
    expect(placeNameFrom(SITES, R, 10, 10)).toBe("Lander");
    expect(placeNameFrom(SITES, R, 89.99, 0)).toBe("North pole");
    expect(placeNameFrom(SITES, R, 1, 1)).toBe("Big crater");
    expect(placeNameFrom(SITES, R, 0, 5)).toBe("Near Big crater");
  });

  it("in a crater high on a mountain, names the crater, the smaller, whichever's listed first", () => {
    const sites = [
      { id: "mountain", name: "Big Mountains", kind: "mountain", lat: 0, lon: 0, km: 800 },
      { id: "crater", name: "Small crater", kind: "crater", lat: 1, lon: 2, km: 50 },
    ];
    expect(placeNameFrom(sites, R, 1, 2)).toBe("Small crater");
    expect(placeNameFrom([...sites].reverse(), R, 1, 2)).toBe("Small crater");
    expect(placeNameFrom(sites, R, -2, -2)).toBe("Big Mountains");
  });

  it("says you're near a cliff anywhere along it, roughly", () => {
    expect(siteAt(SITES, R, -50, -30)).toEqual({ site: SITES[4], near: true });
    expect(placeNameFrom(SITES, R, -50, -30)).toBe("Near Long Cliff");
  });

  it("puts you in a basin or on a plain, the smallest that holds you", () => {
    expect(placeNameFrom(SITES, R, -30, 45)).toBe("In the Old Basin");
    expect(placeNameFrom(SITES, R, 50, -55)).toBe("Flat Plains");
  });

  it("in a big crater beside the middle of a chain of craters, names the crater, the smaller", () => {
    const sites = [
      { id: "chain", name: "Long Catena", kind: "catena", lat: 0, lon: 0, km: 600 },
      { id: "big", name: "Wide crater", kind: "crater", lat: 0, lon: 2, km: 100 },
    ];
    // (30 km from the chain's middle, inside its reach of 40 km, and inside the crater.)
    expect(siteAt(sites, 2000, 0, (30 / (2000 * Math.PI)) * 180).site.id).toBe("big");
  });

  it("between two long, narrow ones (tiger stripes), names the nearer", () => {
    const sites = [
      { id: "a", name: "Stripe A", kind: "stripe", lat: 0, lon: 0, km: 150 },
      { id: "b", name: "Stripe B", kind: "stripe", lat: 0, lon: 4, km: 130 },
    ];
    expect(siteAt(sites, 250, 0, 3).site.id).toBe("b");
    expect(siteAt(sites, 250, 0, 1).site.id).toBe("a");
  });

  it("falls back on the latitude and longitude", () => {
    expect(siteAt(SITES, R, -80, 170)).toBeNull();
    expect(placeNameFrom(SITES, R, -80, 170)).toBe(formatLatLon(-80, 170));
    expect(formatLatLon(-80, 170)).toBe("80.00°S 170.00°E");
  });
});

describe("riseSetOn on Mercury", () => {
  it("has a day of 176 Earth days, sunrise to sunrise", () => {
    const sun = towardsFrom(A.Body.Sun);
    const first = riseSetOn("mercury", { lat: 0, lon: 45 }, sun, MS, { days: 180, stepHours: 12 });
    const next = riseSetOn("mercury", { lat: 0, lon: 45 }, sun, first.rise + 86400000, { days: 200, stepHours: 12 });
    expect((next.rise - first.rise) / 86400000).toBeCloseTo(175.94, -1);
    // (Only ever highest above the horizon, even with the Sun looping round below it.)
    expect(first.highest.alt).toBeGreaterThan(0);
  });
});

describe("the Sun standing still", () => {
  const start = Date.parse("2026-12-15T08:04:00Z");
  const sun = towardsFrom(A.Body.Sun);
  const at = (lat, lon) => riseSetOn("mercury", { lat, lon }, sun, start, { days: 180, stepHours: 12 });

  it("stays overhead at a hot pole for a couple of weeks round perihelion, highest in the middle", () => {
    const { highest, still, rise, set } = at(0, 0);
    expect((still.to - still.from) / 86400000).toBeGreaterThan(12);
    expect((still.to - still.from) / 86400000).toBeLessThan(18);
    expect(Math.abs(still.ms - PERIHELION) / 86400000).toBeLessThan(1);
    expect(still.alt).toBeGreaterThan(89.5);
    expect(highest.ms).toBeGreaterThan(still.from);
    expect(highest.ms).toBeLessThan(still.to);
    // The day is the same length either side of the middle of it.
    expect(Math.abs(highest.ms - rise - (set - highest.ms)) / 86400000).toBeLessThan(1);
  });

  it("stops partway down the afternoon sky where noon comes weeks before perihelion", () => {
    // Where MESSENGER came down: 30° up in the south-west, from late April to mid-May 2027.
    const { still, highest, rise, set } = at(54.4398, -149.8795);
    expect(still.alt).toBeCloseTo(30, 0);
    expect(still.az).toBeGreaterThan(200);
    expect(still.az).toBeLessThan(230);
    expect(still.from).toBeGreaterThan(Date.parse("2027-04-24"));
    expect(still.to).toBeLessThan(Date.parse("2027-05-16"));
    // So the afternoon lasts twice as long as the morning.
    expect((set - highest.ms) / (highest.ms - rise)).toBeGreaterThan(1.8);
  });

  it("calls a noon that's gone by over: Highest is the next day's, and the stall to come still shows", () => {
    // MESSENGER on 20 April 2027: noon was on 10 April, and the Sun stops on its way down.
    const later = riseSetOn("mercury", { lat: 54.4398, lon: -149.8795 }, sun, Date.parse("2027-04-20T00:00:00Z"), {
      days: 360,
      stepHours: 12,
    });
    const { highest } = at(54.4398, -149.8795);
    expect((later.highest.ms - highest.ms) / 86400000).toBeCloseTo(175.94, -1);
    expect(later.highest.alt).toBeGreaterThan(33);
    expect(later.still.part).toBe("afternoon");
    expect(later.still.from).toBeGreaterThan(Date.parse("2027-04-24"));
  });

  it("knows when it's standing still now, looking back for when it began", () => {
    const now = PERIHELION + 4 * 86400000;
    const during = riseSetOn("mercury", { lat: 0, lon: 0 }, sun, now, { days: 180, stepHours: 12, backDays: 20 });
    const before = at(0, 0);
    expect(Math.abs(during.still.from - before.still.from)).toBeLessThan(3600000);
    expect(Math.abs(during.still.to - before.still.to)).toBeLessThan(3600000);
    expect(during.still.from).toBeLessThan(now);
    // Highest is the middle of it still, gone by, not the last time it crosses overhead.
    expect(Math.abs(during.highest.ms - before.highest.ms)).toBeLessThan(3600000);
    // Once it's over, it's not standing still any more, and Highest is the next noon.
    const after = riseSetOn("mercury", { lat: 0, lon: 0 }, sun, before.still.to + 86400000, {
      days: 400,
      stepHours: 12,
      backDays: 20,
    });
    expect(after.still?.ms ?? Infinity).toBeGreaterThan(before.still.to);
    expect((after.highest.ms - before.highest.ms) / 86400000).toBeCloseTo(175.94, -1);
  });

  it("knows a stop at noon from one in the afternoon", () => {
    expect(at(0, 0).still.part).toBe("noon");
    expect(at(54.4398, -149.8795).still.part).toBe("afternoon");
  });

  it("stops at the same time all over Mercury: it's Mercury's motion, not where you are", () => {
    const [a, b] = [at(40, 0).still, at(0, 10).still];
    expect(Math.abs(a.from - b.from)).toBeLessThan(3600000);
    expect(Math.abs(a.to - b.to)).toBeLessThan(3600000);
  });

  it("doesn't count a stop that's partly below the horizon (the warm poles: it rises or sets again instead)", () => {
    for (const lon of [90, -90]) expect(at(0, lon).still, `${lon}`).toBeNull();
  });
});

describe("sunrise and sunset by the Sun's top edge", () => {
  const sun = towardsFrom(A.Body.Sun);
  const SUN_KM = 695700;
  const start = Date.parse("2027-01-20T00:00:00Z");
  /** Every rise and set at a place in the 30 days from `start`. */
  const events = (lon, radiusKm) => {
    const out = [];
    let t = start;
    const end = start + 30 * 86400000;
    for (;;) {
      const r = riseSetOn("mercury", { lat: 0, lon }, sun, t, { days: 30, stepHours: 2, radiusKm });
      const next = [
        ["rise", r.rise],
        ["set", r.set],
      ]
        .filter(([, v]) => v != null && v < end)
        .sort((a, b) => a[1] - b[1])[0];
      if (!next) return out;
      out.push(next);
      t = next[1] + 3600000;
    }
  };

  it("rises at the warm pole days before its middle does, and never quite sets again", () => {
    const edge = events(-90, SUN_KM);
    const middle = events(-90, 0);
    expect(edge.map(([e]) => e)).toEqual(["rise"]);
    expect(middle.map(([e]) => e)).toEqual(["rise", "set", "rise"]);
    expect((middle[0][1] - edge[0][1]) / 86400000).toBeGreaterThan(1);
    expect(edge[0][1]).toBeGreaterThan(Date.parse("2027-01-28T12:00:00Z"));
    expect(edge[0][1]).toBeLessThan(Date.parse("2027-01-29T00:00:00Z"));
  });

  it("rises, sets and rises again a degree away", () => {
    expect(events(-91, SUN_KM).map(([e]) => e)).toEqual(["rise", "set", "rise"]);
  });

  it("gives the highest as the Sun's middle", () => {
    const at = (radiusKm) => riseSetOn("mercury", { lat: 0, lon: 45 }, sun, MS, { days: 180, stepHours: 12, radiusKm });
    expect(at(SUN_KM).highest.alt).toBeCloseTo(at(0).highest.alt, 1);
    expect(at(SUN_KM).rise).toBeLessThan(at(0).rise);
  });
});

describe("the Sun's path through a day", () => {
  it("doubles back over a hot pole: west past overhead, back east past it, and west again", () => {
    const times = [];
    for (let d = -10; d <= 10; d += 0.25) times.push(PERIHELION + d * 86400000);
    const path = pathOn("mercury", { lat: 0, lon: 0 }, towardsFrom(A.Body.Sun), times);
    // How far east of overhead (degrees), along the line from east to west.
    const east = path.map((p) => (90 - p.alt) * Math.sin(p.az / R2D));
    const turns = east.filter((e, i) => i > 0 && i < east.length - 1 && (e - east[i - 1]) * (east[i + 1] - e) < 0);
    expect(turns).toHaveLength(2);
    // The way back's about a degree, less than the Sun's own width there.
    expect(Math.abs(turns[1] - turns[0])).toBeGreaterThan(0.8);
    expect(Math.abs(turns[1] - turns[0])).toBeLessThan(1.5);
    for (const p of path) expect(p.alt).toBeGreaterThan(87);
  });
});
