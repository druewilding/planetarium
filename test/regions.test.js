import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import { headingWord, loadRegions, regionAt, regionText } from "../src/regions.js";

const data = JSON.parse(readFileSync(new URL("../data/regions.json", import.meta.url), "utf8"));
const at = (lat, lon) => regionText(regionAt(data, lat, lon));

describe("regionAt", () => {
  it("finds the country, and its continent", () => {
    expect(at(55.68, 12.57)).toBe("Denmark, in Europe");
    expect(at(48, 67)).toBe("Kazakhstan, in Asia");
    expect(at(39, -98)).toBe("The United States, in North America");
    expect(at(-25, 134)).toBe("Australia, in Oceania");
  });

  it("finds a country in a hole in another (Lesotho, inside South Africa)", () => {
    expect(at(-29.5, 28.2)).toBe("Lesotho, in Africa");
    expect(at(-30, 24)).toBe("South Africa, in Africa");
  });

  it("names a continent that is its own country once", () => {
    expect(at(-85, 0)).toBe("Antarctica");
  });

  it("finds the oceans and seas", () => {
    expect(at(0, -150)).toBe("The Pacific Ocean");
    expect(at(30, -40)).toBe("The Atlantic Ocean");
    expect(at(-20, 80)).toBe("The Indian Ocean");
    expect(at(38.5, 19)).toBe("The Ionian Sea");
    expect(at(34, 25)).toBe("The Mediterranean Sea");
    expect(at(60, -85)).toBe("Hudson Bay");
  });

  it("takes longitudes the long way round", () => {
    expect(at(55.68, 12.57 + 360)).toBe("Denmark, in Europe");
    expect(at(0, 210)).toBe("The Pacific Ocean");
  });

  it("knows nothing until the outlines have come", () => {
    expect(regionAt(null, 0, 0)).toBe(null);
    expect(regionText(null)).toBe(null);
  });

  it("has curly apostrophes and a name for every outline", () => {
    for (const [name] of [...data.countries, ...data.seas]) {
      expect(name.length).toBeGreaterThan(2);
      expect(name).not.toContain("'");
    }
  });
});

describe("headingWord", () => {
  it("rounds a bearing to one of the eight ways", () => {
    expect(headingWord(0)).toBe("north");
    expect(headingWord(50)).toBe("north-east");
    expect(headingWord(112)).toBe("east");
    expect(headingWord(250)).toBe("west");
    expect(headingWord(-30)).toBe("north-west");
    expect(headingWord(359)).toBe("north");
  });
});

describe("loadRegions", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("tries again after failing offline", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetch);
    expect(await loadRegions()).toBe(null);
    expect(await loadRegions()).toBe(data);
    expect(await loadRegions()).toBe(data);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
