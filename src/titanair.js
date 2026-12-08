// Titan's air, and the haze in it: what they do to the light at each height.
//
// Titan's air is mostly nitrogen, as the Earth's is, half as thick again at the ground
// (1.5 bar), and so cold (−179 °C) that methane in it rains, fills lakes and seas, and
// makes clouds. Sunlight high up turns some of the methane into an orange smog of soot-
// like grains, a haze hundreds of kilometres deep, which hides the ground from outside.
// The Huygens probe fell through it on 14 January 2005, and measured it: by the ground
// there's an optical depth of about 4.5 in green light, less in red and more in blue
// (the haze soaks up blue), and it only came out of the bottom of the haze 30 km up.
// About a tenth of the sunlight above it gets down to the ground, as an orange glow
// from the whole sky, about as bright as a dull room at home, a thousandth of a sunny
// day: the Sun is a small, dim orange disc in it, and Saturn and the stars are gone.
//
// As Venus's clouds are (see clouds.js), it's a simple model, not the scattering worked
// out ray by ray: the thin air above the haze is drawn as the Earth's is (see
// ATMOSPHERES.titan in scene/atmosphere.js), and these numbers dim and colour everything
// below it.

import { MathUtils } from "three";

import { sunShare } from "./clouds.js";

/** Where the haze is (km above the ground): its top, seen from outside as Titan's edge, and its base. */
export const HAZE = { top: 300, base: 30 };
// How thick it is overhead at the ground (optical depth, green light), and at its base:
// below the base, the air's clearer.
const AT_GROUND_DEPTH = 4.5;
const AT_BASE_DEPTH = 3.6;
// Above its base it thins by e every this many km.
const SCALE_KM = 55;
/** How much thicker it is in each colour (red, green, blue) than in green: it soaks up blue. */
export const HAZE_COLOURS = [0.7, 1, 1.35];
// How bright the glow round you is, as a share of the sunlight above the haze (with the
// Sun overhead) a white floor in that light would send back: near its top, half; at the
// ground, a tenth.
const AT_TOP = 0.5;
const AT_GROUND = 0.1;
// Its colour (red, green, blue): a pale orange near the top, deep orange by the ground.
const TINT_TOP = [1, 0.82, 0.6];
const TINT_GROUND = [1, 0.62, 0.3];

const clamp01 = (x) => MathUtils.clamp(x, 0, 1);
const smooth = (x) => x * x * (3 - 2 * x);
const LUMA = [0.2126, 0.7152, 0.0722];
const asWhite = (c) => {
  const y = c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];
  return c.map((v) => v / y);
};
const mixed = (a, b, k) => asWhite(a.map((v, i) => v + (b[i] - v) * k));

/** The haze's optical depth overhead (green light), `km` above the ground. */
export function hazeAbove(km) {
  if (km <= HAZE.base) return AT_GROUND_DEPTH + ((AT_BASE_DEPTH - AT_GROUND_DEPTH) * Math.max(0, km)) / HAZE.base;
  return AT_BASE_DEPTH * Math.exp(-(km - HAZE.base) / SCALE_KM);
}

/**
 * The light in the haze, `km` above the ground, as cloudLight has it for Venus (see
 * clouds.js): `depth`, `fog` (how much the haze hides), `share` (how bright the sky is,
 * as a share of what a white floor would send back under the Sun overhead above it),
 * `shape` (0, as bright every way; 1, brightest overhead) and `tint`.
 */
export function hazeLight(km) {
  const depth = hazeAbove(km);
  const fog = 1 - Math.exp(-depth);
  // (Evenly in scale from the top down.)
  const k = clamp01(1 - Math.max(0, km) / HAZE.top);
  const share = AT_TOP * (AT_GROUND / AT_TOP) ** k;
  const shape = 0.6 * smooth(clamp01((HAZE.base + 20 - km) / 40));
  return { depth, fog, share: share * fog, shape, tint: mixed(TINT_TOP, TINT_GROUND, k) };
}

/** Where `km` is, for a word on screen: "above", "in" or "below" the haze. */
export function inHaze(km) {
  if (km >= HAZE.top) return "above";
  return km >= HAZE.base ? "in" : "below";
}

/** The haze's colour from outside, lit full on (red, green, blue, 0…1): a dull orange. */
export const HAZE_ORANGE = [0.88, 0.62, 0.3];

/**
 * How bright the haze's top is at a place on it (`lat`, `lon` in radians), as a share of
 * its orange. Seen from outside it's almost featureless: the two hemispheres differ a
 * little, the north darker now (it was spring there until 2017), and there's a darker
 * hood round the north pole.
 */
export function hazeTopAt(lat) {
  const hood = smooth(clamp01((lat * (180 / Math.PI) - 55) / 25));
  return 1 - 0.05 * Math.sin(lat) - 0.12 * hood;
}

/**
 * A map of the haze's top, as cloudTopsMap is for Venus (see clouds.js): `width` ×
 * `height` RGBA bytes, the south in its first row, with its `mean` brightness.
 */
export function hazeTopsMap(width = 256, height = 128) {
  const data = new Uint8Array(width * height * 4);
  let sum = 0;
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    const v = hazeTopAt(lat);
    for (let i = 0; i < width; i++) {
      const k = (j * width + i) * 4;
      for (let c = 0; c < 3; c++) data[k + c] = Math.round(255 * Math.min(1, HAZE_ORANGE[c] * v));
      data[k + 3] = 255;
      const y = (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255;
      sum += y * y;
    }
  }
  return { data, width, height, mean: sum / (width * height) };
}

/**
 * Titan's haze as a deck, as worlds.js has them for each world wrapped in clouds (see
 * VENUS_CLOUDS in clouds.js): `top`, `base`, `above(km)`, `light(km)` (with no glow of
 * its own: it's far too cold), `sunShare` (as Venus's), `where(km)`, `starlit` (the dim
 * top of the haze at night), `airTop` (how far over its top the thin air runs out), and
 * `colours` (how much thicker it is in red, green and blue, for the Sun's colour through it).
 */
export const TITAN_HAZE = {
  ...HAZE,
  above: hazeAbove,
  light: (km) => ({ ...hazeLight(km), glow: 0, glowTint: [1, 1, 1] }),
  sunShare,
  where: inHaze,
  starlit: 0.004,
  airTop: [100, 300],
  colours: HAZE_COLOURS,
  word: "haze",
};
