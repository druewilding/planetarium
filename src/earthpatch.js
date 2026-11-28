// The Earth close up: a patch of sharp map tiles where you're looking.
//
// The whole Earth is one map of about 10 km a pixel, plenty from far off. Up
// close (riding the ISS, 400 km up) a pixel of the screen covers less than a
// kilometre of ground, so where the middle of your view meets the Earth a patch
// of NASA's map tiles takes over: 8 × 8 of them (2048 pixels square), at the
// zoom where a map pixel is about a pixel of the screen there. It follows your
// view, with some slack, so it isn't worked out afresh every step.
//
// The tiles are NASA GIBS's Web Mercator ones (no key, CORS open): Blue Marble
// by day and Black Marble (the city lights) by night, the same pictures the
// whole-Earth maps are made from (tools/fetch-earth-maps.mjs), so the patch
// blends into them.

import { mercX, mercY } from "./tiles.js";

export const PATCH_TILES = 8; // tiles across (and down)
const TILE_KM = 40075.017 / 256; // a tile pixel's width at the equator, at zoom 0
const MAX_ZOOM = 8; // GIBS's finest for these (about 600 m a pixel at the equator)
const MIN_ZOOM = 5; // any coarser and the whole-Earth map does as well
const MAX_LAT = 85; // (Web Mercator stops short of the poles)
// A map pixel may be this much bigger than a screen pixel: the shader's smooth
// filter hides that, and the patch then reaches twice as far.
const SLACK = 1.4;

const GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";
export const PATCH_LAYERS = {
  day: (z, x, y) => `${GIBS}/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/${z}/${y}/${x}.jpeg`,
  night: (z, x, y) => `${GIBS}/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/${z}/${y}/${x}.png`,
};

/**
 * The zoom for ground `groundKm` a screen pixel across, at latitude `lat`: the
 * coarsest whose pixels are no bigger than that (give or take). Null when the
 * whole-Earth map is as sharp as the screen needs anyway.
 */
export function patchZoom(groundKm, lat) {
  const cos = Math.cos((Math.min(Math.abs(lat), MAX_LAT) * Math.PI) / 180);
  const z = Math.ceil(Math.log2((TILE_KM * cos) / (groundKm * SLACK)));
  if (!(z >= MIN_ZOOM)) return null;
  return Math.min(MAX_ZOOM, z);
}

/**
 * The patch for looking at (lat, lon) from `slantKm` away, a screen pixel
 * being `pxRad` radians across: { z, x0, y0, n } (its top-left tile, and how
 * many across), or null if none is needed. x0 may run past the date line
 * (tiles wrap round); y0 is kept on the map.
 */
export function patchFor(lat, lon, slantKm, pxRad) {
  const z = patchZoom(slantKm * pxRad, lat);
  if (z == null) return null;
  const n = PATCH_TILES;
  const clamped = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const x0 = Math.round(mercX(lon, z) - n / 2);
  const y0 = Math.max(0, Math.min(2 ** z - n, Math.round(mercY(clamped, z) - n / 2)));
  return { z, x0: ((x0 % 2 ** z) + 2 ** z) % 2 ** z, y0, n };
}

/**
 * Keep the patch you have unless the one wanted is at another zoom, or its
 * middle has strayed out of the middle half of yours: then the new one.
 */
export function nextPatch(current, want) {
  if (!want || !current || want.z !== current.z) return want;
  const size = 2 ** current.z;
  let dx = want.x0 - current.x0;
  dx = ((dx + size * 1.5) % size) - size / 2; // (the short way round)
  const dy = want.y0 - current.y0;
  return Math.abs(dx) <= current.n / 4 && Math.abs(dy) <= current.n / 4 ? current : want;
}

/** The tiles in a patch, nearest its middle first: { x, y (the tile, x wrapped), col, row (its place in the patch) }. */
export function patchTiles({ z, x0, y0, n }) {
  const size = 2 ** z;
  const out = [];
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) out.push({ x: (x0 + col) % size, y: y0 + row, col, row });
  const mid = (n - 1) / 2;
  return out.sort((a, b) => Math.hypot(a.col - mid, a.row - mid) - Math.hypot(b.col - mid, b.row - mid));
}

/**
 * Which of the patch's pictures it needs, with the Sun `sunUp` (radians, its
 * height in the sky) over its middle: by day only the day map, by night only
 * the city lights, and both where the line between day and night is anywhere
 * on it (it reaches about `n / 2` tiles round the Earth either side).
 */
export function patchLayers(sunUp, { z, n }) {
  const half = (n / 2) * ((2 * Math.PI) / 2 ** z); // how far round it reaches from its middle (radians, at most)
  const D = Math.PI / 180;
  return {
    day: sunUp > -(half + 7 * D), // (the ground's lit until the Sun's about 6° down)
    night: sunUp < half + 3 * D, // (the lights show once it's set)
  };
}
