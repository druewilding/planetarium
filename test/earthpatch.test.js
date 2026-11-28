import { describe, expect, test } from "vitest";

import { nextPatch, PATCH_LAYERS, patchFor, patchLayers, patchTiles, patchZoom } from "../src/earthpatch.js";
import { mercX, mercY } from "../src/tiles.js";

// A screen pixel, looking out over a 90° view 800 pixels tall.
const PX = Math.PI / 2 / 800;

describe("patchZoom", () => {
  test("from the ISS, looking straight down over Denmark: about a kilometre a pixel, zoom 7", () => {
    // 420 km down, a pixel covers about 0.8 km.
    expect(patchZoom(420 * PX, 55.7)).toBe(7);
  });

  test("zoomed right in, as fine as the tiles go", () => {
    expect(patchZoom(0.01, 0)).toBe(8);
  });

  test("from high up, none: the whole-Earth map is sharp enough", () => {
    expect(patchZoom(20000 * PX, 0)).toBeNull();
  });

  test("nearer the poles the tiles' pixels are smaller, so a coarser zoom does", () => {
    expect(patchZoom(1, 70)).toBeLessThan(patchZoom(1, 0));
  });
});

describe("patchFor", () => {
  test("puts where you're looking in its middle", () => {
    const p = patchFor(55.7, 12.6, 420, PX);
    expect(p.n).toBe(8);
    expect(mercX(12.6, p.z) - p.x0).toBeGreaterThan(3);
    expect(mercX(12.6, p.z) - p.x0).toBeLessThan(5);
    expect(mercY(55.7, p.z) - p.y0).toBeGreaterThan(3);
    expect(mercY(55.7, p.z) - p.y0).toBeLessThan(5);
  });

  test("wraps round the date line", () => {
    const p = patchFor(0, 179.9, 420, PX);
    const size = 2 ** p.z;
    expect(p.x0).toBeGreaterThanOrEqual(0);
    expect(p.x0).toBeLessThan(size);
    const xs = patchTiles(p).map((t) => t.x);
    expect(xs).toContain(0); // (the tiles just past 180°)
    expect(xs).toContain(size - 1);
    expect(Math.max(...xs)).toBeLessThan(size);
  });

  test("stays on the map near the poles", () => {
    const p = patchFor(89, 0, 50, PX);
    expect(p.y0).toBe(0);
  });
});

describe("nextPatch", () => {
  const here = patchFor(55.7, 12.6, 420, PX);

  test("keeps the patch while you look round its middle", () => {
    expect(nextPatch(here, { ...here, x0: here.x0 + 1, y0: here.y0 - 2 })).toBe(here);
  });

  test("moves it once you've looked away from its middle, or zoomed", () => {
    const away = { ...here, x0: here.x0 + 3 };
    expect(nextPatch(here, away)).toBe(away);
    const finer = patchFor(55.7, 12.6, 100, PX);
    expect(nextPatch(here, finer)).toBe(finer);
  });

  test("counts the short way round the date line", () => {
    const size = 2 ** here.z;
    const a = { ...here, x0: size - 1 };
    expect(nextPatch(a, { ...a, x0: 0 })).toBe(a);
  });

  test("none wanted: none", () => {
    expect(nextPatch(here, null)).toBeNull();
  });
});

describe("patchTiles", () => {
  test("lists every tile once, the middle ones first", () => {
    const tiles = patchTiles({ z: 7, x0: 10, y0: 20, n: 8 });
    expect(tiles).toHaveLength(64);
    expect(new Set(tiles.map((t) => `${t.col},${t.row}`)).size).toBe(64);
    expect([3, 4]).toContain(tiles[0].col);
    expect([0, 7]).toContain(tiles.at(-1).col);
  });

  test("asks NASA for the right tiles (zoom, row, column)", () => {
    expect(PATCH_LAYERS.day(7, 68, 40)).toMatch(/BlueMarble_NextGeneration.*\/7\/40\/68\.jpeg$/);
    expect(PATCH_LAYERS.night(7, 68, 40)).toMatch(/VIIRS_Black_Marble.*\/7\/40\/68\.png$/);
  });
});

describe("patchLayers", () => {
  const D = Math.PI / 180;
  // From the ISS, over Denmark: zoom 7, about 2,000 km across (8° either side).
  const iss = { z: 7, n: 8 };

  test("by day, only the day map; by night, only the city lights", () => {
    expect(patchLayers(40 * D, iss)).toEqual({ day: true, night: false });
    expect(patchLayers(-40 * D, iss)).toEqual({ day: false, night: true });
  });

  test("both, while the line between day and night crosses it", () => {
    expect(patchLayers(0, iss)).toEqual({ day: true, night: true });
    expect(patchLayers(-10 * D, iss)).toEqual({ day: true, night: true }); // (sunset's still on its edge)
  });

  test("a coarser patch reaches further, so needs both over a wider band", () => {
    expect(patchLayers(-30 * D, { z: 5, n: 8 }).day).toBe(true);
    expect(patchLayers(-30 * D, iss).day).toBe(false);
  });
});
