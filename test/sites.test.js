import { describe, expect, it } from "vitest";

import { distanceOn, formatLatLon, placeNameFrom, siteAt } from "../src/sites.js";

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

  it("says you're near a cliff anywhere along it, roughly", () => {
    expect(siteAt(SITES, R, -50, -30)).toEqual({ site: SITES[4], near: true });
    expect(placeNameFrom(SITES, R, -50, -30)).toBe("Near Long Cliff");
  });

  it("puts you in a basin or on a plain, the smallest that holds you", () => {
    expect(placeNameFrom(SITES, R, -30, 45)).toBe("In the Old Basin");
    expect(placeNameFrom(SITES, R, 50, -55)).toBe("Flat Plains");
  });

  it("falls back on the latitude and longitude", () => {
    expect(siteAt(SITES, R, -80, 170)).toBeNull();
    expect(placeNameFrom(SITES, R, -80, 170)).toBe(formatLatLon(-80, 170));
    expect(formatLatLon(-80, 170)).toBe("80.00°S 170.00°E");
  });
});
