import { describe, expect, it } from "vitest";

import { A } from "../src/astro.js";
import {
  earthFrom,
  earthshineLux,
  luxToMag,
  MOON_SITES,
  moonPlaceName,
  moonSiteAt,
  riseSetOnMoon,
  subEarthPoint,
  subSolarPoint,
  towardsBody,
  towardsEarth,
} from "../src/lunar.js";
import { positionOn, surfaceDirection } from "../src/worlds.js";

const sunAltitude = (lat, lon, ms) => {
  const pos = positionOn("moon", lat, lon, ms);
  const d = towardsBody(A.Body.Sun)(ms, pos);
  const up = surfaceDirection("moon", lat, lon, ms);
  const r = Math.hypot(d.x, d.y, d.z);
  return (Math.asin((d.x * up.x + d.y * up.y + d.z * up.z) / r) * 180) / Math.PI;
};

describe("the Sun seen from the Moon", () => {
  it("was low in the east when Apollo 11 landed", () => {
    // The landing was planned for a low morning Sun, about 11° up, so the shadows
    // would show the shape of the ground (20 July 1969, 20:17:40 UTC).
    const landed = Date.parse("1969-07-20T20:17:40Z");
    const alt = sunAltitude(0.6741, 23.473, landed);
    expect(alt).toBeGreaterThan(9.5);
    expect(alt).toBeLessThan(12.5);
  });

  it("rose there the day before, and set about two weeks later", () => {
    const from = Date.parse("1969-07-15T00:00:00Z");
    const rs = riseSetOnMoon({ lat: 0.6741, lon: 23.473 }, towardsBody(A.Body.Sun), from);
    expect(rs.rise).toBeGreaterThan(Date.parse("1969-07-19T06:00:00Z"));
    expect(rs.rise).toBeLessThan(Date.parse("1969-07-20T12:00:00Z"));
    expect(Math.abs(sunAltitude(0.6741, 23.473, rs.rise))).toBeLessThan(0.05);
    const day = (rs.set - rs.rise) / 86400000;
    expect(day).toBeGreaterThan(14);
    expect(day).toBeLessThan(15.5);
    // Highest about halfway between, and near overhead, so close to the equator.
    expect(rs.highest.alt).toBeGreaterThan(65);
    expect(Math.abs(rs.highest.ms - (rs.rise + rs.set) / 2)).toBeLessThan(1.5 * 86400000);
  });

  it("gives the next time it's highest, not the moment after it was", () => {
    // Just after noon at the landing site, the next noon is a month away.
    const from = Date.parse("1969-07-15T00:00:00Z");
    const first = riseSetOnMoon({ lat: 0.6741, lon: 23.473 }, towardsBody(A.Body.Sun), from);
    const after = first.highest.ms + 6 * 3600000;
    const next = riseSetOnMoon({ lat: 0.6741, lon: 23.473 }, towardsBody(A.Body.Sun), after);
    const days = (next.highest.ms - first.highest.ms) / 86400000;
    expect(days).toBeGreaterThan(29);
    expect(days).toBeLessThan(30.2);
  });

  it("gives the noon coming up in the next few hours, not next month's", () => {
    const from = Date.parse("1969-07-15T00:00:00Z");
    const first = riseSetOnMoon({ lat: 0.6741, lon: 23.473 }, towardsBody(A.Body.Sun), from);
    const before = first.highest.ms - 3600000;
    const next = riseSetOnMoon({ lat: 0.6741, lon: 23.473 }, towardsBody(A.Body.Sun), before);
    expect(Math.abs(next.highest.ms - first.highest.ms)).toBeLessThan(10 * 60000);
  });

  it("is overhead at the middle of the near side at full Moon, and of the far side at new Moon", () => {
    const full = A.SearchMoonPhase(180, new Date("2026-11-01T00:00:00Z"), 40).date.getTime();
    expect(Math.abs(subSolarPoint(full).lon)).toBeLessThan(10);
    const fresh = A.SearchMoonPhase(0, new Date("2026-11-01T00:00:00Z"), 40).date.getTime();
    expect(Math.abs(subSolarPoint(fresh).lon)).toBeGreaterThan(170);
  });
});

describe("the Earth seen from the Moon", () => {
  const ms = Date.parse("2026-11-28T20:00:00Z");

  it("never moves far from overhead in the middle of the near side", () => {
    const rs = riseSetOnMoon({ lat: 0, lon: 0 }, towardsEarth, ms);
    expect(rs.always).toBe("up");
    expect(rs.highest.alt).toBeGreaterThan(80);
  });

  it("is never seen from the far side", () => {
    expect(riseSetOnMoon({ lat: 0, lon: 180 }, towardsEarth, ms).always).toBe("down");
  });

  it("rises and sets near the edge of the near side, as the Moon wobbles", () => {
    // At 90° E the Earth sits on the horizon, bobbing up and down each month.
    const rs = riseSetOnMoon({ lat: 0, lon: 90 }, towardsEarth, ms);
    expect(rs.always).toBe(null);
  });

  it("is full when the Moon is new, and lights the lunar night about fifty times as brightly as a full Moon does ours", () => {
    const fresh = A.SearchMoonPhase(0, new Date("2026-11-01T00:00:00Z"), 40).date.getTime();
    const pos = positionOn("moon", 0, 0, fresh);
    const earth = earthFrom(pos, fresh);
    expect(earth.lit).toBeGreaterThan(0.99);
    const lux = earthshineLux(earth);
    const fullMoonLux = 10 ** (-0.4 * (-12.7 + 14.18));
    expect(lux / fullMoonLux).toBeGreaterThan(35);
    expect(lux / fullMoonLux).toBeLessThan(70);
    // About magnitude −17 (the Earth's own brightness, −3.99 from 1 AU, brought to the Moon's distance).
    expect(luxToMag(lux)).toBeGreaterThan(-17.5);
    expect(luxToMag(lux)).toBeLessThan(-16.5);
  });

  it("is new when the Moon is full", () => {
    const full = A.SearchMoonPhase(180, new Date("2026-11-01T00:00:00Z"), 40).date.getTime();
    const earth = earthFrom(positionOn("moon", 0, 0, full), full);
    expect(earth.lit).toBeLessThan(0.01);
    expect(earthshineLux(earth)).toBeLessThan(0.01);
  });

  it("is overhead at the place under it", () => {
    const under = subEarthPoint(ms);
    const pos = positionOn("moon", under.lat, under.lon, ms);
    const up = surfaceDirection("moon", under.lat, under.lon, ms);
    const r = Math.hypot(pos.x, pos.y, pos.z);
    expect(-(pos.x * up.x + pos.y * up.y + pos.z * up.z) / r).toBeGreaterThan(0.9999);
  });
});

describe("moonPlaceName", () => {
  it("names a landing site, a crater, the land near one, and a sea", () => {
    expect(moonPlaceName(0.6741, 23.473)).toBe("Apollo 11");
    expect(moonPlaceName(-43.3, -11.3)).toBe("Tycho");
    expect(moonPlaceName(-43.3, -14.5)).toBe("Near Tycho");
    expect(moonPlaceName(30, -20)).toBe("Sea of Showers");
  });

  it("falls back on latitude and longitude", () => {
    expect(moonPlaceName(60, 100)).toBe("60.00°N 100.00°E");
  });

  it("says why each place is on the map", () => {
    for (const s of MOON_SITES) expect(s.note, s.name).toMatch(/\S.{40,}\.$/);
  });

  it("knows the place you're at, near or in, for its story", () => {
    expect(moonSiteAt(0.6741, 23.473)).toEqual({ site: MOON_SITES.find((s) => s.id === "apollo11"), near: false });
    expect(moonSiteAt(-43.3, -14.5).near).toBe(true);
    expect(moonSiteAt(-43.3, -14.5).site.id).toBe("tycho");
    expect(moonSiteAt(30, -20).site.id).toBe("imbrium");
    expect(moonSiteAt(60, 100)).toBeNull();
  });

  it("keeps a pole's own name, though it's on a crater's rim", () => {
    // (The map stands you a touch short of the pole, inside Shackleton.)
    expect(moonSiteAt(-89.99, 0).site.id).toBe("south");
    expect(moonPlaceName(-89.99, 0)).toBe("South pole");
  });

  it("has every place once, on the Moon", () => {
    const ids = MOON_SITES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of MOON_SITES) {
      expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
    }
  });
});
