// Venus's clouds, and what they do to the light at each height.
//
// A deck of sulphuric acid droplets, from about 48 to 70 km up, wraps the whole
// planet. From above, its top is a bright, almost featureless floor under a dim,
// hazy sky. Inside, it's thick fog: the Sun soon fades to a smudge and then goes,
// and the light comes from everywhere at once. Below, the air is clear but so
// thick (92 times the Earth's at the ground) that it scatters what light gets
// through into a dull overcast, and soaks up the blue: by the ground it's a dim
// orange daylight, like a heavily overcast day on the Earth, from a sky with no
// Sun and no stars. (Venera 9 and 13 measured it: a few per cent of the sunlight
// above the clouds gets down to the ground.)
//
// It's a simple model, not the scattering worked out ray by ray: the clear air
// above the clouds is drawn as the Earth's is (see ATMOSPHERES.venus in
// scene/atmosphere.js), and these numbers dim and colour everything below it.

import { MathUtils } from "three";

/** Where the clouds are (km above the ground). */
export const CLOUDS = { top: 70, base: 48 };
// How thick they are, as the optical depth of the whole deck in visible light: light
// straight through is dimmed by e for every 1 of it. (Measured: 20 to 40.)
const DECK_DEPTH = 30;
// And the thick air below them, down to the ground.
const LOW_AIR_DEPTH = 5;
// The fog starts a little above the tops: they're not a hard floor.
const FOG_TOP = CLOUDS.top + 2;
// How bright the fog and the overcast are, as a share of the sunlight above the clouds
// (with the Sun overhead) a white floor in that light would send back: at the top of
// the clouds, nearly all of it; at their base, a fifth; at the ground, a thirtieth.
const AT_TOP = 0.8;
const AT_BASE = 0.2;
const AT_GROUND = 0.035;
// The colour of the light (red, green, blue): white and a little yellow at the top of
// the clouds, warmer below them, and orange by the ground.
const TINT_TOP = [1, 0.97, 0.9];
const TINT_BASE = [1, 0.88, 0.66];
const TINT_GROUND = [1, 0.62, 0.3];

const clamp01 = (x) => MathUtils.clamp(x, 0, 1);
const smooth = (x) => x * x * (3 - 2 * x);
const LUMA = [0.2126, 0.7152, 0.0722];
/** A colour as bright as white: the colour only. */
const asWhite = (c) => {
  const y = c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];
  return c.map((v) => v / y);
};
const mixed = (a, b, k) => asWhite(a.map((v, i) => v + (b[i] - v) * k));

/**
 * How much there is above you to dim the Sun and the stars, `km` above the ground:
 * the optical depth of the clouds (and the thick air below them) overhead. Thin at
 * their top, thickest in their lower half.
 */
export function cloudAbove(km) {
  const inDeck = smooth(clamp01((FOG_TOP - km) / (FOG_TOP - CLOUDS.base)));
  const below = clamp01((CLOUDS.base - km) / CLOUDS.base);
  return DECK_DEPTH * inDeck + LOW_AIR_DEPTH * below;
}

/**
 * The light inside and below the clouds, `km` above the ground:
 * - `fog`: how much the clouds hide (0 above them, 1 once they're thick round you).
 * - `share`: how bright the sky is, as a share of what a white floor would send back
 *   lit by the Sun overhead above the clouds (multiply by its light ÷ π for cd/m²,
 *   and by sunShare for the Sun lower down).
 * - `shape`: 0 in the fog, as bright every way; 1 below it, an overcast sky, brightest
 *   overhead (three times as bright as at the horizon, as under thick cloud at home).
 * - `tint`: its colour (as bright as white).
 */
export function cloudLight(km) {
  const depth = cloudAbove(km);
  const fog = 1 - Math.exp(-Math.min(depth, DECK_DEPTH));
  let share;
  let tint;
  if (km >= CLOUDS.base) {
    const k = Math.min(depth, DECK_DEPTH) / DECK_DEPTH;
    share = AT_TOP + (AT_BASE - AT_TOP) * k;
    tint = mixed(TINT_TOP, TINT_BASE, k);
  } else {
    // (Evenly in scale on the way down: each few kilometres take the same share.)
    const k = clamp01((CLOUDS.base - km) / CLOUDS.base);
    share = AT_BASE * (AT_GROUND / AT_BASE) ** k;
    tint = mixed(TINT_BASE, TINT_GROUND, k);
  }
  const shape = smooth(clamp01((CLOUDS.base + 4 - km) / 8));
  return { depth, fog, share: share * fog, shape, tint };
}

/**
 * How much of the light the clouds pass on, with the Sun `alt` degrees up (as a
 * share of what they pass on with it overhead). Thick clouds spread it out evenly,
 * but a low Sun lights less of them, more slantwise, and more of its light bounces
 * back off their top. After sunset a little still comes round through the high
 * haze, for a dusk that lasts hours.
 */
export function sunShare(alt) {
  const mu = Math.max(0, Math.sin(MathUtils.degToRad(alt)));
  const dusk = 0.004 * smooth(clamp01((alt + 12) / 12));
  return Math.min(1, mu * (0.4 + 0.6 * mu) + dusk);
}

/** Where `km` is, for a word on screen: "above", "in" or "below" the clouds. */
export function inClouds(km) {
  if (km >= CLOUDS.top) return "above";
  return km >= CLOUDS.base ? "in" : "below";
}

/**
 * How bright the clouds' top is at a place on it (`lat`, `lon` in radians), as a
 * share of their pale cream (about 1). In visible light they're almost featureless:
 * only ultraviolet cameras show their swirls and the big sideways Y the winds draw.
 * Here, just the faintest hint of those, banded along the latitudes and bent towards
 * the equator, and a little darker towards the poles.
 */
export function cloudTopAt(lat, lon) {
  const chevron = Math.abs(lat) * 4 + 0.8 * Math.cos(lon);
  return 1 + 0.025 * Math.sin(chevron * 3) + 0.012 * Math.sin(lon * 5 + lat * 9) - 0.04 * Math.abs(Math.sin(lat)) ** 3;
}

/** The clouds' colour, lit full on (red, green, blue, 0…1): a pale cream. */
export const CLOUD_CREAM = [0.95, 0.92, 0.83];

/**
 * A map of the clouds' top, as the eye would see it from above (`width` × `height`
 * RGBA bytes, with its `mean` brightness as main.js's loadTexture reckons it). Its
 * first row is the south: a DataTexture isn't flipped as it's loaded, as the other
 * worlds' JPEG maps are, so this way it lands as theirs do, the north at the top.
 */
export function cloudTopsMap(width = 256, height = 128) {
  const data = new Uint8Array(width * height * 4);
  let sum = 0;
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    for (let i = 0; i < width; i++) {
      const lon = ((i + 0.5) / width) * 2 * Math.PI;
      const v = cloudTopAt(lat, lon);
      const k = (j * width + i) * 4;
      for (let c = 0; c < 3; c++) data[k + c] = Math.round(255 * Math.min(1, CLOUD_CREAM[c] * v));
      data[k + 3] = 255;
      const y = (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]) / 255;
      sum += y * y;
    }
  }
  return { data, width, height, mean: sum / (width * height) };
}

// At night the ground glows. At 465 °C it's just hot enough for a dark-adapted eye to
// see it in the dark, as a dull, ghostly grey (the "grey glow" before things glow red),
// and the thick air near the ground, as hot, glows with it, so the whole murk is faintly
// lit, a little more towards the ground. The glow falls off fast with the temperature:
// gone by 15 km up, where the air's 350 °C. Its true brightness is about a thousandth
// of a cd/m², near the night sky's own; here it's ten times that, as the city lights on
// the Earth are drawn brighter, since a screen can't take the eye as far into the dark
// as weeks of night would.
const GLOW_SEEN = 0.012; // cd/m², at the ground
const GROUND_K = 738; // the ground's temperature (kelvin)…
const LAPSE = 7.7; // …and how much cooler the air is each km up
// Visible light from something this hot is almost all deep red, at about 650 nm:
// it goes as e^(−hc/λkT), and hc/λk there is 22,130 K.
const HC_LK = 22130;
/** The colour of the glow (as bright as white): deep red, though so faint the eye sees it grey. */
export const GLOW_TINT = asWhite([1, 0.35, 0.15]);

/** How bright the hot glow is (cd/m², as seen: see GLOW_SEEN), `km` above the ground. */
export function hotGlow(km) {
  const t = Math.max(200, GROUND_K - LAPSE * Math.max(0, km));
  return GLOW_SEEN * Math.exp(HC_LK / GROUND_K - HC_LK / t);
}

/**
 * How bright the clouds' top looks on the night side, lit only by the stars and the
 * faint glow of the sky (cd/m², as seen). Truly, about as bright as the night sky
 * itself; here, like the hot glow, a little brighter, so a dark-adapted eye's dim grey
 * floor shows on a screen rather than plain black.
 */
export const STARLIT_TOPS = 0.008;

/**
 * Venus's clouds as a deck, as worlds.js has them for each world wrapped in clouds
 * (Jupiter's is in jupiterair.js), for main.js to light the sky by:
 * - `top`, `base`: where they are (km above the ground).
 * - `above(km)`: the optical depth overhead (see cloudAbove).
 * - `light(km)`: the fog or overcast round you (see cloudLight), and the hot air's own
 *   `glow` (cd/m², as seen) and its colour, `glowTint`.
 * - `sunShare(alt)`, `where(km)` and `starlit` (see sunShare, inClouds, STARLIT_TOPS).
 * - `airTop`: how far over their top the thin air above them runs out (km), fading.
 */
export const VENUS_CLOUDS = {
  ...CLOUDS,
  above: cloudAbove,
  light: (km) => ({ ...cloudLight(km), glow: hotGlow(km), glowTint: GLOW_TINT }),
  sunShare,
  where: inClouds,
  starlit: STARLIT_TOPS,
  airTop: [20, 50],
};
