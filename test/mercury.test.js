import { Matrix4 } from "three";
import { describe, expect, it } from "vitest";

import { A, computeSky, earthMagnitude, planetMagnitude, PLANETS, R2D } from "../src/astro.js";
import { MERCURY_SITES, mercuryPlaceName, mercurySiteAt } from "../src/mercury.js";
import { earthOverhead, PLACES, sunOverhead } from "../src/places.js";
import { pathOn, riseSetOn, towardsFrom } from "../src/sites.js";
import { isPlanetWorld, positionOn, surfaceFrame, WORLDS } from "../src/worlds.js";

const home = { lat: 55.68, lon: 12.57 };
// Mercury between the Earth and the Sun: the Earth's opposite the Sun in Mercury's sky.
const MS = Date.parse("2027-02-18T16:33:00Z");
// Mercury nearest the Sun.
const PERIHELION = Date.parse("2027-02-06T07:43:06Z");

/** The sky standing at a place on Mercury (or, with `centre`, from its centre, in J2000). */
function skyOn(lat, lon, ms, { centre = false } = {}) {
  return computeSky(ms, home, {
    posAU: centre ? WORLDS.mercury.centre(ms) : positionOn("mercury", lat, lon, ms, 0.002),
    eqjToWorld: centre ? new Matrix4() : surfaceFrame("mercury", lat, lon, ms),
    air: 0,
    world: "mercury",
  });
}

describe("the sky from Mercury", () => {
  // JPL Horizons, seen from Mercury's centre (500@199), 2027-02-18 16:33 UT: astrometric
  // RA and Dec, magnitude and angular diameter.
  const HORIZONS = {
    earth: { ra: 150.210054472, dec: 8.196117544, mag: -4.973, diam: 27.32081 },
    moon: { ra: 150.110165611, dec: 8.253180597, mag: -0.644, diam: 7.418599 },
    venus: { ra: 246.44510426, dec: -23.039416723, mag: -5.681, diam: 24.14407 },
    sun: { ra: 334.05285385, dec: -18.103970274, diam: 5506.708 },
  };
  const sky = skyOn(0, 0, MS, { centre: true });
  const bodies = { earth: sky.earth, moon: sky.moon, venus: sky.planets.find((p) => p.id === "Venus"), sun: sky.sun };

  it("puts the Earth, the Moon, Venus and the Sun where Horizons does", () => {
    for (const [key, h] of Object.entries(HORIZONS)) {
      const b = bodies[key];
      const dRa = (b.ra * 15 - h.ra) * Math.cos(h.dec / R2D);
      // (Within 15″: astronomy-engine has Mercury itself a few thousand km out, so all of
      // them shift together by a few arcseconds, far too little to see.)
      expect(Math.hypot(dRa, b.dec - h.dec) * 3600, key).toBeLessThan(15);
      expect(b.angularRadius * 2 * R2D * 3600, key).toBeCloseTo(h.diam, 0);
    }
  });

  it("makes them as bright as Horizons does, as they're lit seen from there", () => {
    for (const key of ["earth", "moon", "venus"]) expect(bodies[key].mag, key).toBeCloseTo(HORIZONS[key].mag, 1);
    // (Venus is far brighter than its distance alone would make it: from Mercury it's nearly full.)
    expect(bodies.venus.phaseFraction).toBeGreaterThan(0.8);
  });

  it("has Mercury under your feet, not in the sky", () => {
    const mercury = sky.planets.find((p) => p.id === "Mercury");
    expect(mercury.underfoot).toBe(true);
    expect(mercury.mag).toBeGreaterThan(50);
    expect(sky.planets.filter((p) => p.underfoot)).toHaveLength(1);
  });

  it("draws the Earth and the Moon as lights, as the planets are", () => {
    expect(sky.far.map((b) => b.id)).toEqual(["Earth", "Moon"]);
    expect(sky.far[0]).toBe(sky.earth);
    // The Moon never strays more than a quarter of a degree or so from the Earth.
    expect(sky.earth.trueDir.angleTo(sky.moon.trueDir) * R2D).toBeLessThan(0.3);
  });

  it("shows the Sun three times as wide as from the Earth at perihelion, and 10 times as bright", () => {
    const peri = skyOn(0, 0, PERIHELION);
    expect(peri.sun.angularRadius * 2 * R2D).toBeCloseTo(1.73, 2);
    expect(peri.sun.illuminance / 127000).toBeGreaterThan(10);
    expect(peri.sun.visibleFraction).toBe(1);
  });
});

describe("planetMagnitude and earthMagnitude", () => {
  it("are astronomy-engine's own, seen from the Earth", () => {
    const t = A.MakeTime(new Date(MS));
    for (const p of PLANETS) {
      const ill = A.Illumination(A.Body[p.id], t);
      expect(planetMagnitude(p.id, ill.phase_angle, ill.helio_dist, ill.geo_dist, ill.gc, t), p.id).toBeCloseTo(
        ill.mag,
        6
      );
    }
  });

  it("make the full Earth −3.99 at 1 AU from the Sun and from you, and fainter as it thins", () => {
    expect(earthMagnitude(0, 1, 1)).toBeCloseTo(-3.99, 6);
    expect(earthMagnitude(90, 1, 1)).toBeGreaterThan(-3);
  });
});

describe("Mercury's days", () => {
  it("has the Sun overhead at 0° (or 180°) when Mercury's nearest the Sun: its hot poles", () => {
    const sub = sunOverhead("mercury", PERIHELION);
    expect(Math.abs(sub.lat)).toBeLessThan(0.1);
    expect(Math.abs(sub.lon)).toBeLessThan(0.5);
    expect(skyOn(0, 0, PERIHELION).sun.alt).toBeGreaterThan(89.5);
    // A Mercury year later, it's the other one.
    const next = sunOverhead("mercury", PERIHELION + 87.969 * 86400000);
    expect(Math.abs(Math.abs(next.lon) - 180)).toBeLessThan(1);
  });

  it("stops the Sun and sends it back for a while at perihelion: its middle sets, rises and sets again at 90° E", () => {
    const events = [];
    let prev = null;
    for (let h = -20 * 24; h <= 20 * 24; h += 2) {
      const alt = skyOn(0, 90, PERIHELION + h * 3600000).sun.alt;
      if (prev !== null && Math.sign(alt) !== Math.sign(prev)) events.push(alt > 0 ? "rise" : "set");
      prev = alt;
    }
    expect(events).toEqual(["set", "rise", "set"]);
  });

  it("has a day of 176 Earth days, sunrise to sunrise", () => {
    const sun = towardsFrom(A.Body.Sun);
    const first = riseSetOn("mercury", { lat: 0, lon: 45 }, sun, MS, { days: 180, stepHours: 12 });
    const next = riseSetOn("mercury", { lat: 0, lon: 45 }, sun, first.rise + 86400000, { days: 200, stepHours: 12 });
    expect((next.rise - first.rise) / 86400000).toBeCloseTo(175.94, -1);
    // (Only ever highest above the horizon, even with the Sun looping round below it.)
    expect(first.highest.alt).toBeGreaterThan(0);
  });

  it("puts the Earth straight overhead where earthOverhead says", () => {
    const under = earthOverhead("mercury", MS);
    expect(skyOn(under.lat, under.lon, MS).earth.alt).toBeGreaterThan(89.9);
  });
});

describe("places on Mercury", () => {
  it("names a spot after the place it's at, near or in", () => {
    expect(mercuryPlaceName(-11.3363, -31.3203)).toBe("Kuiper");
    expect(mercuryPlaceName(54.4398, -149.8795)).toBe("MESSENGER");
    expect(mercuryPlaceName(31.65, 161.98)).toBe("In the Caloris Basin");
    expect(mercuryPlaceName(-54.7, -37.24)).toBe("Near Discovery Rupes");
    expect(mercuryPlaceName(0, 0)).toBe("0° N 0° E");
    expect(mercuryPlaceName(-40, -100)).toBe("40.00°S 100.00°W");
    expect(mercurySiteAt(-89.99, 0).site.id).toBe("south");
  });

  it("puts Hun Kal at 20° W, which sets where 0° is", () => {
    const hunKal = MERCURY_SITES.find((s) => s.id === "hunkal");
    expect(hunKal.lon).toBeCloseTo(-20, 1);
  });

  it("has a map, a search hint and a note for every site", () => {
    expect(isPlanetWorld("mercury")).toBe(true);
    expect(isPlanetWorld("moon")).toBe(false);
    expect(PLACES.mercury.map).toBe("textures/mercury.jpg");
    for (const s of MERCURY_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
    }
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
