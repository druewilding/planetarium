import { describe, expect, it } from "vitest";

import { computeSky } from "../src/astro.js";
import { moonsOf, orbitTilt, SATELLITES } from "../src/satellites.js";
import { titanHeightNote } from "../src/titan.js";
import { HAZE, HAZE_COLOURS, hazeAbove, hazeLight, hazeTopsMap, inHaze, TITAN_HAZE } from "../src/titanair.js";
import { globeRadiusKm, hasAir, nextHeight, positionOn, surfaceFrame, WORLDS } from "../src/worlds.js";

describe("Titan's haze", () => {
  it("is as thick overhead at the ground as Huygens found it, and clears above its top", () => {
    expect(hazeAbove(0)).toBeCloseTo(4.5, 5);
    expect(hazeAbove(HAZE.base)).toBeCloseTo(3.6, 5);
    expect(hazeAbove(HAZE.top)).toBeLessThan(0.05);
    for (let km = 0; km < 400; km += 10) expect(hazeAbove(km + 10)).toBeLessThan(hazeAbove(km));
  });

  it("lets a tenth of the sunlight down to the ground, as an orange glow from the whole sky", () => {
    const { share, tint, fog } = hazeLight(0);
    expect(share).toBeCloseTo(0.1, 2);
    expect(fog).toBeGreaterThan(0.95);
    expect(tint[0]).toBeGreaterThan(tint[1]);
    expect(tint[1]).toBeGreaterThan(tint[2]);
  });

  it("dims the Sun more in blue than in red, so it's a dull orange disc", () => {
    const through = HAZE_COLOURS.map((k) => Math.exp(-hazeAbove(0) * k));
    expect(through[0] / through[2]).toBeGreaterThan(10);
    expect(TITAN_HAZE.colours).toBe(HAZE_COLOURS);
  });

  it("says where you are in it", () => {
    expect(inHaze(400)).toBe("above");
    expect(inHaze(100)).toBe("in");
    expect(inHaze(5)).toBe("below");
    expect(TITAN_HAZE.word).toBe("haze");
  });

  it("is an orange ball from outside, its north a little darker", () => {
    const { data, width, height } = hazeTopsMap(16, 16);
    const at = (row) => [0, 1, 2].map((c) => data[(row * width + width / 2) * 4 + c]);
    const [r, g, b] = at(height / 2);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    // (The first row is the south.)
    expect(at(height - 1)[0]).toBeLessThan(at(0)[0]);
  });
});

describe("Titan as a world", () => {
  it("has air, and a haze over it: its globe from outside is the haze's top", () => {
    expect(hasAir("titan")).toBe(true);
    expect(WORLDS.titan.clouds).toBe(TITAN_HAZE);
    expect(globeRadiusKm("titan")).toBe(WORLDS.titan.radiusKm + HAZE.top);
  });

  it("steps down through the haze as Huygens fell, with a note at each stop", () => {
    const stops = [];
    for (let km = WORLDS.titan.heights.arrive; km > 1;) {
      km = nextHeight("titan", km, false);
      stops.push(km);
    }
    expect(stops).toEqual([250, 150, 45, 30, 10, 1]);
    expect(titanHeightNote(350)).toMatch(/Above the haze/);
    expect(titanHeightNote(150)).toMatch(/parachutes/);
    expect(titanHeightNote(30)).toMatch(/bottom of the haze/);
    expect(titanHeightNote(1)).toMatch(/ground/);
  });
});

describe("Titan from outside", () => {
  it("is as big as the top of its haze, seen from another of Saturn's moons", () => {
    const ms = Date.parse("2026-12-08T00:00Z");
    const at = new Date(ms);
    const sky = computeSky(
      at,
      { lat: 55.68, lon: 12.57 },
      {
        posAU: positionOn("rhea", 0, 0, at, 0.002),
        eqjToWorld: surfaceFrame("rhea", 0, 0, at),
        air: 0,
        world: "rhea",
      }
    );
    const titan = moonsOf(sky, "Saturn").find((m) => m.id === "Titan");
    expect(titan.def.seenKm).toBe(globeRadiusKm("titan"));
    expect(Math.sin(titan.angularRadius) * titan.dist * 149597870.7).toBeCloseTo(globeRadiusKm("titan"), -1);
  });
});

describe("how Saturn's moons' paths are tipped to each other", () => {
  const ms = Date.parse("2026-12-08T00:00Z");
  const sat = (id) => SATELLITES.find((m) => m.id === id);

  it("is about 15° between Iapetus's and the others', and a degree or two between the rest", () => {
    for (const id of ["Mimas", "Enceladus", "Tethys", "Dione", "Rhea", "Titan"]) {
      expect(orbitTilt(sat("Iapetus"), sat(id), ms)).toBeGreaterThan(14);
      expect(orbitTilt(sat("Iapetus"), sat(id), ms)).toBeLessThan(18);
    }
    expect(orbitTilt(sat("Rhea"), sat("Titan"), ms)).toBeLessThan(2);
    expect(orbitTilt(sat("Dione"), sat("Enceladus"), ms)).toBeLessThan(0.5);
    expect(orbitTilt(sat("Titan"), sat("Titan"), ms)).toBeCloseTo(0, 5);
  });

  it("carries Titan, seen from Iapetus, far above or below Saturn, but not from Rhea", () => {
    const offKm = (from, id) => sat(id).orbit.a * Math.sin((orbitTilt(sat(from), sat(id), ms) * Math.PI) / 180);
    expect(offKm("Iapetus", "Titan")).toBeGreaterThan(5 * 60268);
    expect(offKm("Rhea", "Titan")).toBeLessThan(60268);
  });
});
