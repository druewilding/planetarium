import { describe, expect, it } from "vitest";

import { PLACES } from "../src/places.js";
import { heightNote, VENUS_SITES, venusPlaceName, venusSiteAt } from "../src/venus.js";
import { WORLDS } from "../src/worlds.js";

describe("places on Venus", () => {
  it("names a spot after the place it's at, near or in", () => {
    expect(venusPlaceName(-7.55, -56.31)).toBe("Venera 13");
    expect(venusPlaceName(65.2, 3.3)).toBe("Maxwell Montes");
    expect(venusPlaceName(0.5, -165.4)).toBe("Maat Mons");
    expect(venusPlaceName(12.5, 57.2)).toBe("Mead");
    expect(venusPlaceName(68.6, -20.7)).toBe("Lakshmi Planum");
    expect(venusPlaceName(60, 60)).toBe("Ishtar Terra");
    expect(venusPlaceName(-5, 100)).toBe("Aphrodite Terra");
    expect(venusPlaceName(37.3, 165)).toBe("Near Baltis Vallis");
    expect(venusPlaceName(-60, -120)).toBe("60.00°S 120.00°W");
    expect(venusSiteAt(89.99, 0).site.id).toBe("north");
  });

  it("names its volcanoes, calderas, coronae and rift valleys", () => {
    expect(venusPlaceName(22.7, -79)).toBe("Theia Mons"); // (not Beta Regio, round it)
    expect(venusPlaceName(22, -7.6)).toBe("Sif Mons");
    expect(venusPlaceName(64.3, -24.6)).toBe("Sacajawea Patera"); // (not Lakshmi Planum, round it)
    expect(venusPlaceName(-35, 135)).toBe("Artemis Corona");
    expect(venusPlaceName(-15.4, 156)).toBe("Near Diana Chasma");
    expect(venusPlaceName(74.6, 177.3)).toBe("Dickinson");
    expect(PLACES.venus.describe(VENUS_SITES.find((x) => x.id === "sacajawea"))).toBe("Caldera");
  });

  it("names the crater on Maxwell Montes, not the mountains round it", () => {
    expect(venusPlaceName(65.8, 7.1)).toBe("Cleopatra");
  });

  it("puts Ariadne at 0° longitude, which it sets", () => {
    expect(VENUS_SITES.find((s) => s.id === "ariadne").lon).toBe(0);
  });

  it("has a note for every site, a kind its map can describe, and a longitude in range", () => {
    for (const s of VENUS_SITES) {
      expect(s.note, s.id).toBeTruthy();
      expect(PLACES.venus.describe(s), s.id).not.toBeUndefined();
      expect(Math.abs(s.lon), s.id).toBeLessThanOrEqual(180);
      expect(Math.abs(s.lat), s.id).toBeLessThanOrEqual(90);
    }
  });
});

describe("the notes on the way down through the clouds", () => {
  it("say something different at each of the height buttons' stops", () => {
    const { stops } = WORLDS.venus.heights;
    const notes = stops.map(heightNote);
    for (const n of notes) expect(n).toMatch(/^[A-Z].+\.$/);
    expect(new Set(notes).size).toBe(stops.length);
  });

  it("go by the nearest stop", () => {
    expect(heightNote(41)).toBe(heightNote(40));
    expect(heightNote(1.2)).toBe(heightNote(1));
    expect(heightNote(60)).toMatch(/middle of the clouds/);
  });
});
