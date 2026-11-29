import { describe, expect, it } from "vitest";

import { earthOverhead, PLACES, sunOverhead } from "../src/places.js";
import { MS, PERIHELION, skyOn } from "./fixtures/mercury.js";

describe("sunOverhead", () => {
  it("has the Sun overhead at 0° (or 180°) when Mercury's nearest the Sun: its hot poles", () => {
    const sub = sunOverhead("mercury", PERIHELION);
    expect(Math.abs(sub.lat)).toBeLessThan(0.1);
    expect(Math.abs(sub.lon)).toBeLessThan(0.5);
    expect(skyOn(0, 0, PERIHELION).sun.alt).toBeGreaterThan(89.5);
    // A Mercury year later, it's the other one.
    const next = sunOverhead("mercury", PERIHELION + 87.969 * 86400000);
    expect(Math.abs(Math.abs(next.lon) - 180)).toBeLessThan(1);
  });
});

describe("earthOverhead", () => {
  it("puts the Earth straight overhead where earthOverhead says", () => {
    const under = earthOverhead("mercury", MS);
    expect(skyOn(under.lat, under.lon, MS).earth.alt).toBeGreaterThan(89.9);
  });
});

describe("PLACES", () => {
  it("has a map for Mercury", () => {
    expect(PLACES.mercury.map).toBe("textures/mercury.jpg");
  });
});
