import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { AU_KM } from "../src/astro.js";
import {
  behindEarth,
  brightness,
  craftAt,
  craftSeen,
  groundPosition,
  groundTrack,
  heightKm,
  knownAt,
  loadOrbits,
  lookFrom,
  nextPasses,
  ORBITS_URL,
  orbitsFrom,
  parseTle,
  pathOrbit,
  SPACECRAFT,
  sunFromEarth,
  sunlitAllRound,
  sunlitFraction,
} from "../src/spacecraft.js";

// As CelesTrak sent them on 28 November 2026.
const TLES = `ISS (ZARYA)
1 25544U 98067A   26332.04031741  .00004674  00000+0  90938-4 0  9999
2 25544  51.6312 209.2135 0007395  72.8625 287.3173 15.49639368597158
CSS (TIANHE)
1 48274U 21035A   26332.19804881  .00013064  00000+0  16184-3 0  9997
2 48274  41.4710  45.2448 0009704 309.3825  50.6153 15.59793049318780
HST
1 20580U 90037B   26332.28148796  .00004458  00000+0  13096-3 0  9997
2 20580  28.4745  37.6224 0002320 164.6424 195.4243 15.32438599813756
`;
const orbits = orbitsFrom(TLES);
const iss = SPACECRAFT.find((d) => d.id === "iss");
const GREENWICH = { lat: 51.4769, lon: -0.0005, heightKm: 0.05 };

describe("reading the orbits", () => {
  it("finds each spacecraft's, by its catalogue number", () => {
    expect(parseTle(TLES).map((t) => t.norad)).toEqual([25544, 48274, 20580]);
    expect(Object.keys(orbits)).toEqual(["iss", "tiangong", "hubble"]);
    expect(new Date(orbits.iss.epochMs).toISOString()).toBe("2026-11-28T00:58:03.424Z");
  });

  it("skips words where an orbit should be", () => {
    expect(parseTle("GP data has not updated since your last successful download")).toEqual([]);
    expect(orbitsFrom("No GP data found")).toEqual({});
  });

  it("trusts an orbit for ten days either side of its date", () => {
    const epoch = orbits.iss.epochMs;
    expect(knownAt(orbits.iss, epoch + 9 * 86400000)).toBe(true);
    expect(knownAt(orbits.iss, epoch - 11 * 86400000)).toBe(false);
    expect(knownAt(undefined, epoch)).toBe(false);
  });
});

describe("where the ISS is", () => {
  it("matches JPL's Horizons, from the Earth's centre", () => {
    // Horizons' geocentric ICRF vectors for the ISS (-125544), in km.
    for (const [t, ref] of [
      ["2026-11-28T12:00:00Z", [-2828.156, -4822.873, 3847.615]],
      ["2026-11-28T12:01:00Z", [-2435.63, -4839.384, 4086.969]],
    ]) {
      const p = craftAt(orbits.iss, Date.parse(t)).pos;
      expect(Math.hypot(p.x * AU_KM - ref[0], p.y * AU_KM - ref[1], p.z * AU_KM - ref[2])).toBeLessThan(1);
    }
  });

  it("matches Horizons from Greenwich, as it crosses the evening sky", () => {
    // Horizons' azimuth and elevation (airless), 28 November 2026.
    for (const [m, az, alt] of [
      [50, 280.357, 6.943],
      [52, 270.858, 23.437],
      [54, 183.35, 54.842],
      [56, 126.574, 18.885],
      [58, 119.363, 4.975],
    ]) {
      const ms = Date.parse(`2026-11-28T16:${m}:00Z`);
      const seen = lookFrom(GREENWICH, craftAt(orbits.iss, ms).pos, ms);
      expect(seen.az).toBeCloseTo(az, 1);
      expect(seen.alt).toBeCloseTo(alt, 1);
    }
  });

  it("is about 420 km up, going 7.7 km a second", () => {
    const at = craftAt(orbits.iss, Date.parse("2026-11-28T12:00:00Z"));
    expect(heightKm(at.pos)).toBeGreaterThan(400);
    expect(heightKm(at.pos)).toBeLessThan(440);
    expect(Math.hypot(at.vel.x, at.vel.y, at.vel.z)).toBeCloseTo(7.66, 1);
  });

  it("puts a place on the Earth's flattened shape", () => {
    // At the pole, the Earth's 21 km shorter radius.
    const pole = groundPosition(90, 0, 0, Date.parse("2026-11-28T12:00:00Z"));
    expect(Math.hypot(pole.x, pole.y, pole.z) * AU_KM).toBeCloseTo(6356.75, 0);
  });
});

describe("groundTrack", () => {
  it("puts the ISS over the point straight below it, heading the way it goes", () => {
    // Horizons has it 34.5° north of the equator (from the Earth's centre) at noon, climbing.
    const ms = Date.parse("2026-11-28T12:00:00Z");
    const g = groundTrack(orbits.iss, ms);
    expect(g.lat).toBeGreaterThan(34.5);
    expect(g.lat).toBeLessThan(34.9);
    // Straight up from that spot on the ground is where it is.
    const ground = groundPosition(g.lat, g.lon, 0, ms);
    const at = craftAt(orbits.iss, ms).pos;
    const d = { x: at.x - ground.x, y: at.y - ground.y, z: at.z - ground.z };
    expect(lookFrom({ lat: g.lat, lon: g.lon }, at, ms).alt).toBeGreaterThan(89.9);
    expect(Math.hypot(d.x, d.y, d.z) * AU_KM).toBeLessThan(430);
    // Climbing at 51.6° to the equator: north-east, a little more east for the Earth turning under it.
    expect(g.heading).toBeGreaterThan(45);
    expect(g.heading).toBeLessThan(60);
  });

  it("heads south-east on the way back down", () => {
    const ms = Date.parse("2026-11-28T12:30:00Z");
    expect(craftAt(orbits.iss, ms + 60000).pos.z).toBeLessThan(craftAt(orbits.iss, ms).pos.z);
    const { heading } = groundTrack(orbits.iss, ms);
    expect(heading).toBeGreaterThan(90);
    expect(heading).toBeLessThan(180);
  });

  it("gives nothing for the Webb telescope, which isn't going round the Earth", () => {
    expect(groundTrack({ path: [] }, 0)).toBe(null);
    expect(groundTrack(undefined, 0)).toBe(null);
  });
});

describe("sunlight and shadow", () => {
  const ms = Date.parse("2026-11-28T12:00:00Z");
  const sun = sunFromEarth(ms);
  const r = 6800 / AU_KM;
  const toSun = (k) => {
    const d = Math.hypot(sun.x, sun.y, sun.z);
    return { x: (sun.x / d) * r * k, y: (sun.y / d) * r * k, z: (sun.z / d) * r * k };
  };

  it("is lit on the Sun's side of the Earth, and dark right behind it", () => {
    expect(sunlitFraction(toSun(1), sun)).toBe(1);
    expect(sunlitFraction(toSun(-1), sun)).toBe(0);
  });

  it("fades over a few seconds at the shadow's edge, for the ISS", () => {
    // The pass over Greenwich slips into the shadow just before it sets.
    const passes = nextPasses(iss, orbits.iss, GREENWICH, Date.parse("2026-11-28T16:30:00Z"), { days: 0.1 });
    const into = passes[0].shadow;
    expect(into).toBeGreaterThan(Date.parse("2026-11-28T16:57:00Z"));
    expect(into).toBeLessThan(Date.parse("2026-11-28T16:59:30Z"));
    const lit = (dt) => sunlitFraction(craftAt(orbits.iss, into + dt).pos, sunFromEarth(into + dt));
    expect(lit(-30000)).toBe(1);
    expect(lit(0)).toBeGreaterThan(0.2);
    expect(lit(0)).toBeLessThan(0.8);
    expect(lit(30000)).toBe(0);
  });

  it("knows when the ISS stays in sunlight all the way round, its orbit side-on to the Sun", () => {
    // (From 5 to 8 December 2026 it never goes into the Earth's shadow.)
    expect(sunlitAllRound(orbits.iss, Date.parse("2026-12-07T07:32:00Z"))).toBe(true);
    expect(sunlitAllRound(orbits.iss, Date.parse("2026-12-06T18:00:00Z"))).toBe(true);
    expect(sunlitAllRound(orbits.iss, Date.parse("2026-11-28T12:00:00Z"))).toBe(false);
    expect(sunlitAllRound(orbits.iss, Date.parse("2026-12-03T12:00:00Z"))).toBe(false);
    expect(sunlitAllRound(orbits.hubble, Date.parse("2026-12-07T07:32:00Z"))).toBe(false);
  });
});

describe("how bright they look", () => {
  it("is the standard brightness half lit, 1000 km away", () => {
    expect(brightness(-1.3, 1000, Math.PI / 2)).toBeCloseTo(-1.3, 5);
    expect(brightness(-1.3, 1000, Math.PI / 2, 0)).toBe(99);
  });

  it("makes the ISS overhead about as bright as Jupiter, or brighter", () => {
    const m = brightness(iss.stdMag, 420, 0.6);
    expect(m).toBeLessThan(-3);
    expect(m).toBeGreaterThan(-4.5);
  });

  it("makes Tiangong about magnitude −2 and Hubble about +1, high up and well lit", () => {
    const [, tiangong, hubble] = SPACECRAFT;
    expect(brightness(tiangong.stdMag, 390, 0.6)).toBeCloseTo(-2.4, 0);
    expect(brightness(hubble.stdMag, 540, 0.6)).toBeCloseTo(0.6, 0);
  });

  it("works out the way to it and its brightness from where you are", () => {
    const ms = Date.parse("2026-11-28T16:54:00Z");
    const me = groundPosition(GREENWICH.lat, GREENWICH.lon, GREENWICH.heightKm, ms);
    const seen = craftSeen(iss, orbits.iss, ms, me);
    expect(seen.km).toBeGreaterThan(480);
    expect(seen.km).toBeLessThan(560);
    expect(seen.lit).toBe(1);
    expect(seen.mag).toBeLessThan(-2);
  });
});

describe("passes over a place", () => {
  const passes = nextPasses(iss, orbits.iss, GREENWICH, Date.parse("2026-11-28T00:00:00Z"));

  it("finds them every hour and a half or so while the orbit lines up", () => {
    expect(passes.length).toBeGreaterThan(4);
    for (const p of passes) {
      expect(p.rise.ms).toBeLessThan(p.top.ms);
      expect(p.top.ms).toBeLessThan(p.set.ms);
      expect(Math.abs(p.rise.alt)).toBeLessThan(0.1);
      expect((p.set.ms - p.rise.ms) / 60000).toBeLessThan(12);
    }
  });

  it("can see the evening ones, not the daytime ones", () => {
    const evening = passes.find((p) => Math.abs(p.top.ms - Date.parse("2026-11-28T16:54:00Z")) < 120000);
    expect(evening.visible).toBe(true);
    expect(evening.top.alt).toBeCloseTo(56, 0);
    expect(evening.mag).toBeLessThan(-2);
    // (It’s seen until it slips into the shadow, fading for a few seconds.)
    expect(evening.seen.to.ms).toBeLessThanOrEqual(evening.shadow + 30000);
    const noon = passes.find((p) => new Date(p.top.ms).getUTCHours() === 13);
    expect(noon.visible).toBe(false);
  });

  it("gives each one's highest point while you can see it, never above its highest over all", () => {
    for (const p of passes.filter((x) => x.visible)) {
      expect(p.seen.top.alt).toBeLessThanOrEqual(p.top.alt + 1e-9);
      expect(p.seen.top.ms).toBeGreaterThanOrEqual(p.seen.from.ms);
      expect(p.seen.top.ms).toBeLessThanOrEqual(p.seen.to.ms);
    }
    // (The evening one is seen from before its peak, so the two are the same.)
    const evening = passes.find((p) => Math.abs(p.top.ms - Date.parse("2026-11-28T16:54:00Z")) < 120000);
    expect(evening.seen.top.alt).toBeCloseTo(evening.top.alt, 0);
  });

  it("counts a pass that's going on now, from its rise", () => {
    const now = Date.parse("2026-11-28T16:54:00Z");
    const [first] = nextPasses(iss, orbits.iss, GREENWICH, now, { days: 0.1 });
    expect(first.rise.ms).toBeLessThan(now);
    expect(first.set.ms).toBeGreaterThan(now);
  });
});

describe("the James Webb Space Telescope", () => {
  const jwst = pathOrbit(JSON.parse(readFileSync(new URL("../data/jwst.json", import.meta.url), "utf8")));
  const def = SPACECRAFT.find((d) => d.id === "jwst");

  it("is where Horizons has it, between the times it was sampled at", () => {
    // Horizons' geocentric ICRF vectors for JWST (-170), in km.
    for (const [t, ref, within] of [
      // (Its first days, as it sped away past the Moon's distance.)
      ["2021-12-26T05:37:00Z", [29574.584, 172753.253, -1957.154], 2],
      ["2022-01-10T07:30:00Z", [-158910.622, 1086339.309, 39998.47], 2],
      ["2026-11-28T13:00:00Z", [307112.604, 1634028.033, 355436.662], 2],
      ["2029-03-03T12:00:00Z", [-1135078.424, 153252.495, 394626.842], 2],
    ]) {
      const p = craftAt(jwst, Date.parse(t)).pos;
      const off = Math.hypot(p.x * AU_KM - ref[0], p.y * AU_KM - ref[1], p.z * AU_KM - ref[2]);
      expect(off, t).toBeLessThan(within);
    }
  });

  it("is known from just after launch to the end of its planned path", () => {
    expect(knownAt(jwst, Date.parse("2021-12-25T12:00:00Z"))).toBe(false);
    expect(knownAt(jwst, Date.parse("2021-12-25T14:00:00Z"))).toBe(true);
    expect(knownAt(jwst, Date.parse("2031-11-01T00:00:00Z"))).toBe(true);
    expect(knownAt(jwst, Date.parse("2031-12-01T00:00:00Z"))).toBe(false);
  });

  it("drifts slowly, out beyond the Moon, opposite the Sun", () => {
    const ms = Date.parse("2026-11-28T13:00:00Z");
    const at = craftAt(jwst, ms);
    const km = Math.hypot(at.pos.x, at.pos.y, at.pos.z) * AU_KM;
    expect(km).toBeGreaterThan(1.2e6);
    expect(km).toBeLessThan(1.9e6);
    expect(Math.hypot(at.vel.x, at.vel.y, at.vel.z)).toBeLessThan(1.5);
    const sun = sunFromEarth(ms);
    const cos =
      -(at.pos.x * sun.x + at.pos.y * sun.y + at.pos.z * sun.z) / (Math.hypot(sun.x, sun.y, sun.z) * (km / AU_KM));
    expect(cos).toBeGreaterThan(Math.cos(40 * (Math.PI / 180)));
  });

  it("is about magnitude 16, in sunlight: far too faint for the eye", () => {
    const ms = Date.parse("2026-11-28T23:00:00Z");
    const me = groundPosition(GREENWICH.lat, GREENWICH.lon, 0, ms);
    const seen = craftSeen(def, jwst, ms, me);
    expect(seen.lit).toBe(1);
    expect(seen.mag).toBeGreaterThan(15);
    expect(seen.mag).toBeLessThan(17.5);
  });
});

describe("loadOrbits", () => {
  const memory = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  const one = (norad) => {
    const lines = TLES.split("\n");
    const i = lines.findIndex((l) => l.startsWith(`1 ${norad}`));
    return lines.slice(i - 1, i + 2).join("\n");
  };

  it("fetches all their orbits at once from planetarium-orbits, and keeps them", async () => {
    const storage = memory();
    const asked = [];
    const fetchText = async (url) => (asked.push(url), TLES);
    const got = await loadOrbits({ fetchText, storage });
    expect(Object.keys(got)).toEqual(["iss", "tiangong", "hubble"]);
    expect(asked).toEqual([ORBITS_URL]);
    // Fetched again only once they're a few hours old.
    asked.length = 0;
    await loadOrbits({ fetchText, storage });
    expect(asked).toHaveLength(0);
  });

  it("asks CelesTrak for each one when planetarium-orbits can't be reached, or hasn't one", async () => {
    const asked = [];
    let siteHas = null; // (null: not answering)
    const fetchText = async (url) => {
      asked.push(url === ORBITS_URL ? "site" : url.match(/CATNR=(\d+)/)[1]);
      if (url === ORBITS_URL) {
        if (!siteHas) throw new Error("not answering");
        return siteHas.map(one).join("\n");
      }
      return one(url.match(/CATNR=(\d+)/)[1]);
    };
    expect(Object.keys(await loadOrbits({ fetchText, storage: memory() }))).toEqual(["iss", "tiangong", "hubble"]);
    expect(asked).toEqual(["site", "25544", "48274", "20580"]);
    asked.length = 0;
    siteHas = ["25544", "20580"];
    expect(Object.keys(await loadOrbits({ fetchText, storage: memory() }))).toEqual(["iss", "tiangong", "hubble"]);
    expect(asked).toEqual(["site", "48274"]); // (just the one it hadn't)
  });

  it("asks again next time for one that didn't come, not hours later", async () => {
    const storage = memory();
    const asked = [];
    let tiangongUp = false;
    const fetchText = async (url) => {
      if (url === ORBITS_URL) throw new Error("not answering");
      const norad = url.match(/CATNR=(\d+)/)[1];
      asked.push(norad);
      if (norad === "48274" && !tiangongUp) throw new Error("failed");
      return one(norad);
    };
    const now = Date.parse("2026-11-28T12:00:00Z");
    expect(Object.keys(await loadOrbits({ fetchText, storage, now }))).toEqual(["iss", "hubble"]);
    asked.length = 0;
    tiangongUp = true;
    const got = await loadOrbits({ fetchText, storage, now: now + 60000 });
    expect(asked).toEqual(["48274"]); // (just the one that didn't come)
    expect(Object.keys(got)).toEqual(["iss", "tiangong", "hubble"]);
  });

  it("keeps the newer orbit, if what comes is older than what's kept", async () => {
    const storage = memory();
    const now = Date.parse("2026-11-28T12:00:00Z");
    const iss = one("25544");
    // (The same orbit, said to be measured a day earlier.)
    const day = Number(iss.split("\n")[1].slice(20, 32));
    const older = iss.replace(
      iss.split("\n")[1].slice(18, 32),
      `${iss.split("\n")[1].slice(18, 20)}${(day - 1).toFixed(8).padStart(12, "0")}`
    );
    storage.setItem("planetarium-orbits", JSON.stringify({ fetchedBy: { 25544: 0 }, text: iss }));
    const got = await loadOrbits({ fetchText: async () => older, storage, now });
    expect(got.iss.tle.line1).toBe(iss.split("\n")[1]);
  });

  it("reads what older versions kept (one time for them all)", async () => {
    const storage = memory();
    const now = Date.parse("2026-11-28T12:00:00Z");
    storage.setItem("planetarium-orbits", JSON.stringify({ fetched: now - 60000, text: TLES }));
    const asked = [];
    await loadOrbits({ fetchText: async (u) => (asked.push(u), ""), storage, now });
    expect(asked).toHaveLength(0);
  });

  it("falls back on the kept ones when offline", async () => {
    const storage = memory();
    storage.setItem("planetarium-orbits", JSON.stringify({ fetched: 0, text: TLES }));
    const got = await loadOrbits({ fetchText: () => Promise.reject(new Error("offline")), storage });
    expect(Object.keys(got)).toEqual(["iss", "tiangong", "hubble"]);
  });

  it("works with nothing kept and no connection: there are none", async () => {
    const got = await loadOrbits({ fetchText: () => Promise.reject(new Error("offline")), storage: memory() });
    expect(got).toEqual({});
  });
});

describe("SPACECRAFT", () => {
  it("says what each one is", () => {
    for (const d of SPACECRAFT) {
      expect(d.note, d.id).toMatch(/\S.{40,}\.$/);
      expect(d.note, d.id).not.toMatch(/'/);
    }
  });
});

describe("behind the Earth", () => {
  const km = (x, y, z) => ({ x: x / AU_KM, y: y / AU_KM, z: z / AU_KM });
  const moon = km(384000, 0, 0);

  it("hides one round the far side of the Earth, seen from the Moon", () => {
    expect(behindEarth(moon, km(-6790, 0, 0))).toBe(true);
    // (In front, or off to the side past the Earth's edge, it shows.)
    expect(behindEarth(moon, km(6790, 0, 0))).toBe(false);
    expect(behindEarth(moon, km(-3000, 6790, 0))).toBe(false);
  });

  it("from the ground, hides it below the horizon but not above it", () => {
    // Standing on the flattened Earth near a pole, a little inside the mean radius.
    const ground = km(0, 0, 6357);
    expect(behindEarth(ground, km(0, 6790, 0))).toBe(true);
    expect(behindEarth(ground, km(0, 3000, 6500))).toBe(false);
  });

  it("is never in the way of one you're right beside", () => {
    expect(behindEarth(km(6790, 0, 0), km(6790, 0, 0))).toBe(false);
  });
});
